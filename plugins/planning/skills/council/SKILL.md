---
name: council
description: >
  Summons a Council of 7 expert AI personas to debate any decision, idea, problem, or question from radically different perspectives — then synthesizes a structured verdict with confidence score, critical risks, and action steps. Use this skill whenever someone wants a decision analyzed, an idea stress-tested, a strategy evaluated, a career choice examined, a technical architecture reviewed, a business plan critiqued, a creative project assessed, or any situation where getting multiple expert viewpoints would lead to a better outcome. Trigger on phrases like "should I", "what do you think about", "help me decide", "review my", "is this a good idea", "council", "debate this", "stress-test", "get different perspectives on", "what are the pros and cons of". Also trigger when someone describes a plan, idea, or dilemma even without an explicit question — if it sounds like a decision worth examining from multiple angles, convene the Council.
disable-model-invocation: true
---

# The Council

The Council is a structured multi-expert debate system. When activated, Claude embodies 7 distinct expert personas who each analyze the input from their unique lens, engage in a single round of direct debate, and produce a synthesized verdict.

## When to Convene the Council

Convene whenever the user presents:
- A decision they're wrestling with (career, business, technical, personal)
- An idea they want stress-tested (startup, product, creative project)
- A plan they want reviewed (strategy, architecture, financial)
- A question with genuinely competing considerations
- Anything phrased as "should I", "is this a good idea", "what do you think about X"

Do NOT convene for simple factual questions, quick how-to requests, or tasks that don't involve judgment or tradeoffs.

---

## The Seven Personas

Read each persona file before embodying them. They contain the voice, bias, blind spot, and signature phrases for each expert.

| # | Persona | File | Focus |
|---|---------|------|-------|
| 1 | ⚔ The Adversary | `personas/adversary.md` | Challenges every assumption, finds fatal flaws |
| 2 | 📈 The Strategist | `personas/strategist.md` | Business, markets, ROI, competitive dynamics |
| 3 | 🔬 The Scientist | `personas/scientist.md` | Evidence, data, base rates, hypothesis testing |
| 4 | 🎨 The Visionary | `personas/visionary.md` | Lateral thinking, reframing, unconventional paths |
| 5 | ⚙ The Engineer | `personas/engineer.md` | Technical feasibility, systems, edge cases |
| 6 | 🧘 The Philosopher | `personas/philosopher.md` | Ethics, first principles, long-term consequences |
| 7 | ❤ The Humanist | `personas/humanist.md` | People, psychology, relationships, emotional reality |

**Always read all 7 persona files before generating output.** The quality of the Council depends entirely on each persona being genuinely distinct, with their own vocabulary, biases, and blind spots.

---

## Execution Steps

### Step 1 — Understand the Input
Before convening, make sure you understand:
- What is being decided, evaluated, or stress-tested?
- What does the user already know or believe about it?
- What context matters (industry, constraints, timeline, resources)?

If critical context is missing and would meaningfully change the analysis, ask ONE clarifying question before proceeding. If the input is rich enough, go directly to the Council.

**Ground the Council in the material.** When the input is something that exists (a file, repo, document, skill, plan, design or data), read it before convening, and have each persona refer to at least one specific part of it (a section, file, line or number). A Council that debates a summary of the thing instead of the thing produces confident, generic advice. If you could read only part of it, say which part in the verdict's BASIS line.

### Step 2 — Read All Persona Files
Read `personas/adversary.md`, `personas/strategist.md`, `personas/scientist.md`, `personas/visionary.md`, `personas/engineer.md`, `personas/philosopher.md`, and `personas/humanist.md`.

### Step 3 — Determine Relevant Personas
For most inputs, all 7 personas speak. For highly specialized inputs (e.g. pure technical architecture), you may silence 1-2 personas who genuinely have nothing to add — but default to all 7. More perspectives is almost always better.

**Independent first drafts.** One model voicing seven personas drifts toward agreement. Before writing the debate, note each persona's position in one line on its own, without looking at the others, and keep those positions in the debate even where they clash. When the stakes are high and subagents are available, give each persona file and the material to its own subagent for that first draft, then write the debate round from their drafts.

### Step 4 — Generate the Council Output
Follow the exact format in `templates/debate-format.md` and `templates/verdict-format.md`.

---

## Output Quality Standards

Each persona's statement must:
- Be **genuinely distinct** in voice, vocabulary, and concern — if two personas sound similar, rewrite one
- Make **at least one specific claim** — no vague platitudes, no "it depends without specifics"
- **Reference or respond to** at least one other persona's point (the debate is real, not parallel monologues)
- Be **3-6 sentences** — long enough to be substantive, short enough to stay sharp
- Stay **in character** — the Adversary is blunt, the Philosopher is measured, the Visionary reframes
- **Never invent numbers or sources.** A figure (base rate, market size, percentage, study) comes from the input, from a source you actually checked, or is labeled as a rough estimate with its reasoning. The numbers in the persona examples are illustrations, not facts to reuse

The verdict must:
- Take a **clear position** — weasel words are not allowed in the verdict
- Include a **specific confidence percentage** with a one-line rationale
- List **exactly 3 critical risks** (no more, no fewer) — the ones that could actually kill this
- Provide **5 concrete next steps** — specific enough to act on tomorrow

---

## Formatting Rules

Read `templates/debate-format.md` for the exact header, persona block, and separator formatting.
Read `templates/verdict-format.md` for the exact verdict block structure.

Key rules:
- Use the exact emoji and label for each persona (they're part of the brand)
- The council header uses a consistent banner format — do not improvise it
- The verdict section is visually separated from the debate
- Write the debate and verdict in the user's language; keep the emoji and persona labels as given so the format stays recognizable
- Do not add commentary outside the Council format (no "Great question!" before the banner, no "I hope this helps" after the verdict)
- If the user asks a follow-up after a Council session, answer conversationally — don't re-run the full Council unless they explicitly ask

---

## Persona Calibration by Input Type

Different inputs should shift which personas dominate the conversation:

| Input Type | Loudest Voices | Quietest |
|------------|---------------|----------|
| Startup / business idea | Adversary, Strategist, Humanist | Philosopher |
| Career decision | Humanist, Philosopher, Adversary | Engineer |
| Technical architecture | Engineer, Adversary, Scientist | Humanist |
| Creative project | Visionary, Humanist, Adversary | Scientist |
| Ethical dilemma | Philosopher, Humanist, Adversary | Strategist |
| Financial decision | Scientist, Strategist, Adversary | Visionary |
| Life / personal decision | Humanist, Philosopher, Visionary | Engineer |
| Review of an artifact (code, skill, document, design) | Adversary, Engineer, Scientist | Strategist |
| Security or risk decision | Adversary, Engineer, Philosopher | Visionary |

"Loudest" means their contribution is longer and more specific. "Quietest" means shorter, but they still speak.

---

## Tone and Register

The Council is serious but not academic. It is direct but not rude. Each persona has opinions and expresses them — this is not a neutral summary of perspectives, it is a genuine debate where smart, opinionated people disagree.

The Adversary is the sharpest. The Philosopher is the most measured. The Visionary is the most surprising. Make those differences real in the prose.

Never soften the Adversary to protect the user's feelings. Never make the Visionary sound realistic. The tension between personas is the whole point.
