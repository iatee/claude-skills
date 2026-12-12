# iatee-security

Find and prevent the security holes AI-written apps tend to have: leaked keys, open databases, missing auth checks, client-side prices, and a deep audit that checks every security domain and the exploit chains linking small bugs into a way in. Skills by Chris Raroque, BehiSecc and Iatee.

| Skill | What it does | When to use it |
|---|---|---|
| `chain-audit` | A deep security audit of a whole repo: threat model, every security domain from login to backups and AI agents, exploit chains, local proofs, fixes, a CI baseline and an OWASP ASVS score. Builds on vibe-security and vibesec. | You want a repo at a high, verified security level, not just free of the usual holes. Three depths, from a quick pass to a deep audit. |
| `vibe-security` | Audits an app for the holes AI assistants leave: exposed keys, open Supabase or Firebase tables, unchecked auth, client-set prices, missing rate limits. | You built an app with AI and want to know if someone could break in before you ship it. |
| `vibesec` | Makes Claude write and review web code the way a bug hunter would want it: no IDOR, XSS, CSRF, SSRF, open redirects or weak JWTs. | You're building any web app and want it secure from the first line, not fixed later. |

Part of [Claude Skills](https://skills.garciabaertsch.com), a curated collection of Claude Code skills. This is the directory edition of the `security` plugin. The full collection, including plugins with hooks and scripts such as the skill suggester, installs from its own marketplace:

```text
/plugin marketplace add https://github.com/iatee/claude-skills.git
```

## Credits

- [Iatee](https://github.com/iatee/claude-skills) (MIT)
- [Chris Raroque](https://github.com/raroque/vibe-security-skill) (MIT)
- [BehiSecc](https://github.com/BehiSecc/VibeSec-Skill) (Apache-2.0)

Skills by other authors keep their license file in their folder.
