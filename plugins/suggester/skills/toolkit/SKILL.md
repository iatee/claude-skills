---
name: toolkit
description: Go through the monthly toolkit check with the user - remove plugins, skills, MCP servers and rules they don't use, and add plugins that fit work they keep doing. Use when the user agrees after the toolkit check note, or asks what they don't use, what to uninstall or what to install.
---

# Toolkit check

Every skill, plugin, MCP server and rules file costs context in every session, and past the skill list's size limit Claude sees most skills by name only. This check keeps the setup to what the user actually uses, and adds something only when the same need has come up in at least two sessions.

## 1. Get the report

Read `~/.claude/skill-suggester/toolkit.md`. If it is missing or more than a week old, or the user changed their setup since, run the check first; it rewrites the file and prints it:

```bash
node "<this skill's folder>/../../scripts/toolkit.mjs" --cwd "$PWD"
```

The report covers the last 30 days of sessions: what loads into every session, what was used, what to remove and what to add, with an estimated token cost for each.

## 2. Look at the rules files too

The script can't judge text, so check these yourself: `~/.claude/CLAUDE.md`, the project's `CLAUDE.md` / `AGENTS.md` / `.claude/rules/`, and the memory index if there is one. Flag a line when it:

- names a file, script, command or package that no longer exists (check it);
- repeats another rule, a setting, or what the code already shows;
- could be enforced by a linter rule, a type, a test or a setting instead; name the exact rule or change;
- tells Claude what it does anyway.

## 3. Present it

Lead with the totals, then one short list ranked by tokens saved, one line each with its cost. Group what is there:

1. **Remove**: unused plugins, idle MCP servers, rules lines from step 2.
2. **Keep, but check**: plugins whose skills went unused but that run hooks (they may help without leaving a trace), and skills suggested 3+ times but never used.
3. **Add**: the report's recommendations, each with the sessions it fits and what it would cost.

Six or fewer sessions in the report means too little data to call anything unused: say so, and only offer the rules check.

## 4. Change only what the user picks

Ask which items to apply. Then:

- Plugins: `claude plugin disable <id>`. It's reversible with `enable`; uninstall only if asked. A synced plugin (`@synced`) can also be turned off in claude.ai, which removes it from every device: tell the user, since you can't do that from here.
- claude.ai connectors: the user disconnects them in claude.ai → Settings → Connectors.
- MCP servers the user added: `claude mcp remove <name>`.
- Rules files: show the lines you would delete or move, then edit them.
- Installs: `claude plugin install <id>`.

Afterwards, tell the user to run `/reload-plugins`, and say how many tokens per session the changes free. Never delete memory data, transcripts or anything outside the files and settings above.
