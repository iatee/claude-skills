---
name: chain-audit
description: Deep, layered security audit of a whole repo - threat model, every security domain (identity, data and crypto, privacy, abuse, runtime, supply chain, operations, AI agents), exploit chains that link small quirks into a way in, local proofs, fixes, a CI and runtime baseline, and an OWASP ASVS coverage score. Uses vibe-security and vibesec for the code-level basics. Writes SECURITY-AUDIT.md; reruns audit only what changed.
argument-hint: "[path, service or 'diff'] [--quick | --deep] [--report-only]"
disable-model-invocation: true
---

# Chain audit

High security is not the absence of known bugs. It is: you know what you protect and from whom, every security domain was checked against a standard, the bugs that remain can't be chained into a way in, and when something still goes wrong you notice and recover. This skill checks all four.

It works with the other skills in this plugin instead of repeating them:

| Layer | Who does it |
|---|---|
| Common holes in AI-built apps (keys, open tables, client-side trust) | `vibe-security`, run in step 4 |
| Code-level web rules (IDOR, XSS, CSRF, SSRF, uploads, injection) | `vibesec`'s references, read in step 5 and followed for every fix |
| Threat model, the domains around the code, chains, operations, coverage | this skill |

If those skills aren't installed, do their part from [references/web-platform.md](references/web-platform.md) and [references/chains.md](references/chains.md), and say so in the report.

## Ground rules

- Only the user's own code and their own local or test environment. Never send attack traffic to production, third-party services or anything the user doesn't own. Proofs are local tests.
- Never print a secret. Write `sk_live_…a1F` (first chars and last three) with file and line.
- Evidence or it didn't happen. Every finding is **Confirmed** (a test or command shows it), **Plausible** (path traced, not run) or **Hardening** (no exploit path, but it weakens a layer). Never Confirmed without the output.
- Findings marked `accepted` in `SECURITY-AUDIT.md` are not reported again unless their code changed.
- Not legal advice: privacy findings say what the law asks in general and when to ask a professional.

## Depth

Pick the depth from the argument; without one, use **standard**. Say which in one line before starting.

| | `--quick` | standard | `--deep` |
|---|---|---|---|
| For | a weekend project, a first pass | anything with users or personal data | money, health, many users, admin over infrastructure |
| ASVS target | Level 1 | Level 2 | Level 3 for the critical paths |
| Threat model | assets and boundaries only | STRIDE per boundary | STRIDE plus attacker profiles and abuse cases |
| Domains (step 5) | identity, secrets, web basics | all | all, plus fuzzing and a crypto review |
| Proofs | top chains | every chain | every chain, plus fuzzing of parsers |
| Verification | rerun scans | rerun plus a red-team subagent on the fixes | the same, plus a restore test and an incident drill on paper |

## 1. Scope

- A path or service: audit that, but still map how it is reached from outside.
- `diff`, or `SECURITY-AUDIT.md` has an `audited-commit:` line: audit `git diff <commit>..HEAD` plus every chain and domain finding the diff touches. Redo the threat model only if a boundary or asset changed.
- `--report-only`: change no code.
- Otherwise check the working tree is clean; if not, ask the user to commit or stash so each fix can be undone on its own.
- Shallow clone: fetch enough history for the secret scan, or note that it was skipped.

## 2. Map

Write this before hunting; everything later hangs on it. It goes into the report.

1. **Stack and runtime:** languages, frameworks, dependency manifests, Dockerfiles, compose, reverse proxy, hosting, cron, CI, external services (payments, mail, AI APIs, OAuth providers).
2. **Entry points:** every way data gets in. Routes (listed from the router, not from memory), webhooks, WebSockets, MCP tools, LLM inputs and tool results, uploads and imports, queues, CLI args, scheduled jobs reading external data, CI triggers.
3. **Assets:** accounts and admin, secrets and tokens (CI and deploy keys too), personal data by category, money or credits, the host and the pipeline. Mark which are personal data in the legal sense.
4. **Trust boundaries:** every place one component believes another. For each, what the inner side assumes.
5. **Roles:** every kind of user and service identity, and what each may do. This becomes the authorization matrix in step 5.

Draw it as a text graph: `internet -> Traefik -> app:3000 -> postgres`, boundaries marked.

## 3. Threat model

Follow [references/threat-model.md](references/threat-model.md): who would attack this and why, STRIDE per trust boundary, abuse cases for the features that move money, data or privileges. The output is a short ranked list of threats; steps 5 and 6 must answer each one with a finding, a control that blocks it, or "not covered".

## 4. Baseline scans

Run what the stack supports and is installable; say which ran and which didn't.

