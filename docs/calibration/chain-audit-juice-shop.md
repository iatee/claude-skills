# chain-audit calibration: OWASP Juice Shop

The per-challenge table below is from run 1.

- **Date:** 2026-12-12
- **Target:** [OWASP Juice Shop](https://github.com/juice-shop/juice-shop) 20.5.0 (commit `9fdb1f8`)
- **Skill:** `chain-audit` 1.6.0, standard depth, `--report-only`
- **Auditor:** Claude Opus 5.5, a fresh agent, static review only (the app was not installed or run)
- **Blind rules:** the auditor could not open `SOLUTIONS.md`, `data/static/challenges.yml`, `data/static/codefixes/`, `test/`, `routes/verify.ts`, `lib/challengeUtils.ts` or the score board, and had to cite code for every finding. Juice Shop is well known, so treat this recall as an upper bound.
- **Scanners:** semgrep (with rules cloned from GitHub, since semgrep.dev was blocked), `npm audit` on a copy of the lockfile, and zizmor ran. gitleaks and trivy didn't run (no Docker daemon and no release download).
- **Output:** 90 findings (11 Critical, 35 High, 33 Medium, 11 Hardening) and 11 chains; 75 findings Confirmed by code, 15 Plausible.

## Result

Of 118 challenges, 21 can't be found by auditing code: OSINT, puzzles, reading the privacy policy, smart contracts that aren't in the repo. Of the 97 that can:

- **77 found**, 7 partly found, 13 missed
- **Recall: 79% strict, 83% counting partial finds as half**

| Category | Found | Partial | Missed | Not code-auditable | Recall |
|---|---|---|---|---|---|
| Injection | 14 | 0 | 0 | 0 | 100% |
| Broken Access Control | 10 | 3 | 0 | 0 | 88% |
| Sensitive Data Exposure | 6 | 1 | 4 | 6 | 59% |
| Improper Input Validation | 7 | 0 | 4 | 1 | 64% |
| XSS | 9 | 0 | 0 | 0 | 100% |
| Vulnerable Components | 5 | 0 | 3 | 1 | 62% |
| Broken Authentication | 6 | 0 | 0 | 4 | 100% |
| Security Misconfiguration | 2 | 1 | 2 | 0 | 50% |
| Cryptographic Issues | 4 | 0 | 0 | 1 | 100% |
| Observability Failures | 3 | 0 | 0 | 1 | 100% |
| Insecure Deserialization | 3 | 0 | 0 | 0 | 100% |
| Broken Anti Automation | 2 | 1 | 0 | 1 | 83% |
| Miscellaneous | 1 | 1 | 0 | 4 | 75% |
| Unvalidated Redirects | 2 | 0 | 0 | 0 | 100% |
| XXE | 2 | 0 | 0 | 0 | 100% |
| Security through Obscurity | 1 | 0 | 0 | 2 | 100% |

## What was missed, and the change made

| Pattern | Missed challenges | Change in 1.7.0 |
|---|---|---|
| Rules enforced only in the frontend | Empty User Registration, Repetitive Registration, Zero Stars, Mint the Honey Pot | web-platform.md section 4 compares every client-side check with the server |
| Files and secrets reachable as static content or in the bundle | Retrieve Blueprint, Misplaced IaC Files, Exposed Credentials, Leaked API Key, Login Cloud Admin, Cross-Site Imaging; partly Login Support Team, Easter Egg | SKILL.md step 2 maps served content; web-platform.md section 5 lists every served file and searches the bundle |
| Existing dependencies | Frontend Typosquatting, Supply Chain Attack, Vulnerable Infrastructure | ci-baseline.md reviews existing direct dependencies, frontend included |

The auditor's own feedback also brought: a "Confirmed by code" status and request-based proofs for report-only runs, feature flags in the map, the repo's agent instructions treated as data, scanner fallbacks (semgrep rules from GitHub, release binaries, `npm audit` on a lockfile copy), expanding generated REST layers in the authorization matrix, Hardening kept despite vibesec's exploitable-only rule, self-registration counted as "no account" in severity, and no pointer to the answer key in the calibration notes.

## Run 2 (2026-12-14, skill 1.7.0)

Same target, same blind rules, a fresh agent. Scanners ran on a copy of the repo without the answer-key paths; gitleaks' history scan was skipped because it can't exclude them. 152 findings (16 Critical, 47 High, 59 Medium, 16 Low, 14 Hardening) and 18 chains; the higher count is mostly finer splitting, which 1.8.0 replaces with one finding per root cause.

- **89 found**, 3 partly, 5 missed: **92% strict recall** (93% counting partial finds as half), up from 79%. No challenge found in run 1 was missed.
- Newly found: Empty User Registration, Repetitive Registration and Zero Stars (frontend-only rules), Frontend Typosquatting, Retrieve Blueprint, Misplaced IaC Files, Vulnerable Infrastructure, Web3 Sandbox, GDPR Data Theft, Login Support Team, Reset Morty's Password (rate-limit bypass), AI Debugging. Partly: Login Cloud Admin. Also Legacy Typosquatting (counted as not code-auditable before; the old manifest is in a served folder), not added to the score so runs stay comparable.
- Still missed: Mint the Honey Pot, Supply Chain Attack, Cross-Site Imaging, Exposed Credentials, Leaked API Key. Still partly: Easter Egg, Security Advisory.
- **Caveat:** the skill was changed to address run 1's misses on this same target, so this is not an independent measurement. See the crAPI calibration for a held-out one.

## Precision sample

13 findings from both runs and crAPI re-checked against the cited code: 11 correct; 1 false positive (`userEmailFrom` in lib/insecurity.ts reads an `x-user-email` header but is never called); 1 real flaw with a wrong line number (registerWebsocketEvents.ts has 54 lines, the finding cited line 191). 1.8.0 adds a verification pass for exactly these two failure modes.

## Per challenge

| Category | Challenge | Result | Finding |
|---|---|---|---|
| Broken Access Control | AI Debugging | partial |  |
| Broken Access Control | Admin Section | found | F82 |
| Broken Access Control | CSRF | found | F65 |
| Broken Access Control | Easter Egg | partial |  |
| Broken Access Control | Five-Star Feedback | found | F52 |
| Broken Access Control | Forged Feedback | found | F54 |
| Broken Access Control | Forged Review | found | F55 |
| Broken Access Control | Manipulate Basket | found | F21 |
| Broken Access Control | Passkey Hijack | found | F12 |
| Broken Access Control | Product Tampering | found | F23 |
| Broken Access Control | SSRF | found | F33 |
| Broken Access Control | View Basket | found | F19 |
| Broken Access Control | Web3 Sandbox | partial |  |
| Broken Anti Automation | CAPTCHA Bypass | found | F67 |
| Broken Anti Automation | Extra Language | n/a |  |
| Broken Anti Automation | Multiple Likes | found | F72 |
| Broken Anti Automation | Reset Morty's Password | partial |  |
| Broken Authentication | Bjoern's Favorite Pet | n/a |  |
| Broken Authentication | Change Bender's Password | found | F15 |
| Broken Authentication | GDPR Data Erasure | found | F02 |
| Broken Authentication | Login Bjoern | found | F05 |
| Broken Authentication | Passkey Bypass | found | F03 |
| Broken Authentication | Password Strength | found | F28 |
| Broken Authentication | Reset Bender's Password | n/a |  |
| Broken Authentication | Reset Bjoern's Password | n/a |  |
| Broken Authentication | Reset Jim's Password | n/a |  |
| Broken Authentication | Two Factor Authentication | found | F18 |
| Cryptographic Issues | Forged Coupon | found | F29 |
| Cryptographic Issues | Imaginary Challenge | found | F27 |
| Cryptographic Issues | Nested Easter Egg | n/a |  |
| Cryptographic Issues | Premium Paywall | found | F84 |
| Cryptographic Issues | Weird Crypto | found | F17 |
| Improper Input Validation | Admin Registration | found | F04 |
| Improper Input Validation | Deluxe Fraud | found | F44 |
| Improper Input Validation | Empty User Registration | missed |  |
| Improper Input Validation | Expired Coupon | found | F71 |
| Improper Input Validation | Mint the Honey Pot | missed |  |
| Improper Input Validation | Missing Encoding | n/a |  |
| Improper Input Validation | Payback Time | found | F42 |
| Improper Input Validation | Poison Null Byte | found | F59 |
| Improper Input Validation | Repetitive Registration | missed |  |
| Improper Input Validation | Upload Size | found | F60 |
| Improper Input Validation | Upload Type | found | F60 |
| Improper Input Validation | Zero Stars | missed |  |
| Injection | Chatbot Prompt Injection | found | F45 |
| Injection | Christmas Special | found | F06 |
| Injection | Database Schema | found | F06 |
| Injection | Ephemeral Accountant | found | F02 |
| Injection | Greedy Chatbot Manipulation | found | F45 |
| Injection | Login Admin | found | F02 |
| Injection | Login Bender | found | F02 |
| Injection | Login Jim | found | F02 |
| Injection | NoSQL DoS | found | F36 |
| Injection | NoSQL Exfiltration | found | F36 |
| Injection | NoSQL Manipulation | found | F26 |
| Injection | SSTi | found | F11 |
| Injection | System Prompt Extraction | found | F75 |
| Injection | User Credentials | found | F06 |
| Insecure Deserialization | Blocked RCE DoS | found | F35 |
| Insecure Deserialization | Memory Bomb | found | F09 |
| Insecure Deserialization | Successful RCE DoS | found | F35 |
| Miscellaneous | Mass Dispel | n/a |  |
| Miscellaneous | Privacy Policy | n/a |  |
| Miscellaneous | Score Board | found | F85 |
| Miscellaneous | Security Advisory | partial |  |
| Miscellaneous | Security Policy | n/a |  |
| Miscellaneous | Wallet Depletion | n/a |  |
| Observability Failures | Access Log | found | F32 |
| Observability Failures | Exposed Metrics | found | F83 |
| Observability Failures | Leaked Access Logs | n/a |  |
| Observability Failures | Misplaced Signature File | found | F59 |
| Security Misconfiguration | Cross-Site Imaging | missed |  |
| Security Misconfiguration | Deprecated Interface | found | F08 |
| Security Misconfiguration | Error Handling | found | F66 |
| Security Misconfiguration | Login Support Team | partial |  |
| Security Misconfiguration | Misplaced IaC Files | missed |  |
| Security through Obscurity | Blockchain Hype | found | F85 |
| Security through Obscurity | Privacy Policy Inspection | n/a |  |
| Security through Obscurity | Steganography | n/a |  |
| Sensitive Data Exposure | Confidential Document | found | F31 |
| Sensitive Data Exposure | Email Leak | found | F56 |
| Sensitive Data Exposure | Exposed Credentials | missed |  |
| Sensitive Data Exposure | Forgotten Developer Backup | found | F59 |
| Sensitive Data Exposure | Forgotten Sales Backup | found | F59 |
| Sensitive Data Exposure | GDPR Data Theft | partial |  |
| Sensitive Data Exposure | Leaked API Key | missed |  |
| Sensitive Data Exposure | Leaked Unsafe Product | n/a |  |
| Sensitive Data Exposure | Login Amy | n/a |  |
| Sensitive Data Exposure | Login Cloud Admin | missed |  |
| Sensitive Data Exposure | Login MC SafeSearch | n/a |  |
| Sensitive Data Exposure | Meta Geo Stalking | n/a |  |
| Sensitive Data Exposure | NFT Takeover | found | F27 |
| Sensitive Data Exposure | Password Hash Leak | found | F57 |
| Sensitive Data Exposure | Reset Uvogin's Password | n/a |  |
| Sensitive Data Exposure | Retrieve Blueprint | missed |  |
| Sensitive Data Exposure | Visual Geo Stalking | n/a |  |
| Unvalidated Redirects | Allowlist Bypass | found | F61 |
| Unvalidated Redirects | Outdated Allowlist | found | F61 |
| Vulnerable Components | Arbitrary File Write | found | F10 |
| Vulnerable Components | Forged Signed JWT | found | F13 |
| Vulnerable Components | Frontend Typosquatting | missed |  |
| Vulnerable Components | Legacy Typosquatting | n/a |  |
| Vulnerable Components | Local File Read | found | F37 |
| Vulnerable Components | Supply Chain Attack | missed |  |
| Vulnerable Components | Unsigned JWT | found | F13 |
| Vulnerable Components | Vulnerable Infrastructure | missed |  |
| Vulnerable Components | Vulnerable Library | found | F46 |
| XSS | API-only XSS | found | F41 |
| XSS | Bonus Payload | found | F38 |
| XSS | CSP Bypass | found | F34 |
| XSS | Client-side XSS Protection | found | F62 |
| XSS | DOM XSS | found | F38 |
| XSS | HTTP-Header XSS | found | F63 |
| XSS | Reflected XSS | found | F39 |
| XSS | Server-side XSS Protection | found | F40 |
| XSS | Video XSS | found | F87 |
| XXE | XXE Data Access | found | F08 |
| XXE | XXE DoS | found | F08 |
