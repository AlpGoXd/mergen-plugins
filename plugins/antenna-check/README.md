# Antenna check

A simple screen for checking an antenna. It shows SWR, a Smith chart and S11, and reads out the best match and the SWR at your frequency.

**[Download antenna-check.plugin.js](antenna-check.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

1. Choose **Presets & modes → Enter Antenna (simple)**.
2. Open a file that contains S11, such as a `.s1p`, or connect a VNA.
3. Set **Planned frequency** (1.42 GHz by default).

**Full workspace** brings your own layout back. To lay out your normal workspace the same way, choose **Apply Antenna check** instead.

## Good to know

- The SWR chart shows 1 to 10.
- If your frequency is outside the measured range, the value shown is from the nearest end and says **Outside the data**.
- If several traces contain S11, the newest is used and you can choose another.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: sample data.

License: MIT
