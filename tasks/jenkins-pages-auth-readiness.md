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

The implementation passes all seven focused publisher tests serially. Independent
review found no substantive issues and confirmed reuse of the canonical publisher,
Git runner and fixture after searching all 26 managed checkouts. The live Jenkins
check followed delivery of commit `7679f473`: normal Jenkins web build #5 passed
177 tests and Pages readiness #1 passed the GitHub SSH write-transport dry run.
The repository-only key was provisioned and imported without distributing the
operator's credential. The reserved probe ref remains absent; the live Pages
configuration still uses the existing Actions workflow. The FileVault workspace
and bound temporary key directory were inspected empty after cleanup. Development
documentation records what the authentication check proves and its limits.
