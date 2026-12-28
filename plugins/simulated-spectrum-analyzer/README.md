# Simulated spectrum analyzer

A spectrum analyzer that makes up its signal, so you can try Mergen Scope without an instrument.

**The data is synthetic, not a real measurement.**

**[Download simulated-spectrum-analyzer.plugin.js](simulated-spectrum-analyzer.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

Choose **Connect → Simulated spectrum analyzer**, then press **Read**.

The signal is a 75 MHz carrier with harmonics at 150 and 225 MHz, above a noise floor. You can set the frequency range, points, reference level, resolution bandwidth (RBW) and sweep time.

Try the [Harmonics and THD](../harmonics-thd/) analysis on it.

## Details

- Version: 1.0.1
- Minimum Mergen Scope version: 0.8.0
- Tested on: synthetic data; no instrument involved.

License: MIT
