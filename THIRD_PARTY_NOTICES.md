# Third-party notices

This repository redistributes skills written by other people, under the terms of their licenses.
Each vendored skill folder also contains its upstream license file.
This file is generated from `manifest.json` by `scripts/vendor.mjs`; do not edit it by hand.

## Matt Pocock

- **Upstream:** https://github.com/mattpocock/skills
- **Commit:** [`adadb05`](https://github.com/mattpocock/skills/tree/adadb05629fd2a12717e1db6b4aa698116b6c3c9)
- **License:** MIT
- **Skills:** `grilling`, `grill-me`, `grill-with-docs`, `domain-modeling`, `to-spec`, `to-tickets`, `to-questionnaire`, `wayfinder`, `prototype`, `triage`, `research`, `setup-matt-pocock-skills`, `implement`, `implement-spec`, `tdd`, `diagnosing-bugs`, `code-review`, `codebase-design`, `improve-codebase-architecture`, `resolving-merge-conflicts` (no longer upstream; copy from an earlier release), `setup-pre-commit`, `wizard`, `writing-for-agents`, `writing-fragments`, `writing-shape`, `teach`, `wait-what`, `handoff`, `claude-handoff`, `retro`
- **Changes to `wayfinder`:** Calls `planning:prototype`, vendored alongside it, so another plugin's `prototype` skill can't answer instead.
- **Changes to `implement`:** Calls `coding:code-review` instead of `code-review`, which Claude Code's built-in review command shadows.
- **Changes to `implement-spec`:** Calls `coding:code-review` instead of `code-review`, which Claude Code's built-in review command shadows.
- **Changes to `tdd`:** Points to `coding:code-review` instead of `code-review`, which Claude Code's built-in review command shadows.

## Paul Bakaus

- **Upstream:** https://github.com/pbakaus/impeccable
- **Commit:** [`89dd7ea`](https://github.com/pbakaus/impeccable/tree/89dd7ea1627fa5a68fc528212293fa9e46ee8972)
- **License:** Apache-2.0
- **Skills:** `impeccable`
- Includes upstream `NOTICE.md`, which credits further authors.

## Microsoft

- **Upstream:** https://github.com/microsoft/playwright-cli
- **Commit:** [`0083b63`](https://github.com/microsoft/playwright-cli/tree/0083b63cac8b784c3fe163785b481c4734edbe26)
- **License:** Apache-2.0
- **Skills:** `playwright-cli`
- **Changes to `playwright-cli`:** Added a "Use when" sentence to the description, so Claude knows when to reach for it.

## Claude Council Contributors

- **Upstream:** https://github.com/itshussainsprojects/Claude-Council-Skill
- **Commit:** [`f41cbcb`](https://github.com/itshussainsprojects/Claude-Council-Skill/tree/f41cbcbec0a55bff474861d6234463b00cc49a6d)
- **License:** MIT
- **Skills:** `council`
- **Changes to `council`:** Added `disable-model-invocation: true`, so the seven-persona debate runs only when asked for (or suggested), not on every "should I". The Council reads the material it reviews and cites specific parts of it, notes each persona's position independently before the debate (with subagents when the stakes are high), never invents numbers or sources, writes in the user's language, has calibration rows for reviewing artifacts and security decisions, and ends the verdict with a BASIS line that caps confidence at what was actually examined.

## Eoghan Henn / rebelytics.com

- **Upstream:** https://github.com/rebelytics/one-skill-to-rule-them-all
- **Commit:** [`48a5ee9`](https://github.com/rebelytics/one-skill-to-rule-them-all/tree/48a5ee904be716bdee89d26af64917e663a5f172)
- **License:** CC-BY-4.0
- **Skills:** `task-observer`
- **Changes to `task-observer`:** Copied the skill folder only; the repository's README, user guide, evals and its experimental task-observer-flush plugin were left out. Skill content is unchanged.

## Chris Raroque

- **Upstream:** https://github.com/raroque/vibe-security-skill
- **Commit:** [`850938f`](https://github.com/raroque/vibe-security-skill/tree/850938f20f6915e7c3688d85c0a838f7909c87bb)
- **License:** MIT
- **Skills:** `vibe-security`
- **Changes to `vibe-security`:** The description no longer claims every code review, which belongs to the code-review skills. Added a tenth audit step for invented and lookalike dependencies. The rate-limiting example warns that `x-forwarded-for` can be spoofed. Added checks for Supabase views that bypass RLS, command injection, prototype pollution, `Math.random()` tokens and non-constant-time comparisons, password reset and OAuth flows, race conditions on credits and coupons, webhook retries and non-Stripe signatures, secrets in logs, XSS through React's escape hatches, SSRF, open redirects, CSRF, and unprotected admin and cron routes.

## BehiSecc

- **Upstream:** https://github.com/BehiSecc/VibeSec-Skill
- **Commit:** [`1d5b2af`](https://github.com/BehiSecc/VibeSec-Skill/tree/1d5b2af0cbb52fe6867df3919d0597d90f1fedf6)
- **License:** Apache-2.0
- **Skills:** `vibesec`

## Emil Kowalski

- **Upstream:** https://github.com/emilkowalski/skills
- **Commit:** [`82d613b`](https://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95)
- **License:** MIT
- **Skills:** `emil-design-eng`, `animate`, `review-animations`
- **Changes to `emil-design-eng`:** Added `disable-model-invocation: true`: it runs when you start it (or the suggester names it), so its description stays out of every session.
- **Changes to `animate`:** Added `disable-model-invocation: true`: it runs when you start it (or the suggester names it), so its description stays out of every session.

## Cloudflare

- **Upstream:** https://github.com/cloudflare/skills
- **Commit:** [`632f781`](https://github.com/cloudflare/skills/tree/632f781b4a1f889050af7dbf70e83375135ba1ad)
- **License:** Apache-2.0
- **Skills:** `web-perf`
- **Changes to `web-perf`:** Added `disable-model-invocation: true`: it runs when you start it (or the suggester names it), so its description stays out of every session.

## Supabase

- **Upstream:** https://github.com/supabase/agent-skills
- **Commit:** [`c9be0e9`](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7)
- **License:** MIT
- **Skills:** `supabase-postgres-best-practices`
- **Changes to `supabase-postgres-best-practices`:** Added `disable-model-invocation: true`: it runs when you start it (or the suggester names it), so its description stays out of every session.

## Google LLC

- **Upstream:** https://github.com/firebase/agent-skills
- **Commit:** [`6bacac6`](https://github.com/firebase/agent-skills/tree/6bacac67107360520b53232f54c1cd44e373a813)
- **License:** Apache-2.0
- **Skills:** `firebase-security-rules-auditor`
- **Changes to `firebase-security-rules-auditor`:** Added `disable-model-invocation: true`: it runs when you start it (or the suggester names it), so its description stays out of every session.

## Stripe

- **Upstream:** https://github.com/stripe/ai
- **Commit:** [`8d96446`](https://github.com/stripe/ai/tree/8d96446740143586ef7f4d88e65873669764ab8b)
- **License:** MIT
- **Skills:** `stripe-best-practices`
- **Changes to `stripe-best-practices`:** Added `disable-model-invocation: true`: it runs when you start it (or the suggester names it), so its description stays out of every session.

## Addy Osmani

- **Upstream:** https://github.com/addyosmani/web-quality-skills
- **Commit:** [`afa8da9`](https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00)
- **License:** MIT
- **Skills:** `accessibility`
- **Changes to `accessibility`:** Added a workflow for building accessible pages from the start and widened the description to match; corrected the large-text sizes to WCAG's 18pt and 14pt bold in CSS pixels; removed a link to a skill not included here.
