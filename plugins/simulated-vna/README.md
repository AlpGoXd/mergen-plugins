# Simulated VNA

A vector network analyzer (VNA) that measures a made-up filter, so you can try Mergen Scope without an instrument.

**The data is synthetic, not a real measurement.**

**[Download simulated-vna.plugin.js](simulated-vna.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

Choose **Connect → Simulated VNA**, then press **Read**.

The filter is a two-port band-pass centred near 1 GHz. You can set the frequency range, points, sweep time and noise floor, and measure S11 and S21 or all four S-parameters. With **Drift** on, the filter moves a little with a simulated temperature.

Try the [Filter bandwidth](../filter-bandwidth/) analysis on it.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: synthetic data; no instrument involved.

License: MIT
