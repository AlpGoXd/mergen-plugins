# NanoVNA

Measures S11 and S21 with a NanoVNA over its USB cable. No bridge program is needed.

**[Download nanovna.plugin.js](nanovna.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

**This version has not been tried on a real NanoVNA yet.** The way it reads the NanoVNA's own sweep comes from a reader that worked on a real NanoVNA-H (see [Thanks](#thanks)). S21 and sweeps set in Mergen Scope have only been tried on a simulated one. Compare a result with the NanoVNA's own screen before you rely on it.

## Use it

1. Set the frequency range on the NanoVNA and calibrate it there.
2. Plug in the USB cable and choose **Connect → NanoVNA**, then pick its port.
3. Press **Read**. You get the S11 sweep that the NanoVNA shows.

For S21 as well, set **Measure** to **S11 + S21**. To choose the range in Mergen Scope instead, set **Set the sweep** to **Here**, then **Start**, **Stop** and **Points**.

## Good to know

- It needs a browser that can open serial ports, such as Chrome or Edge on a computer.
- For the NanoVNA and NanoVNA-H. Sweeps set in Mergen Scope need firmware with the `scan` command. The NanoVNA V2 (SAA2) speaks another protocol and does not work.
- Sweeps set in Mergen Scope go from 50 kHz to 2.7 GHz. What your model can really measure may be less.
- More than 101 points are measured in parts and drawn as they arrive.
- The NanoVNA's own calibration is applied. The plugin does not calibrate.
- Close other programs that use the port, such as NanoVNA-Saver.

## Details

- Version: 1.1.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: a simulated NanoVNA. The original reader was tested on a NanoVNA-H with firmware 1.2.50.

## Thanks

To Dale ([@daleeslinger2-hub](https://github.com/daleeslinger2-hub)), who wrote and tested the original NanoVNA reader in [mergen-scope #21](https://github.com/AlpGoXd/mergen-scope/pull/21).

License: Apache-2.0
