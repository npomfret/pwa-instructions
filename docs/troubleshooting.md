# Troubleshooting

For a wrong guide or missing label run `npm run check:locales` and
`npm run check:labels` separately. Compare the browser, platform, locale
and rendered step with the [authoring rules](authoring-guides.md).
Check [build output](development.md) under `tmp/`, JUnit under
`test-reports/` and publication audits under `tmp/logs/publish-site-*.jsonl`.

For a failed CI build, [read it on Buildboard](ci.md#read-a-build) by its
full commit. `build-revision.txt` on the
[example site](https://www.snowmonkey.co.uk/pwa-instructions/build-revision.txt)
names the published commit. It can be older than `main`, because the site is
[published by hand](deployment.md#publish-the-example-site).
