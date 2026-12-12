# Changelog

Each plugin is versioned on its own. Update a plugin with `/plugin marketplace update iatee-skills`.

## 2026-12-12

- **planning 1.4.0:** `council` holds up better under its own scrutiny. It reads the plan, file, skill or design it's asked about before convening, and each persona cites a specific part of it. Before the debate it notes every persona's position on its own, so seven voices from one model don't quietly converge (with subagents for those first drafts when the stakes are high). Personas no longer invent statistics: a number comes from the input, a checked source, or is labeled as a rough estimate. The verdict gains a BASIS line saying what was and wasn't examined, and confidence can't exceed it (60% at most for material the Council didn't read). It writes in the user's language and has calibration rows for reviewing an artifact and for security decisions. All changes are patches in `manifest.json`, so they survive upstream updates.
- **security 1.6.0:** `chain-audit` changes after a Council review. It never commits exploit details of open findings: the committed report lists them by title only, and paths, proofs and steps wait in a gitignored `.security/open-findings.md` until fixed, because private repos become public and git history keeps everything. Without `--quick` or `--deep` it picks the depth from what the app holds (money, tokens, personal data) and says why. Asked to audit many repositories, it first triages them by exposure, agrees the plan once, then audits one at a time and ends with an overview table. Settings outside the repo (server firewall, Coolify, Tailscale, backups, GitHub) become "verify on the server" items with exact commands and never count as covered. After fixing, it writes up to ten security invariants into the repo's `CLAUDE.md` so future sessions keep them, and keeps the threat model in `docs/threat-model.md`. Reports start with "fix these three first", give every finding a plain "why it matters" line, call themselves an AI-assisted self-assessment, and treat accepting a risk with a reason as a legitimate outcome. It also says how to get the scanners through Docker or `pipx` without installing them globally, asks before adding a test runner to repos without tests, keeps its red-team subagent to local tests, counts lockfile and infrastructure changes in diff runs, and explains how to measure its recall on OWASP Juice Shop.
- **security 1.5.0:** `chain-audit` becomes a full, layered audit. Three depths (`--quick`, standard, `--deep`) aim at OWASP ASVS levels 1, 2 and 3. Before hunting it builds a threat model: who would attack, STRIDE for every trust boundary, and abuse cases for features that move money, data or privileges. Every threat must end up answered by a finding, a control or an honest "not covered". New references go deep on each domain around the code: identity and access (an authorization matrix checked by tests, MFA, account recovery, sessions, tokens, OAuth), data and crypto (secrets lifecycle and rotation, encryption, personal data, Swiss nDSG and GDPR in general terms, backups with tested restores), web and API platform, abuse and resilience (business logic, races, ReDoS, cost attacks), runtime (containers, network, TLS, homelab), supply chain (lockfiles, SBOM, provenance, repository settings), AI agents (OWASP Top 10 for LLM apps, MCP servers) and operations (security logging, alerts, an incident plan). It runs `vibe-security` for the common holes and follows `vibesec`'s rules for every fix instead of repeating them. A fresh subagent tries to bypass the fixes, the report gets an ASVS coverage matrix and a one-line scorecard, and `--deep` adds fuzzing, a crypto review and paper drills of a restore and a leaked key.
- **suggester 1.17.0:** also suggests `chain-audit` for questions about high security, how secure an app is, OWASP and ASVS, STRIDE, penetration tests, incident response, account takeover, backup restores, data protection (GDPR, nDSG) and prompt injection.
- **security 1.4.0:** new `/chain-audit` (our own) audits a whole repository the way an attacker with time would. Today's serious bugs are rarely one hole; they are several harmless-looking quirks in a row, like a proxy and an app that read the same path differently, an internal route that trusts a header, and a debug flag left on. The skill maps entry points, assets and trust boundaries, runs the cheap scanners (gitleaks over the history, dependency audits, Semgrep, Trivy, zizmor), collects every small quirk as a primitive and links them backwards from what an attacker wants. Each chain gets a local test that fails while the attack works and stays as a regression test; then it breaks the cheapest link, fixes the root cause, adds a CI security workflow with actions pinned to commit SHAs and Dependabot, and writes `SECURITY-AUDIT.md`. Run it again and it audits only what changed since the last audit. Reference files cover the primitive classes and chain recipes, quirks per stack (ASP.NET, Flask/FastAPI, Node/Next.js, Angular, SQL, Docker/Coolify/Traefik, Proxmox/Tailscale, MCP servers) and the CI baseline. `--report-only` changes no code. Only you can start it.
- **suggester 1.16.0:** suggests `chain-audit` for exploit or attack chains, full or deep security audits, threat models, attack surface and trust boundaries, privilege escalation, request smuggling, supply chain attacks and hardening CI.

