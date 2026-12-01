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
findings. The original Actions workflow remains until replacement acceptance;
its deletion and Pages/key retirement require the follow-up cutover review.
