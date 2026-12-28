# VCD import

Opens Value Change Dump (`.vcd`) files, which many logic analyzers and HDL simulators can save.

**[Download vcd-import.plugin.js](vcd-import.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

Open or drop a `.vcd` file in Mergen Scope. Each signal becomes a trace against time.

## Good to know

- A bus (a signal of several bits) is drawn as one number. Buses wider than 53 bits lose their lowest digits.
- Text values are skipped.
- Unknown values (`x` and `z`) are drawn as 0. The file info says how many there were.
- Only the first 64 signals and about 1,000,000 points are read. The file info says if anything was left out.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: small generated files, not yet a real capture.

License: MIT
