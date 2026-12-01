# Move example publication to TeamCity

TeamCity already runs Compile, Static Checks and serial Unit Tests. Actions
duplicates those checks and publishes the React example to GitHub Pages.
The owner requested migration to TeamCity while preserving the example URL.

The replacement publishes the verified Compile artifact to the `gh-pages`
artifact branch using a dedicated write deploy key selected by
`.teamcity/pages.json`. It never pushes application source or changes main.
GitHub's supported external-CI path is branch publication with `.nojekyll`:
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

`publish-pages.mjs` uses an explicit key and pinned GitHub host key, preserves
branch history, rejects concurrent pushes, stamps the source revision and logs
operations. It does not use a personal Git/SSH login. The git-backed tests use
local repositories without network or credentials.

Verification: the five publisher integration tests pass serially, including
actual CLI dry-run before its credential folder exists. Existing source
`7bd7916df9fef3ecc77a548a6b61a188642ad1ef` passes TeamCity's full chain (170 tests).
Independent review found no substantive problems after fixing incremental audit
writes, cold dry-run and explicit secret-link handling. TeamCity currently has
98 configurations against its documented 100 limit; this project needs one new
configuration and the entire migration needs nine.
The current Kotlin DSL compiles with cached TeamCity APIs and the CI host's
existing Java 21. Native import applied source `e74a028a` and the full TeamCity
chain passed: All Checks #27 (build 6421), Compile #10, Static Checks #27 and
Unit Tests #27 (175 tests, matching the JUnit import count). Compile retained
`example/index.html` and `example/assets/` correctly. Publication remains
unverified and blocked by the dedicated key/Pages source setup. The pinned
GitHub Ed25519 host key matches the official fingerprint. No Actions checks were
removed: doing so before the publisher cutover would lose the per-revision
deployment gate. Independent final review reports no substantive findings.

Remaining: review and verify DSL/publisher; provision the dedicated write deploy
key on the agent, configure Pages to serve `gh-pages` root, run Deploy
(Production), and check the live `build-revision.txt` and example assets.
Keep `.github/workflows/pages.yml` until those checks pass; enable push-to-main
TeamCity delivery and remove the old workflow only at cutover. The GitHub-hosted
Pages service may still show its own internal publication run; application build
and test execution moves to TeamCity.
