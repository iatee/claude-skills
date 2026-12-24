# iatee-security

Find and prevent the security holes AI-written apps tend to have: leaked keys, open databases, missing auth checks, client-side prices, and a deep audit that checks every security domain and the exploit chains linking small bugs into a way in. Checks privacy too: where personal data goes, cookies, deletion and a truthful privacy notice (Swiss FADP and GDPR). Also Supabase's Postgres rules, Google's Firebase rules auditor and Stripe's best practices. Skills by Chris Raroque, BehiSecc, Iatee, Supabase, Google and Stripe.

| Skill | What it does | When to use it |
|---|---|---|
| `chain-audit` | A deep security audit of a whole repo: threat model, every security domain from login to backups and AI agents, exploit chains, local proofs, fixes, a CI baseline and an OWASP ASVS score. Builds on vibe-security and vibesec. | You want a repo at a high, verified security level, not just free of the usual holes. Three depths, from a quick pass to a deep audit. |
| `firebase-security-rules-auditor` | Google's auditor for Firestore and Cloud Storage rules: privilege escalation, role bypasses, missing ownership checks, scored 1 to 5. | Your app uses Firebase and you want to know if its rules actually protect the data. |
| `privacy` | Checks that no personal or company data leaks from an app built with AI: repo, browser bundle, API responses, database, previews, AI prompts. Maps where personal data goes and fixes trackers, cookie banners, logs, retention and deletion. Writes the privacy notice from the code, with Swiss (nDSG) and EU (GDPR) rules side by side. | You're about to publish an app you built with AI, or your site collects anything about people, uses analytics, or needs a privacy notice that is true. |
| `stripe-best-practices` | Stripe's own guidance on Checkout versus PaymentIntents, subscriptions, Connect, test sandboxes and security. | You're adding or changing a Stripe integration. |
| `supabase-postgres-best-practices` | Supabase's Postgres rules for schemas, migrations, RLS policies, indexes and slow queries, for Postgres running anywhere. | You're changing a Postgres or Supabase database and want it right, fast and locked down. |
| `vibe-security` | Audits an app for the holes AI assistants leave: exposed keys, open Supabase or Firebase tables, unchecked auth, client-set prices, missing rate limits. | You built an app with AI and want to know if someone could break in before you ship it. |
| `vibesec` | Makes Claude write and review web code the way a bug hunter would want it: no IDOR, XSS, CSRF, SSRF, open redirects or weak JWTs. | You're building any web app and want it secure from the first line, not fixed later. |

Part of [Claude Skills](https://skills.garciabaertsch.com), a curated collection of Claude Code skills. This is the directory edition of the `security` plugin. The full collection, including plugins with hooks and scripts such as the skill suggester, installs from its own marketplace:

```text
/plugin marketplace add https://github.com/iatee/claude-skills.git
```

## Credits

- [Iatee](https://github.com/iatee/claude-skills) (MIT)
- [Google LLC](https://github.com/firebase/agent-skills) (Apache-2.0)
- [Stripe](https://github.com/stripe/ai) (MIT)
- [Supabase](https://github.com/supabase/agent-skills) (MIT)
- [Chris Raroque](https://github.com/raroque/vibe-security-skill) (MIT)
- [BehiSecc](https://github.com/BehiSecc/VibeSec-Skill) (Apache-2.0)

Skills by other authors keep their license file in their folder.