- Secrets in tree **and history:** `gitleaks git --redact`. A key that was ever committed must be rotated, not just deleted.
- Dependencies: `npm audit --omit=dev`, `pip-audit`, `dotnet list package --vulnerable --include-transitive`, `govulncheck ./...`. Report advisories as reachable or "reachability not checked".
- Static analysis: `semgrep scan --config auto`.
- Containers and IaC: `trivy fs .` and `trivy config .`.
- CI: `zizmor .github/workflows`.
- `vibe-security`'s audit, if installed.

Every result becomes a finding or a primitive for step 6, not a raw paste.

## 5. Domain deep-dives

Go through each domain with its reference. Read only the sections that apply to the map; for `--quick`, only identity, secrets and web basics. Each domain ends with its findings and its ASVS chapters marked in the coverage matrix (step 9).

| Domain | Reference | Also read |
|---|---|---|
| Identity and access: login, MFA, recovery, sessions, tokens, OAuth, the authorization matrix | [identity-access.md](references/identity-access.md) | vibesec `auth-and-access.md` |
| Data and crypto: secrets lifecycle, encryption, hashing, keys, personal data, privacy law, retention, backups | [data-crypto.md](references/data-crypto.md) | |
| Web and API platform: headers, CSP, CORS, cookies, API design, input and output handling | [web-platform.md](references/web-platform.md) | vibesec `client-and-browser.md`, `server-and-data.md`, `urls-files.md` |
| Abuse and resilience: business logic, rate limits, resource exhaustion, cost, availability | [abuse-resilience.md](references/abuse-resilience.md) | |
| Runtime and infrastructure: containers, hosts, network, TLS, homelab | [runtime-ops.md](references/runtime-ops.md) sections 1-3 | [stacks.md](references/stacks.md) |
| Supply chain and CI | [ci-baseline.md](references/ci-baseline.md) | |
| AI and agents: prompt injection, tool reach, output handling, cost | [ai-agents.md](references/ai-agents.md) | |
| Operations: logging, detection, backups and restore, incident response | [runtime-ops.md](references/runtime-ops.md) sections 4-6 | |

Stack-specific traps for every domain are in [references/stacks.md](references/stacks.md).

## 6. Chains

Single findings are only half the picture. Collect every quirk from steps 4 and 5 as a **primitive** (`P7 | SSRF via /api/preview?url= | gives: GET to internal hosts, body returned | needs: login`), including the "low" ones, then work backwards from each asset: what would an attacker need, which primitives provide it, until you reach the internet or run out. Primitive classes and chain recipes are in [references/chains.md](references/chains.md).

Rank chains by impact, then by how few preconditions they need. For standard and deep, give the map and primitive list to a fresh subagent and ask only for chains to the top assets; merge its chains with yours.

## 7. Prove

- Each chain and each High or Critical finding gets the smallest local proof, preferably a test in the project's own framework that **fails while the attack works** and passes after the fix (use the `tdd` skill if installed). It stays as a regression test.
- Otherwise a script under `security/poc/` that only targets `localhost` or a test container.
- `--deep`: fuzz each custom parser or validator found in the map (property-based tests with fast-check, Hypothesis or FsCheck; or the language's fuzzer) for at least a few minutes, and turn any crash into a test.
- A link that can't be shown locally stays Plausible, with the unproven link named.

## 8. Fix

Unless `--report-only`:

- Follow `vibesec`'s rules for every code change.
- **Break the cheapest link, then fix the class:** validation at the boundary, one parser per format, authorization at the resource, least-privilege credentials, secure defaults.
- One commit per chain or finding: `security: <what was possible> (<id>)`, with its proof test.
- Rotate exposed secrets; tell the user exactly which and where, since you can't.
- Ask before decisions or production changes: key rotation, auth flow changes, API breaks, DNS, firewall, data deletion.
- Add the missing pipeline pieces from [references/ci-baseline.md](references/ci-baseline.md) and runtime settings from [references/runtime-ops.md](references/runtime-ops.md) as their own commits.

## 9. Verify

- Rerun every proof and the baseline scans.
- Standard and deep: hand the diff of the fixes and the chain list to a fresh subagent with one job, "bypass these fixes", and fix what it finds. A fix is done when the red team can't get through it.
- Fill the coverage matrix from [references/coverage.md](references/coverage.md): every ASVS chapter for the target level marked covered, finding open, not applicable (with reason) or not checked. "Not checked" is allowed but never hidden.
- Deep: walk through a restore from backup and a "key leaked" incident on paper using [runtime-ops.md](references/runtime-ops.md) section 6; record the gaps.

## 10. Report

Write or update `SECURITY-AUDIT.md` with [references/report.md](references/report.md)'s template, including `audited-commit:`, the depth, the threat list with how each is answered, and the scorecard. If the repo is public and Confirmed findings are still open, leave the report uncommitted and tell the user.

Finish in chat with five lines at most: the scorecard line, what was fixed, what needs the user (keys, decisions, repository settings), and the single most valuable next step.
