# suggester

Claude Code has more skills than anyone remembers. The suggester reads each prompt you send and compares it with the skills you have installed. When one clearly fits, it shows you a line right under your message, before Claude answers:

> 💡 /planning:grill-me could help here: A relentless interview to sharpen a plan or design.

Claude gets the same note. If the skill is one that only you can start, Claude ends its reply with why it fits. If Claude is allowed to use it on its own, it may simply do so, and says so in one line ("💡 Using **/vibe-security** to check the payment code"). The suggester never starts a skill that you have to run yourself. Skills only you can start are also listed for Claude once per session, so it recognizes when one fits in any wording or language, not just the words the suggester matches. It stays quiet when nothing fits, names one skill at a time (plus the checks before a milestone, when your prompt mentions one) and each at most once per conversation, and works with every skill you have installed, from any plugin or marketplace.

Part of [Claude Skills](https://skills.garciabaertsch.com), an unofficial, personal collection. Not affiliated with or endorsed by Anthropic.

## Install

In Claude Code:

```
/plugin install suggester --marketplace iatee/claude-skills
```

Then run `/reload-plugins`.

## Plans

Some skills end with a numbered plan of commands to run next, such as impeccable's audit:

```
1. /impeccable harden: copy feedback and table roles
2. /impeccable clarify: make the landing page's example accurate
3. /impeccable adapt: bigger buttons for phones
```

The suggester remembers the latest such plan for each project. When you run one of its steps, even in a later session, Claude finishes that step and ends its reply with the next one:

> Next step: `/impeccable clarify` (make the landing page's example accurate).

After the last step, Claude says the plan is done. Any numbered list of two or more slash commands in Claude's replies counts as a plan.

To run the whole plan at once, say "run the plan" (or "continue the plan", or `/suggester plan`). Claude runs every step that hasn't run yet, in order, without pausing, and commits after each step, so each one can be undone on its own. It stops early only when a step needs a decision from you or a build or check fails; saying "run the plan" again continues from there. The suggester counts a step as run when you typed its command or Claude started its skill after the plan was written.

## Milestones

Some moments call for skills nobody thinks to ask for. When you say "deploy", "publish", "go live" or "the site is done" in a session that has worked on web files, Claude adds one line before doing it:

> 💡 Before you publish: `/frontend:impeccable audit` for the design language, `/searchfit-seo:seo-audit` for SEO.

The same works for other moments:

| You say | Claude points to |
|---|---|
| "deploy", "publish", "go live", "the site is done" (after working on web files) | `impeccable`, `vibe-security`, `privacy`, an SEO audit, an accessibility review, AI-search visibility |
| "go to production", "ready to launch", "submit to the app store" (any app) | `vibe-security`, `/security-review`, `privacy`, a deploy checklist |
| "make the repo public", "open source it" | `vibe-security`, `/security-review`, for keys and secrets in the code and its history |
| "live mode", "accept payments", "start charging" | `vibe-security`, `/security-review` |
| "commit and push", "open a PR", "ready to merge" | a code review, `/security-review`, `vibe-security`, `/simplify` |
| "cut a release", "publish to npm" | a deploy checklist, a code review, `/security-review`, docs |
| "done for today", "wrapping up" | `handoff` and `retro` |

The phrases work in English, Spanish, German, French and Portuguese ("despliega la web", "live schalten", "mise en ligne", "o site está pronto"). It names only skills you have installed and haven't used in that session, from any plugin, your own skill folders or Claude Code's built-in skills, and says it once per moment per session. A skill named at one moment isn't named again at the next. The phrases are the guaranteed trigger; at session start Claude is also told what each moment means, so it catches other wordings and typos ("wraping up", "I'm heading out") itself.

Claude Code's built-in skills (such as `/code-review`, `/security-review`, `/simplify` and `/loop`) have no `SKILL.md` on disk. Claude Code lists every skill a session has in that session's transcript, so the suggester reads the built-ins your version actually has from there. Until that list is written, a few prompts into a session, `builtins.json` stands in: a skill name mapped to a one-line description, which also fills in any description the list lacks. The moments are listed in `milestones.json`; add your own in your settings (below).

## From the work itself

You don't have to mention a topic. The suggester also watches what Claude does: which kinds of files it edits, and which checks keep failing.

| What happens in the session | Skill |
|---|---|
| Three edits to pages or components | `accessibility` (or an accessibility review) |
| Eight edits to pages, components or styles | `impeccable` |
| Two edits that write animations | `review-animations` |
| Stripe code | `stripe-best-practices` |
| Analytics or error-tracking code | `privacy` |
| Database migrations | `supabase-postgres-best-practices` |
| Firebase security rules | `firebase-security-rules-auditor` |
| Two edits to sign-in, upload or webhook code | `vibesec` (or `vibe-security`) |
| A web app manifest or service worker | `pwa` |
| Two edits to `CLAUDE.md`, `AGENTS.md` or a skill | `writing-for-agents` |
| The same test, build or lint command failing three times | `diagnosing-bugs` |

Claude uses the skill before it finishes, or, when the job is small or only you can start the skill, ends its reply with a 💡 line offering it. It names only skills you have installed and haven't used or been told about in that session, and at most three per session this way. The signals are in `activity.json`. Files Claude writes through shell commands aren't seen, subagents' work isn't counted, and this part is Claude Code only.

## Examples

- You write "I want to plan a newsletter about home gardening, help me think it through". With `grill-me` installed, you see a 💡 line suggesting it.
- You write "this test keeps failing every few runs and I have no idea why". With a debugging skill such as `diagnosing-bugs` installed, Claude is pointed to it and can use it.
- You write "the landing page looks bland, can you make it look better". With a design skill such as `impeccable` installed, Claude is pointed to it and can use it.
- You write "what's the capital of Peru". No skill fits, so nothing is added.
- After an `/impeccable audit` that recommends `harden`, then `clarify`, you run `/impeccable harden`. When it's done, Claude names `/impeccable clarify` as the next step.

## Monthly toolkit check

Every installed skill, plugin and MCP server costs context in every session, and once the skill list passes its size limit Claude sees most skills by name only, without knowing when to use them. Once a month the suggester checks your setup in the background, without slowing the session down. In the next session, Claude mentions the result in one line:

> 🧰 Monthly toolkit check: 11 plugins and 9 MCP connectors unused, 351 of 402 skills listed by name only, 1 plugin worth adding. Want me to go through it?

Say yes and Claude goes through it with its `toolkit` skill. It lists what to remove, ranked by the context it frees, what to load in one project only, and what to add. A plugin you used in just one of your projects can be turned off everywhere else and on just for you in that project's `.claude/settings.local.json`. A plugin is a candidate to add only when it fits work from at least two of your sessions better than anything installed; since that is keyword matching, Claude reads the example prompts and drops candidates that don't really fit. Claude also checks your CLAUDE.md and rules files for lines that are stale, repeated, or better enforced by a linter rule, a type or a setting. Nothing changes until you pick what to apply. Plugins are disabled, not uninstalled, so `claude plugin enable` brings one back.

The check looks at your last 30 days of sessions and needs at least five to call anything unused. The full report is in `~/.claude/skill-suggester/toolkit.md`. Ask Claude "which skills don't I use?" to run it any time. In Codex it checks the skills in `~/.agents/skills` and the MCP servers in Codex's `config.toml`, recommends skills from this collection, and writes `toolkit-codex.md`.

The report also shows which suggestions helped: for each skill of this collection, in how many sessions it was suggested, in how many you then started it, and how often you started it in all. That stays on your computer. After going through the check, Claude may offer to share that one table as a public GitHub issue, so skills that get suggested and ignored can be fixed. It shows you the exact text and posts only if you say yes; say no and it isn't offered again.

## Commands

- `/suggester off` turns suggestions off.
- `/suggester on` turns them back on.
- `/suggester plan` runs the remembered plan's remaining steps, like saying "run the plan".
- `/suggester skills` shows every skill you have installed, grouped by plugin. The full list, with a line on each, is kept in `~/.claude/skill-suggester/installed-skills.md` and rewritten at the start of every session. The first session after you install or update the suggester, Claude points you to it once.

## Requirements

Node.js 18 or later. Without it, Claude Code shows a reminder when a session starts and the suggester does nothing else.

## What it runs, reads and writes

The plugin has four hooks, all shell scripts in `scripts/`:

- **SessionStart** (`session-start.sh`) deletes session files older than 30 days, then checks whether `node` is available and, if not, shows the reminder above. Otherwise it runs `session-start.mjs`, which tells Claude the milestones and the installed skills for each, and lists the skills only you can start (up to 8: the ones you started most in the last toolkit check, then this collection's and your own) with one line each, since Claude Code hides those from Claude's skill list. The rest are still matched on every prompt. About 700 tokens once per session. The note that the suggester was installed or updated comes once per new version, not after a compaction or when resuming a session.
- Once a month, `session-start.mjs` also starts `toolkit.mjs` in the background (see "Monthly toolkit check"). It reads your transcripts from the last 30 days in every project, `~/.claude/plugins/installed_plugins.json`, `~/.claude/settings.json`, and the plugin lists in `~/.claude/plugins/marketplaces/`, and writes `toolkit.md` and `toolkit.json` (in Codex: `~/.codex/sessions/`, `~/.agents/skills`, `~/.codex/config.toml`, and `toolkit-codex.md` and `toolkit-codex.json`). The next session's note is about 80 tokens, once a month.
- **UserPromptSubmit** (`suggest.sh`) runs `scripts/suggest.mjs` with Node.js on each prompt. Prompts that start with `/` or have fewer than four words are skipped, except for milestones. Only your own words count: pasted text, code blocks, links, reports from background tasks and summaries of earlier conversations are left out, and of a very long message only the start is read. A prompt that already names one of your skills gets no suggestion.
- **PostToolUse** and **PostToolUseFailure** (`activity.sh`) run `scripts/activity.mjs` after Claude edits or writes a file and after a shell command fails. They add nothing until a signal is reached, then one note of about 120 tokens, at most three per session.

`suggest.mjs`, `activity.mjs` and `index.mjs` only read and write local files. They make no network requests and send nothing anywhere. They read:

- the prompt and session ID that Claude Code passes to the hook;
- the path and new text of each file Claude edits, and each shell command that fails, to match them against `activity.json`; neither is stored;
- the current session's transcript, to skip skills you have already used, to find numbered plans in Claude's replies, and to read the list of skills Claude Code offers in that session, which gives every skill its exact name and adds the ones with no file on disk, such as Claude Code's built-in skills;
- `~/.claude/plugins/installed_plugins.json` and `~/.claude/settings.json`, to find enabled plugins;
- the name and description in each installed skill's `SKILL.md` and each plugin command's `.md` file, in your user, project and plugin folders, including any extra skill or command folders a plugin's `plugin.json` lists;
- `triggers.json` in this plugin, extra words that point to particular skills;
- `milestones.json` in this plugin, moments like publishing a site and the skills to suggest then;
- `builtins.json` in this plugin, a fallback list of Claude Code's built-in skills, which have no `SKILL.md`.

They write only inside `~/.claude/skill-suggester/` (or `$CLAUDE_CONFIG_DIR/skill-suggester/`): `settings.json` for your on/off setting and options, `index.json` as a cache of skill descriptions, `installed-skills.md` listing your installed skills, one small file per session listing the skills already suggested and one counting the signals above (both deleted after 30 days; failed commands are kept only as a hash), and one file per project in `plans/` holding that project's latest plan and which of its steps have run (named by a hash of the project folder's path).

When you run a step of a remembered plan, the hook adds a one-line note telling Claude which step comes next. When you ask to run the plan, it adds the remaining steps and asks Claude to run them in order, committing after each. When a skill fits, it shows you the 💡 line and adds a short note to Claude's context naming that one skill, with its description. Skills that only you can start are marked "suggest to the user"; other skills are ones Claude may use on its own if it helps.

## Settings

`~/.claude/skill-suggester/settings.json` takes:

- `"enabled"`: `true` or `false`, set by `/suggester on` and `/suggester off`.
- `"toolkit"`: `false` turns off the monthly toolkit check.
- `"share"`: `false` stops Claude offering to share the counts from that check.
- `"heavy"`: skill names that should only ever be suggested, never used by Claude on its own.
- `"triggers"`: extra words per skill name, for example `{"tdd": ["kata"]}`. They can be patterns: `"(site|page) looks (old|dated)"` matches either word, `"improve*"` any ending, and a `*` between two words up to five others, as in `"funktioniert * nicht"`.
- `"prefer"`: marketplaces whose skills count extra when matching, so large plugin packs don't crowd them out. Defaults to `["iatee-skills"]`; your own skill folders always count extra. Skills from other marketplaces are still suggested when they clearly fit better. For example, `["iatee-skills", "my-team"]`.
- `"milestones"`: your own moments, or changes to the built-in ones under the same name. For example, to have your own `brand-check` skill suggested before a newsletter goes out:

  ```json
  "milestones": {
    "newsletter": {
      "when": ["send the newsletter", "schedule the newsletter"],
      "message": "the user is about to send a newsletter",
      "before": "send",
      "skills": ["brand-check"]
    }
  }
  ```

  `when` is a list of phrases in any language, an optional `covers` lists other moments this one stands in for (they stay quiet once it's been raised), `skills` a list of skill names or `plugin:skill` ids (a nested list means "the first of these that's installed"), and an optional `context` is a regex the session must match, such as `"\\.tsx\\b"`.

## Privacy

Everything runs on your computer and nothing is sent anywhere. The [privacy policy](https://skills.garciabaertsch.com/privacy/) covers it in full.

## License

MIT. Source: [github.com/iatee/claude-skills](https://github.com/iatee/claude-skills/tree/main/plugins/suggester).
