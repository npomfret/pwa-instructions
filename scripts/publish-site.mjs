import { spawnSync } from 'node:child_process';
import { closeSync, openSync, writeSync } from 'node:fs';
import { mkdir, readFile, readdir, stat } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { performance } from 'node:perf_hooks';

const HELP = `Publish the verified React example to the Snowmonkey static host.
Usage: node scripts/publish-site.mjs --config FILE --artifact-directory DIR --revision SHA [--dry-run]
The explicit config selects the SSH key, pinned host key and public URL.
--dry-run validates and bundles the artifact without credentials or network calls.
Example: npm run deploy:site -- --config .ci/site.json --artifact-directory examples/react/dist --revision <full-SHA> --dry-run
`;
const digest = data => createHash('sha256').update(data).digest('hex');

export async function artifactBundle(directory, revision) {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error('A full source revision is required');
  const files = [];
  let size = 0;
  async function collect(relative) {
    const entries = await readdir(path.join(directory, relative), { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const name = path.posix.join(relative, entry.name);
      if (entry.name.includes('\\') || entry.name.includes('\0')) throw new Error('Unsupported artifact path');
      if (entry.isDirectory()) await collect(name);
      else if (entry.isFile()) {
        if (name === 'build-revision.txt') continue;
        const info = await stat(path.join(directory, name));
        if (size + info.size > 20 * 1024 * 1024 || files.length >= 4999) throw new Error('Artifact exceeds its size or file-count bound');
        const data = await readFile(path.join(directory, name));
        size += data.length;
        if (size > 20 * 1024 * 1024 || files.length >= 4999) throw new Error('Artifact exceeds its size or file-count bound');
        files.push({ path: name, data: data.toString('base64') });
      } else throw new Error('Artifact contains a symbolic link or special file');
    }
  }
  await collect('');
  if (!files.some(file => file.path === 'index.html' && file.data)) throw new Error('Artifact needs a nonempty index.html');
  files.push({ path: 'build-revision.txt', data: Buffer.from(revision + '\n').toString('base64') });
  const payload = Buffer.from(JSON.stringify({ revision, files }));
  if (payload.length > 32 * 1024 * 1024) throw new Error('Encoded artifact exceeds its size bound');
  return { payload, files, digest: digest(payload) };
}

export function sshTransport(config, audit, run) {
  return (request, payload) => {
    const args = ['-F', '/dev/null', '-i', config.keyFile, '-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes',
      '-o', 'ConnectTimeout=15', '-o', 'StrictHostKeyChecking=yes', '-o', `UserKnownHostsFile=${config.knownHostsFile}`,
      '-o', 'GlobalKnownHostsFile=/dev/null', '-o', 'IdentityAgent=none', '-o', 'ControlMaster=no',
      '-o', 'ControlPath=none', '-o', 'ForwardAgent=no', '-o', 'HostKeyAlgorithms=ssh-ed25519', config.host, request];
    const started = performance.now();
    const result = run('ssh', args, { input: payload, encoding: 'utf8', timeout: 125_000 });
    audit('site-transport-complete', { request, durationMs: performance.now() - started,
      status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`Site SSH request failed (${result.status ?? result.signal}): ${result.stderr}`);
  };
}

export async function verifyPublicArtifact(baseUrl, files, fetchArtifact) {
  for (const file of files) {
    const url = new URL(file.path.split('/').map(encodeURIComponent).join('/'), baseUrl);
    const response = await fetchArtifact(url, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`Public artifact ${file.path} returned HTTP ${response.status}`);
    const actual = Buffer.from(await response.arrayBuffer());
    if (digest(actual) !== digest(Buffer.from(file.data, 'base64'))) throw new Error(`Public artifact differs: ${file.path}`);
  }
}

export async function publishSite({ directory, revision, publicUrl, dryRun, attempt }, transport, fetchArtifact, audit) {
  const bundle = await artifactBundle(directory, revision);
  if (dryRun) {
    audit('site-publication-planned', { revision, publicUrl, files: bundle.files.length, digest: bundle.digest });
    return;
  }
  if (!/^[0-9a-f]{32}$/.test(attempt)) throw new Error('An explicit publication attempt is required');
  transport(`publish ${revision} ${bundle.digest} ${attempt}`, bundle.payload);
  try {
    await verifyPublicArtifact(publicUrl, bundle.files, fetchArtifact);
  } catch (error) {
    try {
      transport(`rollback ${revision} ${attempt}`);
    } catch (rollbackError) {
      throw new AggregateError([error, rollbackError], 'Public artifact verification and rollback both failed');
    }
    throw error;
  }
  audit('site-publication-verified', { revision, publicUrl, attempt, files: bundle.files.length, digest: bundle.digest });
}

function errorFields(error) {
  return { name: error.name, message: error.message, stack: error.stack,
    ...(error.cause ? { cause: errorFields(error.cause) } : {}),
    ...(error.errors ? { errors: error.errors.map(errorFields) } : {}) };
}

async function main(args) {
  let values;
  try {
    ({ values } = parseArgs({ args, options: { config: { type: 'string' }, 'artifact-directory': { type: 'string' },
      revision: { type: 'string' }, 'dry-run': { type: 'boolean', default: false }, help: { type: 'boolean' } } }));
    if (values.help) { process.stdout.write(HELP); return 0; }
    if (!values.config || !values['artifact-directory'] || !values.revision) throw new Error('Missing required option');
  } catch (error) { process.stderr.write(error.message + '\n' + HELP); return 2; }
  const root = fileURLToPath(new URL('../', import.meta.url));
  const logDirectory = path.join(root, 'tmp/logs');
  await mkdir(logDirectory, { recursive: true });
  const log = path.join(logDirectory, `publish-site-${Date.now()}-${process.pid}.jsonl`);
  process.stdout.write(log + '\n');
  const descriptor = openSync(log, 'wx', 0o600);
  const audit = (label, fields) => writeSync(descriptor, JSON.stringify({ timestamp: new Date().toISOString(),
    severity: label.endsWith('-failed') ? 'ERROR' : 'INFO', label, ...fields }) + '\n');
  try {
    const config = JSON.parse(await readFile(path.resolve(root, values.config), 'utf8'));
    if (config.host !== 'pwa-publish@87.106.56.210' || config.publicUrl !== 'https://www.snowmonkey.co.uk/pwa-instructions/') {
      throw new Error('Unexpected static-site destination');
    }
    for (const key of ['keyFile', 'knownHostsFile']) {
      if (typeof config[key] !== 'string' || !config[key]) throw new Error('Explicit key and pinned host-key files are required');
      config[key] = path.resolve(root, config[key]);
    }
    const checkout = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8', timeout: 10_000 });
    if (checkout.error) throw checkout.error;
    if (checkout.status !== 0 || checkout.stdout.trim() !== values.revision) throw new Error('Deployment revision differs from checkout');
    await stat(config.knownHostsFile);
    if (!values['dry-run']) {
      const key = await stat(config.keyFile);
      if (!key.isFile() || (key.mode & 0o077)) throw new Error('Site SSH key must be an owner-only regular file');
    }
    await publishSite({ directory: path.resolve(root, values['artifact-directory']), revision: values.revision,
      publicUrl: config.publicUrl, dryRun: values['dry-run'], attempt: randomBytes(16).toString('hex') }, sshTransport(config, audit, spawnSync), fetch, audit);
    return 0;
  } catch (error) { audit('site-publication-failed', { error: errorFields(error) }); return 1; }
  finally { closeSync(descriptor); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
