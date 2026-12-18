# Continuous integration

The central Jenkins job `pwa-instructions/verify` tracks main and runs nightly.
Its [registry](https://github.com/npomfret/snowmonkey-proxy-common/blob/main/jenkins-pilot/projects.json)
defines install, compile, static checks, [tests](testing.md) and publication
of the verified example. A push can publish the site. Check [deployment](deployment.md)
before pushing or retrying. Package releases are separate.

Use the [controller procedure](https://github.com/npomfret/snowmonkey-proxy-common/blob/main/jenkins-pilot/README.md)
in the operations checkout. Run `python3 scripts/jenkins-pilot.py --config jenkins-pilot/config.json status`
and follow [troubleshooting](troubleshooting.md) for the exact build log.
Use SSH only. There is no repository Jenkins CLI. Keep TeamCity paused.
