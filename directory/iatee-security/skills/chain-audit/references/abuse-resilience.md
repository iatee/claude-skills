# Abuse and resilience

The code works as written, and the attacker uses it exactly as written, just not as intended.

## 1. Business logic

Walk each abuse case from the threat model through the code:

- **Money and credits:** prices, discounts, quantities and currency computed server-side; negative or zero quantities and amounts rejected; rounding consistent; refunds can't exceed payments; webhooks idempotent (the same event twice changes nothing).
- **Races:** every check-then-act on a limited resource (balance, stock, voucher, invite, "one per user") runs in a transaction with a row lock, a unique constraint or an atomic update. Test with parallel requests (a small script firing 20 at once).
- **Workflows:** steps can't be skipped or repeated by calling the endpoint directly (pay -> ship, verify -> activate, MFA -> session). State machines enforce allowed transitions on the server.
- **Limits and quotas:** free-tier limits counted server-side, per account, not per session or device; creating new accounts doesn't reset them cheaply.
- **Invites and sharing:** links expire, can be revoked, are bound to the invited email or single-use when they grant access.
- **Time:** expiry, trial and scheduling logic uses server time and one timezone convention.

## 2. Rate limits and automation

- Login, signup, password reset, MFA, contact forms, invite sending, search, and any endpoint that sends mail or SMS or calls a paid API: rate limited per account and per IP, with the limit stored server-side (Redis, database), not in memory of one replica.
- Signup and contact forms that send email have bot protection or verification; otherwise they become a spam relay that ruins your mail domain's reputation.
- Enumeration endpoints (username availability, "user exists" errors) limited or made uniform.

## 3. Resource exhaustion

- Request body size limits at the proxy and in the app; upload size and count limits; JSON depth limits.
- Timeouts on every outbound call (HTTP, database, model API) and on request handling.
- Regular expressions on user input checked for catastrophic backtracking (ReDoS): nested quantifiers like `(a+)+`, or use a linear-time engine (RE2).
- Archives: zip bombs (ratio and total size checks), XML entity expansion (billion laughs) disabled, image decompression bombs (pixel limits).
- Expensive operations (exports, reports, image processing, model calls) queued, deduplicated and capped per user.
- Pagination and search with server-side maximums; no unbounded `SELECT *`.

## 4. Cost and quota

Attackers now aim at your bill as much as your data.

- Paid APIs (AI models, maps, SMS, email) have hard spending limits at the provider and per-user quotas in the app.
- Keys for paid APIs never reach the client; a leaked key is a billing incident.
- Alerts on unusual spend (see runtime-ops.md section 4).

## 5. Availability

- Health checks and restart policies; one crashing request doesn't take down the process (unhandled promise rejections, unhandled exceptions).
- Dependencies on single external services degrade gracefully (cached data, clear error) instead of hanging.
- The homelab or single server: what happens if it's down for a day? Is that acceptable for this app? Write the answer in the report.

ASVS chapter: Validation and Business Logic (plus availability parts of Configuration).
