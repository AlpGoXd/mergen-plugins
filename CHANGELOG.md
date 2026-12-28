# Changes for plugin writers

Only what changes how you write a plugin. Everything else is in the [Mergen Scope releases](https://github.com/AlpGoXd/mergen-scope/releases).

## 0.8.0 (not released yet)

- **New:** presets (`contributes.presets`) set up panes, traces and markers in one step.
- **New:** modes (`contributes.modes`) give a simpler screen with a short guide.
- **New:** a preset can open its plugin's analyses with `analyses: [{ analysis, trace }]`. A mode shows their checks in its guide.
- If you use either, set `minAppVersion: '0.8.0'`, or check `ctx.has('presets')` and `ctx.has('modes')`.

## 0.7.0

- First plugin API: devices, file parsers, analyses and exporters.
