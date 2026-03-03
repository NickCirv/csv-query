#!/usr/bin/env node
// csv-query — SQL query engine for CSV files. Zero dependencies.

import { readFileSync, writeFileSync, existsSync } from 'fs'
import { createInterface } from 'readline'

// ─── ANSI Colors ─────────────────────────────────────────────────────────────
const C = {
  reset:  '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
  cyan:   '\x1b[36m', yellow: '\x1b[33m', green: '\x1b[32m',
  red:    '\x1b[31m', white: '\x1b[37m',  gray:  '\x1b[90m',
}
const isTTY = process.stdout.isTTY
const color = (c, s) => isTTY ? `${c}${s}${C.reset}` : s

// ─── CSV Parser (RFC 4180) ────────────────────────────────────────────────────
function parseCSV(text, delimiter = ',', nullStr = null) {
  const rows = []
  let i = 0
  const n = text.length

  while (i < n) {
    const row = []
    while (i < n) {
      let field = ''
      if (text[i] === '"') {
        i++ // skip opening quote
        while (i < n) {
          if (text[i] === '"') {
            if (i + 1 < n && text[i + 1] === '"') { field += '"'; i += 2 }
            else { i++; break }
          } else { field += text[i++] }
        }
      } else {
        while (i < n && text[i] !== delimiter && text[i] !== '\r' && text[i] !== '\n') {
          field += text[i++]
        }
      }
      row.push((nullStr !== null && field === nullStr) ? null : field)
      if (i < n && text[i] === delimiter) { i++; continue }
      break
    }
    if (i < n && text[i] === '\r') i++
    if (i < n && text[i] === '\n') i++
    if (row.length > 0 && !(row.length === 1 && row[0] === '')) rows.push(row)
  }
  return rows
}

function loadCSV(filePath, opts = {}) {
  const { delimiter = ',', noHeader = false, nullStr = null } = opts
  if (!existsSync(filePath)) die(`File not found: ${filePath}`)
  const text = readFileSync(filePath, 'utf8')
  const rows = parseCSV(text, delimiter, nullStr)
  if (rows.length === 0) return { headers: [], records: [] }
  const headers = noHeader ? rows[0].map((_, i) => `col${i + 1}`) : rows[0].map(h => h.trim())
  const dataRows = noHeader ? rows : rows.slice(1)
  const records = dataRows
    .filter(r => !(r.length === 1 && r[0] === ''))
    .map(row => {
      const rec = {}
      headers.forEach((h, i) => { rec[h] = row[i] !== undefined ? row[i] : null })
      return rec
    })
  return { headers, records }
}

// ─── Tokenizer ────────────────────────────────────────────────────────────────
const KEYWORDS = new Set([
  'SELECT','FROM','WHERE','GROUP','BY','ORDER','LIMIT','OFFSET',
  'JOIN','ON','AS','AND','OR','NOT','IS','NULL','LIKE',
  'ASC','DESC','INNER','LEFT','DISTINCT',
  'COUNT','SUM','AVG','MIN','MAX',
])

