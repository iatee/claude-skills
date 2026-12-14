# Primitives and how they chain

Each class below lists what to look for, what it **gives** an attacker, and the chains it usually joins. Read the classes that match the map; skip the rest.

## Contents

1. Parser differentials
2. Trust by position
3. Confused deputy and SSRF
4. Shape confusion and mass assignment
5. Path and file primitives
6. Information leaks
7. State and timing
8. Caches
9. LLM and agent features
10. Supply chain and CI
11. Host and container
12. Chain recipes

## 1. Parser differentials

Two components read the same bytes and disagree. Whoever checks sees one thing, whoever acts sees another.

- **URL and path:** proxy normalizes `/admin/../api`, app doesn't (or the reverse); `;` path parameters (`/admin;x/`), `%2f`, double encoding, backslashes, trailing dots, case. Check: does the proxy or middleware that blocks `/admin` see the same path the router matches?
- **HTTP framing:** `Content-Length` and `Transfer-Encoding` both present, a proxy that forwards one and an app that honors the other (request smuggling). Relevant when a proxy sits in front of a separate app server.
- **JSON:** duplicate keys (first wins in one parser, last in another), big numbers, `__proto__`, comments allowed in one place. Check when a signature or validator parses JSON and a different library parses it again.
- **Unicode:** normalization (NFKC turns `ｓ` into `s`), case folding (German sharp s, Turkish dotless `ı`), homoglyphs in usernames or emails. Check uniqueness checks vs login lookups.
- **Multipart and content type:** filename with path parts, two `filename` params, a JSON body accepted as form data.
- **Email and URL validators:** allowlist checks with `startsWith`/`includes`/regex vs what the HTTP client actually connects to (`https://good.com@evil.com`, `https://good.com.evil.com`).

**Gives:** bypass of whatever check runs on the first parser. **Joins:** almost every chain as the bypass link.

## 2. Trust by position

A component trusts a request because of where it seems to come from.

- Headers the edge is supposed to set: `X-User-Id`, `X-Forwarded-For`, `X-Real-IP`, `X-Forwarded-Host`, `X-Original-URL`. If the app reads them and the proxy doesn't strip incoming copies, the client sets them.
- `127.0.0.1` or private-network checks guarding admin, metrics, debug or internal APIs.
- Services on a Docker network or tailnet with no auth "because it's internal".
- Inverse checks: "internal" decided by the absence of a header the proxy adds. Any SSRF or a direct port reaches it.
- Ports published by Docker that bypass the host firewall and the proxy (`ports: "5432:5432"` is reachable from outside even with ufw on).

**Gives:** an identity or privilege level for free. **Joins:** usually the last link, after SSRF or a header bypass.

## 3. Confused deputy and SSRF

The server does something on the attacker's behalf with its own authority.

- Fetching user-given URLs: link previews, webhooks, image import, PDF or screenshot rendering, OAuth `redirect_uri` callbacks, "import from URL", LLM browsing tools. Check redirects (validated URL redirects to `169.254.169.254`), DNS rebinding (validate then resolve again), non-HTTP schemes (`file:`, `gopher:`).
- Server-side actions with server credentials: a Todoist or Google token used for whatever task id the client sends, an MCP tool that acts with the owner's API key.
- Open redirects: alone "low", but they turn an allowlisted domain into any domain for SSRF filters and OAuth.
- Path injection into outbound API calls: ids interpolated into a third-party API path (`` `/tasks/${id}` ``) without validation or `encodeURIComponent` let `../` walk to other endpoints and `?` or `#` cut off the suffix the code appends, all with the server's own token. Who controls the id matters: a request body, a URL parameter, a model's tool argument.

**Gives:** requests from inside the trust boundary. **Joins:** SSRF -> trust-by-position target -> admin or secrets.

## 4. Shape confusion and mass assignment

The code expects one shape and gets another.

- Mass assignment: `User.update(req.body)`, model binding of whole entities, spreading a body into an insert. Fields like `role`, `isAdmin`, `ownerId`, `price`, `emailVerified`, `tenantId`.
- Type confusion: an array or object where a string is expected (`?id[]=1&id[]=2`, `{"$ne": null}` for NoSQL, `qs` extended parsing), loose equality, `null` vs missing.
- Prototype pollution in JS merges and `qs`/query parsers, which later flips a default (`isAdmin` read from an empty object).
- Deserialization of types named by the input (.NET `TypeNameHandling`, `BinaryFormatter`, Python `pickle`, YAML `load`).

**Gives:** a privileged field, a bypassed filter, or code execution. **Joins:** first link of privilege chains.

## 5. Path and file primitives

- Traversal in download, export, upload, template and backup paths; `path.join(base, input)` without checking the result stays under `base`; zip entries with `../` (zip slip).
- Uploads stored under a web root, or with an extension the server executes or the browser renders (`.html`, `.svg` -> stored XSS on your origin).
- Writable config or code: anything the app later imports, includes or runs (plugins folder, `.env` editing feature, cron files).
- Symlinks followed during upload extraction or cleanup.

**Gives:** read or write of arbitrary files. **Joins:** read -> secrets -> session forging; write -> code execution.

## 6. Information leaks

Low alone, but they hand an attacker the next link.

