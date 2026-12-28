// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
/// <reference path="../../plugin-sdk/mergen-plugin.d.ts" />
// @ts-check

definePlugin({
  id: 'antenna-check',
  minAppVersion: '0.8.0',
  name: 'Antenna check',
  version: '1.0.0',
  apiVersion: 1,
  author: 'Alp Gokalp',
  description: 'A simple screen for checking an antenna: SWR, Smith chart and S11, with the best match and your frequency.',
  contributes: {
    presets: [{
      id: 'antenna-check',
      name: 'Antenna check',
      description: 'Show SWR, a Smith chart and S11 in dB, with markers for best match and your planned frequency.',
      inputs: {
        planned: { kind: 'frequency', title: 'Planned frequency', help: 'The frequency you want the antenna to work at.', defaultValue: 1_420_000_000, min: 0 },
      },
      requires: { s11: { kind: 'network', parameter: 'S11' } },
      layout: {
        grid: { rows: 2, cols: 2 },
        panes: [
          { cell: [0, 0], type: 'chart', traces: ['s11'], view: 'swr', y: { min: 1, max: 10, scale: 'fixed' } },
          { cell: [0, 1], type: 'smith', traces: ['s11'] },
          { cell: [1, 0], span: [1, 2], type: 'chart', traces: ['s11'] },
        ],
      },
      markers: [
        { trace: 's11', at: 'min', label: 'Best match' },
        { trace: 's11', at: { input: 'planned' }, snap: 'nearest-sample', label: 'Planned' },
      ],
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
