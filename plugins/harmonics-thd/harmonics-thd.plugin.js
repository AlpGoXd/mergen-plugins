// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
// @ts-check
// Harmonic levels and total harmonic distortion of the strongest signal in a spectrum.
(() => {
  'use strict';

  function compute({ trace }, params) {
    const { x, y, yUnit } = trace;
    if (!/^dB/i.test(yUnit)) throw new Error('Needs a spectrum in dB units (dBm, dBV, dBuV or dB).');
    let top = 0;
    for (let i = 1; i < y.length; i += 1) if (y[i] > y[top]) top = i;
    const f0 = x[top];
    if (!(f0 > 0)) throw new Error('The strongest point must be above 0 Hz.');

    const spacing = (x[x.length - 1] - x[0]) / (x.length - 1);
    const last = Number(params.highest);
    const rows = [];
    const marks = [{ x: f0, label: 'H1' }];
    let ratio = 0;
    let missing = 0;
    for (let n = 2; n <= last; n += 1) {
      const target = n * f0;
      // The fundamental is known to half a point, so the error grows with the harmonic number.
      // Never more than a third of the fundamental, so the window cannot take in a neighbouring line.
      const reach = Math.min(spacing * Math.max(2, n / 2), f0 / 3);
      if (target > x[x.length - 1]) { missing += 1; continue; }
      let best = -1;
      for (let i = 0; i < x.length; i += 1) {
        if (Math.abs(x[i] - target) <= reach && (best < 0 || y[i] > y[best])) best = i;
      }
      if (best < 0) { missing += 1; continue; }
      const dbc = y[best] - y[top];
      ratio += 10 ** (dbc / 10);
      rows.push([`H${n}`, x[best], Number(y[best].toFixed(2)), Number(dbc.toFixed(2))]);
      marks.push({ x: x[best], label: `H${n}` });
    }
    const thd = Math.sqrt(ratio);
    const measured = rows.length > 0;
    return {
      values: [
        { label: 'Fundamental', value: f0, unit: 'Hz' },
        { label: 'Level', value: Number(y[top].toFixed(2)), unit: yUnit },
        ...(measured ? [
          { label: 'THD', value: Number((thd * 100).toPrecision(4)), unit: '%' },
          { label: 'THD', value: Number((20 * Math.log10(thd)).toFixed(2)), unit: 'dBc' },
        ] : []),
      ],
      ...(measured ? { table: { columns: ['Harmonic', 'Frequency (Hz)', `Level (${yUnit})`, 'dBc'], rows } } : {}),
      marks,
      note: `${missing ? `${missing} harmonic(s) lie outside the measured range and are not counted. ` : ''}`
        + 'A harmonic below the noise floor reads as the noise there, so THD is then an upper limit.',
    };
  }

  definePlugin({
    id: 'harmonics-thd', name: 'Harmonics and THD', version: '1.0.0', apiVersion: 1, minAppVersion: '0.8.0',
    author: 'Alp Gokalp', description: 'Harmonic levels and total harmonic distortion of a spectrum.',
    contributes: { analyses: [{
      id: 'thd', title: 'Harmonics and THD', description: 'Levels of the harmonics of the strongest signal.',
      accepts: ['spectrum'],
      params: { highest: { kind: 'number', title: 'Highest harmonic', help: 'The last harmonic to count.', defaultValue: 5, min: 2, max: 20, step: 1, integer: true } },
      compute,
    }] },
  });
})();
