#!/usr/bin/env node
// Builds the Toolbox engine (github.com/bitanon/toolbox, a small Dart package
// over convertlib, hashlib and cipherlib) into JavaScript for /toolbox/.
//
// The engine source is a shallow clone of the repo's default branch, or
// $LOCAL_REPOS_DIR/toolbox when that is set (as in scripts/sync.mjs).
//
// Every build resolves the newest published library versions (no lockfile is
// committed), runs the engine's known-answer tests on the Dart VM, then
// compiles web/main.dart with dart2js. The result goes to
// public/toolbox/engine.<hash>.js, and src/data/generated/toolbox.json tells
// the pages its file name and the library versions inside it.
//
// When the engine repo has the `bitanon` command (bin/bitanon.dart), its tool
// list is read from `bitanon mcp` (the MCP tools/list answer) into
// toolbox.json too, for the reference on /toolbox/cli/.
//
// The output is cached in .cache/toolbox/ by source, versions and SDK, so a
// rebuild without changes skips the work. Without a Dart SDK this is a
// warning locally (the Toolbox pages say the engine is missing) but a hard
// failure in CI.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'bitanon/toolbox';
const cacheDir = path.join(root, '.cache', 'toolbox');
const localReposDir = process.env.LOCAL_REPOS_DIR ? path.resolve(process.env.LOCAL_REPOS_DIR) : null;
const pkg = localReposDir ? path.join(localReposDir, 'toolbox') : path.join(cacheDir, 'src');
const publicDir = path.join(root, 'public', 'toolbox');
const dataFile = path.join(root, 'src', 'data', 'generated', 'toolbox.json');
const strict = !!process.env.CI;
const LIBS = ['convertlib', 'hashlib', 'cipherlib'];

const log = (...a) => console.log('[toolbox]', ...a);

function writeData(data) {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2) + '\n');
}

function fail(msg) {
  if (strict) {
    console.error(`[toolbox] error: ${msg}`);
    process.exit(1);
  }
  console.warn(`[toolbox] warning: ${msg}. The Toolbox pages will say the engine is missing.`);
  writeData({ engine: null, versions: {}, error: msg });
  process.exit(0);
}

const dart = (args, opts = {}) => execFileSync('dart', args, { cwd: pkg, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });

let sdk;
try {
  sdk = dart(['--version'], { cwd: root }).trim();
} catch {
  fail('no Dart SDK on PATH');
}

if (localReposDir) {
  if (!fs.existsSync(path.join(pkg, 'pubspec.yaml'))) fail(`no engine at ${pkg}`);
  log(`using local checkout ${pkg}`);
} else {
  fs.rmSync(pkg, { recursive: true, force: true });
  fs.mkdirSync(cacheDir, { recursive: true });
  try {
    execFileSync('git', ['clone', '--depth=1', `https://github.com/${REPO}.git`, pkg], { stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    fail(`could not clone ${REPO}:\n${e.stderr || e.message}`);
  }
  const sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: pkg, encoding: 'utf8' }).trim();
  log(`cloned ${REPO} (${sha})`);
}

// Newest published versions within the pubspec constraints.
try {
  dart(['pub', 'upgrade']);
} catch (e) {
  fail(`dart pub upgrade failed:\n${e.stderr || e.message}`);
}

const lock = fs.readFileSync(path.join(pkg, 'pubspec.lock'), 'utf8');
const versions = Object.fromEntries(
  LIBS.map((name) => {
    const m = lock.match(new RegExp(`\\n  ${name}:\\n(?:    .*\\n)*?    version: "([^"]+)"`));
    return [name, m ? m[1] : null];
  }),
);

