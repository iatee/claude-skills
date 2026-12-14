# Identity and access

vibesec's `auth-and-access.md` covers code-level rules (scoping queries, webhook signatures, JWT verification). This file covers the whole identity lifecycle and the authorization model as a system.

## 1. Authorization matrix

The single most valuable check. Build a table from the router and the roles in the map:

| Endpoint / action | Anonymous | User (own) | User (other's object) | Admin | Service |
|---|---|---|---|---|---|
| `GET /api/tasks/:id` | 401 | 200 | **404** | 200 | - |

Generated REST layers (finale, json-server, Django REST viewsets, Rails scaffolds, Supabase or PostgREST tables, Spring Data REST) don't appear in the router as handlers: expand each generated resource into its verbs for list and item (GET, POST, PUT/PATCH, DELETE) and mark the middleware or policy that guards each. A verb with no guard is a finding; in practice this is where most authorization holes hide. Write one row per resource and verb with the exact line of its guard before reading any handler. Watch for path-matching gaps: in Express, `app.use('/api/x', guard)` covers sub-paths but `app.get('/api/x/:id', guard)` doesn't cover the list route; in Spring the first matching `requestMatchers` wins.

Then verify each cell in code, and for standard and deep with tests: one parametrized test per row that calls the route as each role and asserts the expected status. Look especially for:

- Routes missing from the matrix because the router mounts them separately (admin routers, debug, health, metrics, Server Actions, GraphQL resolvers, MCP tools).
- Object access checked on read but not on update, delete, export, share or "duplicate".
- Nested objects checked only at the parent (`/projects/1/tasks/99` where task 99 belongs to project 2).
- Bulk endpoints checking the first id only; search and list endpoints filtering in the UI.
- Roles checked by name strings scattered in code instead of one policy function.
- Tenancy: every query scoped by tenant; caches and file storage keyed by tenant too.

## 2. Authentication

- Passwords: Argon2id (at least m=19 MiB, t=2, p=1), scrypt, or bcrypt (cost 10 or more; note bcrypt's 72-byte limit). Never fast hashes, never reversible encryption.
- Minimum length 8 with MFA, 15 without (NIST SP 800-63B); no composition rules or forced rotation; check against breached-password lists (k-anonymity HIBP API).
- Login, registration and reset respond the same for existing and unknown accounts, in content and roughly in time.
- Brute force: per-account and per-IP limits with backoff, not permanent lockout (which becomes a DoS on the victim). A global lockout across all IPs is the same DoS for single-user apps: anyone can keep the owner from logging in on a new device. Prefer growing delays plus a long random password checked at startup.
- MFA: TOTP or passkeys/WebAuthn preferred over SMS; required for admin. Recovery codes hashed and single-use. MFA can't be skipped by calling the next step's endpoint directly.
- Passkeys if offered: verify origin, RP ID, challenge freshness and signature counter per the library's docs.

## 3. Account recovery and changes

Account takeover usually happens here, not at login.

- Reset tokens: random 128 bits or more, stored hashed, single-use, expire in 15 to 60 minutes, invalidated when a new one is issued or the password changes.
- Reset links built from a configured base URL, never from the `Host` header (host header poisoning sends the token to the attacker's domain).
- Email change requires the current password or a fresh login, confirms the new address, and notifies the old one.
- Password, email or MFA changes revoke other sessions and refresh tokens.
- OAuth account linking: never link by unverified email from the provider (pre-account takeover).

## 4. Sessions and tokens

- Cookies: `HttpOnly`, `Secure`, `SameSite=Lax` (or `Strict`), `__Host-` prefix where possible, no `Domain` attribute.
- Session id regenerated at login and privilege change (session fixation).
- Idle and absolute timeouts; server-side logout that really invalidates.
- JWTs: algorithm pinned, `exp` short (minutes), `iss` and `aud` checked, no sensitive data in the payload, a revocation story (short expiry plus refresh tokens).
- Refresh tokens: rotated on use, reuse detection revokes the family, stored hashed server-side.
- API keys and personal access tokens: hashed at rest, shown once, scoped, with expiry and last-used date, revocable.
- Tokens never in URLs (they leak through logs, Referer and history).

## 5. OAuth and OpenID Connect

- Authorization code flow with PKCE for every client (RFC 9700, the OAuth security best current practice); no implicit flow.
- `state` (or PKCE) checked; `nonce` checked for OIDC; exact redirect URI matching, no wildcards.
- ID token validated (signature, `iss`, `aud`, `exp`); user identified by `sub` plus issuer, not by email.
- Third-party tokens you store (Todoist, Google): encrypted at rest, smallest scopes, refresh handled, revoked on account deletion.

## 6. Service identities

- Each service has its own credentials with the least rights; no shared admin database user.
- Service-to-service calls authenticate even on private networks.
- Webhooks from you to others are signed; webhooks to you are verified (vibesec covers how).
- Cron and internal jobs: endpoints protected by a secret or not exposed at all.
- **Auth delegation between services:** for each service, write down who decides "authenticated" and where it reads the user id. A service that asks another one "is this token valid?" and then decodes the token itself inherits every flaw of the deciding service, and reads claims nobody verified. The deciding endpoint must not be a public oracle anyone can query.
- **Internal by absence:** code that treats a request as internal because a header the proxy adds is missing (`X-Forwarded-Host`, `X-Forwarded-For`) is reachable by any SSRF or by a direct port.

ASVS chapters: Authentication, Session Management, Authorization, Self-contained Tokens, OAuth and OIDC.
