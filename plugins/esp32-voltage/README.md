# ESP32 voltage

Draws the voltage on a pin of an ESP32-C5 over its USB cable, as a waveform against time.

**[Download esp32-voltage.plugin.js](esp32-voltage.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

1. Upload [voltage.ino](../../extras/esp32-voltage/voltage/voltage.ino) to the board with the Arduino IDE.
2. Connect the signal to **GPIO6**. It takes 0 to 3.3 V only. GPIO8 gives a 5 Hz square wave to try it with.
3. Choose **Connect → ESP32 voltage** and pick the port.
4. Set **Sample rate** and **Points**, then press **Read**.

## Settings

**App settings → Plugins → ⋯ → Settings…** sets the **Baud rate** (default `115200`, applied on the next connect). It must match `BAUD_RATE` at the top of [voltage.ino](../../extras/esp32-voltage/voltage/voltage.ino). The board's socket marked USB ignores it; the one marked UART does not.

## Good to know

- **⋯ → Log** on the device shows what was sent to the board, what it answered, and any errors — useful if the board does not answer or the baud rate does not match.
- It needs a browser that can open serial ports, such as Chrome or Edge on a computer.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: an ESP32-C5 DevKit, before the baud rate setting and the serial log were added.

License: MIT
