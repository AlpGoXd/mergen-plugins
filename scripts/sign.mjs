// Signs plugins you have reviewed, using only the signing bundle.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { ask, exportPublicKey, readSigningBundle, signSource, unlockKey } from './signature.mjs';

const [flag, signingPath, ...args] = process.argv.slice(2);
if (flag !== '--key' || !signingPath || !args.length || (args.includes('--all') && args.length !== 1)) {
  throw new Error('Usage: node scripts/sign.mjs --key <signing.json> <plugin-folder... | --all>');
}
const folders = args[0] === '--all'
  ? readdirSync('plugins', { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => join('plugins', entry.name))
  : args;

const bundle = readSigningBundle(signingPath);
const key = unlockKey(bundle.privateKey, await ask('Signing key passphrase: '));
if (exportPublicKey(key) !== bundle.publicKey) throw new Error('The private key does not match its certificate.');

const maxBytes = 1024 * 1024;
for (const folder of folders) {
  const file = join(folder, basename(resolve(folder)) + '.plugin.js');
  if (statSync(file).size > maxBytes) throw new Error(file + ' exceeds 1 MiB.');
  const source = readFileSync(file, 'utf8');
  const signed = signSource(source, bundle, key);
  if (Buffer.byteLength(signed) > maxBytes) throw new Error(file + ' would exceed 1 MiB after signing.');
  if (signed === source) {
    console.log('already signed ', file);
  } else {
    writeFileSync(file, signed);
    console.log('signed         ', file);
  }
}
