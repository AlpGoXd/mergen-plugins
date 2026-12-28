// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
/// <reference path="../../plugin-sdk/mergen-plugin.d.ts" />
// @ts-check
// Gain, phase and delay between two waveforms at one frequency, from least-squares sine fits
// (the three-parameter fit of IEEE 1057), with the frequency refined on the reference.
(() => {
  'use strict';

  /** Fit y = a cos(wt) + b sin(wt) + c over the samples. Times are measured from `origin`.
   * @param {Float64Array} x @param {Float64Array} y @param {number} hz @param {number} origin */
  function fit(x, y, hz, origin) {
    const w = 2 * Math.PI * hz;
    let cc = 0, cs = 0, c1 = 0, ss = 0, s1 = 0, yc = 0, ys = 0, y1 = 0, yy = 0;
    for (let i = 0; i < x.length; i += 1) {
      const c = Math.cos(w * (x[i] - origin));
      const s = Math.sin(w * (x[i] - origin));
      const v = y[i];
      cc += c * c; cs += c * s; c1 += c; ss += s * s; s1 += s;
      yc += v * c; ys += v * s; y1 += v; yy += v * v;
    }
    const n = x.length;
    const det = (p, q, r, s, t, u, k, l, m) => p * (t * m - u * l) - q * (s * m - u * k) + r * (s * l - t * k);
    const d = det(cc, cs, c1, cs, ss, s1, c1, s1, n);
    const a = det(yc, cs, c1, ys, ss, s1, y1, s1, n) / d;
    const b = det(cc, yc, c1, cs, ys, s1, c1, y1, n) / d;
    const c = det(cc, cs, yc, cs, ss, ys, c1, s1, y1) / d;
    const error = Math.sqrt(Math.max(0, yy - a * yc - b * ys - c * y1) / n);
    return { a, b, c, error, amplitude: Math.hypot(a, b), phase: Math.atan2(-b, a) };
  }

  /** First guess from the crossings of the middle level, with hysteresis against noise. */
  function guessFrequency(x, y) {
    let min = Infinity, max = -Infinity;
    for (const v of y) { if (v < min) min = v; if (v > max) max = v; }
    const middle = (min + max) / 2;
    const margin = (max - min) / 8;
    let side = 0; // -1 once clearly below the middle, 1 once clearly above
    let at; // where the middle was last crossed
    const crossings = [];
    for (let i = 0; i < y.length; i += 1) {
      if (i > 0 && (y[i - 1] < middle) !== (y[i] < middle)) at = x[i - 1] + (x[i] - x[i - 1]) * (middle - y[i - 1]) / (y[i] - y[i - 1]);
      const now = y[i] > middle + margin ? 1 : y[i] < middle - margin ? -1 : side;
      if (side && now !== side) crossings.push(at);
      side = now;
    }
    // Crossings are half a period apart for a sine.
    return crossings.length >= 2 ? (crossings.length - 1) / (2 * (crossings[crossings.length - 1] - crossings[0])) : undefined;
  }

  /** Golden-section search for the frequency with the smallest fit error near the guess. */
  function refine(x, y, guess, origin, signal) {
    const span = x[x.length - 1] - x[0];
    let low = Math.max(guess / 2, guess - 0.5 / span);
    let high = guess + 0.5 / span;
    const g = (Math.sqrt(5) - 1) / 2;
    let p = high - g * (high - low), q = low + g * (high - low);
    let ep = fit(x, y, p, origin).error, eq = fit(x, y, q, origin).error;
    for (let i = 0; i < 30; i += 1) {
      signal.throwIfAborted();
      if (ep < eq) { high = q; q = p; eq = ep; p = high - g * (high - low); ep = fit(x, y, p, origin).error; }
      else { low = p; p = q; ep = eq; q = low + g * (high - low); eq = fit(x, y, q, origin).error; }
    }
    return (low + high) / 2;
  }

  /** @param {PluginTraceInput} trace @param {number} from @param {number} to */
  function cut(trace, from, to) {
    let a = 0, b = trace.x.length;
    while (a < b && trace.x[a] < from) a += 1;
    while (b > a && trace.x[b - 1] > to) b -= 1;
    return { x: trace.x.subarray(a, b), y: trace.y.subarray(a, b) };
  }

  /** @param {AnalysisInput} input @param {FormValues} params @param {PluginContext} ctx @returns {AnalysisResult} */
  function compute({ trace, secondTrace, visibleRange, markers }, params, ctx) {
    if (!secondTrace) throw new Error('Pick the second waveform.');
    let from = -Infinity, to = Infinity, note = '';
    if (params.range === 'Shown range') {
      if (visibleRange) ({ start: from, stop: to } = visibleRange);
      else note = 'The chart shows no range, so the whole record is used. ';
    } else if (params.range === 'Between markers') {
      const [m1, m2] = markers;
      if (m1 && m2) { from = Math.min(m1.x, m2.x); to = Math.max(m1.x, m2.x); }
      else note = 'Put two markers on the reference trace; until then the whole record is used. ';
    }
    const one = cut(trace, from, to);
    const two = cut(secondTrace, from, to);
    if (one.x.length < 8 || two.x.length < 8) throw new Error('Needs at least 8 samples of both waveforms in the range.');
    const origin = one.x[0];
    let hz = Number(params.frequency);
    if (!(hz > 0)) {
      const guess = guessFrequency(one.x, one.y);
      if (!guess) throw new Error('Could not find the frequency. Set Frequency, or show at least one and a half cycles.');
      hz = refine(one.x, one.y, guess, origin, ctx.signal);
    }
    const spacing = (one.x[one.x.length - 1] - one.x[0]) / (one.x.length - 1);
    const spacing2 = (two.x[two.x.length - 1] - two.x[0]) / (two.x.length - 1);
    if (hz >= 0.5 / Math.max(spacing, spacing2)) throw new Error('The frequency is above half the sample rate.');
    const first = fit(one.x, one.y, hz, origin);
    const second = fit(two.x, two.y, hz, origin);
    if (!(first.amplitude > 0) || !(second.amplitude >= 0)) throw new Error('The reference has no signal at this frequency.');

    let degrees = (second.phase - first.phase) * 180 / Math.PI;
    degrees -= 360 * Math.round(degrees / 360);
    const sameUnit = trace.yUnit === secondTrace.yUnit;
    const ratio = second.amplitude / first.amplitude;
    const cycles = hz * (one.x[one.x.length - 1] - one.x[0] + spacing);
    // How much of each waveform is not this sine, against the sine's own RMS.
    const rest = Math.max(...[first, second].map((f) => f.error / (f.amplitude / Math.SQRT2 || Number.MIN_VALUE)));
    const sineLike = rest <= 0.3;

    const model = (part, f) => ({
      x: part.x,
      y: Float64Array.from(part.x, (t) => f.a * Math.cos(2 * Math.PI * hz * (t - origin)) + f.b * Math.sin(2 * Math.PI * hz * (t - origin)) + f.c),
    });
    const fits = one.x.length + two.x.length <= 1_000_000 ? [
      { id: 'fit-reference', name: `Sine fit of ${trace.name}`.slice(0, 120), domain: /** @type {const} */ ('time'), ...model(one, first), yUnit: trace.yUnit },
      { id: 'fit-second', name: `Sine fit of ${secondTrace.name}`.slice(0, 120), domain: /** @type {const} */ ('time'), ...model(two, second), yUnit: secondTrace.yUnit },
    ] : [];

    return {
      values: [
        ...(sameUnit && ratio > 0 ? [{ label: 'Gain', value: Number((20 * Math.log10(ratio)).toFixed(3)), unit: 'dB' }] : []),
        { label: 'Amplitude ratio', value: Number(ratio.toPrecision(5)), ...(sameUnit ? {} : { unit: `${secondTrace.yUnit}/${trace.yUnit}`.slice(0, 40) }) },
        { label: 'Phase', value: Number(degrees.toFixed(2)), unit: '°' },
        { label: 'Delay', value: -degrees / 360 / hz, unit: 's' },
        { label: 'Frequency', value: hz, unit: 'Hz' },
        { label: 'Reference amplitude', value: Number(first.amplitude.toPrecision(5)), unit: trace.yUnit },
        { label: 'Second amplitude', value: Number(second.amplitude.toPrecision(5)), unit: secondTrace.yUnit },
      ],
      ...(Number.isFinite(from) ? { bands: [{ from, to, label: 'Measured' }] } : {}),
      checks: [{
        label: 'Result can be trusted',
        status: cycles >= 1 && sineLike ? 'pass' : 'unknown',
        detail: cycles < 1 ? 'Less than one cycle is measured.'
          : sineLike ? `${cycles.toFixed(1)} cycles; ${(100 * rest).toFixed(1)} % of the waveform is not this sine.`
            : `${(100 * rest).toFixed(0)} % of a waveform is not this sine: noise, distortion or another frequency.`,
      }],
      ...(fits.length ? { traces: fits } : {}),
      note: `${note}Positive phase: the second waveform is ahead. Delay is only known within one period.`,
    };
  }

  definePlugin({
    id: 'gain-phase', name: 'Gain and phase', version: '1.0.0', apiVersion: 1, minAppVersion: '0.8.0',
    author: 'Alp Gokalp', description: 'Gain, phase and delay between two waveforms, such as the input and output of a circuit.',
    contributes: { analyses: [{
      id: 'gain-phase', title: 'Gain and phase', description: 'Compare a second waveform with this one at one frequency.',
      accepts: ['waveform'],
      secondTrace: { title: 'Output waveform' },
      params: {
        frequency: { kind: 'number', title: 'Frequency', help: '0 finds it from the source trace.', unit: 'Hz', defaultValue: 0, min: 0 },
        range: { kind: 'choice', title: 'Range', help: 'The part of the record that is measured.', defaultValue: 'Whole record', options: ['Whole record', 'Shown range', 'Between markers'] },
      },
      compute,
    }] },
  });
})();
// mergen-certificate: 1 iiL+QyP6ue/a4YqSjqbCoWF1EwO4oJ66O9O8JNXE0Sw= LXuUIxPZuoa3MgYgRnflv/RP5lDAos9qp3SdYaGEhECFc5ql8A7GV8M6Z5DS11quQo4PN/hza/+BVEeXhKFkDA==
// mergen-signature: Dd4P+YE/0icSAF8aAgaiD1HafEdVu8P/tQHxGGAyKFcku+LwmdC3Sm+uV8PLjt/mcX9SzTrHpI/SUAcMetTLBw==