function tokenize(sql) {
  const tokens = []
  let i = 0
  const s = sql.trim()
  const n = s.length

  while (i < n) {
    if (/\s/.test(s[i])) { i++; continue }

    // single-quoted string
    if (s[i] === "'") {
      let val = ''; i++
      while (i < n && s[i] !== "'") {
        if (s[i] === '\\' && i + 1 < n) { val += s[++i]; i++ }
        else val += s[i++]
      }
      i++
      tokens.push({ type: 'STRING', value: val }); continue
    }

    // file path: starts with / or ./ or ../ — read until whitespace
    if (s[i] === '/' || (s[i] === '.' && (s[i+1] === '/' || s[i+1] === '.'))) {
      let path = ''
      while (i < n && !/\s/.test(s[i])) path += s[i++]
      tokens.push({ type: 'FILEPATH', value: path }); continue
    }

    // number
    if (/\d/.test(s[i]) || (s[i] === '-' && i + 1 < n && /\d/.test(s[i + 1]))) {
      let num = ''
      if (s[i] === '-') num += s[i++]
      while (i < n && /[\d.]/.test(s[i])) num += s[i++]
      tokens.push({ type: 'NUMBER', value: parseFloat(num) }); continue
    }

    // two-char operators
    if (s[i] === '!' && s[i+1] === '=') { tokens.push({ type: 'OP', value: '!=' }); i += 2; continue }
    if (s[i] === '<' && s[i+1] === '=') { tokens.push({ type: 'OP', value: '<=' }); i += 2; continue }
    if (s[i] === '>' && s[i+1] === '=') { tokens.push({ type: 'OP', value: '>=' }); i += 2; continue }
    if (s[i] === '<' && s[i+1] === '>') { tokens.push({ type: 'OP', value: '!=' }); i += 2; continue }
    if ('=<>'.includes(s[i])) { tokens.push({ type: 'OP', value: s[i++] }); continue }

    // punctuation
    if ('(),*'.includes(s[i])) { tokens.push({ type: s[i], value: s[i] }); i++; continue }

    // identifier / keyword
    if (/[a-zA-Z_]/.test(s[i])) {
      let word = ''
      // identifiers may contain dots (table.column) but NOT look like file paths
      while (i < n && /[\w.]/.test(s[i])) word += s[i++]
      const upper = word.toUpperCase()
      if (KEYWORDS.has(upper)) tokens.push({ type: upper, value: upper })
      else tokens.push({ type: 'IDENT', value: word })
      continue
    }

    i++ // skip unknown char
  }

  tokens.push({ type: 'EOF' })
  return tokens
}

// ─── Parser ───────────────────────────────────────────────────────────────────
class Parser {
  constructor(tokens) { this.tokens = tokens; this.pos = 0 }

  peek(offset = 0) { return this.tokens[this.pos + offset] }

  consume(type) {
    const tok = this.tokens[this.pos]
    if (type && tok.type !== type) die(`Expected ${type} but got '${tok.value || tok.type}'`)
    this.pos++; return tok
  }

  match(...types) { return types.includes(this.peek().type) }

  parse() {
    this.consume('SELECT')
    const distinct = this.match('DISTINCT') ? (this.consume('DISTINCT'), true) : false
    const columns = this.parseColumns()
    this.consume('FROM')
    const from = this.parseFilePath()
    const join = this.parseJoin()
    const where = this.match('WHERE') ? (this.consume('WHERE'), this.parseExpr()) : null
    const groupBy = this.parseGroupBy()
    const orderBy = this.parseOrderBy()
    const limit = this.parseLimit()
    return { distinct, columns, from, join, where, groupBy, orderBy, limit }
  }

  // FROM accepts: FILEPATH token, IDENT (bare name), or STRING
  parseFilePath() {
    if (this.match('FILEPATH')) return this.consume('FILEPATH').value
    if (this.match('STRING'))   return this.consume('STRING').value
    // bare identifier — could be relative path like "data.csv"
    // collect dotted ident
    const tok = this.consume('IDENT')
    return tok.value
  }

  parseColumns() {
    if (this.match('*')) { this.consume('*'); return [{ type: 'star' }] }
    const cols = [this.parseColumn()]
    while (this.match(',')) { this.consume(','); cols.push(this.parseColumn()) }
    return cols
  }

  consumeAlias() {
    // alias names may shadow keywords (e.g. AS count, AS sum)
    const tok = this.consume()
    return tok.value.toLowerCase()
  }

  parseColumn() {
    // aggregate function
    if (this.match('COUNT','SUM','AVG','MIN','MAX')) {
      const fn = this.consume().value.toUpperCase()
      this.consume('(')
      let arg
      if (this.match('*')) { this.consume('*'); arg = { type: 'star' } }
      else arg = this.parseExprAtom()
      this.consume(')')
      const alias = this.match('AS') ? (this.consume('AS'), this.consumeAlias()) : null
      return { type: 'aggregate', fn, arg, alias }
    }
    const expr = this.parseExprAtom()
    const alias = this.match('AS') ? (this.consume('AS'), this.consumeAlias()) : null
    return { type: 'column', expr, alias }
  }

