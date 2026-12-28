# VNA bridge

Measures S-parameters with a vector network analyzer (VNA), through a small bridge program that you run on your computer. The bridge talks to the instrument; the plugin talks to the bridge.

**You have to supply the bridge program.** None is included here. The messages it must answer are below.

**[Download vna-bridge.plugin.js](vna-bridge.plugin.js)** (on the next page, click **Download raw file**), then [install it](../../README.md#install).

## Use it

1. Start your bridge program. The plugin looks for it at `ws://127.0.0.1:8765`.
2. In Mergen Scope, choose **Connect → Bench VNA**.
3. Set **Start**, **Stop**, **Points** (2 to 20,001) and **Measure** (`S11` or `S11 + S21`), then press **Read**.

Frequencies go up to 6 GHz and sweeps up to 20,001 points, unless the bridge says what its instrument can do.

## What the bridge must answer

Each WebSocket text message is one JSON object. Answer each request once, in order, with the same `id`: `{ "id": 1, "result": … }`, or `{ "id": 1, "error": "short reason" }`. Send nothing else.

| Request | `result` |
|---|---|
| `{ id, op: "identify" }` | `{ model, firmware?, serialNumber?, maxHz?, maxPoints? }` |
| `{ id, op: "read", startHz, stopHz, points, measure }` | `{ z0, freqHz, s: { S11: { re, im }, S21: { re, im } } }` |
| `{ id, op: "close" }` | `null` |

- `freqHz`, `re` and `im` are arrays with exactly `points` numbers. Frequencies are in Hz and must increase.
- `z0` is in ohms.
- `maxHz` and `maxPoints` are optional. With them, the panel shows the instrument's own limits.
- Send `S21` only when `measure` is `"S11 + S21"`.
- `identify` and `read` must answer within 25 seconds, `close` within half a second.

## Details

- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0
- Tested on: no real VNA yet.

License: MIT
