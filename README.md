<p align="center"><img src="assets/icon.svg" width="72" alt=""></p>
<h1 align="center">Mergen Scope plugins</h1>
<p align="center">Plugins made by the community, for <a href="https://mergenscope.com">Mergen Scope</a> ❤️‍🔥</p>
<p align="center"><a href="#install">Install</a> · <a href="#plugins">Plugins</a> · <a href="CONTRIBUTING.md">Send your own</a> · <a href="CHANGELOG.md">Changes for plugin writers</a></p>

Mergen Scope opens, plots and analyses measurements in your browser. Plugins add to it: live instruments, file formats, analyses and export formats.

## Install

1. Click a plugin below, then **Download**, then **Download raw file**.
2. In Mergen Scope, open **Plugins → Install from file…** and choose the file. You can also drop the file on the app.

Installed plugins work offline and run in a sandbox. The app never downloads or updates plugins by itself: to update one, download it again.

No instrument at hand? Start with a [simulated one](#simulated-instruments).

## Plugins

<!-- plugins -->
### Instruments

| Plugin | What it does | Version | Minimum Mergen Scope version | Author | License |
|---|---|---|---|---|---|
| [NanoVNA](plugins/nanovna/) | Measures S11 and S21 with a NanoVNA over USB. No bridge program needed. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [VNA bridge](plugins/vna-bridge/) | Measures S-parameters with a VNA, through a bridge program that you run on your computer. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |

### Simulated instruments

| Plugin | What it does | Version | Minimum Mergen Scope version | Author | License |
|---|---|---|---|---|---|
| [Simulated oscilloscope](plugins/simulated-oscilloscope/) | Synthetic waveforms on 1 to 64 channels for demos and testing. | 1.0.1 | 0.8.0 | Alp Gokalp | MIT |
| [Simulated spectrum analyzer](plugins/simulated-spectrum-analyzer/) | Synthetic carrier, harmonics and noise for demos and testing. | 1.0.1 | 0.8.0 | Alp Gokalp | MIT |
| [Simulated VNA](plugins/simulated-vna/) | Synthetic two-port filter for demos and testing. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |

### File import

| Plugin | What it does | Version | Minimum Mergen Scope version | Author | License |
|---|---|---|---|---|---|
| [MAT import](plugins/mat-import/) | Opens MATLAB .mat files&#58; S-parameters, or vectors against time or frequency. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [MLOG import](plugins/mlog-import/) | Opens .mlog files, a simple text format that your own logger can write. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [VCD import](plugins/vcd-import/) | Opens .vcd files from logic analyzers and HDL simulators. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |

### Analysis

| Plugin | What it does | Version | Minimum Mergen Scope version | Author | License |
|---|---|---|---|---|---|
| [Antenna SWR bandwidth](plugins/antenna-swr-bandwidth/) | Finds the band where the SWR of an antenna stays at or below your limit. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [Filter bandwidth](plugins/filter-bandwidth/) | Insertion loss, bandwidth, centre frequency and Q of a filter. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [Gain and phase](plugins/gain-phase/) | Gain, phase and delay between two waveforms, such as the input and output of a circuit. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [Harmonics and THD](plugins/harmonics-thd/) | Harmonic levels and total harmonic distortion of a spectrum. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |

### Export

| Plugin | What it does | Version | Minimum Mergen Scope version | Author | License |
|---|---|---|---|---|---|
| [CSV report export](plugins/csv-report-export/) | Saves a summary of the traces in a pane, and their samples, as a CSV file. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
| [MATLAB export](plugins/matlab-export/) | Saves the traces in a pane for MATLAB or GNU Octave, as a script or a .mat file. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |

### Simple screens

| Plugin | What it does | Version | Minimum Mergen Scope version | Author | License |
|---|---|---|---|---|---|
| [Antenna check](plugins/antenna-check/) | A simple screen for checking an antenna&#58; SWR, Smith chart and S11, with the best match and your frequency. | 1.0.0 | 0.8.0 | Alp Gokalp | MIT |
<!-- /plugins -->

## Is it safe?

Every plugin is reviewed and checked before it is listed. Its page says what it was tested on, so you know what to expect on your bench.

Found a problem? [Open an issue](../../issues).

## Send your own

You don't need to be a programmer. Give an AI assistant the [plugin reference](https://github.com/AlpGoXd/mergen-scope/blob/main/docs/guide/plugin-reference-for-ai.md), describe what you need, and try the result in the app. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to send it.
