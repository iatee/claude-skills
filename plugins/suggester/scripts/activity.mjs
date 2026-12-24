#!/usr/bin/env node
// PostToolUse and PostToolUseFailure hook: suggests from the work itself, so the user never has to name the topic.
// Prints nothing (zero tokens) until a signal in activity.json has been seen often enough.
// shortcut: files written through shell commands aren't seen, match Bash commands too if that misses much work.

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { CMD, STATE_DIR, findSkill, loadIndex, usedIn } from "./index.mjs";

const MAX_PER_SESSION = 3;

const readJson = (file, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
};
const writeJson = (file, value) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value));
};

const input = readJson(0, {});
const settings = readJson(path.join(STATE_DIR, "settings.json"), {});
// A subagent can't talk to the user, and its edits would use up the main session's suggestions.
if (settings.enabled === false || input.agent_id || input.is_interrupt) process.exit(0);

const { file_path: file = "", content, new_string: added, command = "" } = input.tool_input ?? {};
const failed = input.hook_event_name === "PostToolUseFailure";
const signals = Object.entries(readJson(path.join(import.meta.dirname, "..", "activity.json"), {})).filter(([key, s]) => {
  if (key.startsWith("$") || Boolean(s.failed) !== failed) return false;
  if (failed) return new RegExp(s.failed).test(command);
  return new RegExp(s.path).test(file.replaceAll("\\", "/")) && (!s.content || new RegExp(s.content).test(content ?? added ?? ""));
});
if (signals.length === 0) process.exit(0);

const session = path.join(STATE_DIR, "sessions", input.session_id ?? "unknown");
const counts = readJson(`${session}.activity.json`, {});
const shown = new Set(readJson(`${session}.json`, []));
const due = signals.filter(([key, s]) => {
  // Failures count per command, stored as a hash because commands can hold secrets.
  const id = failed ? `${key}:${createHash("sha256").update(command).digest("hex").slice(0, 12)}` : key;
  counts[id] = (counts[id] ?? 0) + 1;
  return counts[id] >= (s.times ?? 1) && !shown.has(`activity:${key}`);
});
writeJson(`${session}.activity.json`, counts);
if (due.length === 0 || [...shown].filter((id) => id.startsWith("activity:")).length >= MAX_PER_SESSION) process.exit(0);

let transcript = "";
try {
  transcript = fs.readFileSync(input.transcript_path, "utf8");
} catch {}
const skills = loadIndex(input.cwd ?? process.cwd(), transcript);
const used = usedIn(transcript);

for (const [key, s] of due) {
  const skill = s.skills.map((name) => findSkill(skills, name)).find(Boolean);
  if (!skill || used(skill) || shown.has(skill.id)) continue;
  writeJson(`${session}.json`, [...shown, `activity:${key}`, skill.id]);
  const offer = `End your final reply with one line on its own: "💡 **${CMD}${skill.id}** could help here: <why>."`;
  const how =
    skill.userOnly || settings.heavy?.includes(skill.name)
      ? `Only the user starts it, so never run it unasked. ${offer}`
      : `Use it before you finish, and say so in one line such as "💡 Using **${CMD}${skill.id}** for <why>." If the job is too small for that, offer it instead. ${offer}`;
  const context = `Skill suggester: ${s.why}, and an installed skill covers that: ${CMD}${skill.id}: ${skill.description.slice(0, 160)}\n${how} Finish the work in hand first. Leave this out only if the skill plainly doesn't apply.`;
  process.stdout.write(JSON.stringify({ systemMessage: `💡 ${CMD}${skill.id} could help here: ${s.why}`, hookSpecificOutput: { hookEventName: input.hook_event_name, additionalContext: context } }));
  break;
}