  parseJoin() {
    if (!this.match('JOIN','INNER','LEFT')) return null
    if (this.match('INNER','LEFT')) this.consume()
    this.consume('JOIN')
    const table = this.parseFilePath()
    this.consume('ON')
    const left  = this.parseJoinIdent()
    this.consume('OP') // =
    const right = this.parseJoinIdent()
    return { table, on: { left, right } }
  }

  parseJoinIdent() {
    // accept table.column or just column
    const tok = this.consume('IDENT')
    return tok.value
  }

  parseGroupBy() {
    if (!this.match('GROUP')) return null
    this.consume('GROUP'); this.consume('BY')
    const consumeCol = () => {
      const tok = this.consume()
      if (tok.type !== 'IDENT' && !KEYWORDS.has(tok.type)) die(`Expected column name in GROUP BY, got '${tok.value}'`)
      return tok.value
    }
    const cols = [consumeCol()]
    while (this.match(',')) { this.consume(','); cols.push(consumeCol()) }
    return cols
  }

  parseOrderBy() {
    if (!this.match('ORDER')) return null
    this.consume('ORDER'); this.consume('BY')
    const items = [this.parseOrderItem()]
    while (this.match(',')) { this.consume(','); items.push(this.parseOrderItem()) }
    return items
  }

  parseOrderItem() {
    // column name may collide with a keyword (e.g. alias "count")
    const tok = this.consume()
    if (tok.type !== 'IDENT' && !KEYWORDS.has(tok.type)) die(`Expected column name in ORDER BY, got '${tok.value}'`)
    const col = tok.value
    const dir = this.match('ASC','DESC') ? this.consume().value.toUpperCase() : 'ASC'
    return { col, dir }
  }

  parseLimit() {
    let limit = null, offset = 0
    if (this.match('LIMIT'))  { this.consume('LIMIT');  limit  = this.consume('NUMBER').value }
    if (this.match('OFFSET')) { this.consume('OFFSET'); offset = this.consume('NUMBER').value }
    return limit !== null ? { limit, offset } : null
  }

  parseExpr()   { return this.parseOr() }

  parseOr() {
    let left = this.parseAnd()
    while (this.match('OR')) { this.consume('OR'); left = { type: 'or', left, right: this.parseAnd() } }
    return left
  }

  parseAnd() {
    let left = this.parseNot()
    while (this.match('AND')) { this.consume('AND'); left = { type: 'and', left, right: this.parseNot() } }
    return left
  }

  parseNot() {
    if (this.match('NOT')) { this.consume('NOT'); return { type: 'not', expr: this.parseComparison() } }
    return this.parseComparison()
  }

  parseComparison() {
    const left = this.parseExprAtom()
    if (this.match('IS')) {
      this.consume('IS')
      const neg = this.match('NOT') ? (this.consume('NOT'), true) : false
      this.consume('NULL')
      return { type: neg ? 'isNotNull' : 'isNull', expr: left }
    }
    if (this.match('NOT')) {
      this.consume('NOT'); this.consume('LIKE')
      return { type: 'notLike', left, pattern: this.parseExprAtom() }
    }
    if (this.match('LIKE')) {
      this.consume('LIKE')
      return { type: 'like', left, pattern: this.parseExprAtom() }
    }
    if (this.match('OP')) {
      const op = this.consume('OP').value
      return { type: 'compare', op, left, right: this.parseExprAtom() }
    }
    return left
  }

  parseExprAtom() {
    const tok = this.peek()
    if (tok.type === 'NUMBER') { this.consume(); return { type: 'literal', value: tok.value } }
    if (tok.type === 'STRING') { this.consume(); return { type: 'literal', value: tok.value } }
    if (tok.type === 'NULL')   { this.consume(); return { type: 'literal', value: null } }
    if (tok.type === 'IDENT')  { this.consume(); return { type: 'ident', value: tok.value } }
    if (tok.type === '(') {
      this.consume('(')
      const expr = this.parseExpr()
      this.consume(')')
      return expr
    }
    die(`Unexpected token: '${tok.value || tok.type}'`)
  }
}

// ─── Executor ─────────────────────────────────────────────────────────────────
function resolveIdent(rec, name) {
  // support table.column → try bare column first, then full
  if (name.includes('.')) {
    const col = name.split('.').slice(1).join('.')
    return col in rec ? rec[col] : rec[name]
  }
  return rec[name]
}

