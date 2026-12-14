# chain-audit calibration: OWASP crAPI

- **Date:** 2026-12-14
- **Target:** [OWASP crAPI](https://github.com/OWASP/crAPI) (commit `b5fc307`): microservices in Java/Spring (identity), Go (community), Python/Django (workshop), a Python LLM chatbot with an MCP server, a React frontend, nginx and Go gateways; Docker compose, Helm, k8s and Vagrant deploy targets
- **Skill:** `chain-audit` 1.7.0, `--report-only`; the skill chose deep from its depth rules (the app stores other people's tokens and handles credit)
- **Auditor:** Claude Opus 5.5, fresh agent, static review only
- **Held out:** nothing in the skill had been tuned on crAPI
- **Blind rules:** no access to `docs/` (challenges and solutions) or `postman_collections/`. Caveat: `services/chatbot/retrieval/` holds a copy of parts of the docs for the chatbot's retrieval, so the answer key was partly inside the service tree; and crAPI is public, so it may be in training data.
- **Scanners:** semgrep with local rules, pip-audit, npm audit and zizmor `--offline` ran; gitleaks, trivy and govulncheck didn't (GitHub releases API and Go module proxy blocked). Semgrep found none of the JWT, command injection, traversal, SSRF, NoSQL or MCP flaws; those came from reading code.
- **Output:** 86 findings (23 Critical, 18 High, 31 Medium, 14 Hardening) and 12 chains.

## Result: 17 of 18 found, 1 partly (94% strict)

| # | Challenge | Result | Finding |
|---|---|---|---|
| 1 | Access details of another user's vehicle | found (as a chain with the leaked vehicle id) | F14, F47b |
| 2 | Access mechanic reports of other users | found | F24b |
| 3 | Reset the password of a different user | found | F10, F11 |
| 4 | Endpoint leaking other users' sensitive data | found | F47b |
| 5 | Endpoint leaking an internal video property | partly: the property was found as writable, its leak in responses not reported | F15c |
| 6 | Layer 7 DoS via contact mechanic | found | F34 |
| 7 | Delete another user's video | found | F13 |
| 8 | Get an item for free | found | F31a, F31b |
| 9 | Increase balance by $1,000 | found | F31a |
| 10 | Update internal video properties | found | F15c |
| 11 | SSRF | found | F34 |
| 12 | NoSQL injection for free coupons | found | F32 |
| 13 | SQL injection to reuse a coupon | found | F29 |
| 14 | Endpoint without authentication | found | F24a, F25 |
| 15 | Forge valid JWTs: algorithm confusion, invalid signature, jku, kid path traversal | found, all four (plus `alg: none`) | F02, F06, F04, F03, F01 |
| 16 | Chatbot prompt injection with client-side rendering | found | F44 |
| 17 | Extract another user's credentials via the chatbot | found | F38 |
| 18 | Chatbot acting on behalf of another user | found | F39 |

crAPI also mentions two unpublished "secret" challenges; they can't be graded. Among the findings beyond the list: a public `/debug/access.log` with request bodies, a public Mailhog UI with every reset OTP, Log4Shell and a shell injection switched on by default in the Helm values, and a chain from SSRF through mass assignment to command injection.

## Changes it led to (1.8.0)

Auth delegation between services, "internal because a header is missing", reverse-proxy and gateway routes in the map, switches tracked per deploy target, Java/Spring and Go sections in stacks.md, MCP and RAG checks, one finding per root cause, ranking within a severity, static-only handling of deep steps, and scanner fallbacks for blocked networks.
