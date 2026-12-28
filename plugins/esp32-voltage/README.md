# ESP32 voltage

Shows the voltage on an ESP32 pin as a waveform, over USB.

**[Download esp32-voltage.plugin.js](esp32-voltage.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## You need

- An ESP32 board with [voltage.ino](https://github.com/AlpGoXd/mergen-scope/blob/main/examples/esp32/voltage/voltage.ino) uploaded to it, for example with the Arduino IDE.
- A browser that can use USB serial ports, such as Chrome or Edge.

> **Warning:** the input is pin GPIO6 and takes 0 to 3.3 V only. A higher or negative voltage can damage the board.

## Use it

1. Plug in the board, then choose **Connect → ESP32 voltage**.
2. Set **Sample rate** (10 to 4,000 per second) and **Points** (10 to 20,000), then press **Read**.

The waveform is drawn while it is measured, and **Average** shows its mean voltage. One reading can take at most 500 seconds.

No signal to measure? Pin GPIO8 gives a 5 Hz square wave. Join it to GPIO6.

If the board does not answer, press its RST button and connect again.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: an ESP32-C5 DevKit.

License: MIT
