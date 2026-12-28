# MAT import

Opens MATLAB `.mat` files, so you can look at results from your scripts and simulations.

**[Download mat-import.plugin.js](mat-import.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

Open or drop a `.mat` file in Mergen Scope. Name your variables like this:

| You want | Variables in the file |
|---|---|
| S-parameters | `f` (Hz) and `S`, sized ports × ports × points. `z0` if not 50 ohms. |
| Signals against time | `t` (seconds) or `fs` (sample rate), and one vector for each signal |
| Curves against frequency | `f` (Hz) and one vector for each curve |

For example:

```matlab
save('filter.mat', 'f', 'S', '-v7')
```

Files from [MATLAB export](../matlab-export/) also open.

## Good to know

- Save with `-v7` or `-v6`. `-v7.3` and `-v4` files are not read.
- Without `t`, `f` or `fs`, the x axis is the sample number, and the file info warns about it.
- A complex vector is shown as its magnitude in dB.
- Vectors of another length, or with `NaN` or `Inf`, are left out, and the file info names them.
- Up to 64 traces, or a network up to 16 ports.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: files saved by MATLAB R2024a.

License: MIT
