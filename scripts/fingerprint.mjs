#!/usr/bin/env node
// Prints a fingerprint of everything the site pulls from its projects:
// the latest released version and the git blob/tree ids of the files that
// scripts/sync.mjs reads (README, CHANGELOG, BENCHMARK, pubspec, docs/) on each
// default branch. It costs two small API calls per project and clones nothing.
//
// The deploy workflow publishes this as /sync-state.json with every build, and
// a scheduled check rebuilds only when the live fingerprint differs from a
// fresh one. That keeps the site in sync with new releases and doc edits
// without any change to the project repos.
//
// Usage: node scripts/fingerprint.mjs [--out <file>]

import fs from 'node:fs';
import { projects } from '../projects.config.mjs';

const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

async function fetchJson(url, { optional = false, headers = {} } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': 'bitanon-portfolio-build', ...headers },
      });
      if (res.ok) return await res.json();
      if (res.status === 404 && optional) return null;
      throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      if (attempt === 3) throw new Error(`Failed to fetch ${url}: ${err.message}`);
      await new Promise((r) => setTimeout(r, attempt * 1000));
    }
  }
}

const gh = (path, opts = {}) =>
  fetchJson(`https://api.github.com/repos/${path}`, {
    ...opts,
    headers: {
      accept: 'application/vnd.github+json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  });

/**
 * The files scripts/sync.mjs turns into pages. Keep in sync with it.
 * pubspec.yaml lists the screenshots shown on the overview.
 */
const pageFiles = ['README.md', 'CHANGELOG.md', 'BENCHMARK.md', 'pubspec.yaml'];
const tracked = (project) => (e) =>
  (e.type === 'blob' && pageFiles.includes(e.path)) || (e.type === 'tree' && e.path === (project.docsDir || 'docs'));

async function projectState(project) {
  const onPub = (project.registry || 'pub') === 'pub';
  const pkg = project.pubPackage || project.name;
  const [tree, version] = await Promise.all([
    // Non-recursive: the docs/ tree id changes whenever anything under it does.
    gh(`${project.repo}/git/trees/HEAD`),
    onPub
      ? fetchJson(`https://pub.dev/api/packages/${pkg}`).then((p) => p.latest.version)
      : gh(`${project.repo}/releases/latest`, { optional: true }).then((r) => r?.tag_name ?? null),
  ]);
  const files = Object.fromEntries(
    tree.tree
      .filter(tracked(project))
      .map((e) => [e.path, e.sha])
      .sort(([a], [b]) => a.localeCompare(b)),
  );
  return [project.slug, { version, files }];
}

const state = Object.fromEntries(await Promise.all(projects.map(projectState)));
// The Toolbox engine (scripts/toolbox.mjs) is built from this repo's HEAD.
state['toolbox-engine'] = (await gh('bitanon/toolbox/commits/HEAD', { optional: true }))?.sha ?? null;
const json = JSON.stringify(state, null, 2) + '\n';

const outAt = process.argv.indexOf('--out');
if (outAt > 0) fs.writeFileSync(process.argv[outAt + 1], json);
else process.stdout.write(json);