// Cache key: engine sources + resolved versions + SDK.
const hash = createHash('sha256');
for (const dir of ['lib', 'web', 'test', 'bin'].filter((d) => fs.existsSync(path.join(pkg, d)))) {
  for (const f of fs.readdirSync(path.join(pkg, dir), { recursive: true }).sort()) {
    const p = path.join(pkg, dir, String(f));
    if (fs.statSync(p).isFile()) hash.update(`${dir}/${f}\n`).update(fs.readFileSync(p));
  }
}
hash.update(fs.readFileSync(path.join(pkg, 'pubspec.yaml'))).update(JSON.stringify(versions)).update(sdk);
const key = hash.digest('hex').slice(0, 12);
const cached = path.join(cacheDir, `engine.${key}.js`);
const cachedCli = path.join(cacheDir, `cli.${key}.json`);

if (fs.existsSync(cached)) {
  log(`engine up to date (${key})`);
} else {
  log(`testing the engine against ${LIBS.map((l) => `${l} ${versions[l]}`).join(', ')}`);
  try {
    dart(['test', '-p', 'vm', '--reporter', 'failures-only']);
  } catch (e) {
    fail(`engine tests failed:\n${e.stdout || ''}${e.stderr || e.message}`);
  }
  log('compiling to JavaScript');
  fs.mkdirSync(cacheDir, { recursive: true });
  try {
    dart(['compile', 'js', '-O2', '--no-source-maps', 'web/main.dart', '-o', cached]);
  } catch (e) {
    fail(`dart compile js failed:\n${e.stdout || ''}${e.stderr || e.message}`);
  }
  // dart2js writes a .deps file next to the output; it is not needed.
  fs.rmSync(`${cached}.deps`, { force: true });
  // The same known answers, now from the JavaScript the site will ship.
  try {
    execFileSync('node', [path.join(pkg, 'tool', 'check_js.mjs'), cached], { stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    fs.rmSync(cached, { force: true });
    fail(`JavaScript checks failed:\n${e.stdout || ''}${e.stderr || e.message}`);
  }
}

// The `bitanon` command's tools, as its MCP server lists them.
let cli = null;
if (fs.existsSync(path.join(pkg, 'bin', 'bitanon.dart'))) {
  if (!fs.existsSync(cachedCli)) {
    log('reading the bitanon command\'s tool list');
    const input = [
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'bitanon.dev', version: '1' } } },
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    ].map((m) => JSON.stringify(m)).join('\n') + '\n';
    try {
      const out = dart(['run', 'bin/bitanon.dart', 'mcp'], { input, stdio: ['pipe', 'pipe', 'pipe'] });
      const [init, list] = out.trim().split('\n').map((l) => JSON.parse(l));
      fs.writeFileSync(cachedCli, JSON.stringify({ version: init.result.serverInfo.version, tools: list.result.tools }));
    } catch (e) {
      fail(`bitanon mcp failed:\n${e.stdout || ''}${e.stderr || e.message}`);
    }
  }
  cli = JSON.parse(fs.readFileSync(cachedCli, 'utf8'));
}

// Every choice the operations take, with display names, from the engine the
// site ships: the tool pages build their menus from it, so a hash, mode or
// format the engine adds appears without being listed here too.
let options = null;
try {
  const probe = `globalThis.self = globalThis; require(${JSON.stringify(cached)}); process.stdout.write(self.bitanonToolbox('options', '{}'));`;
  const r = JSON.parse(execFileSync('node', ['-e', probe], { encoding: 'utf8' }));
  if (r.ok) {
    delete r.ok;
    options = r;
  }
} catch {
  /* an engine without the options op: the pages keep their own lists */
}
if (!options) log('warning: the engine has no options list; the pages use their built-in menus');

// Publish under a content-addressed name, so browsers never mix an old engine
// with new pages.
fs.mkdirSync(publicDir, { recursive: true });
for (const f of fs.readdirSync(publicDir)) {
  if (/^engine\.[0-9a-f]+\.js$/.test(f)) fs.rmSync(path.join(publicDir, f));
}
const engine = `engine.${key}.js`;
fs.copyFileSync(cached, path.join(publicDir, engine));
writeData({ engine, versions, sdk: sdk.replace(/^Dart SDK version: /, '').split(' ')[0], cli, options });
log(`wrote public/toolbox/${engine} (${Math.round(fs.statSync(cached).size / 1024)} KB)`);