function coerce(val) {
  if (val === null || val === undefined) return null
  const n = Number(val)
  return isNaN(n) ? String(val) : n
}

function evalExpr(expr, rec) {
  switch (expr.type) {
    case 'literal': return expr.value
    case 'ident':   return resolveIdent(rec, expr.value)
    case 'and':     return evalExpr(expr.left, rec) && evalExpr(expr.right, rec)
    case 'or':      return evalExpr(expr.left, rec) || evalExpr(expr.right, rec)
    case 'not':     return !evalExpr(expr.expr, rec)
    case 'isNull': {
      const v = evalExpr(expr.expr, rec)
      return v === null || v === undefined || v === ''
    }
    case 'isNotNull': {
      const v = evalExpr(expr.expr, rec)
      return !(v === null || v === undefined || v === '')
    }
    case 'like': {
      const val = String(evalExpr(expr.left, rec) ?? '')
      const pat = String(evalExpr(expr.pattern, rec) ?? '')
      const re = new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i')
      return re.test(val)
    }
    case 'notLike': {
      const val = String(evalExpr(expr.left, rec) ?? '')
      const pat = String(evalExpr(expr.pattern, rec) ?? '')
      const re = new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i')
      return !re.test(val)
    }
    case 'compare': {
      const l = coerce(evalExpr(expr.left, rec))
      const r = coerce(evalExpr(expr.right, rec))
      switch (expr.op) {
        case '=':  return l == r
        case '!=': return l != r
        case '<':  return l < r
        case '>':  return l > r
        case '<=': return l <= r
        case '>=': return l >= r
      }
    }
  }
  return null
}

function applyAggregate(fn, values) {
  const nums = values.map(v => coerce(v)).filter(v => v !== null && typeof v === 'number')
  switch (fn) {
    case 'COUNT': return values.filter(v => v !== null && v !== '').length
    case 'SUM':   return nums.reduce((a, b) => a + b, 0)
    case 'AVG':   return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null
    case 'MIN':   return nums.length ? Math.min(...nums) : null
    case 'MAX':   return nums.length ? Math.max(...nums) : null
  }
}

function colLabel(col) {
  if (col.alias) return col.alias
  if (col.type === 'aggregate') return col.fn === 'COUNT' ? `COUNT(*)` : `${col.fn}(${col.arg.value || '*'})`
  if (col.type === 'column' && col.expr.type === 'ident') return col.expr.value
  return '?'
}

