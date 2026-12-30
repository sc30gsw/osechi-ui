---
name: review-solid2
description: Reviews a diff for the Solid 2.0 mistakes that no pattern can see, against the review checklist of the kit's solid-2 skill and the topic skills vendored from solid-skills. Use beside the Thermos reviewers in the review step of open-pull-request, or whenever a change adds or edits Solid code.
---

# Review Solid 2.0

`vp run verify` already runs the kit's pattern gate and its doctor over the whole repository, and the playground and story tests fail on Solid's development diagnostics. This review is for the rest: what only reading the code can tell.

1. Read the section that starts `## Review checklist` in `.agents/skills/solid-2/SKILL.md`.
2. Read each changed `.ts`, `.tsx` and `.jsx` file of the diff against the base branch against that checklist. Check in particular two facts a syntax tree cannot see: a shallow store marks each object raw for the whole app, and a projection is pending while any key is pending.
3. Read each skill that `skills-lock.json` takes from `lxsmnsyc/solid-skills` and whose description covers code the diff changes, and check that code against its rules. Two parts do not apply here. The "Source build" and "Compiled fallback" sections of `solid-library` describe another build. `eslint-plugin-solid`, which `reactivity` and `ssr-safe-state` name, is not installed.
4. Report each finding as `file:line — problem — Solid 2 replacement`, fix the ones you confirm, and say why for each one you dismiss.
