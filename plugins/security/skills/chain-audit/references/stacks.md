# Stack quirks

Known primitives per stack. Grep for these first, then read around each hit. Read only the sections for the stack in the map.

## ASP.NET Core / C#

- Overposting: binding request bodies straight to EF entities (`[FromBody] User user` then `SaveChanges`). Use DTOs.
- `[AllowAnonymous]` on a controller overriding `[Authorize]` on actions; endpoints added with `MapGet` outside the authorization policy; missing `RequireAuthorization()` on minimal APIs.
- Resource checks: `FindAsync(id)` without filtering by the current user or tenant (IDOR).
- Deserialization: `TypeNameHandling` other than `None` (Newtonsoft), `BinaryFormatter`, `LosFormatter`, `NetDataContractSerializer`.
- Raw SQL: `FromSqlRaw`/`ExecuteSqlRaw` with interpolation (use `FromSqlInterpolated` or parameters). `FromSql($"...")` is parameterized, `FromSqlRaw($"...")` is not.
- `app.UseDeveloperExceptionPage()` or `ASPNETCORE_ENVIRONMENT=Development` in production; `ForwardedHeaders` middleware with `KnownProxies` cleared (trusts every `X-Forwarded-For`).
- Path: `Path.Combine(root, input)` returns `input` when it is absolute.
- Data Protection keys not persisted in containers (sessions die on restart; people then disable validation).

## Python / Flask / FastAPI / Django

- Flask `debug=True` or `FLASK_DEBUG=1` in production: the Werkzeug debugger is a code-execution console.
- `SECRET_KEY` hard-coded, default, or committed: Flask sessions are signed cookies, so the key forges any session.
- `render_template_string` with user input (server-side template injection -> RCE); Jinja `|safe` and `Markup()` on user data.
- `send_file`/`send_from_directory` with user paths; `os.path.join(base, input)` with absolute input.
- `pickle`, `yaml.load` (without `SafeLoader`), `eval`, `subprocess(..., shell=True)` with input.
- SQL with f-strings in `execute()`; SQLAlchemy `text()` with formatting.
- FastAPI: a `response_model` missing (returns the whole ORM object, password hash included), dependencies that authenticate but don't authorize.
- `requests.get(user_url)` follows redirects by default (SSRF filter bypass).

## Java / Spring

- Security filter chain: `requestMatchers`/`antMatchers` order (first match wins), `permitAll` patterns broader than intended, admin controllers outside the admin matcher, `/error` and actuator endpoints open.
- JWT with Nimbus, jjwt or java-jwt: `PlainJWT` or `alg: none` accepted, HS/RS algorithm confusion (public key used as HMAC secret), `jku`/`x5u` headers trusted (keys fetched from attacker URLs), `kid` used as a file path or SQL value, `exp` not checked by the verify call you use, parse methods that skip verification.
- `@RequestBody` bound straight to JPA entities (mass assignment); `@PreAuthorize` missing on one method of a controller.
- Log4j 2 below 2.17.1 (Log4Shell family); SpEL or OGNL evaluated with user input; `Runtime.exec`/`ProcessBuilder` with `bash -c` and concatenated input.
- Actuator (`/actuator/env`, `/heapdump`, `/jolokia`) exposed; H2 console enabled.

## Go

- Package-level variables holding per-request state (data races mix users across requests).
- `jwt.ParseUnverified`, or parsing without checking `token.Valid` and the signing method.
- Raw `bson.M` or `map[string]interface{}` from the JSON body used as a MongoDB filter (`$ne`, `$gt`, `$where` injection); user input as `$regex` (ReDoS).
- `net/http/pprof` imported for its side effect (registers `/debug/pprof` on the default mux).
- `InsecureSkipVerify: true`; `filepath.Join` with user input without checking the result stays under the base.
- SQL built with `fmt.Sprintf`; GORM `Where` with string concatenation.

## Node / Express / Next.js / TypeScript

- Hono and other Fetch-API frameworks: `c.req.json()`/`request.json()` parse the body whatever its `Content-Type`, so `text/plain` form posts reach JSON handlers without a CORS preflight (see web-platform.md, CSRF).
- `qs` extended parsing turns `?a[b]=1` into objects; arrays where strings are expected; `{"$gt": ""}` into Mongo filters.
- Prototype pollution via deep merge (`lodash.merge`, custom merges), then a default read from `{}`.
- `path.join(base, input)` without checking the result starts with `base + path.sep`.
- Next.js: Server Actions and route handlers are public endpoints even if only your UI calls them; middleware-only auth (middleware can be skipped by matcher gaps); `NEXT_PUBLIC_` secrets; `dangerouslySetInnerHTML`.
- `app.set('trust proxy', true)` with no proxy in front: `req.ip` comes from the client.
- `child_process.exec` with template strings; `new Function`/`eval`; `vm` used as a sandbox (it isn't one).
- JWT: `algorithms` not pinned in `verify`, secret from a weak env default, no `exp`.
- `fetch(userUrl)` follows redirects; `URL` parsing vs allowlist checks with `startsWith`.

## Angular / browser

- `bypassSecurityTrustHtml`/`Url`/`ResourceUrl` on user data; `innerHTML` bindings with sanitized-looking but attacker-controlled HTML.
- Tokens in `localStorage` (any XSS steals them); auth guards treated as security (they're UX, the API must check).
- `postMessage` listeners without an origin check; `window.open` without `noopener`.

## SQL / databases

- Dynamic `ORDER BY`, table or column names built from input (parameters don't cover identifiers; use an allowlist).
- One database user for app, migrations and admin; app user with `DROP`, `FILE` or superuser rights.
- MySQL/Postgres bound to `0.0.0.0` with a published port; default or reused passwords.
- Row-level security: Supabase views and `security definer` functions bypass RLS.

## Docker / Compose / Coolify / Traefik

- `ports:` publishes past ufw/iptables rules (Docker edits iptables itself). Internal services should use `expose:` or no ports, and only the proxy publishes.
- `/var/run/docker.sock` mounted (Coolify, Traefik and Portainer need it; apps never do). A container with the socket is root on the host.
- Traefik/Coolify labels exposing dashboards or services on a public hostname without auth middleware; `insecure: true` API.
- Images running as root (`USER` missing); secrets in `ENV` or `ARG` (visible in image history); `.env` copied into the image because `.dockerignore` is missing.
- `latest` tags in production; no healthcheck; `privileged: true`; `network_mode: host`.

## Homelab / Proxmox / Tailscale

- Proxmox web UI (8006) or SSH reachable from the internet; API tokens with full privileges used by apps.
- Tailscale ACLs left at the default allow-all: any device on the tailnet (a phone, a borrowed laptop) reaches everything. Tag servers and allow only what each needs.
- Services bound to `0.0.0.0` on hosts that are also on public networks; Tailscale Funnel exposing internal apps publicly.
- Backups readable by the services they back up; backup credentials that can also delete backups.
- Self-hosted GitHub runners on the homelab used by public repositories (any PR runs code in your network).

## GitHub Actions

See the checklist in [ci-baseline.md](ci-baseline.md).

## MCP servers and AI agents

- Tools that act with the owner's tokens and accept ids from the model without checking ownership.
- Tool descriptions or results from third-party servers fed back into the model (instructions in data).
- No confirmation step on destructive or outward tools (delete, send, pay, publish).
- Model output rendered as Markdown with remote images (exfiltration via query strings).
- MCP servers listening on `0.0.0.0` without auth, or with a static bearer token committed to the repo.