## 2026-12-09

- **frontend 1.7.0:** new `/frontend:impeccable-all` runs impeccable end to end on a page or app. It sets up `PRODUCT.md` and `DESIGN.md` if they're missing, runs `critique` and `audit`, merges their recommendations into one numbered plan, works through every step with a commit after each, finishes with `polish`, and reruns both checks to show the scores before and after. It waits for you only for `init`'s and the critique's questions. Only you can start it.

- **suggester 1.15.0:** the note added when a prompt matches a skill is about 20% smaller: it names two skills instead of three, cuts their descriptions at a word, and gives Claude its instructions in two lines. The toolkit check's advice for plugins used in one project now uses `claude plugin enable <id> --scope local`, which writes the project's personal `.claude/settings.local.json` rather than the shared settings file. In Codex it also counts MCP calls recorded as `server__tool` or as MCP call events, as older and newer Codex versions do.
- **frontend 1.6.1:** `pwa`'s description is a phrase shorter.
- `scripts/check.mjs` keeps skill descriptions short: our own skills that Claude can start must stay under 500 characters, and all descriptions Claude sees across the collection under 6,000, since every one loads into every session.

- **suggester 1.14.0:** a lighter session-start note, about 40% smaller. It lists 8 skills only you can start instead of 25, the ones you used most first (the rest are still matched as you type), and names each milestone without its explanation. The "suggester was installed or updated" note no longer repeats after a compaction or when an older version runs in another session. The toolkit check now finds plugins you used in one project only and says how to load them only there, shows up to five candidates to add with example prompts, which Claude checks before recommending any, counts the suggester's own share of the session-start notes, and works in Codex.

## 2026-12-08

- **suggester 1.13.0:** a monthly toolkit check. Once a month the suggester looks at your last 30 days of sessions in the background and the next session mentions the result in one line. It shows what your plugins, skills and MCP servers load into every session, what you never used, and how many skills Claude sees by name only because the skill list is past its size limit. It also recommends plugins from your marketplaces that fit work from at least two sessions. Say yes and Claude goes through it with the new `toolkit` skill: it disables what you pick (reversibly), checks your CLAUDE.md and rules files for stale or repeated lines, and installs recommendations. Ask "which skills don't I use?" to run it any time, or turn it off with `"toolkit": false`.
- `scripts/vendor.mjs` no longer crashes when `sync` finds changed skills, and keeps `manifest.json`'s layout when bumping a source.

## 2026-11-30

