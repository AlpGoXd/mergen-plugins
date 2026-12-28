# MATLAB export

Saves the visible traces of a pane for MATLAB or GNU Octave.

**[Download matlab-export.plugin.js](matlab-export.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

In the Export dialog, choose one of:

- **MATLAB script (.m):** run it to get a struct array called `traces`, with the fields `name`, `unit`, `domain`, `x` and `y`. With **Add plot commands** on, it also draws them.
- **MATLAB data (.mat):** load it with `load`. It holds the same `traces`, and for S-parameter data also `networks`, with `name`, `f` (Hz), `S` (ports × ports × points) and `z0`. It is smaller and faster for long traces.

The file is named after the pane, with spaces and other signs turned into `_`, so MATLAB can run it: `Pane 1` becomes `Pane_1.m`.

## Good to know

- In `networks`, an S-parameter that was not measured is `NaN`.
- [MAT import](../mat-import/) opens the `.mat` file again.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: MATLAB R2024a, both formats. GNU Octave has not been tried.

License: MIT
