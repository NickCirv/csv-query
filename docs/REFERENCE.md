# csv-query — implementation reference

Source revision: `89ef0f5dd7de945ccfc58f6788fde03c1a926749`. This reference records source declarations; it is not a transcript of a successful run.

## Entrypoint and runtime

[package.json](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/package.json) declares `index.js`. Node.js `>=20` and npm.

Executable mapping: `csv-query` → `./index.js`, `cq` → `./index.js`.

## Supported workflow

SELECT/WHERE; grouping and aggregates; ordering/limits; joins; table, CSV, TSV and JSON output.

The parser implements its own SQL subset and type coercion, not a database engine. Large inputs are processed in memory; quoted fields and joins need representative fixtures.

## Command reference

The commands below use the installed executable name. From the pinned checkout, replace it with the `node` entrypoint shown above. Options and command branches were cross-checked against captured source; examples are not execution transcripts.

| Flag | Description |
|------|-------------|
| `--format <table\|csv\|json\|tsv>` | Output format (default: `table`) |
| `--output <file>` | Save results to file |
| `--delimiter <char>` | Input CSV delimiter (default: `,`) |
| `--no-header` | Treat first row as data, not headers (columns become `col1`, `col2`, …) |
| `--null <value>` | Treat this string value as NULL |
| `--help`, `-h` | Show help |
| `--version`, `-v` | Show version |

## Package scripts

| Script | Exact command |
| --- | --- |
| `test` | `node --test` |

## Implementation sources

[index.js](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/index.js).

## Verification boundary

No repository code, tests, network operation, hook installer or migration was executed for this review. Source inspection supports the documented interface; runtime correctness and external-service compatibility remain unverified.
