# Guidance audit

The root README mixed consumer introduction with detailed guide provenance, while AGENTS repeated development commands. Move the detailed reference to maintained docs and keep both entry points concise without losing source evidence.

Inventory: root AGENTS, CLAUDE and README; package and example READMEs; docs/api.md, authoring-guides.md, releasing.md and research notes; Claude and Codex settings, specialist and managed skill inventory; .teamcity settings and package targets. CLAUDE imports AGENTS and has no unique content; its migration is owned by the central sync. The shared generated guidance is not edited here. TeamCity runs compile, static and unit legs; tests use Node and jsdom, with no service dependency requiring Docker.

Verify moved document links and compare moved provenance with the original. Review independently before commit, then land and push; central sync handles the CLAUDE migration.

Verification: canonical sync check and git diff --check passed; moved links and provenance were checked. Independent review approved the guidance. Documentation-only change; the application suite was not run locally. The implementation landed and was pushed at 21c2e70.
