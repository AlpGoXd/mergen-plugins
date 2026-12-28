// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
// @ts-check
// Saves the traces of a pane as a MATLAB / GNU Octave script that rebuilds the data and plots it.
(() => {
  'use strict';

  /** Text inside a single-quoted MATLAB string: no line breaks, quotes doubled. */
  const quote = (text) => `'${String(text).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/'/g, "''")}'`;
  const vector = (values) => {
    const lines = [];
    for (let i = 0; i < values.length; i += 8) lines.push(Array.from(values.slice(i, i + 8), String).join(' '));
    return `[ ...\n  ${lines.join(' ...\n  ')} ]`;
  };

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
    return { data: `${out.join('\n')}\n`, fileName: input.name };
  }

  definePlugin({
    id: 'matlab-export', name: 'MATLAB export', version: '1.0.0', apiVersion: 1, minAppVersion: '0.8.0',
    author: 'Alp Gokalp', description: 'Saves the traces in a pane as a MATLAB or GNU Octave script.',
    contributes: { exporters: [{
      id: 'm-script', title: 'MATLAB script (.m)', fileExtension: '.m',
      options: { plot: { kind: 'boolean', title: 'Add plot commands', help: 'The script draws the traces when run.', defaultValue: true } },
      export: run,
    }] },
  });
})();
