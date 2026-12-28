<p align="center"><img src="assets/icon.svg" width="72" alt=""></p>
<h1 align="center">Mergen Scope plugins</h1>
<p align="center">Plugins made by the community, for <a href="https://mergenscope.com">Mergen Scope</a> ❤️‍🔥</p>
<p align="center"><a href="#install">Install</a> · <a href="#plugins">Plugins</a> · <a href="CONTRIBUTING.md">Send your own</a> · <a href="CHANGELOG.md">Changes for plugin writers</a></p>

## Install

1. Click a plugin's name below to open its page.
2. Click **Download**, then **Download raw file**.
3. In Mergen Scope, choose **Plugins → Install from file…**, or drop the file on the app.

The app never connects to this page. Plugins run in a sandbox and work offline.

## Plugins

<!-- plugins -->
| Plugin | What it does | Version | Minimum Mergen Scope version | Author | License |
|---|---|---|---|---|---|
| [Bench VNA Bridge](plugins/bridge-vna/) | Measure S-parameters with a VNA through a local WebSocket bridge. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [Example Antenna SWR Bandwidth](plugins/example-antenna-swr-bandwidth/) | Finds the frequency band where antenna SWR stays at or below a chosen limit. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [Example CSV Report Exporter](plugins/example-csv-report-exporter/) | Exports a trace summary and sample table as a configurable CSV report. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [ESP32 voltage](plugins/example-esp32-voltage/) | Voltage on an ESP32 pin over USB serial. Needs the example program on the board. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [Example Bench Logger Parser](plugins/example-text-log-parser/) | Reads comma-separated .mlog text captures with header metadata. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [Filter bandwidth](plugins/filter-bandwidth/) | Insertion loss, bandwidth, centre frequency and Q of a filter. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [Harmonics and THD](plugins/harmonics-thd/) | Harmonic levels and total harmonic distortion of a spectrum. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [MATLAB export](plugins/matlab-exporter/) | Saves a pane as a MATLAB or Octave script. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [Simulated Oscilloscope](plugins/simulated-oscilloscope/) | Synthetic waveforms on 1 to 64 channels for demos and testing. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [Simulated Spectrum Analyzer](plugins/simulated-spectrum-analyzer/) | Synthetic carrier, harmonics and noise for demos and testing. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [Simulated VNA](plugins/simulated-vna/) | Synthetic two-port filter for demos and testing. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [VCD logic capture](plugins/vcd-logic-parser/) | Opens .vcd files from logic analyzers and HDL simulators. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
<!-- /plugins -->

## Checked before listing

Every plugin here is checked before it is added, and runs in a sandbox inside Mergen Scope. Its page says what it was tested with, so you know what to expect on your bench. Found a problem? [Tell us](../../issues).

## Send your own

Describe what you need to an AI assistant, give it the [plugin reference](https://github.com/AlpGoXd/mergen-scope/blob/main/docs/guide/plugin-reference-for-ai.md), then follow [CONTRIBUTING.md](CONTRIBUTING.md).
