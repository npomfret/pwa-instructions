# Development and CI

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install from the lockfile. |
| `npm run build` | Check locales, compose the guides, build the package and the example. |
| `npm test` | All tests, serially, one worker. Run `npm run build:packages` first. |
| `npm run check` | Build, typecheck the example, then test. |
| `npm run check:static` | Build, typecheck the example, and fail if the committed English guides differ from what the build generates. TeamCity's Static Checks. |
| `npm run test:ci` | Build the package, then the tests with a JUnit report in `test-reports/`. TeamCity's Unit Tests. |
| `npm run check:locales`, `npm run check:labels` | The locale and label checks on their own. |
| `npm run pack:package` | A local npm archive of the package. |
| `npm run deploy:pages -- --help` | Publish a verified example artifact using explicit configuration and a dedicated SSH key. `--dry-run` is offline; `--check-auth` opens GitHub's write transport without changing any ref or site. |

Logs from the build's checks go to `tmp/`.

`labels/` holds the per-surface translated UI strings (one JSON file per platform or browser, plus `ui.json` and `placeholders.json`); `scripts/` holds the build, locale and label checks, guide composer, JUnit wrapper and TeamCity client (`teamcity.py`).

## CI

- GitHub Actions (`.github/workflows/pages.yml`) runs `npm run check`, checks the committed English guides are current, and deploys the example to GitHub Pages.
- TeamCity (`.teamcity/`) runs Compile, Static Checks and Unit Tests under the All Checks composite on every push to `main`, and nightly. Check a build with `python3 scripts/teamcity.py status`.
- TeamCity's Deploy (Production) configuration is prepared to publish the exact verified Compile artifact to the `gh-pages` branch. It has no automatic trigger yet. The Actions workflow remains active until its replacement has passed and the live site has been verified.
- The manual Jenkins pilot runs the same verification commands. Its separate Pages readiness job checks the built example and a repository-specific deploy key with `--check-auth`; passing proves transport authentication, not branch-policy or live-publication parity. Its key is bound as a temporary file on the CI account's FileVault drive. Actions still owns the live site.
