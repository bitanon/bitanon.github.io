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
// When the README's demo picture is the output of an example program (its
// caption links example/<name>.dart, see `demoProgram` in sync.mjs), that
// program is run too, from the same archive, and its output is saved as
// `demo.output`: the overview page shows it as text in the site's theme, which
// reads at any width, instead of the picture.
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
// What the README's demo program printed, kept beside (not in) the cached
// reference, which api-docs.mjs copies to the site as it is.
const demoFile = (slug) => path.join(outRoot, `${slug}.demo.txt`);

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

// Longest demo output shown as text; a longer one keeps the picture.
const MAX_DEMO_LINES = 80;

/**
 * Runs the demo program in the extracted package and saves what it prints to
 * `file`. A program that fails, is slow or prints too much (or control
 * codes) is left out: the page then keeps the picture.
 */
function runDemo(src, program, file) {
  if (!fs.existsSync(path.join(src, program))) {
    warn(`${program} is not in the published package; the page keeps the picture`);
    return;
  }
  try {
    const text = execFileSync('dart', ['run', program], {
      cwd: src,
      encoding: 'utf8',
      timeout: 120_000,
      maxBuffer: 1 << 20,
      stdio: ['ignore', 'pipe', 'pipe'],
    }).replace(/\s+$/, '');
    const lines = text.split('\n');
    if (!text || lines.length > MAX_DEMO_LINES || /[\x00-\x08\x0b-\x1f\x7f]/.test(text))
      throw new Error(`unexpected output (${lines.length} lines)`);
    fs.writeFileSync(file, text + '\n');
  } catch (e) {
    warn(`${program}: ${e.message.split('\n')[0]}; the page keeps the picture`);
  }
}

async function generate(project, dart) {
  const pkg = project.pubPackage;
  const version = project.version;
  const program = project.demo?.program ?? null;
  const out = path.join(outRoot, project.slug);
  const stamp = `${pkg}@${version} dart@${dart} demo@${program ?? '-'}`;
  const stampFile = path.join(out, '.stamp');
  if (fs.existsSync(stampFile) && fs.readFileSync(stampFile, 'utf8') === stamp) {
    log(`${pkg} ${version}: cached`);
    return true;
  }

  const src = path.join(srcRoot, project.slug);
  fs.rmSync(src, { recursive: true, force: true });
  fs.rmSync(out, { recursive: true, force: true });
  fs.rmSync(demoFile(project.slug), { force: true });
  fs.mkdirSync(src, { recursive: true });

  const archive = path.join(srcRoot, `${pkg}-${version}.tar.gz`);
  await download(`https://pub.dev/api/archives/${pkg}-${version}.tar.gz`, archive);
  execFileSync('tar', ['-xzf', archive, '-C', src]);
  fs.rmSync(archive);

  const run = (args) => execFileSync('dart', args, { cwd: src, stdio: ['ignore', 'pipe', 'inherit'] });
  run(['pub', 'get']);
  run(['doc', '--output', out]);
  if (!fs.existsSync(path.join(out, 'index.html'))) throw new Error('dart doc produced no index.html');
  if (program) runDemo(src, program, demoFile(project.slug));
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
      if (await generate(p, dart)) {
        p.links.api = `${p.slug}/api/`;
        const demo = demoFile(p.slug);
        if (p.demo?.program && fs.existsSync(demo)) {
          p.demo.output = fs.readFileSync(demo, 'utf8').replace(/\s+$/, '');
          p.demo.command = `dart run ${p.demo.program}`;
          // The demo is also the first of the overview's pictures.
          const shot = p.screenshots?.find((s) => s.src === p.demo.src);
          if (shot) Object.assign(shot, { output: p.demo.output, command: p.demo.command, program: p.demo.program });
        }
      }
    } catch (e) {
      fail(`${p.pubPackage}: ${e.message}`);
    }
  }
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}
