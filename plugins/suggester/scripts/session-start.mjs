#!/usr/bin/env node
// SessionStart hook: describe the milestones to Claude once, so it recognizes them in any wording or
// language. suggest.mjs still matches the listed phrases on every prompt, as the guaranteed path.

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { CMD, CODEX, SKILLS_FILE, STATE_DIR, findSkill, loadIndex } from "./index.mjs";
import { STATE as TOOLKIT_STATE } from "./toolkit.mjs";

const readJson = (file, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
};

const input = readJson(0, {});
const settings = readJson(path.join(STATE_DIR, "settings.json"), {});
if (settings.enabled === false) process.exit(0);

const skills = loadIndex(input.cwd ?? process.cwd());
const milestones = { ...readJson(path.join(import.meta.dirname, "..", "milestones.json"), {}), ...settings.milestones };
const lines = Object.entries(milestones).flatMap(([key, m]) => {
  if (key.startsWith("$")) return [];
  // An entry is an id, a plain name, or a list of alternatives where the first installed one wins.
  const pick = (entry) => [entry].flat().map((name) => findSkill(skills, name)).find(Boolean);
  const picked = [...new Set(m.skills.map(pick))].filter(Boolean).slice(0, 5);
  // Only the moment itself: the reasons after it are shown when suggest.mjs matches it.
  const moment = m.message.split(/(?<=\.)\s/)[0].replace(/\.$/, "");
  return picked.length ? [`- ${moment} ("Before you ${m.before ?? "continue"}"): ${picked.map((s) => `${CMD}${s.id}`).join(", ")}`] : [];
});
// Sentences up to about 140 characters, cut at a word; a very short opener like "Stop." takes the next one too.
const summary = (text) => {
  let out = "";
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (out.length >= 40) break;
    out += (out ? " " : "") + sentence;
  }
  return out.length > 140 ? `${out.slice(0, 140).replace(/\s+\S*$/, "")}…` : out;
};
// Skills only the user can start are hidden from Claude's skill list, so word matching was their only way in.
// Listing them once lets Claude spot a fit in any wording. This note loads into every session, so it names only
// eight: the ones the user started most in the last toolkit check, then preferred marketplaces and the user's own.
// suggest.mjs still matches the rest on every prompt.
const toolkit = readJson(TOOLKIT_STATE, {});
const usedCount = (s) => toolkit.used?.[s.id] ?? toolkit.used?.[s.name] ?? 0;
const prefer = new Set(settings.prefer ?? ["iatee-skills"]);
const seen = new Set();
const preferred = (s) => Number(s.marketplace === null || prefer.has(s.marketplace));
const userOnly = skills
  .filter((s) => s.userOnly)
  .sort((a, b) => usedCount(b) - usedCount(a) || preferred(b) - preferred(a))
  .filter((s) => !seen.has(s.name) && seen.add(s.name))
  .slice(0, 8)
  .map((s) => `- ${CMD}${s.id}: ${summary(s.description)}`);
