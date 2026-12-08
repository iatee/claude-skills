#!/usr/bin/env node
// Monthly toolkit check: what the user's setup loads into every session, what they actually used in their
// recent sessions, and plugins from their marketplaces that fit work they did in two or more sessions.
// Writes ~/.claude/skill-suggester/toolkit.md and prints it. session-start.mjs runs it in the background
// once a month and has Claude mention the result once; the toolkit skill goes through it with the user.
//
//   node toolkit.mjs [--days 30] [--cwd <dir>] [--quiet]

import fs from "node:fs";
import path from "node:path";
import { CONFIG_DIR, STATE_DIR, entry, installedPlugins, loadIndex, readFrontmatter, score, subdirs } from "./index.mjs";

export const REPORT = path.join(STATE_DIR, "toolkit.md");
export const STATE = path.join(STATE_DIR, "toolkit.json");
const MIN_SESSIONS = 5; // fewer sessions say too little about what goes unused
const MAX_FILES = 300; // the newest transcripts only, so the check stays quick for heavy users
const THRESHOLD = 7; // the same bar suggest.mjs uses for a confident match
const DAY = 864e5;

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : process.argv[i + 1];
};
const readJson = (file, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
};
const tokens = (chars) => Math.round(chars / 4);
const add = (map, key, n = 1) => map.set(key, (map.get(key) ?? 0) + n);
// "claude.ai Notion" and the tool name mcp__claude_ai_Notion__search name the same server, as do
// "plugin:sales:gong" and mcp__plugin_sales_gong__x. Plugin names have no underscores, so the first part is the plugin.
const serverKey = (name) => name.replace(/[^A-Za-z0-9-]/g, "_");
const serverSource = (key) => {
  const plugin = key.match(/^plugin_([A-Za-z0-9-]+)_/);
  if (plugin) return { plugin: plugin[1], name: `${plugin[1]}: ${key.slice(plugin[0].length)}` };
  if (key.startsWith("claude_ai_")) return { connector: true, name: `claude.ai ${key.slice(10).replace(/_/g, " ")}` };
  return { name: key };
};
// Tool names are counted once each: later deltas in a transcript repeat them.
const server = (here, key) => here.mcp.get(key) ?? here.mcp.set(key, { key, instructions: 0, tools: new Set() }).get(key);
const COMMAND = /<command-name>\/?([^<\s]+)<\/command-name>/g;

