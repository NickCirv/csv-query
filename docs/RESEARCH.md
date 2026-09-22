# csv-query — documentation research

Reviewed 21 September 2026. Public GitHub source only.

## Revision and scope

- Commit: [`89ef0f5dd7de945ccfc58f6788fde03c1a926749`](https://github.com/NickCirv/csv-query/commit/89ef0f5dd7de945ccfc58f6788fde03c1a926749).
- Tree: `ebb18f409677776b0c963ae89da92768940500d5`; truncated: `false`.
- Capture: 6 of 6 eligible text files; all eligible text files.
- Method: package and entrypoint inspection, implementation-interface review, targeted behavior/limitation inspection, and test-source review. This is not an exhaustive correctness or security audit.
- Commands run against repository code: **none**. External services, deployment and npm publication were not verified.

## Claim and evidence map

| Documentation claim | Pinned evidence | Assessment |
| --- | --- | --- |
| Runtime, executable and development commands | [package.json](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/package.json) | Source declaration inspected; runtime unverified |
| Runs a small SQL-like query language over local CSV data. | [index.js](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/index.js) | Implementation interfaces inspected; behavior not executed |
| SELECT/WHERE; grouping and aggregates; ordering/limits; joins; table, CSV, TSV and JSON output. | [index.js](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/index.js) | Source-backed scope, not a test result |
| The parser implements its own SQL subset and type coercion, not a database engine. Large inputs are processed in memory; quoted fields and joins need representative fixtures. | [index.js](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/index.js) | Material limits documented; service compatibility remains open |
| Existing checks | [test/smoke.test.js](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/test/smoke.test.js) | Test source read; no passing-run claim |

## Documentation inventory and disposition

| Existing document | Decision |
| --- | --- |
| [README.md](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/README.md) | Rewritten with source-specific purpose, direct checkout setup, limitations and verification status. Old section fragments retained where practical. |

Added `docs/REFERENCE.md` for the observed implementation and command surface, and this research record. Protected license and attribution files remain in their original locations without edits. No source or product UI was changed.

## Quality dimensions

| Dimension | Status | Evidence / next step |
| --- | --- | --- |
| Pinned provenance | Verified | Captured commit, tree and per-file hashes recorded below |
| Interface documentation | Partially verified | Source inspection only; run clean-checkout quickstart |
| Runtime behavior | Unverified | No repository execution in this review |
| Test results | Unverified | Existing tests were not run |
| Deployment / package availability | Unverified | No remote publish or live-service check |
| Visual / link checks | Unverified | Portfolio renderer and independent QA are separate from this authoring step |

## Unresolved issues

The parser implements its own SQL subset and type coercion, not a database engine. Large inputs are processed in memory; quoted fields and joins need representative fixtures.

## Captured source inventory

This lists captured provenance, not a claim that every line received a full audit. Binary/generated/excluded files are outside the eligible text capture.

| File | SHA-256 | Bytes |
| --- | --- | --- |
| [LICENSE](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/LICENSE) | `68729cab364d82364078b08d8580ccfa51dc69c81a7d64e8d8d47a1da6c9349d` | 1072 |
| [README.md](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/README.md) | `a31837d97a66a5311c3985d1a9efcd1cc6add7839dc3dbe05e72c9a37c95b97f` | 2048 |
| [package.json](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/package.json) | `50ce341c0a31b1ffbcac602cea9d3eacb1c1a064ce8ee6c8f5cfc7fabd8bbe1c` | 536 |
| [.github/workflows/ci.yml](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/.github/workflows/ci.yml) | `e818f4e6bd805f798665dbbf04964d02f12fc59dd7f18903ad63d26d374ae3f0` | 380 |
| [index.js](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/index.js) | `b12ae269d6a5d4ec82b61568df1ec7de49138f358c69f84916347f98b7248edc` | 23698 |
| [test/smoke.test.js](https://github.com/NickCirv/csv-query/blob/89ef0f5dd7de945ccfc58f6788fde03c1a926749/test/smoke.test.js) | `31178f9e769b3cc662acbdb5a9984a51a26132adb2f1a6ecf1b6d94cc9470c1f` | 338 |
