# Deployment

The example site has no dedicated [estate maintenance unit](https://github.com/npomfret/snowmonkey-proxy-common/blob/main/docs/APP-ALERTING.md#deploys-and-planned-work-mute-alerts).
Publishing static files and restarting shared infrastructure have different
effects. Coordinate any infrastructure interruption with the operations owner.

- **Package** — use the [npm release procedure](releasing.md) for an
  authorised publication. Check the registry and Git tag if delivery stops
  midway. Published contents require a new version for corrections.
- **Example site** — [publish it by hand](#publish-the-example-site). A push
  to `main` does not publish it.

## Publish the example site

CI cannot publish: [Buildboard](ci.md#not-run-by-buildboard) runs no deploy
jobs and holds no secrets. Publishing changes the live site, so do it only
when asked to.

1. Use a clean checkout of the current `origin/main`. Check that
   [Buildboard passed that commit](ci.md#read-a-build). The publisher checks
   only that `--revision` is the checked-out commit, not that it is clean,
   current or green.
2. The checkout needs `secrets/site-deploy`, a link to the site's key in the
   project's iCloud Drive folder. Create it if it is missing:

   ```sh
   mkdir -p secrets
   ln -s "$HOME/Library/Mobile Documents/com~apple~CloudDocs/projects/pwa-instructions/site-deploy" secrets/site-deploy
   ```

3. Build, then check the artifact without credentials or network:

   ```sh
   npm ci
   npm run build
   npm run deploy:site -- --config .ci/site.json --artifact-directory examples/react/dist --revision "$(git rev-parse HEAD)" --dry-run
   ```

4. Run the last command again without `--dry-run`.

The publisher compares every public file with the artifact and requests a
rollback itself if one differs. It exits non-zero on failure. Keep its audit,
`tmp/logs/publish-site-*.jsonl`. The host's receiver keeps the current and
previous releases; the operations repository's
[PWA example site](https://github.com/npomfret/snowmonkey-proxy-common/blob/main/docs/TOOLS.md#pwa-example-site)
section owns it and its recovery.
