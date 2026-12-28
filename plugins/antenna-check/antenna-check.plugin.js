// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
/// <reference path="../../plugin-sdk/mergen-plugin.d.ts" />
// @ts-check

/*
 * Antenna SWR bandwidth analysis.
 * Computes the contiguous frequency band around the best match where VSWR <= limit
 * from a network's reflection S-parameter (S11 or S22).
 *
 * Rules followed:
 * - Never invents values outside the measured frequency range (no extrapolation).
 * - Linearly interpolates crossings in |Gamma| between adjacent measured points
 *   and labels interpolated edges clearly.
 * - Reports a clear 'fail' check and note when no measured point meets the limit,
 *   and 'unknown' when the band reaches either end of the measured sweep.
 */
(() => {
  'use strict';

  /** @param {number} gammaMag */
  function gammaToSwr(gammaMag) {
    return gammaMag >= 1 ? Infinity : (1 + gammaMag) / (1 - gammaMag);
  }

  /** @param {number} f1 @param {number} g1 @param {number} f2 @param {number} g2 @param {number} gLimit */
  function interpolateCrossing(f1, g1, f2, g2, gLimit) {
    const dg = g2 - g1;
    if (dg === 0) return f2;
    const t = Math.max(0, Math.min(1, (gLimit - g1) / dg));
    return f1 + t * (f2 - f1);
  }

  /** @param {PluginNetwork} network @param {string} choice @param {string | undefined} displayed */
  function pickReflectionKey(network, choice, displayed) {
    if (choice !== 'Auto') {
      if (!Object.hasOwn(network.s, choice)) {
        throw new Error(`${choice} is not measured in this network.`);
      }
      return choice;
    }
    if (displayed && /^S([1-4])\1$/.test(displayed) && Object.hasOwn(network.s, displayed)) {
      return displayed;
    }
    if (Object.hasOwn(network.s, 'S11')) return 'S11';
    throw new Error('This network does not include a reflection parameter (S11).');
  }

  definePlugin({
    id: 'antenna-check',
    minAppVersion: '0.8.0',
    name: 'Antenna check',
    version: '1.1.0',
    apiVersion: 1,
    author: 'Alp Gokalp',
    description: 'Check an antenna: SWR and Smith chart, the best match, your frequency and the SWR bandwidth.',
    settings: {
      planned: { kind: 'frequency', title: 'Planned frequency', help: 'The frequency you want the antenna to work at.', defaultValue: 1_420_000_000, min: 0 },
      limit: { kind: 'number', title: 'SWR limit', help: 'Maximum acceptable VSWR (for example 2.0 or 1.5).', defaultValue: 2.0, min: 1.05, max: 20, step: 0.1 },
    },
    contributes: {
      analyses: [{
        id: 'swr-bandwidth',
        title: 'Antenna SWR bandwidth',
        description: 'Bandwidth and edges where reflection SWR stays at or below a chosen limit.',
        accepts: ['network'],
        params: {
          limit: {
            kind: 'number',
            title: 'SWR limit',
            defaultValue: 2.0,
            min: 1.05,
            max: 20,
            step: 0.1,
            help: 'Maximum acceptable VSWR (for example 2.0 or 1.5).',
          },
          port: {
            kind: 'choice',
            title: 'Reflection port',
            defaultValue: 'Auto',
            options: ['Auto', 'S11', 'S22'],
            help: 'Auto uses the displayed reflection parameter, or S11.',
          },
        },
        compute(input, params, ctx) {
          const result = measure(input, params, ctx);
          const key = String(result.values?.[0]?.value);
          // Marks and bands are drawn on the source trace, so they belong only on the measured curve.
          if (key === input.parameter) return result;
          const { marks, bands, note, ...rest } = result;
          return { ...rest, note: `${note} Set Source trace to ${key} to see the marks on the chart.` };
        },
      }],
      presets: [{
        id: 'antenna-check',
        name: 'Antenna check',
        description: 'SWR and a Smith chart, with the best match, your planned frequency and the SWR bandwidth.',
        inputs: {
          planned: { kind: 'frequency', title: 'Planned frequency', help: 'The frequency you want the antenna to work at.', defaultValue: 1_420_000_000, min: 0 },
        },
        requires: { s11: { kind: 'network', parameter: 'S11' } },
        layout: {
          grid: { rows: 1, cols: 3 },
          panes: [
            { cell: [0, 0], span: [1, 2], type: 'chart', traces: ['s11'], view: 'swr', y: { min: 1, max: 5, scale: 'fixed' } },
            { cell: [0, 2], type: 'smith', traces: ['s11'] },
          ],
        },
        markers: [
          { trace: 's11', at: 'min', label: 'Best match' },
          { trace: 's11', at: { input: 'planned' }, snap: 'nearest-sample', label: 'Planned' },
        ],
        analyses: [{ analysis: 'swr-bandwidth', trace: 's11' }],
      }],
      modes: [{
        id: 'antenna-simple',
        name: 'Antenna (simple)',
        show: { sidebar: false, rightPanel: false, footer: false, toolbar: ['markers', 'zoom', 'fit', 'connect'] },
        preset: 'antenna-check',
        guide: { title: 'Antenna check', readouts: ['Best match', 'Planned'] },
      }],
    },
  });

  /** @param {AnalysisInput} input @param {FormValues} params @param {PluginContext} ctx @returns {AnalysisResult} */
  function measure(input, params, ctx) {
    ctx.signal.throwIfAborted();
    const network = input.network;
    if (!network) throw new Error('Requires an S-parameter network.');

    const limit = Number(params.limit);
    const portChoice = String(params.port);
    const paramKey = pickReflectionKey(network, portChoice, input.parameter);
    const series = network.s[paramKey];
    if (!series) throw new Error(`${paramKey} data is missing.`);

    const freqs = network.freqHz;
    const count = freqs.length;
    if (count < 2) throw new Error('Network must contain at least two frequency points.');

    // Equivalent reflection magnitude threshold: SWR <= L  <=>  |Gamma| <= (L - 1) / (L + 1).
    const gammaLimit = (limit - 1) / (limit + 1);
    const gamma = new Float64Array(count);
    const swr = new Float64Array(count);

    let minIndex = 0;
    let minGamma = Infinity;
    for (let i = 0; i < count; i += 1) {
      const g = Math.hypot(series.re[i] ?? 0, series.im[i] ?? 0);
      gamma[i] = g;
      swr[i] = gammaToSwr(g);
      if (g < minGamma) {
        minGamma = g;
        minIndex = i;
      }
    }

    ctx.signal.throwIfAborted();
    const bestFreq = freqs[minIndex] ?? 0;
    const bestSwr = swr[minIndex] ?? Infinity;
    const bestSwrText = Number.isFinite(bestSwr) ? bestSwr.toFixed(2) : '∞';

    // Case 1: no measured point meets the chosen SWR limit.
    if (minGamma > gammaLimit) {
      return {
        values: [
          { label: 'Parameter', value: paramKey },
          { label: 'Best SWR', value: Number.isFinite(bestSwr) ? Number(bestSwr.toFixed(3)) : '∞' },
          { label: 'Best frequency', value: bestFreq, unit: 'Hz' },
          { label: 'Bandwidth', value: 'Not met' },
        ],
        marks: [{ x: bestFreq, label: `Min SWR (${bestSwrText})` }],
        checks: [{
          label: `SWR ≤ ${limit}`,
          status: 'fail',
          detail: `Minimum measured SWR is ${bestSwrText} at ${(bestFreq / 1e6).toFixed(3)} MHz.`,
        }],
        note: `No measured point in ${paramKey} meets SWR ≤ ${limit}.`,
      };
    }

    // Case 2: walk the contiguous passband around the best-matched point.
    let left = minIndex;
    while (left > 0 && (gamma[left - 1] ?? Infinity) <= gammaLimit) left -= 1;
    let right = minIndex;
    while (right < count - 1 && (gamma[right + 1] ?? Infinity) <= gammaLimit) right += 1;

    const lowClipped = left === 0;
    const highClipped = right === count - 1;
    const lowFreq = lowClipped
      ? (freqs[0] ?? 0)
      : interpolateCrossing(
          freqs[left - 1] ?? 0, gamma[left - 1] ?? 1,
          freqs[left] ?? 0, gamma[left] ?? 0,
          gammaLimit,
        );
    const highFreq = highClipped
      ? (freqs[count - 1] ?? 0)
      : interpolateCrossing(
          freqs[right] ?? 0, gamma[right] ?? 0,
          freqs[right + 1] ?? 0, gamma[right + 1] ?? 1,
          gammaLimit,
        );

    const bandwidth = highFreq - lowFreq;
    const centerFreq = 0.5 * (lowFreq + highFreq);
    const fractionalPct = centerFreq > 0 ? (100 * bandwidth) / centerFreq : 0;
    const clipped = lowClipped || highClipped;

    /** @type {NonNullable<AnalysisResult['marks']>} */
    const marks = [
      { x: lowFreq, label: lowClipped ? 'Range start' : 'Low (interp.)' },
      { x: bestFreq, label: `Min SWR (${bestSwrText})` },
      { x: highFreq, label: highClipped ? 'Range end' : 'High (interp.)' },
    ];

    if (clipped) {
      return {
        values: [
          { label: 'Parameter', value: paramKey },
          { label: 'Measured span in limit', value: bandwidth, unit: 'Hz' },
          { label: 'Lower edge', value: lowFreq, unit: 'Hz' },
          { label: 'Upper edge', value: highFreq, unit: 'Hz' },
          { label: 'Best SWR', value: Number(bestSwr.toFixed(3)) },
          { label: 'Best frequency', value: bestFreq, unit: 'Hz' },
        ],
        marks,
        bands: [{ from: lowFreq, to: highFreq, label: `SWR ≤ ${limit} (clipped)` }],
        checks: [{
          label: `SWR ≤ ${limit}`,
          status: 'unknown',
          detail: 'Band reaches the end of the measured sweep; true bandwidth is not extrapolated.',
        }],
        note: 'SWR stays within the limit at a sweep boundary. Values are clipped to the measured range with no extrapolation.',
      };
    }

    return {
      values: [
        { label: 'Parameter', value: paramKey },
        { label: 'Bandwidth', value: bandwidth, unit: 'Hz' },
        { label: 'Fractional bandwidth', value: Number(fractionalPct.toFixed(2)), unit: '%' },
        { label: 'Lower edge', value: lowFreq, unit: 'Hz' },
        { label: 'Upper edge', value: highFreq, unit: 'Hz' },
        { label: 'Best SWR', value: Number(bestSwr.toFixed(3)) },
        { label: 'Best frequency', value: bestFreq, unit: 'Hz' },
      ],
      marks,
      bands: [{ from: lowFreq, to: highFreq, label: `SWR ≤ ${limit}` }],
      checks: [{
        label: `SWR ≤ ${limit}`,
        status: 'pass',
        detail: `${(bandwidth / 1e6).toFixed(3)} MHz (${fractionalPct.toFixed(2)}%) around ${(bestFreq / 1e6).toFixed(3)} MHz.`,
      }],
      note: 'Band edges are linearly interpolated in |Γ| between adjacent measured points.',
    };
  }
})();
// mergen-certificate: 1 iiL+QyP6ue/a4YqSjqbCoWF1EwO4oJ66O9O8JNXE0Sw= LXuUIxPZuoa3MgYgRnflv/RP5lDAos9qp3SdYaGEhECFc5ql8A7GV8M6Z5DS11quQo4PN/hza/+BVEeXhKFkDA==
// mergen-signature: MFZPlqXoLHByDKUaxdXMI0tf6UgCu+PhWpxNHmpK5yrNYbCb81ACYI0Cgi7Fyj9YLPHLqc1VNQgwahn+4YkmBg==
