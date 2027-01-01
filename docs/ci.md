# Continuous integration

[Buildboard](https://buildboard.snowmonkey.co.uk) is the only CI server. It
builds each push to `main` and, nightly, the head of `main` whether or not it
changed. The definition is
[`deploy/projects/pwa-instructions.json`](https://github.com/npomfret/buildboard/blob/main/deploy/projects/pwa-instructions.json)
in `npomfret/buildboard`. Change it there, following that repository's
`docs/projects.md`. A change is live once the owner deploys Buildboard.

Its one job, Verify, runs these steps in order on Linux or a Mac:

| Step | Command |
| --- | --- |
| Install | `npm ci` |
| Compile | `npm run build`, then the example's `typecheck` |
| Static Checks | `npm run check:static` |
| Tests | `npm run test:ci`, reported from `test-reports/junit.xml` |

## Read a build

Agents use the `buildboard` MCP tools with `projectId` `pwa-instructions`, as
the `buildboard-builds` skill describes:

1. Get the full commit: `git ls-remote origin refs/heads/main`.
2. `list_builds` with that `revision`. No build means the commit has not been
   built, not that it is green. `wait_for_build` follows one that is running.
3. For a red build use `get_build_failures`, then `get_test` or `get_job_log`
   if that is not enough. `get_test_history` shows whether a test is new,
   flaky or long broken.

Pushes build by themselves. `rerun_build` is for a lost build or a suspected
flaky one. Cancelling builds and changing the queue are the owner's.

## Not run by Buildboard

Buildboard has no deploy or release jobs and no secrets, and keeps only logs
and JUnit results. A green build therefore says nothing about these:

| Job | How it runs instead |
| --- | --- |
| Publish the example site | By hand: [publish the example site](deployment.md#publish-the-example-site). Buildboard tracks the gap in its [`tasks/missing-jobs.md`](https://github.com/npomfret/buildboard/blob/main/tasks/missing-jobs.md). |
| Publish the npm package | By hand, as always: [releasing](releasing.md). |

The built example is not kept either. Build it again at the commit you need.
