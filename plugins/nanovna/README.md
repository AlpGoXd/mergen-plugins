# NanoVNA

Measures S11 and S21 with a NanoVNA over its USB cable. No bridge program is needed.

**[Download nanovna.plugin.js](nanovna.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

**Not tried on a real NanoVNA yet.** It is written from the firmware source and tested with a simulated one. Compare a result with the NanoVNA's own screen before you rely on it.

## Use it

1. Calibrate on the NanoVNA itself, over the range you want to measure.
2. Plug in the USB cable and choose **Connect → NanoVNA**, then pick its port.
3. Set **Start**, **Stop**, **Points** and **Measure**, then press **Read**.

## Good to know

- It needs a browser that can open serial ports, such as Chrome or Edge on a computer.
- For the NanoVNA and NanoVNA-H with firmware that has the `scan` command. The NanoVNA V2 (SAA2) speaks another protocol and does not work.
- Frequencies go from 50 kHz to 2.7 GHz. What your model can really measure may be less.
- More than 101 points are measured in parts and drawn as they arrive.
- The NanoVNA's own calibration is applied. The plugin does not calibrate.
- Close other programs that use the port, such as NanoVNA-Saver.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: a simulated NanoVNA, no real hardware.

License: MIT
