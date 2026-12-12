---
name: chain-audit
description: Whole-repo security audit that hunts exploit chains, not single bugs - maps trust boundaries, collects small quirks, links them into paths to admin, secrets, other users' data or code execution, proves each with a local test, fixes the cheapest link and adds a CI security baseline. Writes SECURITY-AUDIT.md; rerun to audit only what changed.
argument-hint: "[path, service or 'diff'; default: the whole repo] [--report-only]"
disable-model-invocation: true
---

# Chain audit

Modern breaches rarely come from one obvious hole. They come from three harmless-looking quirks in a row: a proxy and an app that parse the same request differently, an internal route that trusts a header, a debug flag left on. Each one alone is "low". Together they are admin access through an unrelated subsystem.

This skill audits a repository the way an attacker with time (or an AI model) would: collect every quirk, then link them. It complements `vibe-security` and `vibesec`, which catch the common single holes; if they are installed, use them for step 3's baseline.

## Ground rules

- Only the user's own code and their own local or test environment. Never send attack traffic to production, third-party services or anything the user doesn't own. Proofs are local tests.
- Never print a secret. Write `sk_live_…a1F` (first chars and last three) and the file and line.
- Evidence or it didn't happen: every finding is **Confirmed** (a test or command shows it), **Plausible** (code path traced, not run) or **Hardening** (no path found, but a link that makes future chains easy). Don't call anything Confirmed without the output.
- A finding the user already accepted in `SECURITY-AUDIT.md` (status `accepted`) is not reported again unless its code changed.

## 1. Scope and mode

- Argument is a path or service: audit that, but still map how it is reached from outside.
- Argument is `diff`, or `SECURITY-AUDIT.md` exists with an `audited-commit:` line: audit only what changed since that commit (`git diff <commit>..HEAD`), plus every chain from the last report whose links the diff touched.
- `--report-only`: do steps 1 to 6 and write the report, change no code.
- Otherwise: everything. Check the working tree is clean first; if not, ask the user to commit or stash so each fix can be undone on its own.
- If the clone is shallow (`git rev-parse --is-shallow-repository`), fetch enough history for the secret scan in step 3, or say the history scan was skipped.

## 2. Map the attack surface

Write this map before hunting; chains are found on the map, not in single files. Keep it in the report.

1. **Stack and runtime:** languages, frameworks, `package.json`/`*.csproj`/`requirements.txt`/`go.mod`, Dockerfiles, compose files, reverse proxy (Traefik, Caddy, nginx, Coolify), hosting, cron, CI workflows.
2. **Entry points:** every way data gets in. HTTP routes (list them from the router, not from memory), webhooks, WebSockets, MCP tools, LLM prompts and tool results, file uploads and imports, queue consumers, CLI args, env vars, scheduled jobs that read external data, CI triggers (`pull_request_target`, `issue_comment`, `workflow_run`).
3. **Assets:** what an attacker wants. Admin or other users' accounts, secrets and tokens (including CI secrets and deploy keys), personal data, money or credits, the host (shell, Docker socket, Proxmox or cloud API), the build and release pipeline.
4. **Trust boundaries:** every place one component believes another without checking. Proxy to app, app to database, service to service on a private network, frontend to API, LLM output to tool call, CI to deploy, container to host. For each, write what the inner side assumes (e.g. "API assumes `X-User-Id` was set by the gateway").

Draw it as a small text graph: `internet -> Traefik -> app:3000 -> postgres`, with every boundary marked.

## 3. Baseline scan

Cheap automated passes first, so the manual work goes to chains. Run what the stack supports and is installable; say which ran.

- Secrets in the tree **and the history:** `gitleaks git --redact` (or `gitleaks detect --redact`), else `git log -p` grepped for key patterns. A key in an old commit is still leaked if the repo is or becomes public: it must be rotated, not just deleted.
- Dependencies: `npm audit --omit=dev`, `pip-audit`, `dotnet list package --vulnerable --include-transitive`, `govulncheck ./...`. Only report advisories whose vulnerable function is reachable, or say "reachability not checked".
- Static analysis: `semgrep scan --config auto` if available.
- Containers and IaC: `trivy fs .` (and `trivy config .`).
- CI workflows: `zizmor .github/workflows` if available, else read them with [references/ci-baseline.md](references/ci-baseline.md)'s checklist.
- If `vibe-security` or `vibesec` is installed, run its checklist now for the single-bug classics.

