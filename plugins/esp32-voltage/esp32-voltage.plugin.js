// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
/// <reference path="../../plugin-sdk/mergen-plugin.d.ts" />
// @ts-check
/*
 * Draws the voltage on pin GPIO6 of an ESP32-C5 over USB serial. Shows `transport: { kind: 'serial' }`,
 * lines and binary blocks, points drawn while they come in, and stopping a reading.
 * The board must be running the ESP32 voltage serial protocol.
 */
(() => {
  'use strict';

  const GREETING = /^MERGEN-VOLTAGE (\d+\.\d+)$/;
  /** Control bytes or UTF-8 replacement characters point to a baud rate mismatch. @param {string} text */
  const isGarbled = (text) => /[\uFFFD\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text);
  /** Make a serial line safe and short for the Log or an error message. @param {string} text @param {number} [limit] */
  const formatLine = (text, limit = 160) => {
    const clean = text.replace(/[\x00-\x1f\x7f]/g, (c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
    return clean.length > limit ? `${clean.slice(0, limit)}…` : clean;
  };
  /** @param {unknown} error */
  const errorText = (error) => (error instanceof Error ? error.message : String(error));

  definePlugin({
    id: 'esp32-voltage',
    name: 'ESP32 voltage',
    version: '1.0.0',
    apiVersion: 1,
    minAppVersion: '0.8.0',
    author: 'Alp Gokalp',
    description: 'Voltage on an ESP32 pin over USB serial. Needs the example program on the board.',
    settings: {
      baudRate: { kind: 'choice', title: 'Baud rate', help: 'Must match the speed in the sketch. The socket marked USB ignores it.', options: ['9600', '57600', '115200', '230400', '460800', '921600'], defaultValue: '115200' },
    },
    contributes: {
      devices: [{
        id: 'voltage',
        name: 'ESP32 voltage',
        note: 'USB, pin GPIO6, 0 to 3.3 V',
        transport: {
          kind: 'serial',
          baudRate: 115200,
          // The USB socket of the chip itself, then the usual USB-to-UART chips on ESP32 boards.
          match: [
            { usbVendorId: 0x303a },
            { usbVendorId: 0x10c4, usbProductId: 0xea60 },
            { usbVendorId: 0x1a86 },
            { usbVendorId: 0x0403 },
          ],
        },
        panel: {
          rate: { kind: 'frequency', title: 'Sample rate', help: 'Measurements per second.', defaultValue: 1000, min: 10, max: 4000 },
          points: { kind: 'number', title: 'Points', help: 'Measurements in one reading.', defaultValue: 1000, min: 10, max: 20000, integer: true },
          average: { kind: 'readout', title: 'Average', unit: 'V', help: 'Mean voltage of the last reading.' },
        },
        readTimeoutMs: 600000,
        /** @param {DeviceContext<SerialLink>} ctx @returns {Promise<DeviceSession>} */
        async connect(ctx) {
          const { link } = ctx;
          const baud = String(ctx.settings.baudRate ?? 115200);
          let leftovers = true; // The board may print its startup text when the port opens.
          let quietCommand = ''; // Repeated identical captures stay quiet so the Log is not flooded.
          let quietNoted = false;

          /** Write to the device Log without ever failing a read. @param {string} message */
          const log = (message) => {
            try { ctx.log(message.slice(0, 500)); } catch { /* logging must not break I/O */ }
          };

          return {
            async identify() {
              log(`Identifying at ${baud} baud (USB socket ignores this)`);
              let lastAnswer = '';
              let sawGarbled = false;
              for (let attempt = 1; attempt <= 3; attempt += 1) {
                await link.clear();
                log('> id');
                await link.write('id\n');
                let answer;
                try {
                  answer = await link.readLine({ timeoutMs: 1000, signal: ctx.signal });
                } catch (err) {
                  if (ctx.signal.aborted) throw err;
                  log(`< (no answer: ${formatLine(errorText(err), 120)})`);
                  continue;
                }
                log(`< ${formatLine(answer) || '(empty line)'}`);
                const greeting = GREETING.exec(answer);
                if (greeting) return { model: 'ESP32 voltage', firmware: greeting[1] };
                if (answer) lastAnswer = answer;
                if (isGarbled(answer)) sawGarbled = true;
              }
              if (sawGarbled) {
                throw new Error(`Garbled reply at ${baud} baud. Set Baud rate in plugin settings to match voltage.ino (or use the USB socket).`);
              }
              if (lastAnswer) {
                throw new Error(`Unexpected reply "${formatLine(lastAnswer, 60)}". Upload voltage.ino to the board, or check the Baud rate setting (${baud}).`);
              }
              throw new Error(`No answer at ${baud} baud. Check the Baud rate setting, upload voltage.ino, or press RST on the board.`);
            },

            check(settings) {
              // Leaves time to start and send within the 600 s a reading may take.
              return Number(settings.points) / Number(settings.rate) <= 500 ? null : 'One reading may take at most 500 s. Use fewer points or a higher sample rate.';
            },

            async read(settings, { signal }) {
              const rate = Math.round(Number(settings.rate));
              const points = Number(settings.points);
              const cmd = `capture ${rate} ${points}`;
              const verbose = cmd !== quietCommand;
              let loggedCmd = false;
              const logCmdOnce = () => {
                if (loggedCmd) return;
                loggedCmd = true;
                log(`> ${cmd}`);
              };

              if (leftovers) await link.clear();
              signal.throwIfAborted();
              leftovers = true;
              const stop = () => {
                quietCommand = '';
                log('> stop');
                void link.write('stop\n').catch(() => undefined);
              };
              signal.addEventListener('abort', stop, { once: true });

              try {
                if (verbose) logCmdOnce();
                await link.write(`${cmd}\n`);

                let header;
                try {
                  header = await link.readLine({ timeoutMs: 2000, signal });
                } catch (err) {
                  if (signal.aborted) throw err;
                  quietCommand = '';
                  logCmdOnce();
                  log(`< (no answer: ${formatLine(errorText(err), 120)})`);
                  throw new Error(`No answer to "${cmd}" at ${baud} baud. Check the Baud rate setting, USB cable, or press RST.`);
                }
                const expected = `DATA ${points}`;
                if (header !== expected) {
                  quietCommand = '';
                  logCmdOnce();
                  log(`< ${formatLine(header) || '(empty line)'}`);
                  if (isGarbled(header)) {
                    throw new Error(`Garbled reply at ${baud} baud. Check the Baud rate plugin setting matches voltage.ino.`);
                  }
                  throw new Error(`Unexpected reply "${formatLine(header, 60)}" (expected ${expected}). Check voltage.ino and the Baud rate setting (${baud}).`);
                }
                if (verbose) log(`< ${header}`);

                const y = new Float32Array(points);
                /** @param {number} count @param {number} step @returns {DeviceReading} */
                const reading = (count, step) => ({
                  kind: 'traces', name: 'ESP32 voltage',
                  traces: [{ id: 'gpio6', name: 'GPIO6', domain: 'time', x: { start: 0, step }, y: y.subarray(0, count), yUnit: 'V' }],
                });
                const block = Math.max(2, Math.ceil(rate / 10));
                let sum = 0;
                for (let count = 0; count < points;) {
                  const size = Math.min(block, points - count);
                  let bytes;
                  try {
                    bytes = await link.readBytes(size * 2, { timeoutMs: 3000 + (size / rate) * 1000, signal });
                  } catch (err) {
                    if (signal.aborted) throw err;
                    quietCommand = '';
                    logCmdOnce();
                    const detail = formatLine(errorText(err), 120);
                    log(`< (stopped at ${count}/${points} points: ${detail})`);
                    throw new Error(`Capture stopped after ${count} of ${points} points (${formatLine(detail, 80)}).`);
                  }
                  const values = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
                  for (let i = 0; i < size; i += 1) {
                    const volts = values.getUint16(i * 2, true) / 1000;
                    y[count + i] = volts;
                    sum += volts;
                  }
                  count += size;
                  ctx.setProgress(count / points, 'Measuring');
                  if (count >= 2 && count < points) ctx.setPartialReading(reading(count, 1 / rate), (points - 1) / rate);
                }

                // The board says how long it really took, because it cannot hold every rate exactly.
                let endLine;
                try {
                  endLine = await link.readLine({ timeoutMs: 2000, signal });
                } catch (err) {
                  if (signal.aborted) throw err;
                  quietCommand = '';
                  logCmdOnce();
                  const detail = formatLine(errorText(err), 120);
                  log(`< (${points * 2} bytes, then no END: ${detail})`);
                  throw new Error(`The board did not finish the reading (${formatLine(detail, 80)}).`);
                }
                const end = /^END (\d+)$/.exec(endLine);
                const micros = Number(end?.[1]);
                if (!(micros > 0)) {
                  quietCommand = '';
                  logCmdOnce();
                  log(`< ${points * 2} bytes, ${formatLine(endLine) || '(empty line)'}`);
                  if (isGarbled(endLine)) {
                    throw new Error(`Garbled END reply at ${baud} baud. Check the Baud rate plugin setting matches voltage.ino.`);
                  }
                  throw new Error(`The board did not finish the reading (got "${formatLine(endLine, 60)}").`);
                }
                if (verbose) {
                  log(`< ${points * 2} bytes, ${endLine}`);
                  quietCommand = cmd;
                  quietNoted = false;
                } else if (!quietNoted) {
                  quietNoted = true;
                  log(`Repeating "${cmd}" (quiet until settings change or an error occurs)`);
                }

                leftovers = false;
                ctx.setReadouts({ average: Number((sum / points).toFixed(3)) });
                return reading(points, micros / 1e6 / (points - 1));
              } finally {
                signal.removeEventListener('abort', stop);
              }
            },

            async close() {
              await link.write('stop\n');
            },
          };
        },
      }],
    },
  });
})();
