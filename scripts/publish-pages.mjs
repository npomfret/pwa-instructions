import { spawnSync } from 'node:child_process';
import { closeSync, openSync, writeSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile, stat } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { performance } from 'node:perf_hooks';

const HELP = `Publish the verified React example to the GitHub Pages artifact branch.

Usage: node scripts/publish-pages.mjs --config FILE --artifact-directory DIR --revision SHA [--dry-run | --check-auth]

The config selects the repository, explicit SSH key and pinned known-hosts file.
No personal Git/SSH configuration or agent login is used. --dry-run validates
inputs without writing files or contacting GitHub. --check-auth opens the SSH
write transport with a dry-run push; no ref or site is changed. Logs go to tmp/logs/.
Example: npm run deploy:pages -- --config .teamcity/pages.json --artifact-directory examples/react/dist --revision <full-SHA> --dry-run
`;

export function gitRunner({ keyFile, knownHostsFile }, audit) {
  // These two explicit paths enter Git's shell-interpreted SSH setting. Spaces
  // are supported; reject expansion/escape characters rather than adding a
  // second general shell-quoting utility alongside the estate's existing ones.
  if ([keyFile, knownHostsFile].some(value => /["$`\\\r\n\0]/.test(value))) throw new Error('SSH paths contain unsupported shell expansion characters');
  const ssh = `ssh -F /dev/null -i "${keyFile}" -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=15 -o StrictHostKeyChecking=yes -o UserKnownHostsFile="${knownHostsFile}" -o GlobalKnownHostsFile=/dev/null -o IdentityAgent=none`;
  return (args, options = {}) => {
    const started = performance.now();
    audit('pages-git-started', { args });
    const environment = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));
    const result = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', `core.sshCommand=${ssh}`,
      '-c', 'user.name=TeamCity', '-c', 'user.email=teamcity@snowmonkey.co.uk', ...args], {
      encoding: 'utf8', timeout: 60_000, cwd: tmpdir(), ...options,
      env: { ...environment, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_TERMINAL_PROMPT: '0' },
    });
    audit('pages-git-complete', { args, durationMs: performance.now() - started,
      status: result.status, signal: result.signal, stdout: result.stdout, stderr: result.stderr });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`git ${args[0]} failed (${result.status ?? result.signal}): ${result.stderr}`);
    return result.stdout.trim();
  };
}

export async function publishPages({ repository, artifactDirectory, revision, temporaryRoot, dryRun, checkAuth, sourceDirectory }, git, audit) {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error('A full source revision is required');
  await stat(path.join(artifactDirectory, 'index.html'));
  if (dryRun) {
    audit('pages-publication-planned', { repository, revision, artifactDirectory, branch: 'gh-pages' });
    return;
  }
  if (checkAuth) {
    if (!sourceDirectory) throw new Error('Explicit source directory is required for the authentication check');
    git(['-C', sourceDirectory, 'push', '--dry-run', repository,
      `${revision}:refs/heads/jenkins-pages-auth-probe`]);
    audit('pages-authentication-verified', { repository, revision, dryRun: true });
    return;
  }
  await mkdir(temporaryRoot, { recursive: true });
  const work = await mkdtemp(path.join(temporaryRoot, 'pages-'));
  try {
    const remote = git(['ls-remote', '--heads', repository, 'refs/heads/gh-pages']);
    const previous = remote ? remote.split(/\s+/)[0] : undefined;
    git(['init', '--bare', work]);
    const inRepo = args => git([`--git-dir=${work}`, ...args]);
    if (previous) {
      inRepo(['fetch', '--depth=1', repository, 'refs/heads/gh-pages']);
      if (inRepo(['rev-parse', 'FETCH_HEAD']) !== previous) throw new Error('Pages branch changed during preparation; rerun publication');
    }
    await writeFile(path.join(artifactDirectory, '.nojekyll'), '');
    await writeFile(path.join(artifactDirectory, 'build-revision.txt'), revision + '\n');
    inRepo([`--work-tree=${artifactDirectory}`, 'add', '--all']);
    const tree = inRepo(['write-tree']);
    if (previous && tree === inRepo(['rev-parse', previous + '^{tree}'])) {
      audit('pages-publication-unchanged', { revision, commit: previous });
      return;
    }
    const commit = git([`--git-dir=${work}`, 'commit-tree', tree, ...(previous ? ['-p', previous] : [])],
      { input: `Publish verified source ${revision}\n` });
    // A normal push rejects a concurrent publication; never force away another build.
    inRepo(['push', repository, `${commit}:refs/heads/gh-pages`]);
    audit('pages-publication-complete', { revision, commit, previous });
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

async function main(args) {
  let values;
  try {
    ({ values } = parseArgs({ args, options: { config: { type: 'string' },
      'artifact-directory': { type: 'string' }, revision: { type: 'string' },
      'dry-run': { type: 'boolean', default: false }, 'check-auth': { type: 'boolean', default: false }, help: { type: 'boolean' } } }));
    if (values.help) { process.stdout.write(HELP); return 0; }
    if (!values.config || !values['artifact-directory'] || !values.revision) throw new Error('Missing required option');
    if (values['dry-run'] && values['check-auth']) throw new Error('--dry-run and --check-auth are separate modes');
  } catch (error) {
    process.stderr.write(error.message + '\n' + HELP);
    return 2;
  }
  const root = fileURLToPath(new URL('../', import.meta.url));
  const logDirectory = path.join(root, 'tmp/logs');
  await mkdir(logDirectory, { recursive: true });
  const log = path.join(logDirectory, `publish-pages-${Date.now()}-${process.pid}.jsonl`);
  process.stdout.write(log + '\n');
  // The logger is constructed at the CLI boundary and supplied to the publisher.
  const descriptor = openSync(log, 'wx', 0o600);
  const audit = (label, fields) => writeSync(descriptor, JSON.stringify({ timestamp: new Date().toISOString(),
    severity: label.endsWith('-failed') ? 'ERROR' : 'INFO', label, ...fields }) + '\n');
  try {
    const config = JSON.parse(await readFile(path.resolve(root, values.config), 'utf8'));
    if (config.repository !== 'git@github.com:npomfret/pwa-instructions.git') throw new Error('Unexpected Pages repository');
    const resolve = value => {
      if (typeof value !== 'string' || !value) throw new Error('Explicit key/known-hosts paths are required');
      return value.startsWith('~/') ? path.join(homedir(), value.slice(2)) : path.resolve(root, value);
    };
    const authentication = { keyFile: resolve(config.keyFile), knownHostsFile: resolve(config.knownHostsFile) };
    await stat(authentication.knownHostsFile);
    if (!values['dry-run']) {
      const key = await stat(authentication.keyFile);
      if (!key.isFile() || (key.mode & 0o077)) throw new Error('The Pages SSH key must be an owner-only regular file');
    }
    const git = gitRunner(authentication, audit);
    if (git(['-C', root, 'rev-parse', 'HEAD']) !== values.revision) throw new Error('Deployment revision differs from checkout');
    await publishPages({ repository: config.repository,
      artifactDirectory: path.resolve(root, values['artifact-directory']), revision: values.revision,
      temporaryRoot: path.join(root, 'tmp/pages'), dryRun: values['dry-run'],
      checkAuth: values['check-auth'], sourceDirectory: root }, git, audit);
    return 0;
  } catch (error) {
    audit('pages-publication-failed', { error: { name: error.name, message: error.message, stack: error.stack } });
    return 1;
  } finally {
    closeSync(descriptor);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
