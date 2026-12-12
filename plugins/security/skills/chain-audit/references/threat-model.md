# Threat model

Short and concrete. The goal is a ranked list of threats that the rest of the audit must answer, not a document for its own sake.

## 1. Attackers

Pick the ones that fit; each changes what counts as likely.

| Attacker | Has | Wants |
|---|---|---|
| Internet scanner / bot | no account, automated tools, now often AI-assisted bug finding | any known hole, keys, open admin panels, compute |
| Curious or malicious user | a normal account | other users' data, free credits, higher role |
| Former member / ex-employee | old sessions, tokens, invites, knowledge | data, sabotage |
| Compromised dependency or action | code running in build or app | secrets, release pipeline |
| Prompt injector | text that reaches a model (task, email, page, file) | the model's tools |
| Someone with the device | an unlocked phone or laptop, shared computer | the session, cached data |
| Insider with infra access | homelab, Coolify, database | everything; also the "my own mistake" case |

## 2. STRIDE per boundary

For each trust boundary from the map, ask the six questions and write only the threats that are plausible here.

| | Question | Typical controls |
|---|---|---|
| **S**poofing | Can someone pretend to be another user, service or webhook sender? | strong authn, signed webhooks, mTLS or tokens between services |
| **T**ampering | Can data be changed in transit, at rest, or in a field the server trusts? | server-side validation, integrity checks, write permissions |
| **R**epudiation | Could someone deny an action and you'd have no record? | audit log of security events with who, what, when |
| **I**nformation disclosure | Can data leak through responses, errors, logs, caches, backups, the model? | authorization, minimization, encryption, opaque errors |
| **D**enial of service | Can one request, upload or loop exhaust CPU, memory, money or quota? | limits, timeouts, quotas, budgets |
| **E**levation of privilege | Can a user become admin, a container become the host, text become a tool call? | authorization at the resource, least privilege, sandboxing |

## 3. Abuse cases

For each feature that moves money, data, identity or privileges, write one or two "as an attacker I want to..." lines. Examples: "redeem the same voucher twice", "invite myself into another workspace", "make the assistant mail me the calendar", "reset someone's password with my email".

## 4. Output

A table, ranked by impact x likelihood (High/Medium/Low each):

| ID | Threat | Boundary | Impact | Likelihood | Answered by |
|---|---|---|---|---|---|
| T1 | User reads another user's tasks by changing the id | browser -> API | High | High | F3 (fixed) |
| T2 | Leaked Todoist token lets anyone act as owner | app -> Todoist | High | Medium | control: token encrypted at rest, scoped |

"Answered by" is filled during steps 5 to 9: a finding id, a control that blocks it (with where), or "not covered". No row may stay empty in the report.
