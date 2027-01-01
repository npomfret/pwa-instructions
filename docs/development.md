# Development and CI

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install from the lockfile. |
| `npm run build` | Check locales, compose the guides, build the package and the example. |
| `npm test` | All tests, serially, one worker. Run `npm run build:packages` first. |
| `npm run check` | Build, typecheck the example, then test. |
| `npm run check:static` | Build, typecheck the example, and fail if the committed English guides differ from what the build generates. |
| `npm run test:ci` | Build the package, then the tests with a JUnit report in `test-reports/`. |
| `npm run check:locales`, `npm run check:labels` | The locale and label checks on their own. |
| `npm run pack:package` | A local npm archive of the package. |
| `npm run deploy:site -- --help` | Publish a verified example artifact to the Snowmonkey host using explicit `.ci/site.json`, a dedicated SSH key and a pinned host key. `--dry-run` is offline and needs no private key. |

Logs from the build's checks go to `tmp/`.

`labels/` holds the per-surface translated UI strings (one JSON file per platform or browser, plus `ui.json` and `placeholders.json`); `scripts/` holds the build, locale and label checks, guide composer, JUnit wrapper and site publisher.

## CI

Buildboard runs the install, compile, static checks and tests on each push to `main` and nightly; see [continuous integration](ci.md). It publishes nothing: the example site is [published by hand](deployment.md#publish-the-example-site).
