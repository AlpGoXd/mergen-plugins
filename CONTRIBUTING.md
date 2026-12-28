# Send a plugin

## Write it

Give your AI assistant this link and say what you want to build:

```text
https://raw.githubusercontent.com/AlpGoXd/mergen-scope/main/docs/guide/plugin-reference-for-ai.md
```

Or read [Writing a plugin](https://github.com/AlpGoXd/mergen-scope/blob/main/docs/guide/writing-a-plugin.md). Try the plugin in the app before you send it.

## Send it

**With a pull request:** fork this repo and add one folder:

```text
plugins/<id>/<id>.plugin.js
plugins/<id>/README.md
```

`<id>` is the `id` inside your plugin.

## Choose a name

Say what the plugin does or which instrument it is for, in a few plain words. Capitalise only the first word, names and abbreviations.

| Kind | Name | `id` |
|---|---|---|
| Instrument | VNA bridge | `vna-bridge` |
| File import | VCD import | `vcd-import` |
| Analysis | Gain and phase | `gain-phase` |
| Export | MATLAB export | `matlab-export` |

Choose the `id` with care: a plugin with a new `id` is a new plugin, not an update.

**Without git:** [open a "Send a plugin" issue](../../issues/new?template=plugin.yml) and attach your files.

## The README of your plugin

Say what it does, how to use it, which instruments or files it works with, its limits and what you tested it on. The [Gain and phase](plugins/gain-phase/README.md) page is a good one to copy. Add these lines, matching your plugin's `version` and `minAppVersion`:

```text
- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0

License: MIT
```

Your plugin must set `minAppVersion`, the oldest Mergen Scope it works with.

`BSD-2-Clause`, `BSD-3-Clause`, `Apache-2.0`, `GPL-2.0-only`, `GPL-2.0-or-later`, `GPL-3.0-only` and `GPL-3.0-or-later` also work. A GPL plugin also needs the license text in `plugins/<id>/LICENSE`.

[Changes for plugin writers](CHANGELOG.md) lists what each Mergen Scope version added.

## Rules

- One plugin per pull request. Change nothing outside its folder.
- Readable code: no minified or obfuscated files.
- Check all data from the device or file (lengths, counts, number formats, timeouts).
- Ask only for the connections the plugin needs.
- The file is at most 1 MiB.
- To update, change your files and raise `version`. Updates come from the person who sent the plugin.

## Check it yourself

With [mergen-scope](https://github.com/AlpGoXd/mergen-scope) cloned next to this repo and Node 20 or newer:

```bash
node scripts/check.mjs
```

## Signing

You don't sign anything. Send your plugin as it is, and the maintainer does the rest:

1. You send the plugin.
2. The maintainer reads the code and checks it.
3. The maintainer signs it. This adds two comment lines at the end of the file and changes nothing else.
4. It is listed here, and the app shows it with a green ✔ **Reviewed by Mergen Scope**.

The signature belongs to that exact file. If one character changes, the app shows a yellow ⚠ **Not reviewed by Mergen Scope** instead. So each update is checked and signed again.

You can try your plugin in the app before it is signed. The app only asks before it installs it.