function execQuery(ast, opts = {}) {
  const { delimiter = ',', noHeader = false, nullStr = null } = opts

  let { headers, records } = loadCSV(ast.from, { delimiter, noHeader, nullStr })

  // JOIN
  if (ast.join) {
    const right = loadCSV(ast.join.table, { delimiter, noHeader, nullStr })
    const { left: lKey, right: rKey } = ast.join.on
    const lCol = lKey.includes('.') ? lKey.split('.').pop() : lKey
    const rCol = rKey.includes('.') ? rKey.split('.').pop() : rKey

    const idx = new Map()
    for (const r of right.records) {
      const k = r[rCol]
      if (!idx.has(k)) idx.set(k, [])
      idx.get(k).push(r)
    }

    const joined = []
    for (const lRec of records) {
      const matches = idx.get(lRec[lCol]) || []
      for (const rRec of matches) joined.push({ ...lRec, ...rRec })
    }
    records = joined
    headers = [...new Set([...headers, ...right.headers])]
  }

  // WHERE
  if (ast.where) records = records.filter(r => evalExpr(ast.where, r))

  // DISTINCT (no group by)
  if (ast.distinct && !ast.groupBy) {
    const seen = new Set()
    records = records.filter(r => {
      const key = JSON.stringify(r)
      if (seen.has(key)) return false
      seen.add(key); return true
    })
  }

  const hasAgg = ast.columns.some(c => c.type === 'aggregate')
  let result = []
  let outHeaders = []

  if (hasAgg || ast.groupBy) {
    const groupKeys = ast.groupBy || []
    const groups = new Map()

    for (const rec of records) {
      const key = groupKeys.map(k => rec[k]).join('\0')
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(rec)
    }

    outHeaders = ast.columns.map(colLabel)

    for (const [, grp] of groups) {
      const row = {}
      for (const col of ast.columns) {
        const name = colLabel(col)
        if (col.type === 'aggregate') {
          const vals = col.arg.type === 'star'
            ? grp.map(() => 1)
            : grp.map(r => resolveIdent(r, col.arg.value))
          row[name] = applyAggregate(col.fn, vals)
        } else {
          const field = col.expr.type === 'ident' ? col.expr.value : name
          row[name] = grp[0][field]
        }
      }
      result.push(row)
    }
  } else if (ast.columns[0].type === 'star') {
    outHeaders = headers
    result = records
  } else {
    outHeaders = ast.columns.map(colLabel)
    result = records.map(rec => {
      const row = {}
      for (const col of ast.columns) {
        const name = colLabel(col)
        const key = col.expr.type === 'ident' ? col.expr.value : name
        row[name] = resolveIdent(rec, key)
      }
      return row
    })
  }

  // ORDER BY
  if (ast.orderBy) {
    result.sort((a, b) => {
      for (const { col, dir } of ast.orderBy) {
        let av = coerce(a[col]), bv = coerce(b[col])
        if (av === null) av = dir === 'ASC' ? Infinity : -Infinity
        if (bv === null) bv = dir === 'ASC' ? Infinity : -Infinity
        if (av < bv) return dir === 'ASC' ? -1 : 1
        if (av > bv) return dir === 'ASC' ?  1 : -1
      }
      return 0
    })
  }

  // LIMIT / OFFSET
  if (ast.limit) result = result.slice(ast.limit.offset, ast.limit.offset + ast.limit.limit)

  return { headers: outHeaders, records: result }
}

// ─── Formatters ───────────────────────────────────────────────────────────────
function fmtTable(headers, records) {
  const widths = headers.map(h => String(h).length)
  for (const rec of records) {
    headers.forEach((h, i) => {
      const v = String(rec[h] ?? '')
      if (v.length > widths[i]) widths[i] = v.length
    })
  }
  const pad = (s, w) => String(s ?? '').padEnd(w)
  const sep = '+' + widths.map(w => '-'.repeat(w + 2)).join('+') + '+'
  const lines = []
  lines.push(color(C.gray, sep))
  lines.push(color(C.gray, '|') + ' ' + headers.map((h, i) => color(C.bold + C.cyan, pad(h, widths[i]))).join(color(C.gray, ' | ')) + ' ' + color(C.gray, '|'))
  lines.push(color(C.gray, sep))
  for (const rec of records) {
    lines.push(color(C.gray, '|') + ' ' + headers.map((h, i) => color(C.white, pad(rec[h], widths[i]))).join(color(C.gray, ' | ')) + ' ' + color(C.gray, '|'))
  }
  lines.push(color(C.gray, sep))
  lines.push(color(C.dim, `${records.length} row${records.length !== 1 ? 's' : ''}`))
  return lines.join('\n')
}