- **frontend 1.6.0:** `impeccable` updated from 4.9.1 to 4.12.0 (Paul Bakaus). A new motion reviewer checks animation work, verifying now uses the `impeccable shot` screenshot command, long PRODUCT.md and DESIGN.md files load as a map of sections, and engine download errors say why they failed.
- **observer 1.1.0:** `task-observer` updated from 3.7.0 to 3.13.0 (Eoghan Henn). It now turns observations into small, evidenced skill updates that you approve one by one, with new scripts to add evidence to an observation, extend it, set its fields and stage a patch. Our copy now takes only the skill folder, which upstream moved into `skills/task-observer`.
- **planning 1.3.0, coding 1.2.0:** Matt Pocock's skills updated. Subagents start with a fresh context, ADRs are replaced rather than marked superseded when a decision changes, glossary entries bold the other terms they mention, and the GitHub and GitLab tracker setup uses native blockers, checks the target repo before filing issues and fixes several `gh` and `glab` commands.
- **coding 1.2.0:** `playwright-cli` (Microsoft) can attach to your everyday browser as a named, colored tab group and close just those tabs when done; tracing examples open the browser first.
- **security 1.3.0:** `vibesec` updated to BehiSecc's rewrite. It is split into a short rule list and four reference files that Claude reads only for the code it touches (auth and access, browser, server and data, URLs and files), and it has an audit mode that reports only exploitable findings with the file, line and fix. BehiSecc took in our three changes (the name, the topic-based description and the PHP 8 XXE advice), so our copy no longer changes anything.

## 2026-11-17

- Directory editions: Markdown-only copies of `planning`, `coding`, `security`, `sessions`, `writing` and the `pwa` skill, named `iatee-*`, for Anthropic's plugin directory. The marketplace still installs the full plugins with their code. In `iatee-coding`, the `wizard` and `diagnosing-bugs` shell templates are code blocks Claude writes out, and `playwright-cli` asks before running commands.

## 2026-11-15

- **frontend 1.5.0:** `impeccable` updated from 4.6.0 to 4.9.1 (Paul Bakaus). New `/impeccable foundations` walks through the basics a product needs (secrets, 404 page, icons, CI and more). The new-work playbook is split into parts for a new visual world and for building from an approved comp, critique has its own scoring rubric, and the live browser mode and launcher scripts are reworked. Its description is shorter, so it costs fewer tokens per session.

## 2026-11-11

