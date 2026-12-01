# Verify the Pages publishing identity without publishing

The Jenkins web pilot is green. Its publishing lane needs a repository-scoped
SSH identity and a check that it can open GitHub's write transport without
changing the site or a Git reference. GitHub Pages currently uses the existing
Actions workflow; keep that source and workflow active during readiness work.

Extend the existing `scripts/publish-pages.mjs`, its explicit `.teamcity/pages.json`
configuration and `gitRunner`; do not create another publisher or SSH wrapper.
Add an explicit authentication-check mode using Git's dry-run push against a
reserved probe ref. Preserve exact revision/artifact validation, pinned host
keys, owner-only credential files, failure propagation and structured audit.

Acceptance: rejected authentication never produces a success event; a successful
check changes neither remote refs nor artifacts; normal publication and offline
dry-run behavior remain covered. Tests run serially. Obtain independent review,
push main and validate the new repository-specific identity from Jenkins.
