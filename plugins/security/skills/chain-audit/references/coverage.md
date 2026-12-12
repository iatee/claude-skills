# Coverage against OWASP ASVS

The OWASP Application Security Verification Standard (ASVS) is the yardstick for "high security": it lists what a verified application must satisfy, at three levels.

- **Level 1:** the minimum for any app; mostly testable from outside.
- **Level 2:** for apps with personal data or anything of value; the standard target.
- **Level 3:** for critical apps (money, health, infrastructure control).

## Rules

- Use ASVS 5.0 (released May 2025) or newer. Before citing requirement ids, open the current version from the OWASP project (github.com/OWASP/ASVS) and quote ids from it. Never write requirement ids from memory; chapter names are enough when the document isn't available.
- For the target level, go through each chapter's requirements and mark each chapter with the worst status of its requirements.

## Matrix

Chapters of ASVS 5.0, with the step of this skill that covers each:

| Chapter | Covered in | Status |
|---|---|---|
| Encoding and Sanitization | web-platform, vibesec | |
| Validation and Business Logic | web-platform, abuse-resilience | |
| Web Frontend Security | web-platform, vibesec | |
| API and Web Service | web-platform | |
| File Handling | vibesec urls-files, abuse-resilience | |
| Authentication | identity-access | |
| Session Management | identity-access | |
| Authorization | identity-access (matrix) | |
| Self-contained Tokens | identity-access | |
| OAuth and OIDC | identity-access | |
| Cryptography | data-crypto | |
| Secure Communication | runtime-ops, web-platform | |
| Configuration | runtime-ops, data-crypto, ci-baseline | |
| Data Protection | data-crypto | |
| Secure Coding and Architecture | threat-model, chains, ci-baseline | |
| Security Logging and Error Handling | runtime-ops | |
| WebRTC | only if the app uses it | |

Statuses: **covered** (checked in the repo, no open finding), **open** (finding ids), **verify on server** (depends on settings outside the repo, listed in the report), **n/a** (with reason, e.g. "no OAuth"), **not checked** (with reason). A chapter that is partly verify-on-server is never "covered" until the user confirms those checks.

## Scorecard

One line for the report and the chat summary:

`ASVS L2: 12/16 chapters covered, 3 open (Authorization F2, Configuration F5, Logging F8), 1 not checked (Cryptography: deep review not run) · chains: 0 critical, 1 high open · threats: 9/10 answered`

Not a grade to game: a "not checked" honestly reported beats a "covered" that wasn't.

## Calibrating the auditor

The score is only as good as the auditor's recall, and nobody has measured it for a given setup. When the user wants to know how far to trust it, run the skill with `--report-only` on a deliberately vulnerable app with a published list of its flaws, such as OWASP Juice Shop (github.com/juice-shop/juice-shop, which ships its challenge list in `data/static/challenges.yml`), in a local container only. Count found vs listed per category and record the result here (date, model, depth, recall per category). Categories with low recall are where a human or a second tool must look.