- **frontend 1.4.0:** `pwa` gives apps the iPhone look when opened from the home screen: content under the status bar with safe-area padding around the notch and home indicator, splash screens instead of a white launch, light and dark status bars, no zoom on input focus or rubber-band scrolling, and a back button where standalone has none. It warns that the splash-screen generator prints links to files it doesn't write.
- **suggester 1.12.0:** suggests `pwa` for splash screens, the notch, safe areas and making an app look native on iPhone.
- **frontend 1.3.2:** `pwa` fixes from a fresh agent applying it to a new app: the manifest can live in the plugin config, `.ico` files are precached and `includeAssets` isn't doubled up, unused generated icons are removed, the install-button template notes its TypeScript types and survives blocked `localStorage`, and scripted offline checks remove request stubs first.
- **frontend 1.3.1:** `pwa` fixes from a test on a real Vite + React app and a plain HTML site: TypeScript projects get the type line the update prompt needs to build, the icon generator command includes its preset and the file names it writes, and the caching rules say that server-rendered pages with user data stay uncached and which pages a hand-written service worker keeps for offline.
- **frontend 1.3.0:** new `pwa` skill (our own): turns a web app into an installable, offline-ready Progressive Web App. It picks the tool your framework already supports (vite-plugin-pwa, Serwist, SvelteKit's service worker), sets up the manifest and icons, and caches the app shell but never personal data. It also gives a reload prompt so no one gets stuck on an old version, an install button plus the "Add to Home Screen" hint iPhones need, and a checklist to confirm it works. Run `/reload-plugins` after updating.
- **suggester 1.11.0:** suggests `pwa` when you want an app on the home screen, offline support, a service worker, web push, or when users keep seeing an old version.
- Install instructions now add the marketplace by its HTTPS address, so installing works on machines that never connected to GitHub over SSH.

## 2026-10-29

- **suggester 1.10.0:** a common word in a skill's name ("code", "build", "review") no longer brings that skill up on its own, so "is the codebase clean?" stops suggesting `image-to-code` and "run the build" stops suggesting `build-agent`. Questions about code quality ("is the code clean", "check my code", "code quality") now point to `code-review`. Four-letter words match their plurals ("page" and "pages").
- **suggester 1.9.3:** a skill installed twice (from a plugin and from claude.ai) takes only one of the three suggestion slots, so it no longer crowds out a better fit. Recognizes "submits twice" and "logged out" as bug reports, and "live schalten", "mettre en ligne" and "poner en línea" as launching an app.
- **suggester 1.9.2:** skips claude.ai plugins you turned off in Claude Code (`claude plugin disable <name>@synced`), so it no longer suggests their skills.
- **suggester 1.9.1:** `/suggester skills` hands Claude just the names, grouped by plugin, about 2,400 tokens for 400 skills instead of having it read the full list (about 14,000).
- **suggester 1.9.0:** suggests a security check at more moments, for any app, not only websites: going to production or the app store, making a repository public (keys in old commits become readable too), and switching payments to live mode. A skill named at one moment isn't named again at the next. New `/suggester skills` lists every skill you have installed, grouped by plugin; the list is kept in `~/.claude/skill-suggester/installed-skills.md`, and Claude points you to it once after you install or update the suggester.
- **suggester 1.8.0:** better suggestions overall. Skills only you can start, such as `grill-me`, `council` and `to-spec`, are now listed for Claude once per session, so it notices when one fits however you put it (about 700 more tokens per session). Word matching is sharper: a plugin's name no longer counts as part of each skill's name (every `coding` skill matched "code"), "translate" now meets "translation", and trigger words match their other endings ("crash" matches "crashes" and "crashed"). Many more everyday phrasings point to the right skill ("it doesn't work anymore", "this codebase is a mess", "should we...", "user stories"), and a few broad ones that misfired were narrowed.
- **suggester 1.7.0:** brings up the security skills far more often: `vibe-security` when you ask whether something is safe, mention API keys, payments, Supabase rules or going to production, and `vibesec` when you build logins, uploads, admin pages, cron jobs or anything that takes a URL or user content. `vibe-security` is now also suggested before you publish a site.
- **security 1.2.0:** `vibe-security` checks five more things: XSS through React's escape hatches (`dangerouslySetInnerHTML`, `javascript:` links, user markdown), SSRF in features that fetch a URL the user gives, open redirects after login, CSRF with cookie sessions, and admin, cron and debug routes left open.

## 2026-10-28

- **security 1.1.1:** `vibe-security` no longer starts on a plain "check my code"; it needs a security angle.
- **security 1.1.0:** `vibe-security` checks eight more things AI-built apps get wrong: Supabase views that bypass row-level security, command injection, prototype pollution, tokens made with `Math.random()` and secrets compared with `===`, password reset and OAuth flows, race conditions that let credits or coupons be used twice, webhook retries and non-Stripe signatures, and secrets in logs and error trackers.
- **suggester 1.6.0:** prefers skills from this collection and your own skill folders, so big plugin packs no longer crowd them out on common words. Other skills still come up when they clearly fit better. Add marketplaces of your own under `"prefer"` in your settings.
- **suggester 1.5.1:** milestone phrases accept any article, so "create the pull request" or "push our changes" now bring up the review checks, not only "create a pull request". "Pull request" no longer matches skills about requests, such as `change-request`.
- **security 1.0.0:** new. `vibe-security` by Chris Raroque audits an app for the holes AI assistants leave (exposed keys, open Supabase or Firebase tables, unchecked auth, client-set prices, missing rate limits); `vibesec` by BehiSecc keeps Claude from writing IDOR, XSS, CSRF, SSRF and JWT mistakes in the first place. Changed from upstream: `vibe-security` also checks for invented and lookalike dependencies and no longer takes over every code review; `vibesec` loads only for code that touches what it covers, not for all web work; outdated PHP and `x-forwarded-for` advice is fixed.
- **all 1.2.0:** now includes `security`. Run `/reload-plugins` after updating.
- **suggester 1.5.0:** works in Codex too ([setup](https://skills.garciabaertsch.com/codex/#the-skill-suggester-in-codex)). When Claude uses a suggested skill on its own, it now says so in one line, so you can see the suggester at work. Filler words like "something", "too" and "work" no longer count toward a match, which stopped some unrelated suggestions. Also suggests `vibe-security` before you merge or open a pull request.
- New guide: [Using these skills in Codex](https://skills.garciabaertsch.com/codex/).

## 2026-10-17

- **suggester 1.4.0:** milestones now work in any wording, language or spelling ("wraping up", "I'm heading out"): at session start Claude is told what each moment means and which installed skills fit, about 300 tokens once per session. The phrase lists stay as the guaranteed trigger, now with "wrap it up".
- **planning 1.2.0:** adds `prototype` (by Matt Pocock), which `wayfinder` calls for its prototype tickets but which wasn't included, so those tickets failed unless another plugin happened to have a skill by that name.
- **coding 1.1.1:** `playwright-cli` says when to use it, so Claude reaches for it on its own; `tdd` points to `coding:code-review` rather than the built-in review.
- **all 1.1.1:** the description names both opt-in plugins it leaves out, and the manifest states its license. No change in what it installs.
- **suggester 1.3.0:** suggests checks at milestones: design, SEO and accessibility before you publish a website, a review before you merge or release, and a handoff when you wrap up, in English, Spanish, German, French and Portuguese. Now also finds plugin commands, skills in custom plugin folders and Claude Code's built-in skills, so it knows every skill Claude Code offers. Add your own moments, with any skill you have, under `"milestones"` in your settings. Knows when to suggest searchfit-seo's blog-writing, SEO-check and AI-visibility skills.
- **frontend 1.2.0:** now also installs `searchfit-seo` by SearchFit.ai, for SEO audits, keyword clustering, schema markup and visibility in AI answers. Run `/reload-plugins` after updating.
- **suggester 1.2.1:** links to the new [privacy policy](https://skills.garciabaertsch.com/privacy/).
- **suggester 1.2.0:** say "run the plan" (or `/suggester plan`) and Claude runs every remaining step of the remembered plan, committing after each, without pausing.
- **suggester 1.1.0:** remembers numbered plans of commands, like the one an `/impeccable audit` ends with. Run one step and Claude names the next step when it's done, even in a later session.
- **suggester 1.0.2:** hooks now run small shell scripts instead of inline commands, and the plugin has its own README describing everything it reads and writes. No change in behavior.

## 2026-10-16 (new skills)

- **planning 1.1.0:** adds `council`, seven expert personas that debate a decision (by Claude Council Contributors).
- **coding 1.1.0:** adds `playwright-cli`, Microsoft's skill for driving a browser from the terminal. Needs `npm install -g @playwright/cli`.
- **frontend 1.1.0:** now also installs `taste-skill` by leonxlnx, for art direction.
- **suggester 1.0.1:** knows when to suggest `council` and `playwright-cli`.
- **ponytail:** new opt-in plugin, Dietrich Gebert's lazy senior dev mode.

After updating, run `/reload-plugins` so newly added dependencies get installed.

## 2026-10-16 (suggester)

- **suggester 1.0.0:** new. Suggests an installed skill when it clearly fits your prompt. Turn it off with `/suggester off`.
- **all 1.1.0:** now includes `suggester`.

## 2026-10-16 (later)

- **coding 1.0.1:** `implement` and `implement-spec` now call `coding:code-review`, because Claude Code's built-in `/code-review` took over the short name.

## 2026-10-16

- **planning 1.0.0, coding 1.0.0, frontend 1.0.0, writing 1.0.0, sessions 1.0.0, observer 1.0.0, all 1.0.0:** first release. 31 skills from Matt Pocock, Paul Bakaus and Eoghan Henn.
