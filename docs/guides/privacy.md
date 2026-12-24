---
title: Privacy
description: What the suggester plugin and this website read, store and send.
---

Claude Skills is an unofficial, personal project. It has no servers of its own and collects nothing automatically: no accounts, no analytics, no tracking. The only thing that can reach the author is what you choose to post on GitHub.

## The suggester plugin

The suggester runs entirely on your computer, inside Claude Code. It makes no network requests and sends nothing to the author or to anyone else on its own.

To decide whether a skill fits, it reads:

- the prompt you send and its session ID, which Claude Code passes to the plugin's hook;
- the current session's transcript, to skip skills you have already used and to find numbered plans in Claude's replies;
- the path and new text of each file Claude edits, and each shell command that fails, to notice what the work is about;
- `~/.claude/plugins/installed_plugins.json` and `~/.claude/settings.json`, to find enabled plugins;
- the name and description of each installed skill.

Once a month it also runs a toolkit check in the background. That reads your Claude Code transcripts from the last 30 days, in every project (`~/.claude/projects/`), to count which skills and MCP servers you used and which tools loaded, and it reads the plugin lists of the marketplaces you added (`~/.claude/plugins/marketplaces/`). In Codex it reads Codex's transcripts from the last 30 days (`~/.codex/sessions/`) and its `config.toml` instead. Turn it off with `"toolkit": false` in the suggester's `settings.json`.

Your prompts and transcripts can contain personal details you have typed, such as names or email addresses. The suggester reads them only to match skills and doesn't copy them anywhere, except that the toolkit report quotes up to three of your prompts, 90 characters each, as examples next to each plugin it recommends, and `toolkit.json` keeps a count of how often you started each skill. The report also counts how often each skill of this collection was suggested and then started.

It stores, only in `~/.claude/skill-suggester/` on your computer:

- `settings.json`: whether suggestions are on, and your own options;
- `index.json`: a cache of installed skill names and descriptions;
- `installed-skills.md`: a list of your installed skills with a line on each, rewritten when a session starts;
- one small file per session listing the skills already suggested, and one counting what kinds of work came up (failed commands are kept only as a hash);
- one file per project in `plans/` with that project's latest plan: each step's command, the short description Claude wrote beside it, and which steps have run;
- `toolkit.md` and `toolkit.json`: the latest monthly toolkit check, when it ran and how often you started each skill (`toolkit-codex.md` and `toolkit-codex.json` for Codex).

### Sharing counts, if you want to

When you go through the monthly check, Claude may ask whether you want to share how this collection's suggestions did. If you agree, it shows you the exact text and asks again before posting it as an issue on [github.com/iatee/claude-skills](https://github.com/iatee/claude-skills/issues). The text contains this collection's skill names with three counts each, the number of sessions and days, Claude Code or Codex, and the suggester's version. It never contains prompts, project or file names, or other plugins. The issue is public and shows your GitHub username; you can close or edit it, and ask there to have it deleted. If you say no, Claude notes that in `settings.json` and doesn't ask again.

Apart from that, the suggester sends nothing off your computer, so nothing is retained anywhere else. To remove everything the suggester stored, uninstall the plugin and delete `~/.claude/skill-suggester/`.

What Claude itself does with your prompts is covered by Anthropic's own privacy policy, not by this page.

## This website

skills.garciabaertsch.com is a static site hosted on GitHub Pages. It sets no cookies and runs no analytics.

- GitHub serves the pages and may log requests, as described in the [GitHub privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
- The fonts are served from this site, so pages contact no other servers when they open.
- The guides remember your light or dark choice in your browser's local storage. It never leaves your browser.
- Search runs in your browser. Nothing you type in it is sent anywhere.
- The "Summarize with" links open ChatGPT, Claude, Perplexity or Google with the page's address and a short prompt filled in. Nothing is sent until you click one, and then that service's own privacy policy applies.

## Contact

Questions about privacy: open an issue at [github.com/iatee/claude-skills](https://github.com/iatee/claude-skills/issues).
