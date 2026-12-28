// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
/// <reference path="../../plugin-sdk/mergen-plugin.d.ts" />
// @ts-check
// Opens MATLAB Level 5 MAT-files (`save -v7` and `-v6`), from MathWorks' "MAT-File Format" document.
(() => {
  'use strict';

  const MAX_UNPACKED = 256 * 1024 * 1024;
  const MAX_VARIABLES = 1000;
  const MAX_TRACES = 64;
  const MAX_POINTS = 1_000_000;
  // Data type -> [bytes per value, DataView getter]
  const TYPES = { 1: [1, 'getInt8'], 2: [1, 'getUint8'], 3: [2, 'getInt16'], 4: [2, 'getUint16'], 5: [4, 'getInt32'], 6: [4, 'getUint32'], 7: [4, 'getFloat32'], 9: [8, 'getFloat64'], 12: [8, 'getBigInt64'], 13: [8, 'getBigUint64'] };
  const broken = () => new Error('The MAT-file is damaged or cut short.');

  /** One data element at `at`: its type, its bytes, and where the next one starts. */
  function element(bytes, at, little) {
    if (at + 8 > bytes.length) throw broken();
    const view = new DataView(bytes.buffer, bytes.byteOffset + at, 8);
    let type = view.getUint32(0, little);
    let length = view.getUint32(4, little);
    let start = at + 8;
    let next;
    if (type >>> 16) { // small element: up to 4 bytes of data inside the tag
      length = type >>> 16;
      type &= 0xffff;
      start = at + 4;
      next = at + 8;
      if (length > 4) throw broken();
    } else next = start + (type === 15 ? length : Math.ceil(length / 8) * 8);
    if (start + length > bytes.length) throw broken();
    return { type, data: bytes.subarray(start, start + length), next };
  }

  function numbers({ type, data }, little) {
    const info = TYPES[type];
    if (!info) throw broken();
    const [size, getter] = info;
    if (data.length % size) throw broken();
    const view = new DataView(data.buffer, data.byteOffset, data.length);
    const out = new Float64Array(data.length / size);
    for (let i = 0; i < out.length; i += 1) out[i] = Number(view[getter](i * size, little));
    return out;
  }

  const text = (data) => new TextDecoder().decode(data).replace(/\0[\s\S]*$/, '');

  /** The inside of a miMATRIX element. Numeric, char and struct arrays are read; others are named and skipped. */
  function matrix(bytes, little, depth) {
    if (!bytes.length) return { name: '', dims: [0, 0], kind: 'other' };
    const flags = element(bytes, 0, little);
    const first = numbers(flags, little)[0] ?? 0;
    const cls = first & 0xff;
    const complex = (first & 0x800) !== 0;
    const size = element(bytes, flags.next, little);
    const dims = Array.from(numbers(size, little));
    const label = element(bytes, size.next, little);
    const name = text(label.data);
    let at = label.next;
    const count = dims.reduce((a, b) => a * b, 1);
    if (!(count >= 0 && count <= 50_000_000)) throw new Error(`Variable "${name}" is too large.`);
    if (cls >= 4 && cls <= 15 && cls !== 5) {
      if (!count) return { name, dims, kind: 'other' };
      const real = element(bytes, at, little);
      if (cls === 4) {
        const codes = real.type === 16 ? text(real.data) : String.fromCharCode(...numbers(real, little).subarray(0, 500));
        return { name, dims, kind: 'char', text: codes };
      }
      const re = numbers(real, little);
      const im = complex ? numbers(element(bytes, real.next, little), little) : undefined;
      if (re.length !== count || (im && im.length !== count)) throw broken();
      return { name, dims, kind: 'number', re, im };
    }
    if (cls === 2 && depth < 2 && count <= MAX_TRACES * 4) {
      const width = element(bytes, at, little);
      const length = numbers(width, little)[0] ?? 0;
      const list = element(bytes, width.next, little);
      if (!(length > 0)) throw broken();
      const fields = [];
      for (let i = 0; i + length <= list.data.length; i += length) fields.push(text(list.data.subarray(i, i + length)));
      at = list.next;
      const items = [];
      for (let n = 0; n < count; n += 1) {
        const item = new Map();
        for (const field of fields) {
          const value = element(bytes, at, little);
          item.set(field, matrix(value.data, little, depth + 1));
          at = value.next;
        }
        items.push(item);
      }
      return { name, dims, kind: 'struct', items };
    }
    return { name, dims, kind: 'other' };
  }

  async function inflate(data, room) {
    if (typeof DecompressionStream !== 'function') throw new Error('This file is compressed and cannot be unpacked here. Save it with -v6.');
    const stream = new DecompressionStream('deflate');
    const writer = stream.writable.getWriter();
    // A damaged stream is reported by the reading side.
    writer.write(data).catch(() => {});
    writer.close().catch(() => {});
    const reader = stream.readable.getReader();
    const chunks = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > room) throw new Error('The MAT-file unpacks to more than 256 MB.');
      chunks.push(value);
    }
    const out = new Uint8Array(total);
    let at = 0;
    for (const chunk of chunks) { out.set(chunk, at); at += chunk.length; }
    return out;
  }

  async function variables(bytes, ctx) {
    const head = new TextDecoder().decode(bytes.subarray(0, 116));
    if (head.startsWith('MATLAB 7.3')) throw new Error('This is a -v7.3 MAT-file. In MATLAB, save it with save(file, "-v7").');
    const little = bytes[126] === 0x49 && bytes[127] === 0x4d;
    if (!head.startsWith('MATLAB 5.0') || (!little && !(bytes[126] === 0x4d && bytes[127] === 0x49))) {
      throw new Error('Not a MATLAB -v6 or -v7 MAT-file. A -v4 file must be saved again with -v7.');
    }
    const found = new Map();
    let at = 128;
    let unpacked = 0;
    while (at + 8 <= bytes.length && found.size < MAX_VARIABLES) {
      ctx.signal.throwIfAborted();
      let part = element(bytes, at, little);
      at = part.next;
      if (part.type === 15) {
        const data = await inflate(part.data, MAX_UNPACKED - unpacked);
        unpacked += data.length;
        part = element(data, 0, little);
      }
      if (part.type !== 14) continue;
      const value = matrix(part.data, little, 0);
      if (value.name) found.set(value.name, value);
      ctx.setProgress(Math.min(1, at / bytes.length), 'Reading variables');
    }
    return found;
  }

  const isVector = (v) => v?.kind === 'number' && v.dims.filter((d) => d !== 1).length <= 1 && v.re.length >= 2;
  const increasing = (values) => values.every((v, i) => Number.isFinite(v) && (i === 0 || v > values[i - 1]));
  const pick = (map, names) => names.map((n) => map.get(n)).find(Boolean);
  const traceId = (index) => `v${index + 1}`;

  /** A `traces` struct array, as MATLAB export writes it. */
  function fromStruct(struct, fileName) {
    const traces = [];
    let domain;
    for (const item of struct.items.slice(0, MAX_TRACES)) {
      const x = item.get('x'), y = item.get('y');
      if (!isVector(x) || !isVector(y) || x.re.length !== y.re.length || !increasing(x.re) || !y.re.every(Number.isFinite)) continue;
      const own = item.get('domain')?.text === 'frequency' ? 'frequency' : 'time';
      if (domain && own !== domain) continue;
      domain = own;
      traces.push({ id: traceId(traces.length), name: (item.get('name')?.text || `Trace ${traces.length + 1}`).slice(0, 120), domain, x: x.re, y: y.re, yUnit: (item.get('unit')?.text ?? '').slice(0, 20) });
    }
    if (!traces.length) throw new Error('The "traces" variable holds no usable x and y vectors.');
    const left = struct.items.length - traces.length;
    return { kind: 'traces', name: fileName, traces, ...(left ? { meta: { 'Left out': `${left} entries of "traces"` } } : {}) };
  }

  /** S with size ports × ports × points, and a frequency vector. */
  function asNetwork(found, fileName) {
    const S = pick(found, ['S', 's', 'Sparameters']);
    const f = pick(found, ['f', 'freq', 'frequency', 'freqHz', 'Frequencies']);
    if (S?.kind !== 'number' || !isVector(f)) return undefined;
    const [ports, columns, points = 1] = S.dims;
    if (ports !== columns || ports < 1 || ports > 16 || S.dims.length > 3 || points !== f.re.length || points < 2) return undefined;
    if (f.re[0] < 0 || !increasing(f.re)) throw new Error('The frequencies must not be negative and must increase.');
    if (points > 100_001 || points * ports * ports > 1_000_000) throw new Error('The network is too large for Mergen Scope.');
    const s = {};
    for (let row = 0; row < ports; row += 1) {
      for (let col = 0; col < ports; col += 1) {
        const re = new Float64Array(points), im = new Float64Array(points);
        for (let k = 0; k < points; k += 1) {
          const at = row + ports * col + ports * ports * k; // MATLAB is column-major
          re[k] = S.re[at];
          im[k] = S.im?.[at] ?? 0;
        }
        if (!re.every(Number.isFinite) || !im.every(Number.isFinite)) throw new Error('S contains NaN or Inf.');
        s[ports > 9 ? `S${row + 1}_${col + 1}` : `S${row + 1}${col + 1}`] = { re, im };
      }
    }
    const z = pick(found, ['z0', 'Z0', 'Zref', 'Impedance']);
    const z0 = z?.kind === 'number' && z.re[0] > 0 && Number.isFinite(z.re[0]) ? z.re[0] : 50;
    return { kind: 'network', network: { name: fileName, ports, z0, freqHz: f.re, s, meta: z ? {} : { 'Reference impedance': '50 ohm assumed (no z0 variable)' } } };
  }

  /** Vectors against `t` or `f`; `fs` gives the time step; otherwise the sample number. */
  function asVectors(found, fileName) {
    const timeNames = ['t', 'time'];
    const frequencyNames = ['f', 'freq', 'frequency', 'freqHz'];
    const axisName = [...timeNames, ...frequencyNames].find((n) => isVector(found.get(n)) && !found.get(n).im && increasing(found.get(n).re));
    const usable = [...found.values()].filter((v) => v.name !== axisName && isVector(v));
    if (!usable.length) {
      throw new Error(`No vectors to plot. Variables in the file: ${[...found.keys()].join(', ').slice(0, 150) || 'none'}.`);
    }
    const meta = {};
    const fs = found.get('fs') ?? found.get('Fs');
    let x = axisName ? found.get(axisName).re : undefined;
    const length = x ? x.length : usable[0].re.length;
    const domain = axisName && frequencyNames.includes(axisName) ? 'frequency' : 'time';
    if (!x) {
      const step = fs?.kind === 'number' && fs.re[0] > 0 && Number.isFinite(fs.re[0]) ? 1 / fs.re[0] : 0;
      x = { start: 0, step: step || 1 };
      if (!step) meta.Warning = 'No t, f or fs variable: the x axis is the sample number, shown as seconds.';
    }
    const traces = [];
    const left = [];
    for (const v of usable) {
      if (v.re.length !== length || !v.re.every(Number.isFinite) || (v.im && !v.im.every(Number.isFinite))
        || traces.length === MAX_TRACES || (traces.length + 1) * length > MAX_POINTS) { left.push(v.name); continue; }
      const y = v.im ? v.re.map((re, i) => 20 * Math.log10(Math.max(Math.hypot(re, v.im[i]), 1e-15))) : v.re;
      traces.push({ id: traceId(traces.length), name: (v.im ? `${v.name} magnitude` : v.name).slice(0, 120), domain, x, y, yUnit: v.im ? 'dB' : '' });
    }
    if (!traces.length) throw new Error(`No vector matches the x axis (${length} finite values). Left out: ${left.join(', ').slice(0, 150)}.`);
    if (left.length) meta['Left out'] = left.join(', ').slice(0, 500);
    return { kind: 'traces', name: fileName, traces, meta };
  }

  definePlugin({
    id: 'mat-import', name: 'MAT import', version: '1.0.0', apiVersion: 1, minAppVersion: '0.8.0',
    author: 'Alp Gokalp', description: 'Opens MATLAB .mat files: S-parameters, or vectors against time or frequency.',
    contributes: { parsers: [{
      id: 'mat', name: 'MATLAB MAT-file (.mat)', extensions: ['.mat'],
      async parse({ fileName, bytes }, ctx) {
        const found = await variables(bytes, ctx);
        const name = fileName.slice(0, 120);
        const struct = found.get('traces');
        if (struct?.kind === 'struct') return fromStruct(struct, name);
        return asNetwork(found, name) ?? asVectors(found, name);
      },
    }] },
  });
})();
// mergen-certificate: 1 iiL+QyP6ue/a4YqSjqbCoWF1EwO4oJ66O9O8JNXE0Sw= LXuUIxPZuoa3MgYgRnflv/RP5lDAos9qp3SdYaGEhECFc5ql8A7GV8M6Z5DS11quQo4PN/hza/+BVEeXhKFkDA==
// mergen-signature: 6nFPS/KVUAeCAuXUJj4pnbmaDFA21QYNiRiXcX25aPzYwEJYBW0wogXQZvi9Siq6lUFurCnM/ZfGeku+T1e4Cg==
