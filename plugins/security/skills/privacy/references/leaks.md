# Leak check

Quickly built apps mostly leak without a break-in: the data is in a public place, or the app hands it to anyone who asks. Check every place below that the app has. "Company data" means customer lists, contracts, prices and margins, employee details, internal documents and URLs, credentials, and unreleased plans.

Work read-only. Test only the user's own app, locally or on a test environment, with two made-up accounts. On a live app, ask first, and stop at the first record that proves the leak. Never print a secret or a real person's data: give the place and a masked value.

| Where it leaks | Check | Fix |
|---|---|---|
| **Repository** | Is it public? Look for real data in seeds, fixtures, CSV, SQL and spreadsheet files, database files, screenshots, notebooks, `.env` files, prompts and docs. Check the history too: `git log --all --diff-filter=A --name-only`, and a secret scanner such as `gitleaks` if installed. | Made-up seed data, `.gitignore`, a secret scan before each commit |
| **Browser bundle** | Build it, then search the output for keys, internal URLs, email addresses, customer names, system prompts and hardcoded records. Are source maps public? `NEXT_PUBLIC_`, `VITE_` and `EXPO_PUBLIC_` values are public by design. | Move it to the server |
| **API responses** | Compare each response with what the screen shows. `select *`, whole user objects, and props passed from server to client components send hidden fields along. So do lists filtered only in the browser. | Return a named list of fields; filter on the server |
| **Database and storage** | Call the database API and file URLs signed out, then as the second account. Look for tables without row-level security, `USING (true)`, public buckets, and guessable file names or IDs. | Deny by default, owner or company checks, private buckets with short-lived links |
| **Several companies in one app** | Does every query, export, search, cache key and background job filter by the company, taken from the session and never from the request? | One enforced place, such as row-level security |
| **AI features** | What goes into prompts, and to which provider and plan? Does document search return only what this user may read? Can one user's chat, memory or uploads reach another? Are secrets or internal rules in the system prompt? Assume users can read it. | Filter by permission before the model sees the data; send fewer fields |
| **Hosting and builder platforms** | Are the project, its previews, its editor chat and remixes public? Do previews use the production database? Are admin, debug, API docs and health pages open? Is a "secret link" the only protection? | Private project, protected previews, separate test data, sign-in |
| **Caches and search engines** | Can a CDN or framework cache a signed-in page and serve it to someone else? Are private pages or files indexed? | `Cache-Control: private, no-store`; sign-in, since `robots.txt` hides nothing |
| **Logs, errors and messages** | Do stack traces, analytics, session recordings, chat webhooks or emails carry records? Can a visible CC list or a wrong recipient expose people? | Log IDs, generic errors, mask recordings, one email per person |
| **The AI coding tools** | Were production data, customer files or live credentials pasted into prompts, or connected through an MCP server or a database URL the agent can use? | Made-up or masked data, read-only test credentials |

Finish by saying which rows were tested, which were only read in code, and which couldn't be checked. Never say "no data can leak": say what was checked and found closed.

## If something has already leaked

1. **Tell the user at once**, before the rest of the audit, and don't open a public issue or commit that describes it.
2. **Close it:** make the bucket, table or repo private, or take the page down. Ask before doing this to anything live.
3. **Replace every exposed credential.** Deleting it from the code or the history isn't enough: assume it was copied.
4. **Keep the evidence:** access logs, times, which records and whose. Save it before cleaning up.
5. **Then clean up:** history, forks, caches, search results, old deployments.
6. **Reporting may be a legal duty with a short deadline**, to authorities, the people affected or business customers. Read [law.md](law.md) and send the user to a professional the same day.
