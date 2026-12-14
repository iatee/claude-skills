# SECURITY-AUDIT.md template

Readable in five minutes, with the details below the fold. Newest audit on top; older audits become one line each under "History".

Write for a capable reader who may be new to security: every finding gets one plain sentence on why it matters (what an attacker could actually do), so each audit also teaches. Open findings appear here with id, title, severity and status only; their details live in the gitignored `.security/open-findings.md` until fixed (SKILL.md step 11).

````markdown
# Security audit

audited-commit: <full SHA of HEAD when the audit ran>
date: <YYYY-MM-DD>
scope: <whole repo | path | diff since <sha>>
depth: <quick | standard | deep> (ASVS L<1|2|3>)
mode: <fix | report-only>
kind: AI-assisted self-assessment, not a penetration test
verified: <n findings re-checked, m corrected or dropped>

## Scorecard

ASVS L2: 12/16 chapters covered, 3 open, 1 not checked · chains: 0 critical, 1 high open · threats: 9/10 answered

| Severity | Chains | Findings | Fixed | Open |
|---|---|---|---|---|
| Critical | 0 | 0 | 0 | 0 |
| High | 1 | 2 | 2 | 1 |
| Medium | 0 | 4 | 3 | 1 |
| Hardening | - | 6 | 4 | 2 |

**Fix these first:**
1. <id - title - why it's first>
2. ...
3. ...

**Needs you:** <keys to rotate and where, decisions, repository settings to turn on, legal questions. "Nothing" if nothing.>

**Verify on the server:** <checks outside the repo, each with the exact command or screen, e.g. `sudo ufw status` plus `docker ps --format '{{.Ports}}'` on the host; Tailscale admin -> Access controls. Status: unchecked | ok | issue.>

## Attack surface

```text
internet -> <proxy> -> <app> -> <db>
                         \-> <external APIs>
```

- Entry points, assets (personal data marked), trust boundaries with what each assumes, roles.

## Threats

| ID | Threat | Impact | Likelihood | Answered by |
|---|---|---|---|---|
| T1 | ... | High | High | C1 (fixed) |

## Chains

### C1 - <what an attacker gets, in plain words> - High - Confirmed - fixed in <short sha>

`internet -> P3 -> P7 -> P2 -> admin`

| Link | Where | What it gives |
|---|---|---|
| P3 | `src/api/preview.ts:42` | unauthenticated URL fetch |

**Why it matters:** <one plain sentence: what an attacker could actually do>.
**Proof:** `tests/security/c1-ssrf-admin.test.ts` (failed before the fix, passes now).
**Fix:** <link broken and root-cause fix>.
**Red team:** <bypass attempts on the fix and their result>.
**Status:** fixed | open | accepted (<reason, who, date>)

## Findings by domain

### Identity and access
- F1 - <title> - High - Confirmed - `file:line` - fixed in <sha> | open | accepted
  Why it matters: <one plain sentence>.

Authorization matrix: <link to the test file, or the table>.

### Data and crypto · Web and API · Abuse and resilience · Runtime · Supply chain and CI · AI and agents · Operations
<same format; "No findings" or "n/a (reason)" where so>

## Coverage

<the matrix from coverage.md>

## Baseline scans

| Tool | Ran | Result |
|---|---|---|
| gitleaks (history) | yes | 0 findings |

## Operations

- Backups: <what, where, last tested restore and its duration>
- Detection: <what is logged and alerted>
- Incident plan: <path to docs/incident.md, gaps from the drill>

## History

- <date> <sha> <depth> - <scorecard line>
````

Accepting a risk is a legitimate outcome, not a failure: a finding whose fix costs more than the harm it prevents (a local-only tool, a prototype with no users) can be `accepted` with a one-line reason and a date to revisit. Never accept Critical findings in deployed apps.

**Counting:** one finding per root cause in the domain lists (a missing ownership check in one helper used by six endpoints is one finding, with the endpoints listed); split per endpoint only in the authorization matrix. That keeps counts comparable between runs.

**Fix these first** groups by root cause: one fix that closes many findings (a shared token verifier, one auth middleware) comes before many small ones.

**Ranking within a severity:** reachable without any account > needs signing up; code execution, secrets or admin > bulk read of other users' data > writing one kind of object.

Severity (an app with open self-registration counts as "no account needed" for anything an ordinary account can do; so do secrets in a public repository and seeded credentials every deployment starts with). There is no Low level: minor issues without an exploit path are Hardening. **Critical** = from the internet with no account to code execution, secrets, admin or all users' data. **High** = needs an ordinary account, or reaches one other user's data, money or the bill. **Medium** = unusual preconditions or limited impact. **Hardening** = no exploit path, but a layer is weaker than it should be.
