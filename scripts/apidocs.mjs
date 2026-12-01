#!/usr/bin/env node
// Generates each pub.dev project's API reference with `dart doc`.
//
// Runs after scripts/sync.mjs. For every project with a published version it
// downloads that exact version's archive from pub.dev (so the reference
// matches what users install and what pub.dev shows), runs `dart pub get` and
// `dart doc`, and writes the HTML to .cache/apidocs/<slug>/. The Astro
// integration in src/integrations/api-docs.mjs then copies it to
// /<slug>/api/ with the site header and theme applied.
//
// Output is cached per package version and Dart SDK, so a rebuild without a
// new release skips the work. When it succeeds, `links.api` is set in
// src/data/generated/projects.json and the site links to the hosted pages;
// otherwise the links stay on pub.dev.
//
// Without a Dart SDK this is a warning locally (the site still builds, linking
// to pub.dev) but a hard failure in CI, so a deploy never silently drops the
// hosted reference.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataFile = path.join(root, 'src', 'data', 'generated', 'projects.json');
const outRoot = path.join(root, '.cache', 'apidocs');
const srcRoot = path.join(root, '.cache', 'apisrc');
const strict = !!process.env.CI;

const log = (...a) => console.log('[apidocs]', ...a);
const warn = (...a) => console.warn('[apidocs] warning:', ...a);

function fail(msg) {
  if (strict) {
    console.error(`[apidocs] error: ${msg}`);
    process.exit(1);
  }
  warn(`${msg}. Linking to pub.dev instead.`);
}

function dartVersion() {
  try {
    return execFileSync('dart', ['--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
      .trim()
      .replace(/^Dart SDK version:\s*/, '')
      .split(' ')[0];
  } catch {
    return null;
  }
}

async function download(url, file) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'bitanon-portfolio-build' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      return;
    } catch (e) {
      if (attempt === 3) throw new Error(`${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, attempt * 1000));
    }
  }
}

async function generate(project, dart) {
  const pkg = project.pubPackage;
  const version = project.version;
  const out = path.join(outRoot, project.slug);
  const stamp = `${pkg}@${version} dart@${dart}`;
  const stampFile = path.join(out, '.stamp');
  if (fs.existsSync(stampFile) && fs.readFileSync(stampFile, 'utf8') === stamp) {
    log(`${pkg} ${version}: cached`);
    return true;
  }

  const src = path.join(srcRoot, project.slug);
  fs.rmSync(src, { recursive: true, force: true });
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(src, { recursive: true });

  const archive = path.join(srcRoot, `${pkg}-${version}.tar.gz`);
  await download(`https://pub.dev/api/archives/${pkg}-${version}.tar.gz`, archive);
  execFileSync('tar', ['-xzf', archive, '-C', src]);
  fs.rmSync(archive);

  const run = (args) => execFileSync('dart', args, { cwd: src, stdio: ['ignore', 'pipe', 'inherit'] });
  run(['pub', 'get']);
  run(['doc', '--output', out]);
  if (!fs.existsSync(path.join(out, 'index.html'))) throw new Error('dart doc produced no index.html');
  fs.writeFileSync(stampFile, stamp);
  log(`${pkg} ${version}: generated`);
  return true;
}

const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
const targets = data.projects.filter((p) => p.registry === 'pub' && p.version);

const dart = targets.length ? dartVersion() : null;
if (targets.length && !dart) {
  fail('no Dart SDK on PATH, so the API reference was not generated');
} else {
  for (const p of targets) {
    try {
      if (await generate(p, dart)) p.links.api = `${p.slug}/api/`;
    } catch (e) {
      fail(`${p.pubPackage}: ${e.message}`);
    }
  }
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}
