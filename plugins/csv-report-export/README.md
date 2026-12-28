# CSV report export

Saves the visible traces of a pane as a CSV file, for a spreadsheet or a script.

**[Download csv-report-export.plugin.js](csv-report-export.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

In the Export dialog, choose **Summary CSV report (.csv)**. The file can contain:

- **A summary:** for each trace, the number of points, the X and Y range and the mean. You can add a note of your own.
- **The samples:** one row for each point, with the trace name, X, Y and unit.

You can turn either part off, separate columns with a comma, semicolon or tab, and choose how many digits Y values keep. X values always keep full precision.

Numbers always use a decimal point. A name that starts like a spreadsheet formula (`=`, `+`, `-`, `@`) gets a `'` in front, so the spreadsheet does not run it.

## Settings

**App settings → Plugins → ⋯ → Settings…** keeps the delimiter your spreadsheet expects.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: sample data.

License: MIT
