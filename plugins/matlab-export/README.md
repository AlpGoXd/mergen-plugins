# MATLAB export

Saves the visible traces of a pane as a `.m` script for MATLAB or GNU Octave.

**[Download matlab-export.plugin.js](matlab-export.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

In the Export dialog, choose **MATLAB script (.m)**, then run the saved script.

It creates a struct array called `traces`, with the fields `name`, `unit`, `domain`, `x` and `y`. With **Add plot commands** on, it also draws the traces.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: sample data. The script has not been run in MATLAB yet.

License: MIT
