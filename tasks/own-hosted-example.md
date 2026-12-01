# Publish the example without GitHub Actions

The owner chose own hosting. Migrate the existing Pages publisher and its callers
to the tools hub at `https://www.snowmonkey.co.uk/pwa-instructions/`. Operations
owns the constrained static receiver and Jenkins pipeline. Remove the old
publisher/configuration and workflow after the replacement is verified; update
public example links. Preserve application source and repository visibility.

The operations 26-checkout inventory found no other prebuilt static artifact
publisher. Side Badger deploys and rebuilds source into Docker; it cannot consume
this pipeline's verified example. Extend this project's canonical publisher and
its integration fixtures. Verify rejection and rollback as well as success,
credential-free dry run, exact checkout identity and public artifact identity.
Run tests serially, review independently, then land and push.

Eight focused publisher tests pass serially. Independent review corrected
rollback ownership and explicit process injection and now reports no substantive
findings. Follow-up retirement review also fixed the README's old Pages claim.

Jenkins build #8 at `0e84a4372a90b1a83f9dd10fec87cf6ce80ebc32` succeeded:
178 JUnit cases, zero failures/skips, exact archived source, and 44 public files
verified against the built artifact. The public source marker was checked
independently. The FileVault workspace and temporary credential files are empty.
The old workflow was disabled before removal; Pages and its dedicated GitHub
deploy key/Jenkins credential are retired. PWA's TeamCity project is archived
with all five configuration IDs and history retained, and VCS synchronization
disabled. Operations retains the exact before/after audit and recovery details.

The final source removes the sole Actions workflow and refreshes managed
configuration through sync.py. Independent review reports no substantive
findings; generated changes explicitly disable the Apple-only plugin here and
retain permission policy and hook commands. The targeted sync check passes.
Remaining acceptance: land this retirement, prove an actual SCM poll builds and
publishes the new main revision, then record and close this task.
