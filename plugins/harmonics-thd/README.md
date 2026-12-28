# Harmonics and THD

Measures the harmonics of the strongest signal in a spectrum, and its total harmonic distortion (THD).

**[Download harmonics-thd.plugin.js](harmonics-thd.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

1. Open or measure a spectrum in dB units, such as dBm or dBV.
2. Choose **+ Add analysis → Harmonics and THD**.
3. Set **Highest harmonic**, from 2 to 20 (5 by default).

You get THD in percent and dBc, and a table with the frequency and level of each harmonic. The harmonics are also marked on the chart.

## Good to know

- The strongest point is taken as the fundamental.
- Harmonics outside the measured range are not counted, and the result says how many.
- A harmonic hidden in the noise reads as the noise level, so the real THD may be lower than shown.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: generated spectra.

License: MIT
