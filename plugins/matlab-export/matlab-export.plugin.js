// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
// @ts-check
// Saves the traces of a pane for MATLAB / GNU Octave: a script that rebuilds and plots them, or a
// Level 5 .mat file, which also holds the S-parameter networks behind the traces.
(() => {
  'use strict';

  /** Text inside a single-quoted MATLAB string: no line breaks, quotes doubled. */
  const quote = (text) => `'${String(text).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/'/g, "''")}'`;
  const vector = (values) => {
    const lines = [];
    for (let i = 0; i < values.length; i += 8) lines.push(Array.from(values.slice(i, i + 8), String).join(' '));
    return `[ ...\n  ${lines.join(' ...\n  ')} ]`;
  };

  const KEYWORDS = ['break', 'case', 'catch', 'classdef', 'continue', 'else', 'elseif', 'end', 'for', 'function', 'global', 'if', 'otherwise', 'parfor', 'persistent', 'return', 'spmd', 'switch', 'try', 'while'];
  /** MATLAB runs a script only if its file name is a valid variable name. */
  function fileName(name) {
    // Accented letters lose the accent, so 'Ölçüm' stays readable.
    let out = String(name).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
    if (!/^[A-Za-z]/.test(out) || KEYWORDS.includes(out)) out = out ? `mergen_${out}` : 'mergen_export';
    return out.slice(0, 63);
  }

  // MAT-file Level 5, little endian, uncompressed. Each element is padded to 8 bytes.
  function element(type, data) {
    const out = new Uint8Array(8 + Math.ceil(data.length / 8) * 8);
    const view = new DataView(out.buffer);
    view.setUint32(0, type, true);
    view.setUint32(4, data.length, true);
    out.set(data, 8);
    return out;
  }
  function join(parts) {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  }
  function packed(values, size, setter) {
    const out = new Uint8Array(values.length * size);
    const view = new DataView(out.buffer);
    for (let i = 0; i < values.length; i += 1) view[setter](i * size, values[i], true);
    return out;
  }
  const doubles = (values) => element(9, packed(values, 8, 'setFloat64'));
  /** A miMATRIX element. Class 2 is a struct, 4 char, 6 double. */
  const matrix = (cls, dims, name, body, complex = false) => element(14, join([
    element(6, packed([cls | (complex ? 0x800 : 0), 0], 4, 'setUint32')),
    element(5, packed(dims, 4, 'setInt32')),
    element(1, new TextEncoder().encode(name)),
    ...body,
  ]));
  const row = (name, values) => matrix(6, [1, values.length], name, [doubles(values)]);
  const chars = (text) => {
    const codes = Array.from({ length: text.length }, (_, i) => text.charCodeAt(i));
    return matrix(4, [1, codes.length], '', [element(4, packed(codes, 2, 'setUint16'))]);
  };
  /** A 1×n struct array; every item has the same fields, each an unnamed matrix. */
  function struct(name, fields, items) {
    const names = new Uint8Array(fields.length * 32);
    fields.forEach((field, i) => names.set(new TextEncoder().encode(field), i * 32));
    return matrix(2, [1, items.length], name, [element(5, packed([32], 4, 'setInt32')), element(1, names), ...items.flat()]);
  }

  function saveMat(input) {
    if (!input.traces.length) throw new Error('No visible traces to export.');
    const header = new Uint8Array(128).fill(32);
    header.set(new TextEncoder().encode('MATLAB 5.0 MAT-file, exported from Mergen Scope'));
    header.fill(0, 116, 124);
    header.set([0, 1, 0x49, 0x4d], 124);
    const parts = [header, struct('traces', ['name', 'unit', 'domain', 'x', 'y'], input.traces.map((t) => [
      chars(t.name), chars(t.yUnit), chars(t.domain), row('', t.x), row('', t.y),
    ]))];
    if (input.networks.length) {
      parts.push(struct('networks', ['name', 'f', 'S', 'z0'], input.networks.map((network) => {
        const { ports, freqHz } = network;
        const re = new Float64Array(ports * ports * freqHz.length);
        const im = new Float64Array(re.length);
        for (let r = 0; r < ports; r += 1) {
          for (let c = 0; c < ports; c += 1) {
            const cell = network.s[ports > 9 && (r > 8 || c > 8) ? `S${r + 1}_${c + 1}` : `S${r + 1}${c + 1}`];
            for (let k = 0; k < freqHz.length; k += 1) {
              // MATLAB is column-major. A parameter that was not measured is NaN.
              const at = r + ports * c + ports * ports * k;
              re[at] = cell ? cell.re[k] : NaN;
              im[at] = cell ? cell.im[k] : NaN;
            }
          }
        }
        const S = matrix(6, [ports, ports, freqHz.length], '', [doubles(re), doubles(im)], true);
        return [chars(network.name), row('', freqHz), S, row('', [network.z0])];
      })));
    }
    return { data: join(parts), fileName: fileName(input.name) };
  }

  function run(input, options) {
    if (!input.traces.length) throw new Error('No visible traces to export.');
    const out = ['% Exported from Mergen Scope', 'traces = struct([]);'];
    input.traces.forEach((trace, index) => {
      const n = index + 1;
      out.push(`traces(${n}).name = ${quote(trace.name)};`, `traces(${n}).unit = ${quote(trace.yUnit)};`,
        `traces(${n}).domain = ${quote(trace.domain)};`, `traces(${n}).x = ${vector(trace.x)};`, `traces(${n}).y = ${vector(trace.y)};`);
    });
    if (options.plot) {
      out.push('figure; hold on; grid on;', 'for k = 1:numel(traces)', '  plot(traces(k).x, traces(k).y);', 'end',
        'legend({traces.name}, \'Interpreter\', \'none\');',
        `xlabel(${quote(input.traces[0].domain === 'time' ? 'Time (s)' : 'Frequency (Hz)')});`,
        `ylabel(${quote(input.traces[0].yUnit)});`, `title(${quote(input.name)}, 'Interpreter', 'none');`);
    }
    return { data: `${out.join('\n')}\n`, fileName: fileName(input.name) };
  }

  definePlugin({
    id: 'matlab-export', name: 'MATLAB export', version: '1.0.0', apiVersion: 1, minAppVersion: '0.8.0',
    author: 'Alp Gokalp', description: 'Saves the traces in a pane for MATLAB or GNU Octave, as a script or a .mat file.',
    contributes: { exporters: [{
      id: 'm-script', title: 'MATLAB script (.m)', fileExtension: '.m',
      options: { plot: { kind: 'boolean', title: 'Add plot commands', help: 'The script draws the traces when run.', defaultValue: true } },
      export: run,
    }, {
      id: 'mat-data', title: 'MATLAB data (.mat)', fileExtension: '.mat', export: saveMat,
    }] },
  });
})();
// mergen-certificate: 1 iiL+QyP6ue/a4YqSjqbCoWF1EwO4oJ66O9O8JNXE0Sw= LXuUIxPZuoa3MgYgRnflv/RP5lDAos9qp3SdYaGEhECFc5ql8A7GV8M6Z5DS11quQo4PN/hza/+BVEeXhKFkDA==
// mergen-signature: jNG6wyAgHXE0PhZYroPmZRyOIblT8ZvfE2Iov2Th754i5mI21CLLiNGY54op16L9Jk+naal/z7/0MX3TYb5yAQ==
