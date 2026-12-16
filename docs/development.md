# Development and CI

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install from the lockfile. |
| `npm run build` | Check locales, compose the guides, build the package and the example. |
| `npm test` | All tests, serially, one worker. Run `npm run build:packages` first. |
| `npm run check` | Build, typecheck the example, then test. |
| `npm run check:static` | Build, typecheck the example, and fail if the committed English guides differ from what the build generates. TeamCity's Static Checks. |
| `npm run test:ci` | Build the package, then the tests with a JUnit report in `test-reports/`. The Jenkins Site leg runs this after static checks. |
| `npm run check:locales`, `npm run check:labels` | The locale and label checks on their own. |
| `npm run pack:package` | A local npm archive of the package. |
| `npm run deploy:site -- --help` | Publish a verified example artifact to the Snowmonkey host using explicit `.ci/site.json`, a dedicated SSH key and a pinned host key. `--dry-run` is offline and needs no private key. |

Logs from the build's checks go to `tmp/`.

`labels/` holds the per-surface translated UI strings (one JSON file per platform or browser, plus `ui.json` and `placeholders.json`); `scripts/` holds the build, locale and label checks, guide composer, JUnit wrapper and Jenkins client (`jenkins.py`).

## CI

- Jenkins runs Compile, Static Checks and the serial tests, then publishes that same example artifact at `https://www.snowmonkey.co.uk/pwa-instructions/`. It polls `main` every five minutes and runs a clean nightly at 22:00 Europe/London. Verify commit checks a full SHA offline. Verify publishes only if main still points at the tested revision.
- Publishing binds the dedicated `pwa-site-publish` key only in the final stage, on the CI account's FileVault workspace. It sends regular files to a constrained unprivileged receiver; no source or Docker build runs on the host. The public files and source marker must match the verified artifact. A failed public check requests rollback and fails the build.
- Operations owns the shared pipeline and host configuration in `snowmonkey-proxy-common/jenkins-pilot/README.md`. It retains current and previous releases for rollback, archives source/test/publisher evidence and cleans the workspace and temporary key file.
- TeamCity's existing `.teamcity/` definitions and build history are retained for recovery; its project is archived so it does not duplicate the migrated builds. GitHub Actions and Pages are retired. The `github.io` URL is no longer the example's address.
