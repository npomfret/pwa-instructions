# Deployment

The example site has no dedicated [estate maintenance unit](https://github.com/npomfret/snowmonkey-proxy-common/blob/main/docs/APP-ALERTING.md#deploys-and-planned-work-mute-alerts).
Publishing static files and restarting shared infrastructure have different
effects. Coordinate any infrastructure interruption with the operations owner.

- **Package** — use the [npm release procedure](releasing.md) for an
  authorised publication. Check the registry and Git tag if delivery stops
  midway. Published contents require a new version for corrections.
- **Example site** — [Jenkins](development.md#ci) publishes the verified
  `main` artifact. `npm run deploy:site -- --help` shows the explicit config,
  artifact directory and revision for the publishing step. Compare public
  files with the verified artifact. On failure retain the
  [publication audit](troubleshooting.md) and use the central
  `snowmonkey-proxy-common/jenkins-pilot/README.md` site recovery procedure.
