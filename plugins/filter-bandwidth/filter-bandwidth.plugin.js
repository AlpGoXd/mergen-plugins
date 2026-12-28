// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
// @ts-check
// Insertion loss, bandwidth, centre frequency and Q of a filter from its transmission S-parameter.
(() => {
  'use strict';

  function compute({ network, parameter }, params) {
    if (!network) throw new Error('Needs a network with a transmission parameter such as S21.');
    const transmission = /^S(\d)(\d)$/.exec(parameter ?? '');
    const key = transmission && transmission[1] !== transmission[2] ? parameter : 'S21';
    const s = network.s[key];
    if (!s) throw new Error(`The network has no ${key}.`);
    const f = network.freqHz;
    const db = f.map((_, i) => 20 * Math.log10(Math.max(Math.hypot(s.re[i], s.im[i]), 1e-15)));
    let top = 0;
    for (let i = 1; i < db.length; i += 1) if (db[i] > db[top]) top = i;
    const drop = Number(params.drop);
    const limit = db[top] - drop;

    // Walk away from the peak to the first crossing; interpolate between the two measured points.
    const edge = (step) => {
      for (let i = top; i + step >= 0 && i + step < db.length; i += step) {
        const next = i + step;
        if (db[next] <= limit) return f[i] + (f[next] - f[i]) * ((db[i] - limit) / (db[i] - db[next]));
      }
      return undefined;
    };
    const low = edge(-1);
    const high = edge(1);
    const values = [
      { label: 'Parameter', value: key },
      { label: 'Insertion loss', value: Number((-db[top]).toFixed(3)), unit: 'dB' },
      { label: 'Peak at', value: f[top], unit: 'Hz' },
    ];
    const marks = [{ x: f[top], label: 'Peak' }];
    if (low !== undefined) { values.push({ label: 'Lower edge (interpolated)', value: low, unit: 'Hz' }); marks.push({ x: low, label: 'Low' }); }
    if (high !== undefined) { values.push({ label: 'Upper edge (interpolated)', value: high, unit: 'Hz' }); marks.push({ x: high, label: 'High' }); }
    const both = low !== undefined && high !== undefined;
    if (both) {
      const width = high - low;
      const centre = (low + high) / 2;
      values.push({ label: 'Bandwidth', value: width, unit: 'Hz' }, { label: 'Centre', value: centre, unit: 'Hz' },
        { label: 'Q', value: Number((centre / width).toPrecision(4)) });
    }
    return {
      values,
      marks,
      ...(both ? { bands: [{ from: low, to: high, label: `${drop} dB` }] } : {
        note: `The response does not fall ${drop} dB on ${low === undefined && high === undefined ? 'either side' : low === undefined ? 'the low side' : 'the high side'} within the sweep, so the bandwidth is unknown. Widen the sweep.`,
      }),
    };
  }

  definePlugin({
    id: 'filter-bandwidth', name: 'Filter bandwidth', version: '1.0.0', apiVersion: 1, minAppVersion: '0.7.0',
    author: 'Alp Gokalp', description: 'Insertion loss, bandwidth, centre frequency and Q of a filter.',
    contributes: { analyses: [{
      id: 'bandwidth', title: 'Filter bandwidth', description: 'Insertion loss, bandwidth and Q from S21.',
      accepts: ['network'],
      params: { drop: { kind: 'number', title: 'Drop below peak', help: 'Where the band edges are measured.', unit: 'dB', defaultValue: 3, min: 0.1, max: 80, step: 1 } },
      compute,
    }] },
  });
})();