- Stack traces, debug pages, verbose errors with SQL or paths.
- Source maps in production, `.git/` served, backup files, `/actuator`, `/metrics`, Swagger with internal routes.
- Different responses or timings for "no such user" vs "wrong password", existing vs missing ids (enumeration).
- Secrets in logs, error trackers, client bundles (`NEXT_PUBLIC_`, `VITE_`), Docker image layers, CI logs.

**Gives:** names, ids, internal hosts, versions, keys. **Joins:** first link that makes the others reachable.

## 7. State and timing

- Check-then-act without a transaction or lock: redeem a coupon twice, spend credits twice, accept an invite after removal (TOCTOU).
- Tokens that outlive what they authorized: sessions not revoked on password change, reset links reusable, JWTs with no expiry, API keys not scoped.
- Multi-step flows with a skippable step (go straight to step 3 of checkout or of 2FA).
- Predictable ids or tokens (`Math.random()`, timestamps, sequential ids on unauthenticated routes); non-constant-time secret comparison.

**Gives:** double spending, persistence, skipped checks.

## 8. Caches

- Cache keys that ignore a header the response depends on (`Host`, `X-Forwarded-Host`, auth, language) -> cache poisoning: one attacker request, every user served the poisoned page.
- Cache deception: `/account/settings/x.css` served by the app as the account page and cached by the CDN as static.
- Service workers or PWA caches holding personal data on shared devices.

**Gives:** stored XSS or data theft at scale.

## 9. LLM and agent features

Treat everything a model reads as attacker input, and everything it outputs as untrusted data.

- Prompt injection paths: user content, fetched pages, emails, file contents, tool results that reach a model that can call tools.
- Tool reach: what the model can do with its tools (send messages, write files, call APIs with the owner's token, run code). The model's worst case is the tools' union.
- Output sinks: model output rendered as HTML or Markdown with images or links (data exfiltration via image URLs), run as code, passed to SQL or a shell, used as a URL.
- Cost: no per-user cap on model calls.

**Gives:** the tools' authority to whoever can get text in front of the model. **Joins:** injected text -> tool call -> data exfiltration or action as the owner.

## 10. Supply chain and CI

- `pull_request_target` or `workflow_run` that checks out and runs PR code with secrets; `${{ github.event.* }}` (titles, branch names, comments) interpolated into `run:` scripts.
- Actions pinned by tag (tags can be moved to malicious commits, as happened to `tj-actions/changed-files` in 2025); `permissions:` left at write-all.
- Install scripts of new or typo-squatted packages; lockfile missing or not used in CI (`npm install` vs `npm ci`).
- Deploy keys or cloud tokens with more scope than the deploy needs; self-hosted runners on the homelab reachable from public PRs.

**Gives:** code execution in CI, secrets, a poisoned release.

## 11. Host and container

- `/var/run/docker.sock` mounted into a container (= root on the host), `privileged: true`, `network_mode: host`, `cap_add`.
- Containers running as root with writable source; images with shells and package managers in production.
- Management APIs reachable from app containers: Proxmox, Coolify, Portainer, Traefik dashboard, cloud metadata.
- Shared databases where one app's credentials can read another's tables.

**Gives:** the host and everything on it. **Joins:** last link after any code execution.

## 12. Chain recipes

Patterns to test for explicitly. Each line is `start -> ... -> asset`.

- Header trust: client sets `X-User-Id` -> proxy forwards it -> API trusts it -> any account.
- Path bypass: `/admin/..;/` passes proxy rule -> router normalizes -> admin route with no app-level check -> admin.
- SSRF to internal: link preview -> redirect to `http://localhost:8080/internal` or Docker service name -> internal API with no auth -> data or admin.
- SSRF to cloud: URL fetch -> metadata service -> cloud credentials -> everything.
- Debug to RCE: Flask/Werkzeug debugger or a debug route left on -> console -> code execution.
- Weak secret to sessions: default or committed `SECRET_KEY`/JWT secret -> forge a session -> admin.
- Mass assignment to admin: sign-up body with `"role":"admin"` -> stored -> admin.
- Upload to XSS to takeover: SVG/HTML upload served on main origin -> admin views it -> session or CSRF action.
- Leak to pivot: verbose error shows internal hostname or key prefix -> SSRF target or brute-force narrowed.
- Prompt injection to exfiltration: task title or email contains instructions -> assistant with tools reads it -> calls a tool that sends data out or renders an image URL with data in it.
- CI injection to release: PR title with `$(...)` -> interpolated into `run:` -> token with write permissions -> pushed tag or package.
- Container escape: any RCE -> container has docker.sock -> host root -> homelab.
- Race to money: two parallel redeem requests -> no lock -> credits twice.
- Agent to API path: text in a calendar invite or shared task -> assistant calls a tool with an id like `x/../../projects/<id>/archive?` -> server builds the third-party URL from it -> a different endpoint runs with the owner's token.
- Sibling app to writes: XSS or uploaded HTML on `other.example.com` -> same-site cookie sent -> `text/plain` JSON accepted -> writes in `app.example.com`.
- Normalization to account takeover: register `ADMİN@x.com` -> uniqueness check passes -> login lookup folds case -> logs into admin's account or resets its password.
