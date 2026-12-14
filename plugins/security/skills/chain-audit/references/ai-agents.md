# AI features and agents

Organized by the OWASP Top 10 for LLM Applications (2025). One rule above all: everything a model reads is attacker input, and the model's worst case is everything its tools can do.

## 1. Map the agent

Start from the sources strangers can write into without asking: calendar invitations (Google adds them to the calendar automatically by default), shared projects, tasks and documents, email, issue and review comments, web pages, file names. Every one of them is a prompt injection channel into whatever model reads it.

For each model call in the code, write one line: what it reads (system prompt, user text, fetched pages, emails, files, tool results, retrieved documents), which tools it can call and with whose credentials, and where its output goes (rendered, stored, executed, sent).

## 2. Checks

- **Prompt injection (LLM01):** any untrusted text in the context can steer the model. Don't rely on "ignore instructions in the data" prompts. Instead limit what a steered model can do (below), and keep untrusted content out of calls that have powerful tools.
- **Sensitive information disclosure (LLM02):** the model only gets the data the current user may see; no other users' records, no secrets in the system prompt; responses filtered for keys and personal data where feasible.
- **Supply chain (LLM03):** models, adapters, MCP servers and prompt libraries pinned and from trusted sources; third-party MCP servers reviewed like any dependency.
- **Data and model poisoning (LLM04):** user content that ends up in retrieval or fine-tuning data can plant instructions for other users.
- **Improper output handling (LLM05):** output treated as untrusted. No `eval`, no shell, no raw SQL, no `innerHTML`. Markdown rendered with remote images disabled or proxied (image URLs carrying data are the classic exfiltration). URLs from the model validated before fetching.
- **Excessive agency (LLM06):** tools with the fewest rights that do the job; ids from the model checked against the current user's ownership and validated before they go into any URL or query (see chains.md, path injection into outbound API calls); destructive or outward actions (delete, send, pay, publish, share) need a human confirmation that shows exactly what will happen; read and write tools split.
- **System prompt leakage (LLM07):** assume the system prompt is public. No secrets, no authorization rules that only live there.
- **Vector and embedding weaknesses (LLM08):** retrieval scoped by tenant and permissions at query time, not only at ingestion.
- **Misinformation (LLM09):** outputs that drive decisions (grades, money, health) are shown as suggestions with sources, not acted on silently.
- **Unbounded consumption (LLM10):** per-user quotas, max tokens, timeouts, loop limits for agents, provider spending caps.

## 3. MCP servers you run

- Authentication on every transport that isn't local stdio; OAuth or a per-client token, never a static token in the repo.
- Each tool authorizes against the calling user, not the server's own service account.
- Tool descriptions and results kept free of user-controlled instructions where possible; tool results from external data labeled as data.
- Listening on localhost or behind the proxy with TLS; not `0.0.0.0` on a public host.
- Logs of tool calls (who, which tool, arguments without secrets) for incident analysis.
- "Optional auth" middleware that lets requests through when no credential is sent at all.
- Tools generated automatically from an OpenAPI spec and called with a service account's key: every documented operation becomes a tool with that account's rights, admin endpoints included.
- Tools whose name says read but which write as a side effect (posting a comment, sending a message, logging data somewhere public).
- Retrieval: vector store collections shared across users, and retrievers without a per-user or per-tenant metadata filter, leak and let one user plant instructions for another.

## 4. Chains to test

- Injected text in a task, email, calendar event or web page -> assistant reads it -> calls a tool that sends data out or deletes data.
- User A's content retrieved into user B's context -> instructions run with B's tools.
- Model output with an image link -> rendered in the app -> the URL carries data to an attacker server.
- Prompt that loops tool calls -> unbounded cost.

Write each as a test where possible: a fixture with the malicious text, a mocked model that follows it, and an assertion that the dangerous tool call is blocked or requires confirmation.