function scanSessions(days) {
  const since = Date.now() - days * DAY;
  const files = subdirs(path.join(CONFIG_DIR, "projects"))
    .flatMap((dir) => {
      try {
        return fs.readdirSync(dir).filter((f) => f.endsWith(".jsonl")).map((f) => path.join(dir, f));
      } catch {
        return [];
      }
    })
    .map((file) => ({ file, mtime: fs.statSync(file).mtimeMs }))
    .filter((f) => f.mtime >= since)
    .sort((a, b) => b.mtime - a.mtime)
    .slice(0, MAX_FILES);

  const used = new Map();
  const suggested = new Map();
  const mcpCalls = new Map();
  const prompts = [];
  let startup = null; // what the newest session with a skill listing loaded before the first prompt
  for (const { file } of files) {
    const here = { listing: null, mcp: new Map(), hookChars: 0 };
    let text;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    for (const line of text.split("\n")) {
      if (!line) continue;
      let e;
      try {
        e = JSON.parse(line);
      } catch {
        continue;
      }
      const a = e.attachment;
      if (a) {
        if (a.type === "skill_listing" && !here.listing) here.listing = a;
        if (a.type === "mcp_instructions_delta") {
          (a.addedNames ?? []).forEach((n, i) => (server(here, serverKey(n)).instructions = (a.addedBlocks?.[i] ?? "").length));
        }
        if (a.type === "deferred_tools_delta") {
          for (const n of a.addedNames ?? []) {
            if (!n.startsWith("mcp__")) continue;
            server(here, n.split("__")[1]).tools.add(n);
          }
        }
        if (a.type === "hook_additional_context") {
          if (a.hookEvent === "SessionStart") here.hookChars += String(a.content).length;
          else for (const m of String(a.content).matchAll(/^- [/$]([\w:.-]+) \(/gm)) add(suggested, m[1]);
        }
        continue;
      }
      const content = e.message?.content;
      const texts = typeof content === "string" ? [content] : [];
      for (const b of Array.isArray(content) ? content : []) {
        if (b?.type === "tool_use" && b.name === "Skill" && b.input?.skill) add(used, b.input.skill);
        if (b?.type === "tool_use" && b.name?.startsWith("mcp__")) add(mcpCalls, b.name.split("__")[1]);
        if (b?.type === "text" && e.type === "user") texts.push(b.text);
      }
      for (const t of texts) {
        for (const m of t.matchAll(COMMAND)) add(used, m[1]);
        // What the user typed, for spotting needs: not commands, hook notes or tool output.
        if (e.type === "user" && !e.isMeta && !t.trimStart().startsWith("<") && t.split(/\s+/).length >= 4) {
          prompts.push({ file, text: t.slice(0, 1000) });
        }
      }
    }
    if (!startup && here.listing) startup = here;
  }
  return { sessions: files.length, since, used, suggested, mcpCalls, prompts, startup };
}

// Plugins the user's marketplaces offer but that aren't installed, as scoreable skill entries.
function availablePlugins(installedIds) {
  const out = [];
  for (const dir of subdirs(path.join(CONFIG_DIR, "plugins", "marketplaces"))) {
    const file = path.join(dir, ".claude-plugin", "marketplace.json");
    const m = readJson(file, null);
    if (!m?.plugins) continue;
    const age = Math.floor((Date.now() - fs.statSync(file).mtimeMs) / DAY);
    for (const p of m.plugins) {
      const id = `${p.name}@${m.name ?? path.basename(dir)}`;
      if (installedIds.has(id)) continue;
      const skills = [];
      // A plugin kept in the marketplace's own repo has its skills on disk; others only have their description.
      const local = typeof p.source === "string" ? path.join(dir, p.source) : null;
      for (const s of local ? subdirs(path.join(local, "skills")) : []) {
        const fm = readFrontmatter(path.join(s, "SKILL.md"));
        if (fm?.description) skills.push(entry(`${id}/${path.basename(s)}`, path.basename(s), fm.description));
      }
      if (skills.length === 0 && p.description) skills.push(entry(`${id}/`, p.name, p.description));
      out.push({ id, description: p.description ?? "", skills, age });
    }
  }
  return out;
}

export function audit({ days = 30, cwd = process.cwd() } = {}) {
  const scan = scanSessions(days);
  const skills = loadIndex(cwd);
  const usedBy = (s) => (scan.used.get(s.id) ?? 0) + (s.id.includes(":") ? 0 : scan.used.get(s.name) ?? 0);
  const enoughData = scan.sessions >= MIN_SESSIONS;

  // MCP servers loaded in the newest session, the calls each got, and the plugin or connector behind it.
  const servers = [...(scan.startup?.mcp.values() ?? [])].map((s) => ({
    ...serverSource(s.key),
    key: s.key,
    tools: s.tools.size,
    chars: s.instructions + [...s.tools].reduce((n, t) => n + t.length + 1, 0),
    calls: scan.mcpCalls.get(s.key) ?? 0,
  }));

  // Plugins: skills used, what their descriptions add to the skill list, and whether they do more than skills.
  const seen = new Set();
  const plugins = installedPlugins(cwd)
    .filter((p) => p.plugin !== "suggester" && !seen.has(p.id) && seen.add(p.id))
    .map((p) => {
      const own = skills.filter((s) => s.id.startsWith(`${p.plugin}:`));
      const manifest = readJson(path.join(p.dir, ".claude-plugin", "plugin.json"), {});
      const hooks = fs.existsSync(path.join(p.dir, "hooks", "hooks.json")) || Boolean(manifest.hooks);
      const mcp = fs.existsSync(path.join(p.dir, ".mcp.json")) || Boolean(manifest.mcpServers);
      const mine = servers.filter((s) => s.plugin === p.plugin);
      const uses = own.reduce((n, s) => n + usedBy(s), 0) + mine.reduce((n, s) => n + s.calls, 0);
      const listChars = own.filter((s) => !s.userOnly).reduce((n, s) => n + s.id.length + s.description.length + 4, 0);
      const recent = p.installedAt && Date.parse(p.installedAt) > scan.since;
      return { ...p, skills: own, servers: mine, hooks, mcp: mcp || mine.length > 0, uses, chars: listChars + mine.reduce((n, s) => n + s.chars, 0), recent };
    })
    .filter((p) => p.skills.length > 0 || p.servers.length > 0);
  // Hooks can help without leaving a trace in the transcript, so plugins with hooks are only pointed out.
  const unused = enoughData ? plugins.filter((p) => p.uses === 0 && !p.hooks && !p.recent).sort((a, b) => b.chars - a.chars) : [];
  const quietHooks = enoughData ? plugins.filter((p) => p.uses === 0 && p.hooks && !p.recent) : [];
  // Servers not covered by a plugin above: claude.ai connectors and ones the user added with `claude mcp add`.
  const idleServers = enoughData ? servers.filter((s) => s.calls === 0 && !s.plugin).sort((a, b) => b.chars - a.chars) : [];

  // The skill list Claude sees: past its size limit, skills show as a bare name Claude can't match to a task.
  const listing = scan.startup?.listing;
  const entries = listing ? listing.content.split("\n").filter((l) => l.startsWith("- ")) : [];
  const nameOnly = entries.filter((l) => !l.includes(": ")).length;

  // Recommendations: a plugin fits prompts from two or more sessions better than anything installed.
  // Installed, or switched off on purpose: either way the user already knows the plugin.
  const known = new Set(Object.keys(readJson(path.join(CONFIG_DIR, "plugins", "installed_plugins.json"), {}).plugins ?? {}));
  for (const id of Object.keys(readJson(path.join(CONFIG_DIR, "settings.json"), {}).enabledPlugins ?? {})) known.add(id);
  const available = availablePlugins(known);
  const pool = available.flatMap((p) => p.skills);
  const needs = new Map();
  if (pool.length) {
    for (const { file, text } of scan.prompts) {
      const best = score(text, pool).find((r) => r.score >= THRESHOLD);
      if (!best) continue;
      const mine = score(text, skills)[0];
      if (mine && mine.score >= best.score) continue; // already covered by something installed
      const id = best.skill.id.split("/")[0];
      const n = needs.get(id) ?? { sessions: new Set(), example: text };
      n.sessions.add(file);
      needs.set(id, n);
    }
  }
  const recommend = [...needs]
    .filter(([, n]) => n.sessions.size >= 2)
    .sort((a, b) => b[1].sessions.size - a[1].sessions.size)
    .slice(0, 3)
    .map(([id, n]) => {
      const p = available.find((x) => x.id === id);
      const cost = p.skills.reduce((c, s) => c + s.id.length + s.description.length, 0);
      return { id, description: p.description, sessions: n.sessions.size, example: n.example.replace(/\s+/g, " ").slice(0, 90), cost };
    });
  const staleMarketplaces = [...new Map(available.filter((p) => p.age > 30).map((p) => [p.id.split("@")[1], p.age]))];

  // Only skills count as used: /clear and /model are commands, not something to keep or remove.
  const known_ = new Set(skills.flatMap((s) => [s.id, s.name]));
  const used = new Map([...scan.used].filter(([id]) => known_.has(id)));
  const suggested = new Map([...scan.suggested].filter(([id]) => known_.has(id)));
  return { days, sessions: scan.sessions, enoughData, plugins, unused, quietHooks, servers, idleServers, entries: entries.length, nameOnly, listChars: listing?.content.length ?? 0, hookChars: scan.startup?.hookChars ?? 0, suggested, used, recommend, staleMarketplaces };
}

export function render(r) {
  const lines = [`# Toolkit check`, "", `${new Date().toISOString().slice(0, 10)}: ${r.sessions} sessions from the last ${r.days} days. Token counts are estimates (characters ÷ 4).`, ""];
  lines.push("## Loaded into every session", "");
  if (r.entries) lines.push(`- **Skill list:** ${r.entries} skills, ~${tokens(r.listChars)} tokens.${r.nameOnly ? ` **${r.nameOnly} show as a bare name**: the list is past its size limit, so Claude can't tell when to use them.` : ""}`);
  if (r.hookChars) lines.push(`- **Session-start hook notes:** ~${tokens(r.hookChars)} tokens.`);
  if (r.servers.length) {
    const total = r.servers.reduce((n, s) => n + s.chars, 0);
    const busy = r.servers.filter((s) => s.calls > 0).map((s) => `${s.name} (${s.calls} calls)`);
    lines.push(`- **MCP servers:** ${r.servers.length}, ~${tokens(total)} tokens for their tool names and instructions. Used: ${busy.join(", ") || "none"}.`);
  }
  lines.push("", "## Used", "");
  const top = [...r.used].sort((a, b) => b[1] - a[1]).slice(0, 15);
  lines.push(top.length ? top.map(([id, n]) => `\`${id}\` ${n}×`).join(", ") : "Nothing yet.");
  lines.push("", "## Remove", "");
  if (!r.enoughData) lines.push(`Too few sessions to judge (${r.sessions}; needs ${MIN_SESSIONS}).`);
  const count = (n, what) => `${n} ${what}${n === 1 ? "" : "s"}`;
  const parts = (p) => [p.skills.length && count(p.skills.length, "skill"), p.servers.length && count(p.servers.length, "MCP server")].filter(Boolean).join(" and ");
  // Past the cap, a plugin's skills cost little directly; removing it gives other skills their descriptions back.
  if (r.nameOnly && r.unused.length) lines.push("Token counts are what each plugin's descriptions would take. The skill list is capped, so removing them mostly gives the skills you use their descriptions back.", "");
  for (const p of r.unused) {
    const where = p.marketplace === "claude.ai" ? " (or turn it off in claude.ai, which removes it everywhere)" : "";
    lines.push(`- **${p.id}**: ${parts(p)}, none used; ~${tokens(p.chars)} tokens. \`claude plugin disable ${p.id}\`${where}`);
  }
  for (const s of r.idleServers) {
    const how = s.connector ? "disconnect it in claude.ai → Settings → Connectors" : `\`claude mcp remove ${s.name}\``;
    lines.push(`- **MCP ${s.name}**: no calls; ~${tokens(s.chars)} tokens. ${how}`);
  }
  for (const p of r.quietHooks) lines.push(`- ${p.id}: ${parts(p)} unused, but it also runs hooks; keep it if those help.`);
  if (r.enoughData && !r.unused.length && !r.idleServers.length) lines.push("Nothing unused.");
  const ignored = [...r.suggested].filter(([id]) => !r.used.has(id) && !r.used.has(id.split(":").pop())).filter(([, n]) => n >= 3);
  if (ignored.length) lines.push("", `Suggested 3+ times and never used: ${ignored.map(([id, n]) => `\`${id}\` (${n}×)`).join(", ")}.`);
  lines.push("", "## Add", "");
  for (const x of r.recommend) lines.push(`- **${x.id}**: fits work from ${x.sessions} sessions, e.g. "${x.example}". ${x.description} Adds ~${tokens(x.cost)} tokens to the skill list. \`claude plugin install ${x.id}\``);
  if (!r.recommend.length) lines.push("Nothing your marketplaces offer fits work you did twice.");
  if (r.staleMarketplaces.length) lines.push("", `Marketplace lists older than 30 days: ${r.staleMarketplaces.map(([m, d]) => `${m} (${d} days)`).join(", ")}. \`/plugin marketplace update\` refreshes them.`);
  return lines.join("\n") + "\n";
}

// One line for Claude to pass on, or "" when there is nothing worth a mention.
export function summary(r) {
  const parts = [];
  if (r.unused.length) parts.push(`${r.unused.length} plugin${r.unused.length > 1 ? "s" : ""} unused`);
  if (r.idleServers.length) parts.push(`${r.idleServers.length} MCP server${r.idleServers.length > 1 ? "s" : ""} unused`);
  if (r.nameOnly) parts.push(`${r.nameOnly} of ${r.entries} skills listed by name only`);
  if (r.recommend.length) parts.push(`${r.recommend.length} plugin${r.recommend.length > 1 ? "s" : ""} worth adding`);
  return parts.join(", ");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = audit({ days: Number(arg("--days", 30)), cwd: arg("--cwd", process.cwd()) });
  const report = render(r);
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(REPORT, report);
  fs.writeFileSync(STATE, JSON.stringify({ lastRun: Date.now(), summary: summary(r), sessions: r.sessions, announced: false }));
  if (!process.argv.includes("--quiet")) process.stdout.write(report);
}
