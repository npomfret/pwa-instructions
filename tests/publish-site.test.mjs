import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { artifactBundle, publishSite, sshTransport } from '../scripts/publish-site.mjs';

// Integration fixtures use the real filesystem. SSH/HTTPS are injected, with no
// network, real host, credential, server state or GitHub dependency.
async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'pwa-site-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(path.join(directory, 'assets'));
  await writeFile(path.join(directory, 'index.html'), '<script src="./assets/example.js"></script>');
  await writeFile(path.join(directory, 'assets/example.js'), 'console.log("example");');
  const revision = 'a'.repeat(40);
  const events = [], requests = [];
  const audit = (label, fields) => events.push({ label, ...fields });
  let published;
  const transport = (request, payload) => {
    requests.push(request);
    if (payload) published = JSON.parse(payload);
  };
  const fetchArtifact = async url => {
    const name = decodeURIComponent(url.pathname.replace('/pwa-instructions/', ''));
    const entry = published.files.find(file => file.path === name);
    return new Response(entry ? Buffer.from(entry.data, 'base64') : '', { status: entry ? 200 : 404 });
  };
  return { directory, revision, attempt: 'c'.repeat(32), publicUrl: 'https://example.test/pwa-instructions/', events, requests, audit, transport, fetchArtifact };
}

test('publication verifies every public artifact and exact source marker', async t => {
  const f = await fixture(t);
  await publishSite(f, f.transport, f.fetchArtifact, f.audit);
  assert.equal(f.requests.length, 1);
  assert.match(f.requests[0], /^publish a{40} [0-9a-f]{64} c{32}$/);
  assert.equal(f.events.at(-1).label, 'site-publication-verified');
  assert.equal(f.events.at(-1).files, 3);
});

test('dry run needs no credentials, transport or HTTP request', async t => {
  const f = await fixture(t);
  await publishSite({ ...f, dryRun: true }, () => assert.fail('transport called'), () => assert.fail('HTTP called'), f.audit);
  assert.equal(f.events.at(-1).label, 'site-publication-planned');
});

test('wrong public content rolls back and never reports publication verified', async t => {
  const f = await fixture(t);
  await assert.rejects(publishSite(f, f.transport, async () => new Response('stale artifact'), f.audit), /Public artifact differs/);
  assert.deepEqual(f.requests.map(request => request.split(' ')[0]), ['publish', 'rollback']);
  assert.ok(!f.events.some(event => event.label === 'site-publication-verified'));
});

test('HTTP failure rolls back, preserving the original failure', async t => {
  const f = await fixture(t);
  await assert.rejects(publishSite(f, f.transport, async () => new Response('', { status: 404 }), f.audit), /HTTP 404/);
  assert.equal(f.requests.at(-1), `rollback ${f.revision} ${f.attempt}`);
});

test('rollback refusal preserves both failures', async t => {
  const f = await fixture(t);
  const transport = (request, payload) => {
    if (request.startsWith('rollback')) throw new Error('current revision changed');
    f.transport(request, payload);
  };
  await assert.rejects(publishSite(f, transport, async () => new Response('wrong'), f.audit), error => {
    assert.ok(error instanceof AggregateError);
    assert.match(error.errors[0].message, /Public artifact differs/);
    assert.match(error.errors[1].message, /current revision changed/);
    return true;
  });
});

test('invalid revision, missing index and symlinks fail before SSH', async t => {
  const f = await fixture(t);
  await assert.rejects(artifactBundle(f.directory, 'main'), /full source revision/);
  await rm(path.join(f.directory, 'index.html'));
  await assert.rejects(artifactBundle(f.directory, f.revision), /index.html/);
  await writeFile(path.join(f.directory, 'index.html'), 'example');
  await symlink('/etc/passwd', path.join(f.directory, 'linked-secret'));
  await assert.rejects(artifactBundle(f.directory, f.revision), /symbolic link/);
  assert.equal(f.requests.length, 0);
});

test('SSH identity is explicit and authentication failures remain failures', () => {
  let called;
  const transport = sshTransport({ host: 'pwa-publish@host.test', keyFile: '/private/key', knownHostsFile: '/public/pin' },
    () => {}, (command, args, options) => {
      called = { command, args, options };
      return { status: 255, stderr: 'Permission denied', stdout: '' };
    });
  assert.throws(() => transport('publish source digest', Buffer.from('artifact')), /Permission denied/);
  assert.ok(called.args.includes('IdentityAgent=none'));
  assert.ok(called.args.includes('IdentitiesOnly=yes'));
  assert.ok(called.args.includes('/private/key'));
  assert.ok(!called.args.includes('artifact'));
  assert.equal(called.options.input.toString(), 'artifact');
});

test('CLI dry run works before the dedicated key exists and rejects the wrong checkout SHA', async t => {
  const f = await fixture(t);
  const root = fileURLToPath(new URL('../', import.meta.url));
  const config = path.join(f.directory, 'config.json');
  await writeFile(config, JSON.stringify({ host: 'pwa-publish@87.106.56.210',
    publicUrl: 'https://www.snowmonkey.co.uk/pwa-instructions/', keyFile: path.join(f.directory, 'missing-key'),
    knownHostsFile: '.ci/tools-known-hosts' }));
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  const args = ['scripts/publish-site.mjs', '--config', config, '--artifact-directory', f.directory, '--revision', revision, '--dry-run'];
  const log = execFileSync(process.execPath, args, { cwd: root, encoding: 'utf8' }).trim();
  const events = (await readFile(log, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
  assert.ok(events.some(event => event.label === 'site-publication-planned'));
  args[args.indexOf(revision)] = 'b'.repeat(40);
  assert.throws(() => execFileSync(process.execPath, args, { cwd: root, stdio: 'pipe' }), error => error.status === 1);
});
