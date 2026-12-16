# Troubleshooting

For a wrong guide or missing label run `npm run check:locales` and
`npm run check:labels` separately. Compare the browser, platform, locale
and rendered step with the [authoring rules](authoring-guides.md).
Check [build output](development.md) under `tmp/`, JUnit under
`test-reports/` and publication audits under `tmp/logs/publish-site-*.jsonl`.

The Jenkinsfile runs through the shared snowmonkey library. In the
`snowmonkey-proxy-common` checkout use
`python3 scripts/jenkins-pilot.py --config jenkins-pilot/config.json logs --job pwa-instructions/verify --build N`
with the numeric build number and controller SSH access. The console is
saved under `tmp/jenkins-pilot-evidence/` there. Match the tested commit
to the published revision. The local TeamCity definitions are historical.
