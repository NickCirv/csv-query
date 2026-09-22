![Nicholas Ashkar — csv-query](assets/nicholas-ashkar/banner.png)

# csv-query

Runs a small SQL-like query language over local CSV data.







<a id="usage"></a>

<a id="filter-and-sort"></a>

<a id="aggregate-by-group"></a>

<a id="join-two-csv-files"></a>

<a id="output-as-json"></a>

<a id="save-results-to-a-file"></a>

## What it does

- SELECT/WHERE.
- Grouping and aggregates.
- Ordering/limits.
- Joins.
- Table, CSV, TSV and JSON output.




<a id="install"></a>

<a id="run-without-installing"></a>

<a id="install-globally-for-the-short-alias"></a>

## Quickstart

Prerequisites: Node.js `>=20` and npm. The checkout below pins the source used for this documentation.

```sh
git clone https://github.com/NickCirv/csv-query.git
cd csv-query
git checkout 89ef0f5dd7de945ccfc58f6788fde03c1a926749
```

In the cloned directory:

Save this small fixture as `people.csv`:

```csv
name,age
Ada,36
Sam,20
```

```sh
node index.js "SELECT name, age FROM people.csv WHERE age > 25"
```

**Expected behavior (illustrative, not captured):** With the two-row fixture above, selects the matching person's name and age.

Examples are source-inspected, **not runtime-tested**. See the research record for verification gaps.

## Boundaries and data

The parser implements its own SQL subset and type coercion, not a database engine. Large inputs are processed in memory; quoted fields and joins need representative fixtures.

## Development

The manifest defines `npm test` as:

```sh
node --test
```

The captured suite is a smoke check, not end-to-end behavior coverage. Examples include “entry is valid JavaScript”. Tests were not run for this documentation revision.

See [implementation and command reference](docs/REFERENCE.md) for the package scripts and inspected interfaces, and [research record](docs/RESEARCH.md) for the pinned source, document decisions and unresolved checks.

## License and contact

See [LICENSE](LICENSE) for the original terms and attribution. Legal text is unchanged.

[Nicholas Ashkar](https://nicholashkar.com/) · [Discuss a project](https://nicholashkar.com/#oxblood-contact)
