<div align="center">

# csv-query

**Run SQL queries against CSV files — no database, no install, zero dependencies.**

[![License: MIT](https://img.shields.io/badge/license-MIT-0B0A09?style=flat-square)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-0B0A09?style=flat-square&logo=node.js)](https://nodejs.org)

</div>

## Install

```bash
# Run without installing
npx github:NickCirv/csv-query "SELECT * FROM data.csv"

# Install globally for the short alias
npm install -g github:NickCirv/csv-query
cq "SELECT * FROM data.csv"
```

## Usage

```bash
# Filter and sort
cq "SELECT name, age FROM data.csv WHERE age > 25 ORDER BY age DESC LIMIT 10"

# Aggregate by group
cq "SELECT country, COUNT(*) as count FROM data.csv GROUP BY country ORDER BY count DESC"

# Join two CSV files
cq "SELECT * FROM orders.csv JOIN customers.csv ON orders.customer_id = customers.id"

# Output as JSON
cq "SELECT * FROM data.csv" --format json

# Save results to a file
cq "SELECT * FROM data.csv WHERE active = 'true'" --output active.csv
```

| Flag | Description |
|------|-------------|
| `--format <table\|csv\|json\|tsv>` | Output format (default: `table`) |
| `--output <file>` | Save results to file |
| `--delimiter <char>` | Input CSV delimiter (default: `,`) |
| `--no-header` | Treat first row as data, not headers (columns become `col1`, `col2`, …) |
| `--null <value>` | Treat this string value as NULL |
| `--help`, `-h` | Show help |
| `--version`, `-v` | Show version |

## What it does

`csv-query` is a self-contained SQL engine written in pure Node.js. It parses RFC 4180 CSV files, handles quoted fields and embedded commas, auto-coerces numeric strings for comparison operators, and renders ANSI-colored tables (automatically disabled when piping). Supports SELECT, WHERE, GROUP BY, ORDER BY, LIMIT/OFFSET, aggregates (COUNT/SUM/AVG/MIN/MAX), DISTINCT, LIKE, IS NULL, and INNER/LEFT JOIN across two CSV files.

---

<sub>Zero dependencies · Node ≥18 · MIT · by <a href="https://github.com/NickCirv">NickCirv</a></sub>
