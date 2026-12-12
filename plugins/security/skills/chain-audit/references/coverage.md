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

Statuses: **covered** (checked, no open finding), **open** (finding ids), **n/a** (with reason, e.g. "no OAuth"), **not checked** (with reason).

## Scorecard

One line for the report and the chat summary:

`ASVS L2: 12/16 chapters covered, 3 open (Authorization F2, Configuration F5, Logging F8), 1 not checked (Cryptography: deep review not run) · chains: 0 critical, 1 high open · threats: 9/10 answered`

Not a grade to game: a "not checked" honestly reported beats a "covered" that wasn't.
