# Web and API platform

vibesec's `client-and-browser.md`, `server-and-data.md` and `urls-files.md` hold the code-level rules for XSS, CSRF, CORS, injection, SSRF, uploads and parsers. Read those for the code. This file is the platform-wide checklist, and the fallback when vibesec isn't installed.

## 1. Response headers

Check the real responses (local `curl -sI`), not only the config:

- `Strict-Transport-Security: max-age=31536000; includeSubDomains` (add `preload` only once every subdomain is HTTPS).
- `Content-Security-Policy`: a strict policy with nonces or hashes and `'strict-dynamic'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'` (or the sites allowed to frame). No `'unsafe-inline'` for scripts. Start with `Content-Security-Policy-Report-Only` if unsure.
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` turning off unused features, `Cross-Origin-Opener-Policy: same-origin`.
- `Cache-Control: no-store` on responses with personal data or tokens.
- No `X-Powered-By`, `Server` versions or framework banners.

## 2. Cookies and CORS

- Cookie flags: see identity-access.md section 4.
- CORS: an explicit allowlist; never reflect the request `Origin` together with `Access-Control-Allow-Credentials: true`; `null` origin not allowed.
- CSRF: `SameSite` cookies plus a token or `Origin` check on state-changing requests with cookie auth. Two gaps to test explicitly:
  - **Same site is not same origin.** `SameSite=Lax` and `Strict` still send the cookie to requests from sibling subdomains (`a.example.com` -> `app.example.com`). Several apps on one domain (common with Coolify, Vercel or a homelab) means one compromised or content-hosting app can write to all of them.
  - **JSON parsed regardless of `Content-Type`.** A cross-site form or `fetch` with `text/plain` needs no CORS preflight. Frameworks that parse it anyway: Hono's `c.req.json()`, Fetch-API `request.json()` in Next.js, Remix, SvelteKit, Deno and Bun handlers, `bodyParser.json({ type: '*/*' })`. Express' default `express.json()` and Fastify only parse declared JSON. Prove it locally by posting `{"a":1}` with `Content-Type: text/plain`.
  - The fix covers both: on POST/PUT/PATCH/DELETE require `Origin` equal to the app's own origin (or `Sec-Fetch-Site: same-origin` when Origin is missing) and `Content-Type: application/json` when there is a body.

## 3. API surface

- Every endpoint documented somewhere (OpenAPI, router listing) matches the authorization matrix; no undocumented "internal" routes on the public host.
- Input validated by a schema at the boundary (zod, pydantic, FluentValidation, DataAnnotations), unknown fields rejected, sizes and lengths bounded.
- Output shaped by DTOs or response models: never serialize whole ORM objects (password hashes, tokens, internal flags leak).
- Pagination limits enforced server-side; no "limit=100000".
- GraphQL: depth and cost limits, introspection off in production if not needed, authorization in resolvers.
- Versioned or deprecated endpoints still enforce today's checks (old `/v1/` routes often don't).
- Errors: one opaque format for callers, full details only in server logs.

## 4. Client-side checks the server doesn't repeat

For every form and client-side guard, find the server code that enforces the same rule. Typical gaps: required fields, password confirmation, value ranges (a rating of 0, a negative quantity), allowed file types and sizes, "admin only" pages whose API answers anyone, captchas validated only in the browser. A rule that exists only in the frontend is a finding.

To find them fast, grep the frontend for validators and guards (Angular `Validators.(min|max|minLength|maxLength|pattern|required)`, `canActivate`; React/Vue form schemas like zod or yup, `required`, `min`, `max`, `accept`; upload options like `allowedMimeType`, `maxFileSize`), then open the server handler for each and check the same rule is there.

## 5. Served content

From the map's served-content list: open each static and upload directory and list its files; flag backups, keys, password databases, logs, internal docs, config and IaC files, and anything matched by name only (unguessable-URL "security"). Search the frontend source and built bundle for API keys, test credentials, internal URLs, hidden routes and feature flags. Check that path filters can't be bypassed (encoded slashes, null bytes, double extensions). Two places that are easy to miss: files the app writes at runtime into a served folder (order PDFs, exports, logs, uploads), and assets whose only protection is an unguessable route while the file itself sits under the static root.

## 6. Output and rendering

- Templates auto-escape; every escape hatch (`dangerouslySetInnerHTML`, `|safe`, `bypassSecurityTrust*`, `Html.Raw`, `v-html`) is listed and justified.
- User-supplied Markdown rendered with a sanitizer (DOMPurify or equivalent) and with remote images considered (tracking, exfiltration).
- User uploads served from a separate origin or with `Content-Disposition: attachment` and a safe `Content-Type`.

## 7. Single-bug classics (fallback without vibesec)

For each, trace from input to sink: SQL/NoSQL/command/template injection, XSS (stored, reflected, DOM), CSRF, SSRF, open redirect, path traversal, XXE, insecure deserialization, IDOR, mass assignment, file upload type and size checks.

ASVS chapters: Encoding and Sanitization, Validation and Business Logic, Web Frontend Security, API and Web Service, File Handling, Secure Communication.
