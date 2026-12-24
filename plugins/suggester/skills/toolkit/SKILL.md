---
name: toolkit
description: Go through the monthly toolkit check with the user - remove plugins, skills, MCP servers and rules they don't use, and add plugins that fit work they keep doing. Use when the user agrees after the toolkit check note, or asks what they don't use, what to uninstall or what to install.
---

# Toolkit check

Every skill, plugin, MCP server and rules file costs context in every session, and past the skill list's size limit Claude sees most skills by name only. This check keeps the setup to what the user actually uses, and adds something only when the same need has come up in at least two sessions.

## 1. Get the report

Read `~/.claude/skill-suggester/toolkit.md` (in Codex: `toolkit-codex.md`). If it is missing or more than a week old, or the user changed their setup since, run the check first; it rewrites the file and prints it:

```bash
node "<this skill's folder>/../../scripts/toolkit.mjs" --cwd "$PWD"
```

In Codex, add `--codex`. The report covers the last 30 days of sessions: what loads into every session, what was used, what to remove, what is used in one project only and what to add, with an estimated token cost for each and the command for each change.

## 2. Look at the rules files too

The script can't judge text, so check these yourself: `~/.claude/CLAUDE.md`, the project's `CLAUDE.md` / `AGENTS.md` / `.claude/rules/`, and the memory index if there is one. Flag a line when it:

- names a file, script, command or package that no longer exists (check it);
- repeats another rule, a setting, or what the code already shows;
- could be enforced by a linter rule, a type, a test or a setting instead; name the exact rule or change;
- tells Claude what it does anyway.

## 3. Check the candidates to add

The report's Add section comes from keyword matching, so check each candidate before offering it. Read its example prompts and description: keep it only if those prompts really needed what it does and nothing installed already covers it. If you have looked at the user's recent work in this session and see a need the report missed, you may add one, saying why.

## 4. Present it

Lead with the totals, then one short list ranked by tokens saved, one line each with its cost. Group what is there:

1. **Remove**: unused plugins, idle MCP servers, rules lines from step 2.
2. **Load in one project only**: plugins used in a single project, which cost tokens everywhere else.
3. **Keep, but check**: plugins whose skills went unused but that run hooks (they may help without leaving a trace), and skills suggested 3+ times but never used.
4. **Add**: the candidates that passed step 3, each with the sessions it fits and what it would cost.

If "Suggestions that helped" shows a skill suggested in five or more sessions and never started, say so in one line: the suggestion may be wrong for this user, not the skill. Offer to stop suggesting it only by removing what they don't need, as above.

Fewer than five sessions in the report means too little data to call anything unused: say so, and only offer the rules check.

## 5. Change only what the user picks

Ask which items to apply. Then use the command the report gives for each:

- Plugins: `claude plugin disable <id>`. It's reversible with `enable`; uninstall only if asked. A synced plugin (`@synced`) can also be turned off in claude.ai, which removes it from every device: tell the user, since you can't do that from here.
- claude.ai connectors: the user disconnects them in claude.ai → Settings → Connectors.
- MCP servers the user added: `claude mcp remove <name>` (in Codex, `codex mcp remove <name>`).
- Codex skills: `npx skills remove <name> -g`.
- Rules files: show the lines you would delete or move, then edit them.
- One project only: turn the plugin off, then on for that project in its `.claude/settings.local.json` (`claude plugin enable <id> --scope local`, run in the project), as the report says. In Codex, move the skill folder into the project's `.agents/skills`.
- Installs: `claude plugin install <id>`, or the report's `npx skills add` command in Codex.

Afterwards, tell the user to run `/reload-plugins` (or restart Codex), and say how many tokens per session the changes free.

## 6. Offer to share the counts

Only after the user's changes are done, only for the "Suggestions that helped" table, and not if the report says sharing is off. The counts tell the author which suggestions miss. Nothing is sent unless the user agrees:

1. Ask once: "Want to help improve these skills by sharing the counts for this collection's skills? It would be a public GitHub issue under your username, and I'll show you the exact text first."
2. On yes, show the exact title (`usage: <YYYY-MM>`) and body: the table, the number of sessions and days, Claude Code or Codex, and the suggester's version. Add a comment only if the user dictates one. Never include prompts, project or file names, other plugins, or anything else from the report or the conversation.
3. Ask again whether to post that text. Only on a yes: `gh issue create --repo iatee/claude-skills --title "<title>" --body-file <file>`. If `gh` is missing or not signed in, give them the text and https://github.com/iatee/claude-skills/issues/new.
4. On a no at either point, set `"share": false` in `~/.claude/skill-suggester/settings.json`, keeping its other keys, so it isn't asked again. If they only want to skip this time, leave it.

## Limits

Never delete memory data, transcripts or anything outside the files and settings above.
