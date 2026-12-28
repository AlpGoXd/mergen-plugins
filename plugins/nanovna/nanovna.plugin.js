// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
/// <reference path="../../plugin-sdk/mergen-plugin.d.ts" />
// @ts-check
// Reads a NanoVNA over USB serial with the firmware's text shell: `info`, `version`,
// `scan {start} {stop} {points} {outmask}` and `resume`. Commands end with a carriage return and
// every answer ends with the prompt `ch> `. Protocol: the NanoVNA (ttrftech) and NanoVNA-D firmware.
(() => {
  'use strict';

  const PROMPT = 'ch> ';
  const MAX_SEGMENT = 101; // the most points one `scan` takes on every firmware
  const MIN_HZ = 50e3;
  const MAX_HZ = 2.7e9;

  /** @type {FormSchema} */
  const PANEL = {
    start: { kind: 'frequency', title: 'Start', help: 'First frequency of the sweep.', min: MIN_HZ, max: MAX_HZ, defaultValue: MIN_HZ },
    stop: { kind: 'frequency', title: 'Stop', help: 'Last frequency of the sweep.', min: MIN_HZ, max: MAX_HZ, defaultValue: 900e6 },
    points: { kind: 'choice', title: 'Points', help: 'Above 101 the sweep is measured in several parts and takes longer.', options: ['51', '101', '201', '401', '1001'], defaultValue: '101' },
    measure: { kind: 'choice', title: 'Measure', help: 'S11 alone, or S11 and S21 together.', options: ['S11', 'S11 + S21'], defaultValue: 'S11 + S21' },
  };

  /** @param {FormValues} settings */
  function check(settings) {
    const start = Number(settings.start);
    const stop = Number(settings.stop);
    if (!(start >= MIN_HZ && stop <= MAX_HZ)) return 'Frequencies must be between 50 kHz and 2.7 GHz.';
    if (!(stop - start >= Number(settings.points))) return 'Widen the span: Stop must be above Start by at least 1 Hz per point.';
    return null;
  }

  definePlugin({
    id: 'nanovna',
    name: 'NanoVNA',
    version: '1.0.0',
    apiVersion: 1,
    minAppVersion: '0.8.0',
    author: 'Alp Gokalp',
    description: 'Measures S11 and S21 with a NanoVNA over USB. No bridge program needed.',
    contributes: {
      devices: [{
        id: 'nanovna',
        name: 'NanoVNA',
        note: 'USB serial, NanoVNA and NanoVNA-H',
        transport: { kind: 'serial', baudRate: 115200, match: [{ usbVendorId: 0x0483, usbProductId: 0x5740 }] },
        panel: PANEL,
        readTimeoutMs: 120_000,
        /** @param {DeviceContext<SerialLink>} ctx @returns {Promise<DeviceSession>} */
        async connect(ctx) {
          const { link } = ctx;

          /** Send one command and return the lines of its answer, without the echo and the prompt.
           * @param {string} line @param {number} timeoutMs */
          async function command(line, timeoutMs) {
            await link.write(`${line}\r`);
            const lines = (await link.readUntil(PROMPT, { timeoutMs })).split(/\r?\n/).map((text) => text.trim()).filter(Boolean);
            if (lines[0] === line) lines.shift();
            return lines;
          }

          return {
            async identify() {
              await link.clear();
              // An empty line flushes anything typed before; its prompt is thrown away.
              await link.write('\r');
              await link.clear();
              const info = await command('info', 3000);
              if (!info.some((text) => /nanovna|^board:/i.test(text))) {
                throw new Error('This serial port does not answer like a NanoVNA.');
              }
              const model = (info.find((text) => /^board:/i.test(text))?.slice(6).trim() || 'NanoVNA').slice(0, 120);
              const firmware = (await command('version', 3000))[0]?.slice(0, 120);
              return { model, ...(firmware ? { firmware } : {}) };
            },
            check,
            async read(settings, { signal }) {
              const invalid = check(settings);
              if (invalid) throw new Error(invalid);
              const start = Number(settings.start);
              const stop = Number(settings.stop);
              const points = Number(settings.points);
              const both = settings.measure !== 'S11';
              const columns = both ? 5 : 3;
              const segments = Math.ceil(points / MAX_SEGMENT);
              const step = (stop - start) / (points - 1);
              /** @type {number[]} */ const freqHz = [];
              const s11 = { re: /** @type {number[]} */ ([]), im: /** @type {number[]} */ ([]) };
              const s21 = { re: /** @type {number[]} */ ([]), im: /** @type {number[]} */ ([]) };
              /** @returns {DeviceReading} */
              const reading = () => ({
                kind: 'network',
                network: {
                  name: 'NanoVNA', ports: both ? 2 : 1, z0: 50, freqHz: freqHz.slice(),
                  s: {
                    S11: { re: s11.re.slice(), im: s11.im.slice() },
                    ...(both ? { S21: { re: s21.re.slice(), im: s21.im.slice() } } : {}),
                  },
                  meta: { Calibration: 'As set on the NanoVNA' },
                },
              });

              try {
                for (let part = 0; part < segments; part += 1) {
                  // Stop is honoured between parts, so no half answer is left on the port.
                  if (signal.aborted) return { kind: 'skipped', reason: 'Stopped' };
                  const from = Math.floor(part * points / segments);
                  const count = Math.floor((part + 1) * points / segments) - from;
                  const low = Math.round(start + from * step);
                  const high = Math.round(start + (from + count - 1) * step);
                  const lines = await command(`scan ${low} ${high} ${count} ${both ? 7 : 3}`, 30_000);
                  if (lines[0]?.startsWith('scan?')) throw new Error('This firmware has no "scan" command. Update the NanoVNA firmware.');
                  if (lines.length !== count) throw new Error(`The NanoVNA sent ${lines.length} points instead of ${count}: ${(lines[0] ?? '').slice(0, 80)}`);
                  for (const line of lines) {
                    const numbers = line.split(/\s+/).map(Number);
                    const [frequency = NaN, a = NaN, b = NaN, c = NaN, d = NaN] = numbers;
                    if (numbers.length !== columns || !numbers.every(Number.isFinite) || frequency < 0
                      || frequency <= (freqHz[freqHz.length - 1] ?? -1)) {
                      throw new Error(`The NanoVNA sent an invalid line: ${line.slice(0, 80)}`);
                    }
                    freqHz.push(frequency);
                    s11.re.push(a);
                    s11.im.push(b);
                    if (both) { s21.re.push(c); s21.im.push(d); }
                  }
                  if (segments > 1 && part < segments - 1) {
                    ctx.setProgress((part + 1) / segments, `Part ${part + 2} of ${segments}`);
                    ctx.setPartialReading(reading(), stop);
                  }
                }
              } finally {
                // `scan` pauses the instrument's own sweep.
                if (freqHz.length) await command('resume', 3000).catch((error) => ctx.log(`Could not resume the sweep: ${error.message}`));
              }
              return reading();
            },
            async close() {},
          };
        },
      }],
    },
  });
})();
// mergen-certificate: 1 iiL+QyP6ue/a4YqSjqbCoWF1EwO4oJ66O9O8JNXE0Sw= LXuUIxPZuoa3MgYgRnflv/RP5lDAos9qp3SdYaGEhECFc5ql8A7GV8M6Z5DS11quQo4PN/hza/+BVEeXhKFkDA==
// mergen-signature: t6/hrSQrOzjJczPClAAWOrkhpd/lSZAqAM/45xcpjrYCOAFbpYkwWEURrB+1Hl1W20Famy7tbo72+TF99tFBAg==
