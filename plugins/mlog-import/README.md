# MLOG import

Opens `.mlog` files: a simple text format that your own logger or script can write.

**[Download mlog-import.plugin.js](mlog-import.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

Open or drop a `.mlog` file in Mergen Scope. Try it with this [sample file](https://github.com/AlpGoXd/mergen-scope/blob/main/examples/plugins/sample-logger.mlog).

## The format

```text
# MERGEN-LOG v1
# title: 1 kHz Quadrature Capture
# domain: time
# unit: V
# columns: time_s, ch1, ch2
0.00000, 0.000, 1.000
0.00025, 1.000, 0.000
0.00050, 0.000, -1.000
```

- The first line must be exactly `# MERGEN-LOG v1`.
- `domain` is `time` (X in seconds) or `frequency` (X in Hz).
- `columns` names X first, then 1 to 16 channels.
- X must increase from row to row, and no value may be missing.
- `title` and `unit` are optional.
- A file can hold up to 1,000,000 points over all channels.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: the sample file.

License: MIT
