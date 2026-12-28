# Mergen Scope plugins

Approved plugins for [Mergen Scope](https://github.com/AlpGoXd/mergen-scope). The app never connects to this page: you download a file here and open it in the app.

## Install

1. Click a plugin's name in the table.
2. On the file page, click **Download raw file** (the arrow button above the code).
3. In Mergen Scope, choose **Plugins → Install from file…**, or drop the file on the app.

## Plugins

<!-- plugins -->
| Plugin | What it does | Connects to | Version | Author | License |
|---|---|---|---|---|---|
| [Bench VNA Bridge](plugins/bridge-vna/bridge-vna.plugin.js) | Measure S-parameters with a VNA through a local WebSocket bridge. | Local port 8765 | 1.0.0 | Mergen Scope | Apache-2.0 |
| [Example Antenna SWR Bandwidth](plugins/example-antenna-swr-bandwidth/example-antenna-swr-bandwidth.plugin.js) | Finds the frequency band where antenna SWR stays at or below a chosen limit. | None | 1.0.0 | Mergen Scope | Apache-2.0 |
| [Example CSV Report Exporter](plugins/example-csv-report-exporter/example-csv-report-exporter.plugin.js) | Exports a trace summary and sample table as a configurable CSV report. | None | 1.0.0 | Mergen Scope | Apache-2.0 |
| [ESP32 voltage](plugins/example-esp32-voltage/example-esp32-voltage.plugin.js) | Voltage on an ESP32 pin over USB serial. Needs the example program on the board. | USB serial | 1.0.0 | Mergen Scope | Apache-2.0 |
| [Example Bench Logger Parser](plugins/example-text-log-parser/example-text-log-parser.plugin.js) | Reads comma-separated .mlog text captures with header metadata. | None | 1.0.0 | Mergen Scope | Apache-2.0 |
| [Filter bandwidth](plugins/filter-bandwidth/filter-bandwidth.plugin.js) | Insertion loss, bandwidth, centre frequency and Q of a filter. | None | 1.0.0 | Mergen Scope | Apache-2.0 |
| [Harmonics and THD](plugins/harmonics-thd/harmonics-thd.plugin.js) | Harmonic levels and total harmonic distortion of a spectrum. | None | 1.0.0 | Mergen Scope | Apache-2.0 |
| [MATLAB export](plugins/matlab-exporter/matlab-exporter.plugin.js) | Saves a pane as a MATLAB or Octave script. | None | 1.0.0 | Mergen Scope | Apache-2.0 |
| [Simulated Oscilloscope](plugins/simulated-oscilloscope/simulated-oscilloscope.plugin.js) | Synthetic waveforms on 1 to 64 channels for demos and testing. | None | 1.0.0 | Mergen Scope | Apache-2.0 |
| [Simulated Spectrum Analyzer](plugins/simulated-spectrum-analyzer/simulated-spectrum-analyzer.plugin.js) | Synthetic carrier, harmonics and noise for demos and testing. | None | 1.0.0 | Mergen Scope | Apache-2.0 |
| [Simulated VNA](plugins/simulated-vna/simulated-vna.plugin.js) | Synthetic two-port filter for demos and testing. | None | 1.0.0 | Mergen Scope | Apache-2.0 |
| [VCD logic capture](plugins/vcd-logic-parser/vcd-logic-parser.plugin.js) | Opens .vcd files from logic analyzers and HDL simulators. | None | 1.0.0 | Mergen Scope | Apache-2.0 |
<!-- /plugins -->

## What "approved" means

The maintainer, or the maintainer's AI agents, read the code before adding it. It is not a guarantee that the plugin is free of mistakes or that it works with your instrument. Each plugin's README says what hardware it was tried on.

## Send your own

See [CONTRIBUTING.md](CONTRIBUTING.md).
