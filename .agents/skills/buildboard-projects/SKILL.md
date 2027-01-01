---
name: buildboard-projects
description: Use when adding a project to Buildboard or changing how Buildboard builds this one, including its definition file, jobs, steps, timeouts, labels, locks, dependencies and which runner a job needs. Not for Jenkins pipelines, and not for reading build results (use buildboard-builds for those).
---

A project's build on Buildboard is `deploy/projects/<id>.json` in the `npomfret/buildboard` repository (`~/projects/buildboard`), not in the project being built. Change it there, in a worktree, under that repository's rules, and only when the task asks for it.

Read `docs/projects.md` of that repository first, as it is on `origin/main`. It is the authority on adding a project, what runs on Linux or the Mac, labels, automatic builds, how it differs from Jenkins, and which jobs are left out and why. The schema is `packages/contract/src/definition.ts`.

What Buildboard does not do, so do not design around it:

- no secrets for a job, and no deploying or publishing;
- no files passed between jobs, so each job builds what it needs;
- no artifacts kept besides JUnit reports;
- no Docker on the Linux runners. A job that needs it asks for the label `docker` and runs on a Mac runner (`docs/projects.md`, "Docker jobs").

`list_projects` shows the jobs and dependencies the live server has now. A merged file is not live until Buildboard is deployed with it, which is the owner's step.

*Generated from `npomfret/agent-standards`. Edit the standard there, not this copy.*
