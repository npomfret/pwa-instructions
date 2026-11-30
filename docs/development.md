# Development and CI

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install from the lockfile. |
| `npm run build` | Check locales, compose the guides, build the package and the example. |
| `npm test` | All tests, serially, one worker. Run `npm run build:packages` first. |
| `npm run check` | Build, typecheck the example, then test. What GitHub Actions runs. |
| `npm run check:static` | Build, typecheck the example, and fail if the committed English guides differ from what the build generates. TeamCity's Static Checks. |
| `npm run test:ci` | Build the package, then the tests with a JUnit report in `test-reports/`. TeamCity's Unit Tests. |
| `npm run check:locales`, `npm run check:labels` | The locale and label checks on their own. |
| `npm run pack:package` | A local npm archive of the package. |

Logs from the build's checks go to `tmp/`.

`labels/` holds the per-surface translated UI strings (one JSON file per platform or browser, plus `ui.json` and `placeholders.json`); `scripts/` holds the build, locale and label checks, guide composer, JUnit wrapper and TeamCity client (`teamcity.py`).

## CI

- GitHub Actions (`.github/workflows/pages.yml`) runs `npm run check`, checks the committed English guides are current, and deploys the example to GitHub Pages.
- TeamCity (`.teamcity/`) runs Compile, Static Checks and Unit Tests under the All Checks composite on every push to `main`, and nightly. Check a build with `python3 scripts/teamcity.py status`.