// The list of installed skills, kept current for the user. Its first line records the suggester version that
// wrote it, so the first session after an install or update can point the user to it once.
const version = readJson(path.join(import.meta.dirname, "..", ".claude-plugin", "plugin.json"), {}).version ?? "";
let previous = "";
try {
  previous = fs.readFileSync(SKILLS_FILE, "utf8").split("\n")[0];
} catch {}
// This collection and the user's own skills first, Claude Code's built-ins last, the rest alphabetically.
const rank = (s) => (s.marketplace === "claude-code" ? 2 : preferred(s) ? 0 : 1);
const groups = new Map();
for (const s of [...skills].sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id))) {
  const label = { "claude-code": "Built into Claude Code", "claude.ai": "From claude.ai" }[s.marketplace] ?? "Your own skills";
  const group = s.id.includes(":") ? s.id.split(":")[0] : label;
  if (!groups.has(group)) groups.set(group, []);
  groups.get(group).push(`- \`${CMD}${s.id}\`${s.userOnly ? " (you start it)" : ""}: ${summary(s.description)}`);
}
const header = `<!-- suggester ${version} -->`;
const previousVersion = previous.match(/suggester (\S+) -->/)?.[1] ?? "";
const newer = (a, b) => a.localeCompare(b, undefined, { numeric: true }) > 0;
fs.mkdirSync(STATE_DIR, { recursive: true });
// An older version still running in another session leaves the list alone, or the newer one would announce itself again.
if (!newer(previousVersion, version)) fs.writeFileSync(
  SKILLS_FILE,
  [
    header,
    "# Your installed skills",
    "",
    `${skills.length} skills, updated ${new Date().toISOString().slice(0, 10)}. Type a command to start one. Claude also uses the others on its own when they fit; the ones marked "you start it" only run when you type them.`,
    ...[...groups].flatMap(([group, entries]) => ["", `## ${group}`, "", ...entries]),
    "",
  ].join("\n"),
);

const context = [];
// Not after a compaction or on resume: the session has seen the note already, or doesn't need it now.
if (newer(version, previousVersion) && !["compact", "resume"].includes(input.source)) {
  context.push(
    `Skill suggester ${version} was just installed or updated. At the end of your first reply, add one line: "💡 Your ${skills.length} installed skills are listed in ${SKILLS_FILE}; ${CMD}suggester skills shows them."`,
  );
}
if (lines.length) {
  context.push(
    `Skill suggester: when a user message signals one of these moments, in any wording, language or spelling, add one short line before doing what was asked, such as "💡 Before you go: **${CMD}<skill>** for <what>." Name only skills not yet used this session. Once per moment per session, and not if a Skill suggester note already raised it. Never run them unasked. They are installed: the user starts them by typing the command, and skills only the user can start are hidden from your skill list, so a skill missing from that list is no reason to skip it.`,
    ...lines,
  );
}
if (userOnly.length) {
  context.push(
    `Skill suggester: these installed skills only the user can start, so they are missing from your skill list. When a request, or the work it turns into, clearly fits one, in any wording or language, end your reply with one line on its own, such as "💡 **${CMD}<skill>** could help here: <why>." At most one per reply, each at most once per session, not if a Skill suggester note already named a skill for that message, and never for small or routine requests.`,
    ...userOnly,
  );
}

// Monthly toolkit check: when it's due, run it in the background so this session doesn't wait; the next
// session passes its result on once. Codex has no toolkit skill installed, so it gets the skill's path.
const now = Date.now();
if (settings.toolkit !== false) {
  if (toolkit.lastRun && !toolkit.announced) {
    fs.writeFileSync(TOOLKIT_STATE, JSON.stringify({ ...toolkit, announced: true }));
    if (toolkit.summary) {
      const skill = CODEX ? `read ${path.join(import.meta.dirname, "..", "skills", "toolkit", "SKILL.md")} and follow it` : "use the toolkit skill";
      context.push(
        `Skill suggester's monthly toolkit check (${toolkit.sessions} sessions in the last 30 days): ${toolkit.summary}. At the end of your first reply, add one line: "🧰 Monthly toolkit check: <these findings in a few words>. Want me to go through it?" If the user agrees, ${skill}.`,
      );
    }
  } else if (now - (toolkit.lastRun ?? 0) > 30 * 864e5 && now - (toolkit.started ?? 0) > 36e5) {
    fs.writeFileSync(TOOLKIT_STATE, JSON.stringify({ ...toolkit, started: now }));
    const args = [path.join(import.meta.dirname, "toolkit.mjs"), "--quiet", "--cwd", input.cwd ?? process.cwd(), ...(CODEX ? ["--codex"] : [])];
    spawn(process.execPath, args, { detached: true, stdio: "ignore" }).unref();
  }
}

if (context.length === 0) process.exit(0);
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: context.join("\n") } }));
