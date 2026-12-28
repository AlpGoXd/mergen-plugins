# Antenna SWR bandwidth

Finds the band around an antenna's best match where the SWR stays at or below your limit.

**[Download antenna-swr-bandwidth.plugin.js](antenna-swr-bandwidth.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

1. Open a measurement that contains S11 or S22, such as a Touchstone file.
2. Choose **+ Add analysis → Antenna SWR bandwidth**.
3. Set **SWR limit** (2 by default) and **Reflection port**.

You get the bandwidth in Hz and in percent, both band edges, and the best SWR with its frequency. The band is also marked on the chart when **Source trace** is the measured reflection parameter.

## Good to know

- Band edges between two measured points are interpolated, and labelled so.
- If the band reaches the end of the sweep, the real bandwidth is unknown and the result says so. Measure a wider sweep.
- Only the band around the best match is reported, even if the antenna has others.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: sample data.

License: MIT
