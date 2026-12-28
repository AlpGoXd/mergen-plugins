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
          let leftovers = true; // The board may print its startup text when the port opens.

          /** Send a line, and show it in the device's Log. @param {string} line */
          const send = async (line) => {
            ctx.log(`> ${line}`);
            await link.write(`${line}\n`);
          };
          /** Read a line, and show it in the device's Log. @param {{ timeoutMs: number, signal?: AbortSignal }} options */
          const receive = async (options) => {
            const line = await link.readLine(options);
            ctx.log(`< ${line.slice(0, 200)}`);
            return line;
          };

          return {
            async identify() {
              for (let attempt = 1; attempt <= 3; attempt += 1) {
                await link.clear();
                await send('id');
                const answer = await receive({ timeoutMs: 1000 }).catch(() => '');
                const greeting = GREETING.exec(answer);
                if (greeting) return { model: 'ESP32 voltage', firmware: greeting[1] };
              }
              throw new Error('The board does not answer. Upload the voltage.ino sketch to it, or press its RST button.');
            },

            check(settings) {
              // Leaves time to start and send within the 600 s a reading may take.
              return Number(settings.points) / Number(settings.rate) <= 500 ? null : 'One reading may take at most 500 s. Use fewer points or a higher sample rate.';
            },

            async read(settings, { signal }) {
              const rate = Math.round(Number(settings.rate));
              const points = Number(settings.points);
              if (leftovers) await link.clear();
              signal.throwIfAborted();
              leftovers = true;
              const stop = () => { void send('stop').catch(() => undefined); };
              signal.addEventListener('abort', stop, { once: true });

              try {
                await send(`capture ${rate} ${points}`);
                const header = await receive({ timeoutMs: 2000, signal });
                if (header !== `DATA ${points}`) throw new Error(`Unexpected answer from the board: ${header.slice(0, 80)}`);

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
                  const bytes = await link.readBytes(size * 2, { timeoutMs: 3000 + (size / rate) * 1000, signal });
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

                ctx.log(`< ${points * 2} bytes of samples`);

                // The board says how long it really took, because it cannot hold every rate exactly.
                const end = /^END (\d+)$/.exec(await receive({ timeoutMs: 2000, signal }));
                const micros = Number(end?.[1]);
                if (!(micros > 0)) throw new Error('The board did not finish the reading.');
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
