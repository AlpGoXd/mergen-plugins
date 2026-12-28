// Keep the wire format and signed messages in sync with mergen-scope/src/domain/plugin-signature.ts.
import { createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, realpathSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

export const MAX_SERIAL = 0x7fffffff;
const CERTIFICATE_CONTEXT = 'mergen-plugin-certificate-v1\n';
const PLUGIN_CONTEXT = 'mergen-plugin-v2\n';
const SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');
const FOOTER_LINE = /^\/\/ mergen-(?:certificate|signature):/;

/** Strip trailing review metadata, including the legacy signature-only format. */
export function unsigned(source) {
  const lines = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trimEnd().split('\n');
  while (FOOTER_LINE.test(lines.at(-1) ?? '')) lines.pop();
  return lines.join('\n').trimEnd() + '\n';
}

export function exportPublicKey(privateKey) {
  return createPublicKey(privateKey).export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64');
}

export function unlockKey(pem, passphrase) {
  if (!pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----\n') && !pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----\r\n')) {
    throw new Error('Expected an encrypted PKCS#8 private key.');
  }
  const key = createPrivateKey({ key: pem, format: 'pem', passphrase });
  if (key.asymmetricKeyType !== 'ed25519') throw new Error('Expected an Ed25519 key.');
  return key;
}

function decode(base64, bytes) {
  if (typeof base64 !== 'string' || base64.length !== Math.ceil(bytes / 3) * 4) {
    throw new Error('Invalid Ed25519 field length.');
  }
  const decoded = Buffer.from(base64, 'base64');
  if (decoded.length !== bytes || decoded.toString('base64') !== base64) {
    throw new Error('Invalid Ed25519 field encoding.');
  }
  return decoded;
}

function certificateMessage(serial, publicKey) {
  return Buffer.from(CERTIFICATE_CONTEXT + serial + '\n' + publicKey + '\n');
}

export function makeSigningBundle(root, serial, passphrase) {
  const { privateKey: key } = generateKeyPairSync('ed25519');
  const publicKey = exportPublicKey(key);
  return JSON.stringify({
    serial,
    root: exportPublicKey(root),
    publicKey,
    rootSignature: sign(null, certificateMessage(serial, publicKey), root).toString('base64'),
    privateKey: key.export({ format: 'pem', type: 'pkcs8', cipher: 'aes-256-cbc', passphrase }),
  }, null, 2) + '\n';
}

export function readSigningBundle(path) {
  if (statSync(path).size > 4096) throw new Error('Signing bundle exceeds 4 KiB.');
  const bundle = JSON.parse(readFileSync(path, 'utf8'));
  if (!bundle || !Number.isInteger(bundle.serial) || bundle.serial < 1 || bundle.serial > MAX_SERIAL ||
      typeof bundle.privateKey !== 'string' || bundle.privateKey.length > 2048) {
    throw new Error('Invalid signing bundle.');
  }
  decode(bundle.publicKey, 32);
  const root = createPublicKey({
    key: Buffer.concat([SPKI_PREFIX, decode(bundle.root, 32)]),
    format: 'der',
    type: 'spki',
  });
  if (!verify(null, certificateMessage(bundle.serial, bundle.publicKey), root, decode(bundle.rootSignature, 64))) {
    throw new Error('The signing certificate is invalid.');
  }
  return bundle;
}

export function signSource(source, bundle, key) {
  const certificate = '// mergen-certificate: ' + bundle.serial + ' ' + bundle.publicKey + ' ' + bundle.rootSignature;
  const payload = unsigned(source) + certificate + '\n';
  const signature = sign(null, Buffer.from(PLUGIN_CONTEXT + payload), key).toString('base64');
  return payload + '// mergen-signature: ' + signature + '\n';
}

function outsideRepository(path) {
  const absolute = resolve(path);
  const parent = realpathSync(dirname(absolute));
  for (let dir = parent; ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.git'))) throw new Error('Choose a key path outside the repository: ' + path);
    if (dirname(dir) === dir) return join(parent, basename(absolute));
  }
}

export function writeNewKeys(entries) {
  const destinations = entries.map(([path, contents]) => [outsideRepository(path), contents]);
  const opened = [];
  let complete = false;
  try {
    for (const [path] of destinations) {
      opened.push({ path, fd: openSync(path, 'wx', 0o600) });
    }
    for (const [index, { fd }] of opened.entries()) writeFileSync(fd, destinations[index][1]);
    complete = true;
  } finally {
    for (const { fd } of opened) closeSync(fd);
    if (!complete) {
      for (const { path } of opened) unlinkSync(path);
    }
  }
}

export async function newPassphrase(label, other) {
  const passphrase = await ask('New ' + label + ' passphrase (12 characters or more): ');
  if (passphrase.length < 12) throw new Error('The passphrase is too short.');
  if (passphrase === other) throw new Error('Use different passphrases for the root and signing keys.');
  if (await ask('Repeat the passphrase: ') !== passphrase) throw new Error('The two passphrases differ.');
  return passphrase;
}

/** Reads a passphrase without showing it. Piped input is read as one line per question. */
let piped;
export async function ask(question) {
  process.stdout.write(question);
  if (!process.stdin.isTTY) {
    if (!piped) {
      let text = '';
      for await (const chunk of process.stdin) text += chunk;
      piped = text.split(/\r?\n/);
    }
    process.stdout.write('\n');
    return piped.shift() ?? '';
  }
  return new Promise((done) => {
    let text = '';
    process.stdin.setRawMode(true);
    process.stdin.setEncoding('utf8');
    const read = (chunk) => {
      for (const char of chunk) {
        if (char === '\u0003') process.exit(1);
        if (char === '\r' || char === '\n') {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.off('data', read);
          process.stdout.write('\n');
          done(text);
          return;
        }
        text = char === '\u007f' || char === '\b' ? text.slice(0, -1) : text + char;
      }
    };
    process.stdin.on('data', read);
    process.stdin.resume();
  });
}
