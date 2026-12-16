// Keep the exact tested site in one clean workspace through publication.
@Library('snowmonkey') _

snowmonkeyPipeline(legs: [[
    name: 'Site', timeoutMinutes: 15, junit: 'test-reports/junit.xml',
    artifacts: ['test-reports/**', 'examples/react/dist/**', 'tmp/logs/publish-site-*.jsonl'],
    steps: [
        [name: 'Toolchain', command: 'node --version && npm --version'],
        [name: 'Install', command: 'npm ci'],
        [name: 'Compile', command: 'npm run build && npm run typecheck --workspace @pwa-instructions/example-react'],
        [name: 'Static Checks', command: 'npm run check:static'],
        [name: 'Tests', command: 'npm run test:ci'],
        [name: 'Check site', command: 'npm run deploy:site -- --config .ci/site.json --artifact-directory examples/react/dist --revision "$SOURCE_REVISION" --dry-run']
    ]
]])
