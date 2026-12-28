// Checks every plugin folder with the app's own manifest rules, and writes the tables in README.md.
//
//   node scripts/check.mjs            check
//   node scripts/check.mjs --write    check, then rewrite the tables
//
// WARNING: loading a plugin runs its code (node:vm is not a security boundary).
// Read a submission before running this on your own computer.
//
// MERGEN_KIT  path to plugin-sdk/test-kit.mjs from a mergen-scope checkout
// --root DIR  repo to check (default: current folder)
// --base DIR  repo before the change; a changed plugin must raise its version
import { existsSync, lstatSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { unsigned } from './signature.mjs';

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const root = resolve(option('--root') ?? '.');
const base = option('--base');
const kit = resolve(process.env.MERGEN_KIT ?? '../mergen-scope/plugin-sdk/test-kit.mjs');
const { loadPlugin } = await import(pathToFileURL(kit).href);

const MAX_BYTES = 1024 * 1024;
const LICENSE = /^License:\s*(MIT|BSD-2-Clause|BSD-3-Clause|Apache-2\.0|GPL-[23]\.0-(?:only|or-later))\s*$/m;
const errors = [];
const rows = [];
const GROUPS = ['Instruments', 'Simulated instruments', 'File import', 'Analysis', 'Export', 'Simple screens', 'Other'];
/** The README heading a plugin goes under. One that does several things goes under the first. */
const groupOf = ({ contributes = {} }) => {
  const has = (kind) => contributes[kind]?.length > 0;
  if (has('devices')) return contributes.devices.every((device) => device.transport?.kind === 'none') ? 'Simulated instruments' : 'Instruments';
  return has('parsers') ? 'File import' : has('analyses') ? 'Analysis' : has('exporters') ? 'Export' : has('modes') || has('presets') ? 'Simple screens' : 'Other';
};
const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
};

/** Plugin text goes into Markdown, so nothing in it may act as Markdown or HTML. */
const cell = (value) => String(value).replace(/\s+/g, ' ').replace(/[\\`*_[\]<>|!&@#:]/g, (c) => `&#${c.charCodeAt(0)};`);

const plugins = join(root, 'plugins');
for (const id of readdirSync(plugins).sort()) {
  if (id === '.gitkeep') continue;
  const fail = (reason) => errors.push(`plugins/${id}: ${reason}`);
  const folder = join(plugins, id);
  if (!lstatSync(folder).isDirectory()) { fail('only plugin folders belong in plugins/.'); continue; }
  const file = `${id}.plugin.js`;
  const names = readdirSync(folder);
  const extra = names.filter((name) => name !== file && name !== 'README.md' && name !== 'LICENSE');
  if (extra.length) fail(`unexpected files: ${extra.join(', ')}.`);
  if (!names.includes(file) || !names.includes('README.md')) { fail(`needs ${file} and README.md.`); continue; }
  if ([file, 'README.md', 'LICENSE'].filter((name) => names.includes(name)).some((name) => !lstatSync(join(folder, name)).isFile())) { fail('links are not allowed.'); continue; }
  if (lstatSync(join(folder, file)).size > MAX_BYTES) { fail('the plugin is larger than 1 MiB.'); continue; }
  const readmeText = readFileSync(join(folder, 'README.md'), 'utf8').replace(/\r\n/g, '\n');
  const license = LICENSE.exec(readmeText)?.[1];
  if (!license) fail('README.md needs a "License:" line: MIT, BSD-2-Clause, BSD-3-Clause, Apache-2.0, GPL-2.0-only, GPL-2.0-or-later, GPL-3.0-only or GPL-3.0-or-later.');
  if (license?.startsWith('GPL') && !names.includes('LICENSE')) fail('a GPL plugin needs the license text in a LICENSE file in its folder.');

  let manifest;
  try {
    manifest = loadPlugin(join(folder, file));
  } catch (error) {
    fail(error?.message ?? String(error));
    continue;
  }
  if (manifest.id !== id) fail(`the plugin ID is "${manifest.id}", so the folder and file must use that name.`);
  if (!manifest.minAppVersion) fail('add minAppVersion to the plugin, for example \'0.8.0\'.');
  for (const line of [`- Version: ${manifest.version}`, `- Minimum Mergen Scope version: ${manifest.minAppVersion}`]) {
    if (!readmeText.split('\n').includes(line)) fail(`README.md needs the line "${line}".`);
  }

  const before = base && join(resolve(base), 'plugins', id, file);
  if (before && existsSync(before) && unsigned(readFileSync(before, 'utf8')) !== unsigned(readFileSync(join(folder, file), 'utf8'))) {
    const previous = loadPlugin(before).version;
    if (!newer(manifest.version, previous)) fail(`the file changed, so the version must be higher than ${previous}.`);
  }
  rows.push({ group: groupOf(manifest), name: manifest.name, text: `| [${cell(manifest.name)}](plugins/${id}/) | ${cell(manifest.description)} | ${cell(manifest.version)} | ${cell(manifest.minAppVersion ?? '')} | ${cell(manifest.author)} | ${license ?? ''} |` });
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`${rows.length} plugin(s) passed.`);

if (args.includes('--write')) {
  const readme = join(root, 'README.md');
  const tables = GROUPS.map((group) => [group, rows.filter((row) => row.group === group).sort((a, b) => a.name.localeCompare(b.name, 'en'))])
    .filter(([, members]) => members.length)
    .map(([group, members]) => [`### ${group}`, '', '| Plugin | What it does | Version | Minimum Mergen Scope version | Author | License |', '|---|---|---|---|---|---|', ...members.map((row) => row.text)].join('\n'));
  const list = tables.length ? tables.join('\n\n') : '_No plugins yet. [Send the first one](CONTRIBUTING.md)._';
  const text = readFileSync(readme, 'utf8');
  writeFileSync(readme, text.replace(/(<!-- plugins -->)[\s\S]*(<!-- \/plugins -->)/, (_, open, close) => `${open}\n${list}\n${close}`));
}
