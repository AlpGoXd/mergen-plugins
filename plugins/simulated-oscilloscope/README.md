# Simulated oscilloscope

An oscilloscope that makes up its signal, so you can try Mergen Scope without an instrument.

**The data is synthetic, not a real measurement.**

**[Download simulated-oscilloscope.plugin.js](simulated-oscilloscope.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

Choose **Connect → Simulated oscilloscope**, then press **Read**.

The signal is a 1 kHz sine or square wave, or a pseudo-random bit pattern (PRBS). You can set:

- 1 to 64 channels, the sample rate and the record length
- the trigger mode, position, level and edge. In **Normal** mode, a level outside the signal gives **No trigger** and keeps the last capture
- the amplitude and the noise

All channels together share 1,000,000 points, so more channels allow a shorter record.

## Details

- Version: 1.0.1
- Minimum Mergen Scope version: 0.8.0
- Tested on: synthetic data; no instrument involved.

License: MIT
