# Filter bandwidth

Finds the insertion loss, bandwidth, centre frequency and Q of a filter.

**[Download filter-bandwidth.plugin.js](filter-bandwidth.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

1. Open a measurement that contains S21, such as a Touchstone file.
2. Choose **+ Add analysis → Filter bandwidth**.
3. Set **Drop below peak**: 3 dB gives the usual 3 dB bandwidth.

It uses the transmission parameter of **Source trace**, such as S12, and S21 otherwise. Set **Source trace** to that parameter to see the marks and the band on the chart.

**Presets & modes → Apply Filter check** shows S21 with the band marked, S11 below it, and the bandwidth numbers in the Analysis panel.

## Settings

**App settings → Plugins → ⋯ → Settings…** keeps your usual drop below peak.

## Good to know

- Insertion loss is measured at the highest point of the response.
- Band edges between two measured points are interpolated.
- If the response does not drop far enough on both sides, the bandwidth is unknown and the result says so. Measure a wider sweep.

## Details

- Version: 1.1.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: generated responses.

License: MIT