function fmtCSV(headers, records, delimiter = ',') {
  const esc = v => {
    const s = String(v ?? '')
    return (s.includes(delimiter) || s.includes('"') || s.includes('\n')) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [headers.map(esc).join(delimiter), ...records.map(r => headers.map(h => esc(r[h])).join(delimiter))].join('\n')
}

function fmtJSON(headers, records) { return JSON.stringify(records, null, 2) }
function fmtTSV(headers, records)  { return fmtCSV(headers, records, '\t') }

function format(fmt, headers, records) {
  switch (fmt) {
    case 'csv':  return fmtCSV(headers, records)
    case 'json': return fmtJSON(headers, records)
    case 'tsv':  return fmtTSV(headers, records)
    default:     return fmtTable(headers, records)
  }
}

// ─── CLI ──────────────────────────────────────────────────────────────────────
function die(msg) {
  process.stderr.write(color(C.red, `error: ${msg}\n`))
  process.exit(1)
}

function help() {
  return `
${color(C.bold + C.cyan, 'csv-query')} ${color(C.dim, '— SQL query engine for CSV files. Zero dependencies.')}

${color(C.bold, 'USAGE')}
  cq "SELECT ... FROM /path/to/file.csv [WHERE ...] [GROUP BY ...] [ORDER BY ...] [LIMIT n]"

${color(C.bold, 'EXAMPLES')}
  cq "SELECT * FROM data.csv"
  cq "SELECT name, age FROM data.csv WHERE age > 25 ORDER BY age DESC LIMIT 10"
  cq "SELECT country, COUNT(*) as count FROM data.csv GROUP BY country ORDER BY count DESC"
  cq "SELECT AVG(salary), MAX(salary), MIN(salary) FROM data.csv"
  cq "SELECT * FROM data.csv WHERE name LIKE '%smith%'"
  cq "SELECT * FROM a.csv JOIN b.csv ON a.id = b.user_id"

${color(C.bold, 'SQL SUPPORT')}
  SELECT   columns, *, aliases (AS), COUNT/SUM/AVG/MIN/MAX aggregates
  FROM     file path (CSV)
  WHERE    =, !=, <, >, <=, >=, LIKE, IS NULL, IS NOT NULL, AND, OR, NOT
  GROUP BY column grouping with aggregates
  ORDER BY ASC / DESC (multi-column)
  LIMIT    row limit + OFFSET
  JOIN     simple inner equijoin between two CSV files

${color(C.bold, 'OPTIONS')}
  --format <table|csv|json|tsv>   Output format (default: table)
  --output <file>                 Save results to file
  --delimiter <char>              Input CSV delimiter (default: ,)
  --no-header                     Treat first row as data, not headers
  --null <value>                  Treat this string value as NULL
  --help, -h                      Show this help
  --version, -v                   Show version

${color(C.dim, 'Built with Node.js · Zero dependencies · MIT License')}
`.trim()
}

function parseArgs(argv) {
  const args = { sql: null, format: 'table', output: null, delimiter: ',', noHeader: false, null: null }
  let i = 0
  while (i < argv.length) {
    const a = argv[i]
    if (a === '--help'    || a === '-h') { process.stdout.write(help() + '\n'); process.exit(0) }
    if (a === '--version' || a === '-v') { process.stdout.write('1.0.0\n'); process.exit(0) }
    if (a === '--format')    { args.format    = argv[++i]; i++; continue }
    if (a === '--output')    { args.output    = argv[++i]; i++; continue }
    if (a === '--delimiter') { args.delimiter = argv[++i]; i++; continue }
    if (a === '--no-header') { args.noHeader  = true;      i++; continue }
    if (a === '--null')      { args.null      = argv[++i]; i++; continue }
    if (!a.startsWith('-'))  { args.sql = a }
    i++
  }
  return args
}

async function readStdin() {
  const rl = createInterface({ input: process.stdin })
  const lines = []
  for await (const line of rl) lines.push(line)
  return lines.join('\n')
}

async function main() {
  const argv = process.argv.slice(2)
  if (argv.length === 0) { process.stdout.write(help() + '\n'); process.exit(0) }

  const args = parseArgs(argv)
  let sql = args.sql
  if (!sql) {
    if (!process.stdin.isTTY) sql = (await readStdin()).trim()
    else die('No SQL query provided. Use: cq "SELECT * FROM file.csv"')
  }

  if (!['table','csv','json','tsv'].includes(args.format)) {
    die(`Unknown format '${args.format}'. Use: table, csv, json, tsv`)
  }

  let ast
  try {
    ast = new Parser(tokenize(sql)).parse()
  } catch (e) {
    die(`Parse error: ${e.message}`)
  }

  let headers, records
  try {
    ;({ headers, records } = execQuery(ast, {
      delimiter: args.delimiter,
      noHeader:  args.noHeader,
      nullStr:   args.null,
    }))
  } catch (e) {
    die(`Query error: ${e.message}`)
  }

  const out = format(args.format, headers, records)

  if (args.output) {
    writeFileSync(args.output, out + '\n', 'utf8')
    process.stdout.write(color(C.green, `Saved ${records.length} rows to ${args.output}\n`))
  } else {
    process.stdout.write(out + '\n')
  }
}

main().catch(e => die(e.message))
