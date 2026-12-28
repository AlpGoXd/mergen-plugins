<p align="center"><img src="assets/icon.svg" width="72" alt=""></p>
<h1 align="center">Mergen Scope plugins</h1>
<p align="center">Add instruments, file formats, analyses and export formats to <a href="https://mergenscope.com">Mergen Scope</a>.</p>
<p align="center"><a href="#install">Install</a> · <a href="#plugins">Plugins</a> · <a href="CONTRIBUTING.md">Send your own</a></p>

## Install

1. Click a plugin's name below.
2. Click **Download raw file** (the arrow button above the code).
3. In Mergen Scope, choose **Plugins → Install from file…**, or drop the file on the app.

The app never connects to this page. Plugins run in a sandbox and work offline.

## Plugins

<!-- plugins -->
### Instruments

| Plugin | What it does | Connects to | Version | Author | License |
|---|---|---|---|---|---|
| [Bench VNA Bridge](plugins/bridge-vna/bridge-vna.plugin.js) | Measure S-parameters with a VNA through a local WebSocket bridge. | Local port 8765 | 1.0.0 | Alp Gokalp | MIT |
| [ESP32 voltage](plugins/example-esp32-voltage/example-esp32-voltage.plugin.js) | Voltage on an ESP32 pin over USB serial. Needs the example program on the board. | USB serial | 1.0.0 | Alp Gokalp | MIT |
| [Simulated Oscilloscope](plugins/simulated-oscilloscope/simulated-oscilloscope.plugin.js) | Synthetic waveforms on 1 to 64 channels for demos and testing. | None | 1.0.0 | Alp Gokalp | MIT |
| [Simulated Spectrum Analyzer](plugins/simulated-spectrum-analyzer/simulated-spectrum-analyzer.plugin.js) | Synthetic carrier, harmonics and noise for demos and testing. | None | 1.0.0 | Alp Gokalp | MIT |
| [Simulated VNA](plugins/simulated-vna/simulated-vna.plugin.js) | Synthetic two-port filter for demos and testing. | None | 1.0.0 | Alp Gokalp | MIT |

### File formats

| Plugin | What it does | Connects to | Version | Author | License |
|---|---|---|---|---|---|
| [Example Bench Logger Parser](plugins/example-text-log-parser/example-text-log-parser.plugin.js) | Reads comma-separated .mlog text captures with header metadata. | None | 1.0.0 | Alp Gokalp | MIT |
| [VCD logic capture](plugins/vcd-logic-parser/vcd-logic-parser.plugin.js) | Opens .vcd files from logic analyzers and HDL simulators. | None | 1.0.0 | Alp Gokalp | MIT |

### Analyses

| Plugin | What it does | Connects to | Version | Author | License |
|---|---|---|---|---|---|
| [Example Antenna SWR Bandwidth](plugins/example-antenna-swr-bandwidth/example-antenna-swr-bandwidth.plugin.js) | Finds the frequency band where antenna SWR stays at or below a chosen limit. | None | 1.0.0 | Alp Gokalp | MIT |
| [Filter bandwidth](plugins/filter-bandwidth/filter-bandwidth.plugin.js) | Insertion loss, bandwidth, centre frequency and Q of a filter. | None | 1.0.0 | Alp Gokalp | MIT |
| [Harmonics and THD](plugins/harmonics-thd/harmonics-thd.plugin.js) | Harmonic levels and total harmonic distortion of a spectrum. | None | 1.0.0 | Alp Gokalp | MIT |

### Export formats

| Plugin | What it does | Connects to | Version | Author | License |
|---|---|---|---|---|---|
| [Example CSV Report Exporter](plugins/example-csv-report-exporter/example-csv-report-exporter.plugin.js) | Exports a trace summary and sample table as a configurable CSV report. | None | 1.0.0 | Alp Gokalp | MIT |
| [MATLAB export](plugins/matlab-exporter/matlab-exporter.plugin.js) | Saves a pane as a MATLAB or Octave script. | None | 1.0.0 | Alp Gokalp | MIT |
<!-- /plugins -->

## What "approved" means

The maintainer, or the maintainer's AI agents, read the code before adding it. It is not a guarantee that the plugin is free of mistakes or that it works with your instrument. Each plugin's README says what hardware it was tried on.

## Send your own

Describe what you need to an AI assistant, give it the [plugin reference](https://github.com/AlpGoXd/mergen-scope/blob/main/docs/guide/plugin-reference-for-ai.md), then follow [CONTRIBUTING.md](CONTRIBUTING.md).
