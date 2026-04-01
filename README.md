![Banner](banner.svg)

# csv-query

> Query CSV files with SQL. SELECT, WHERE, GROUP BY, JOIN. Zero dependencies.

```
cq "SELECT name, age FROM people.csv WHERE age > 25 ORDER BY age DESC LIMIT 5"
```

```
+--------+-----+
| name   | age |
+--------+-----+
| Maria  | 41  |
| James  | 38  |
| Sarah  | 34  |
| Alex   | 29  |
| Jordan | 26  |
+--------+-----+
5 rows
```

## Install

```bash
# Run directly (no install)
npx csv-query "SELECT * FROM data.csv"

# Install globally
npm install -g csv-query
```

## Quick Start

```bash
# Select all rows
cq "SELECT * FROM data.csv"

# Filter and sort
cq "SELECT name, age FROM data.csv WHERE age > 25 ORDER BY age DESC LIMIT 10"

# Aggregate by group
cq "SELECT country, COUNT(*) as count FROM data.csv GROUP BY country ORDER BY count DESC"

# Aggregate functions
cq "SELECT AVG(salary), MAX(salary), MIN(salary) FROM data.csv"

# Pattern matching
cq "SELECT * FROM data.csv WHERE name LIKE '%smith%'"

# Join two files
cq "SELECT * FROM orders.csv JOIN customers.csv ON orders.customer_id = customers.id"

# Output as JSON
cq "SELECT * FROM data.csv" --format json

# Save to file
cq "SELECT * FROM data.csv WHERE active = 'true'" --output active.csv

# Semicolon-delimited input
cq "SELECT * FROM data.csv" --delimiter ";"
```

## SQL Support

| Feature | Syntax |
|---------|--------|
| Select all | `SELECT *` |
| Select columns | `SELECT name, age, email` |
| Column alias | `SELECT name AS full_name` |
| Filter | `WHERE age > 25 AND active = 'true'` |
| Pattern match | `WHERE name LIKE '%smith%'` |
| Null checks | `WHERE email IS NULL` / `IS NOT NULL` |
| Group by | `GROUP BY country` |
| Aggregates | `COUNT(*), SUM(val), AVG(val), MIN(val), MAX(val)` |
| Sort | `ORDER BY age DESC` |
| Limit | `LIMIT 10 OFFSET 20` |
| Join | `JOIN b.csv ON a.id = b.user_id` |

**Operators:** `=` `!=` `<` `>` `<=` `>=` `LIKE` `IS NULL` `IS NOT NULL` `AND` `OR` `NOT`

## Options

| Flag | Default | Description |
|------|---------|-------------|
| `--format` | `table` | Output format: `table`, `csv`, `json`, `tsv` |
| `--output <file>` | — | Save results to file |
| `--delimiter <char>` | `,` | Input CSV field delimiter |
| `--no-header` | false | Treat first row as data (not headers) |
| `--null <value>` | — | Treat this string value as NULL |
| `--help`, `-h` | — | Show help |
| `--version`, `-v` | — | Show version |

## Features

- RFC 4180 compliant parser — handles quoted fields, embedded commas, newlines
- Type coercion — numeric strings auto-cast for comparison operators
- ANSI-colored table output (auto-disabled when piping)
- Pure Node.js ES modules — zero npm dependencies
- Node 18+ required

## Examples

```bash
# Pipe from stdin
echo "SELECT * FROM data.csv" | cq

# TSV output for spreadsheet import
cq "SELECT * FROM report.csv" --format tsv --output report.tsv

# Treat 'N/A' as NULL
cq "SELECT * FROM data.csv WHERE score IS NOT NULL" --null "N/A"

# No headers — columns are col1, col2, col3...
cq "SELECT col1, col2 FROM raw.csv" --no-header
```

---

Built with Node.js · Zero dependencies · MIT License
