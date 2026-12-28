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

**Without git:** [open a "Send a plugin" issue](../../issues/new?template=plugin.yml) and attach your files.

## The README of your plugin

Say what it does, which instruments or files it works with and what you tested it on. Add these lines, matching your plugin's `version` and `minAppVersion`:

```text
- Version: 1.0.0
- Minimum Mergen Scope version: 0.8.0

License: MIT
```

Your plugin must set `minAppVersion`, the oldest Mergen Scope it works with.

`BSD-2-Clause`, `BSD-3-Clause`, `Apache-2.0`, `GPL-2.0-only`, `GPL-2.0-or-later`, `GPL-3.0-only` and `GPL-3.0-or-later` also work. A GPL plugin also needs the license text in `plugins/<id>/LICENSE`.

[Changes for plugin writers](CHANGELOG.md) lists what each Mergen Scope version added.

## Signing

Send your plugin without signing metadata. After review, the maintainer can add an offline-verifiable certificate and signature as comments at the end of the JavaScript file. Any plugin that otherwise passes install validation can install and run.

Once a copy of the app sees a newer certificate from the same root, signatures under older certificates lose their review mark. A copy that has never seen the newer certificate can still accept old signatures. If the root key is lost or stolen, replacing it requires an app release.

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
