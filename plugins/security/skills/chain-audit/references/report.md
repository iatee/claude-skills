# SECURITY-AUDIT.md template

Keep it short enough to read in five minutes. Newest audit on top; older audits move under "History" as one line each.

````markdown
# Security audit

audited-commit: <full SHA of HEAD when the audit ran>
date: <YYYY-MM-DD>
scope: <whole repo | path | diff since <sha>>
mode: <fix | report-only>

## Summary

| Severity | Chains | Fixed | Open |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 0 | 0 | 0 |
| Medium | 0 | 0 | 0 |
| Hardening | 0 | 0 | 0 |

**Needs you:** <keys to rotate and where, decisions to make, repo settings to turn on. "Nothing" if nothing.>

## Attack surface

```text
internet -> <proxy> -> <app> -> <db>
                         \-> <external APIs>
```

- Entry points: <count and the notable ones>
- Assets: <what's worth stealing>
- Trust boundaries: <each, with what the inner side assumes>

## Chains

### C1 - <what an attacker gets, in plain words> - Critical - Confirmed - fixed in <short sha>

`internet -> P3 -> P7 -> P2 -> admin`

| Link | Where | What it gives |
|---|---|---|
| P3 | `src/api/preview.ts:42` | unauthenticated URL fetch |
| P7 | `src/api/preview.ts:51` | follows redirects to internal hosts |
| P2 | `src/admin/routes.ts:12` | admin API trusts requests from localhost |

**Proof:** `tests/security/c1-ssrf-admin.test.ts` (failed before the fix, passes now).
**Fix:** <the link broken, and the root-cause fix>.
**Status:** fixed | open | accepted (<reason, who, date>)

## Hardening

- H1 - <link that makes future chains easy, e.g. "stack traces in production"> - `file:line` - fixed | open

## Baseline scans

| Tool | Ran | Result |
|---|---|---|
| gitleaks (history) | yes | 0 findings |
| npm audit | yes | 2 high, not reachable (why) |
| semgrep | no | not installed |

## History

- <date> <sha> - <n> chains, <n> fixed
````

Severity: **Critical** = from the internet with no account to code execution, secrets, admin or all users' data. **High** = needs an ordinary account, or reaches one other user's data or money. **Medium** = needs unusual preconditions or gives limited impact. **Hardening** = no complete chain found.
