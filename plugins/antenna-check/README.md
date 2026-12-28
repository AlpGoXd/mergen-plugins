# Antenna check

A simple screen for checking an antenna. It shows SWR and a Smith chart, reads out the best match and the SWR at your frequency, and finds the band where the SWR stays at or below your limit.

**[Download antenna-check.plugin.js](antenna-check.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

1. Choose **Presets & modes → Enter Antenna (simple)**.
2. Open a file that contains S11, such as a `.s1p`, or connect a VNA.
3. Set **Planned frequency** (1.42 GHz by default).

**Full workspace** brings your own layout back. The simple mode uses an SWR limit of 2.

To lay out your normal workspace the same way, choose **Apply Antenna check** instead. The Analysis panel then shows the bandwidth in Hz and percent, both band edges and the best SWR, and lets you change **SWR limit** and **Reflection port**.

The bandwidth also works by itself: **+ Add analysis → Antenna SWR bandwidth**, for S11 or S22.

## Settings

**App settings → Plugins → ⋯ → Settings…** keeps your planned frequency and SWR limit, so you set them once.

## Good to know

- The SWR chart shows 1 to 5.
- Band edges between two measured points are interpolated, and labelled so.
- If the band reaches the end of the sweep, the real bandwidth is unknown and the result says so. Measure a wider sweep.
- Only the band around the best match is reported, even if the antenna has others.
- If your frequency is outside the measured range, the value shown is from the nearest end and says **Outside the data**.
- If several traces contain S11, the newest is used and you can choose another.

## Details

- Version: 1.1.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: sample data.

License: MIT