Every result goes into the primitive list in step 4, not straight into the report.

## 4. Collect primitives

Walk each boundary from the map and collect **primitives**: small capabilities an attacker gains. Most are not bugs on their own. Examples: "can make the server fetch any URL", "can set a field the UI never sends", "error page shows the stack trace", "proxy and app disagree on path `/admin/..;/`", "uploads land under the web root", "an LLM reads user-controlled text and can call tools".

Use [references/chains.md](references/chains.md) for the primitive classes and how they combine, and [references/stacks.md](references/stacks.md) for the quirks of the stack in front of you. Read only the sections that match the map.

Record each primitive as one line: `P7 | SSRF via /api/preview?url= | gives: GET to any internal host, response body returned | precondition: logged in`.

## 5. Build chains

Work backwards from each asset in the map:

1. What would an attacker need to reach it? (e.g. "an admin session", "a request from 127.0.0.1", "write to a file the app later imports".)
2. Which primitive, or pair of primitives, provides that need? Repeat until you reach something the internet can do with no preconditions, or you run out.
3. Write the chain: `internet -> P3 (no auth) -> P7 (SSRF) -> P2 (admin API trusts localhost) -> admin`.

Rank chains by impact first, then by how few preconditions they need. A two-link chain from the internet to code execution outranks any single "high" from a scanner.

For a large repo or a long list of primitives, give the map and the primitive list to a fresh subagent and ask it only for chains to the top assets; compare with yours. A second reader that didn't build the map finds links you assumed away.

## 6. Prove

For each chain worth fixing, write the smallest local proof:

- Preferably a test in the project's own framework (an integration test that sends the crafted request, a unit test that feeds the parser both inputs). It should **fail now** (the attack works) and pass after the fix. It stays in the repo as a regression test.
- Otherwise a script under `security/poc/` that runs only against `localhost` or a test container, with a comment saying so.
- Mark the chain Confirmed only with the test output in hand. If a link can't be shown locally (needs the real proxy, a cloud metadata service), mark it Plausible and say which link is unproven.

## 7. Fix

Unless `--report-only`:

- **Break the cheapest link, then fix the root.** Usually one link is a one-line fix (remove the header trust, turn off debug, normalize the path once). Fix it, then fix the class: validate at the boundary with a schema, one parser for each format, authorization checked at the resource, least-privilege credentials.
- One commit per chain, message `security: <what was possible> (<chain id>)`, with its proof test in the same commit.
- Rotate, don't just delete, any secret that was ever committed or exposed. Tell the user exactly which keys to rotate where; you can't do it for them.
- Ask before changes that need a decision or touch production config: rotating keys, changing auth flows, breaking an API, DNS or firewall changes.
- After the fixes, rerun the proofs and the baseline scan.

## 8. Harden the pipeline

If the repo lacks them, add (as their own commit) the pieces from [references/ci-baseline.md](references/ci-baseline.md): a security workflow (secret scan, dependency audit, static analysis, container scan, workflow lint), Dependabot or Renovate with grouped updates, and least-privilege `permissions:` on every workflow. Pin every third-party action to a full commit SHA resolved now, never a tag from memory. Skip what is already there and say so.

## 9. Report

Write or update `SECURITY-AUDIT.md` at the repo root with [references/report.md](references/report.md)'s template, including the `audited-commit:` line so the next run can audit the diff. If the repo is public and Confirmed chains are not yet fixed, don't commit the report; leave it uncommitted and tell the user (an open report is a recipe).

Finish in chat with five lines at most: how many chains by severity, what was fixed, what needs the user (keys to rotate, decisions), and the one thing to do next.
