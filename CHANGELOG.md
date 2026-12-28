# Changes for plugin writers

Only what changes how you write a plugin. Everything else is in the [Mergen Scope releases](https://github.com/AlpGoXd/mergen-scope/releases).

## 0.8.0 (not released yet)

- **New:** presets (`contributes.presets`) set up panes, traces and markers in one step.
- **New:** modes (`contributes.modes`) give a simpler screen with a short guide.
- **New:** a preset can open its plugin's analyses with `analyses: [{ analysis, trace }]`. A mode shows their checks in its guide.
- **New:** plugin settings. Declare `settings` at the top level: the app shows the form, saves the values and gives them to your code as `ctx.settings`.
- **New:** the user can change the baud rate of a USB serial device. Your `baudRate` is the starting value.
- **New:** a plugin signed in this store installs without a question. Any other plugin asks first and shows what it can connect to.
- If you use presets, modes or plugin settings, set `minAppVersion: '0.8.0'`.

## 0.7.0

- First plugin API: devices, file parsers, analyses and exporters.
