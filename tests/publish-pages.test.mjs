import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gitRunner, publishPages } from '../scripts/publish-pages.mjs';
import { fileURLToPath } from 'node:url';

// Integration coverage: real local Git repositories and filesystem; no network,
// SSH server, credentials or GitHub account.
async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'pwa-pages-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const repository = path.join(root, 'remote.git');
  const artifactDirectory = path.join(root, 'dist');
  await mkdir(artifactDirectory);
  await writeFile(path.join(artifactDirectory, 'index.html'), 'first version');
  execFileSync('git', ['init', '--bare', repository], { stdio: 'pipe' });
  const events = [];
  const audit = (label, fields) => events.push({ label, ...fields });
  const git = gitRunner({ keyFile: path.join(root, 'unused-key'), knownHostsFile: path.join(root, 'unused-hosts') }, audit);
  return { repository, artifactDirectory, revision: 'a'.repeat(40), temporaryRoot: path.join(root, 'work'), git, audit, events };
}

test('Pages publication creates a branch, replaces removed files and preserves history', async t => {
  const f = await fixture(t);
  assert.equal(f.git(['ls-remote', '--heads', f.repository, 'gh-pages']), '');
  await writeFile(path.join(f.artifactDirectory, 'obsolete.txt'), 'old asset');
  await publishPages(f, f.git, f.audit);
  const first = f.git(['--git-dir=' + f.repository, 'rev-parse', 'gh-pages']);
  assert.equal(f.git(['--git-dir=' + f.repository, 'show', 'gh-pages:index.html']), 'first version');
  await rm(path.join(f.artifactDirectory, 'obsolete.txt'));
  await writeFile(path.join(f.artifactDirectory, 'index.html'), 'second version');
  f.revision = 'b'.repeat(40);
  await publishPages(f, f.git, f.audit);
  assert.equal(f.git(['--git-dir=' + f.repository, 'rev-parse', 'gh-pages^']), first);
  assert.equal(f.git(['--git-dir=' + f.repository, 'show', 'gh-pages:index.html']), 'second version');
  assert.equal(f.git(['--git-dir=' + f.repository, 'show', 'gh-pages:build-revision.txt']), f.revision);
  assert.ok(!f.git(['--git-dir=' + f.repository, 'ls-tree', '--name-only', 'gh-pages']).includes('obsolete.txt'));
  const second = f.git(['--git-dir=' + f.repository, 'rev-parse', 'gh-pages']);
  await publishPages(f, f.git, f.audit);
  assert.equal(f.git(['--git-dir=' + f.repository, 'rev-parse', 'gh-pages']), second);
  assert.ok(f.events.some(event => event.label === 'pages-publication-unchanged'));
});

test('dry-run makes no Git calls or artifact changes', async t => {
  const f = await fixture(t);
  const calls = [];
  await publishPages({ ...f, dryRun: true }, args => calls.push(args), f.audit);
  assert.deepEqual(calls, []);
  assert.equal(await readFile(path.join(f.artifactDirectory, 'index.html'), 'utf8'), 'first version');
  await assert.rejects(readFile(path.join(f.artifactDirectory, 'build-revision.txt')), { code: 'ENOENT' });
});

test('missing site and invalid revision fail before contacting the remote', async t => {
  const f = await fixture(t);
  const calls = [];
  await assert.rejects(publishPages({ ...f, revision: 'main' }, args => calls.push(args), f.audit), /full source revision/);
  await rm(path.join(f.artifactDirectory, 'index.html'));
  await assert.rejects(publishPages(f, args => calls.push(args), f.audit), { code: 'ENOENT' });
  assert.deepEqual(calls, []);
});

test('a rejected push fails publication and produces no success event', async t => {
  const f = await fixture(t);
  const git = (args, options) => {
    if (args.includes('push')) throw new Error('remote rejected the update');
    return f.git(args, options);
  };
  await assert.rejects(publishPages(f, git, f.audit), /remote rejected/);
  assert.ok(!f.events.some(event => event.label === 'pages-publication-complete'));
  assert.equal(f.git(['ls-remote', '--heads', f.repository, 'gh-pages']), '');
});

test('authentication check opens the write transport without changing remote refs or artifacts', async t => {
  const f = await fixture(t);
  const sourceDirectory = path.join(f.temporaryRoot, 'source');
  await mkdir(f.temporaryRoot);
  f.git(['init', sourceDirectory]);
  f.git(['-C', sourceDirectory, 'commit', '--allow-empty', '-m', 'source fixture']);
  const revision = f.git(['-C', sourceDirectory, 'rev-parse', 'HEAD']);
  assert.equal(f.git(['ls-remote', f.repository]), '');
  await publishPages({ ...f, checkAuth: true, sourceDirectory, revision }, f.git, f.audit);
  assert.equal(f.git(['ls-remote', f.repository]), '');
  assert.equal(await readFile(path.join(f.artifactDirectory, 'index.html'), 'utf8'), 'first version');
  await assert.rejects(readFile(path.join(f.artifactDirectory, 'build-revision.txt')), { code: 'ENOENT' });
  assert.ok(f.events.some(event => event.label === 'pages-authentication-verified'));
  assert.ok(!f.events.some(event => event.label === 'pages-publication-complete'));
});

test('rejected authentication remains a failure and cannot produce a readiness success', async t => {
  const f = await fixture(t);
  const denied = () => { throw new Error('key is read-only'); };
  await assert.rejects(publishPages({ ...f, checkAuth: true, sourceDirectory: f.temporaryRoot }, denied, f.audit), /read-only/);
  assert.ok(!f.events.some(event => event.label === 'pages-authentication-verified'));
  assert.equal(f.git(['ls-remote', f.repository]), '');
});

test('CLI dry-run works before the secret directory exists', async t => {
  const f = await fixture(t);
  const root = fileURLToPath(new URL('../', import.meta.url));
  const config = path.join(f.temporaryRoot, 'pages.json');
  await mkdir(f.temporaryRoot);
  await writeFile(config, JSON.stringify({ repository: 'git@github.com:npomfret/pwa-instructions.git',
    keyFile: path.join(f.temporaryRoot, 'missing-directory/key'), knownHostsFile: '.teamcity/github-known-hosts' }));
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  const log = execFileSync(process.execPath, ['scripts/publish-pages.mjs', '--config', config,
    '--artifact-directory', f.artifactDirectory, '--revision', revision, '--dry-run'], { cwd: root, encoding: 'utf8' }).trim();
  const records = (await readFile(log, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
  assert.ok(records.some(record => record.label === 'pages-publication-planned'));
  assert.ok(!records.some(record => record.label === 'pages-publication-failed'));
  assert.equal(f.git(['ls-remote', '--heads', f.repository, 'gh-pages']), '');
});
