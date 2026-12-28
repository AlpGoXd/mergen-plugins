// Checks every plugin folder with the app's own manifest rules, and writes the table in README.md.
//
//   node scripts/check.mjs            check
//   node scripts/check.mjs --write    check, then rewrite the table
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
const LICENSE = /^License:\s*(MIT|BSD-2-Clause|BSD-3-Clause|Apache-2\.0)\s*$/m;
const errors = [];
const rows = [];
// A plugin with several kinds is listed under the first that applies.
const SECTIONS = [['devices', 'Instruments'], ['parsers', 'File formats'], ['analyses', 'Analyses'], ['exporters', 'Export formats']];

const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
};

/** Plugin text goes into Markdown, so nothing in it may act as Markdown or HTML. */
const cell = (value) => String(value).replace(/\s+/g, ' ').replace(/[\\`*_[\]<>|!&@#:]/g, (c) => `&#${c.charCodeAt(0)};`);

const connections = (manifest) => {
  const found = new Set((manifest.contributes.devices ?? []).flatMap(({ transport }) =>
    transport.kind === 'serial' ? ['USB serial'] : transport.kind === 'websocket' ? [`Local port ${transport.defaultPort}`] : []));
  return [...found].join(', ') || 'None';
};

const plugins = join(root, 'plugins');
for (const id of readdirSync(plugins).sort()) {
  if (id === '.gitkeep') continue;
  const fail = (reason) => errors.push(`plugins/${id}: ${reason}`);
  const folder = join(plugins, id);
  if (!lstatSync(folder).isDirectory()) { fail('only plugin folders belong in plugins/.'); continue; }
  const file = `${id}.plugin.js`;
  const names = readdirSync(folder);
  const extra = names.filter((name) => name !== file && name !== 'README.md');
  if (extra.length) fail(`unexpected files: ${extra.join(', ')}.`);
  if (!names.includes(file) || !names.includes('README.md')) { fail(`needs ${file} and README.md.`); continue; }
  if ([file, 'README.md'].some((name) => !lstatSync(join(folder, name)).isFile())) { fail('links are not allowed.'); continue; }
  if (lstatSync(join(folder, file)).size > MAX_BYTES) { fail('the plugin is larger than 1 MiB.'); continue; }
  const license = LICENSE.exec(readFileSync(join(folder, 'README.md'), 'utf8'))?.[1];
  if (!license) fail('README.md needs a line "License: MIT", "License: BSD-2-Clause", "License: BSD-3-Clause" or "License: Apache-2.0".');

  let manifest;
  try {
    manifest = loadPlugin(join(folder, file));
  } catch (error) {
    fail(error?.message ?? String(error));
    continue;
  }
  if (manifest.id !== id) fail(`the plugin ID is "${manifest.id}", so the folder and file must use that name.`);

  const before = base && join(resolve(base), 'plugins', id, file);
  if (before && existsSync(before) && unsigned(readFileSync(before, 'utf8')) !== unsigned(readFileSync(join(folder, file), 'utf8'))) {
    const previous = loadPlugin(before).version;
    if (!newer(manifest.version, previous)) fail(`the file changed, so the version must be higher than ${previous}.`);
  }
  const section = SECTIONS.find(([kind]) => manifest.contributes[kind]?.length)?.[1];
  rows.push({ section, line: `| [${cell(manifest.name)}](plugins/${id}/${file}) | ${cell(manifest.description)} | ${cell(connections(manifest))} | ${cell(manifest.version)} | ${cell(manifest.author)} | ${license ?? ''} |` });
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`${rows.length} plugin(s) passed.`);

if (args.includes('--write')) {
  const readme = join(root, 'README.md');
  const table = rows.length
    ? SECTIONS.map(([, title]) => {
      const lines = rows.filter((row) => row.section === title).map((row) => row.line);
      return lines.length ? [`### ${title}`, '', '| Plugin | What it does | Connects to | Version | Author | License |', '|---|---|---|---|---|---|', ...lines].join('\n') : '';
    }).filter(Boolean).join('\n\n')
    : '_No plugins yet. [Send the first one](CONTRIBUTING.md)._';
  const text = readFileSync(readme, 'utf8');
  writeFileSync(readme, text.replace(/(<!-- plugins -->)[\s\S]*(<!-- \/plugins -->)/, (_, open, close) => `${open}\n${table}\n${close}`));
}
