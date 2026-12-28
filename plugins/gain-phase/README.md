# Gain and phase

Compares two waveforms, such as the input and output of an amplifier or a filter: gain, phase and delay at one frequency.

**[Download gain-phase.plugin.js](gain-phase.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

1. Open or measure two waveforms, for example two channels of a scope.
2. Choose **+ Add analysis → Gain and phase**.
3. Set **Source trace** to the input and **Output waveform** to the output.

Leave **Frequency** at 0 to find it from the input, or enter it. **Range** can be the whole record, the shown part of the chart, or between two markers.

You get gain in dB, phase, delay, the frequency and both amplitudes. **Add traces** adds the two fitted sines, so you can see how well they match.

## Good to know

- A sine is fitted to each waveform at the same frequency. For a square wave the result describes its fundamental, and the check says **Unknown**.
- Positive phase means the output is ahead of the input.
- Delay is only known within one period.
- Both waveforms must share the same time axis, such as channels of one capture.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: generated sines and the simulated oscilloscope.

License: MIT
