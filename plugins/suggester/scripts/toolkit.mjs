#!/usr/bin/env node
// Monthly toolkit check: what the user's setup loads into every session, what they actually used in their
// recent sessions, and plugins from their marketplaces that fit work they did in two or more sessions.
// Writes ~/.claude/skill-suggester/toolkit.md and prints it. session-start.mjs runs it in the background
// once a month and has Claude mention the result once; the toolkit skill goes through it with the user.
// With --codex it checks Codex instead: its transcripts, ~/.agents/skills and the MCP servers in its config.
//
//   node toolkit.mjs [--days 30] [--cwd <dir>] [--quiet] [--codex]

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CODEX, CONFIG_DIR, STATE_DIR, entry, installedPlugins, loadIndex, ownWords, readFrontmatter, score, subdirs } from "./index.mjs";

export const REPORT = path.join(STATE_DIR, CODEX ? "toolkit-codex.md" : "toolkit.md");
export const STATE = path.join(STATE_DIR, CODEX ? "toolkit-codex.json" : "toolkit.json");
const CODEX_HOME = process.env.CODEX_HOME || path.join(os.homedir(), ".codex");
// This collection's plugins, next to the suggester: in Codex, its skills are what can be recommended.
const COLLECTION = path.resolve(import.meta.dirname, "..", "..");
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
// Which projects each skill or server was used in, by the session's working directory.
const addIn = (map, key, cwd) => cwd && (map.get(key) ?? map.set(key, new Set()).get(key)).add(cwd);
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

function transcripts() {
  if (!CODEX) {
    return subdirs(path.join(CONFIG_DIR, "projects")).flatMap((dir) => {
      try {
        return fs.readdirSync(dir).filter((f) => f.endsWith(".jsonl")).map((f) => path.join(dir, f));
      } catch {
        return [];
      }
    });
  }
  // Codex keeps them by date: sessions/YYYY/MM/DD/rollout-*.jsonl.
  const dir = path.join(CODEX_HOME, "sessions");
  try {
    return fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".jsonl")).map((f) => path.join(dir, f));
  } catch {
    return [];
  }
}

// Codex writes {type, payload} lines; this turns the parts the check reads into Claude Code's shape.
function fromCodex(e) {
  const p = e.payload ?? {};
  if (e.type === "session_meta" || e.type === "turn_context") return { cwd: p.cwd };
  if (p.type === "message" && p.role === "user" && e.type === "response_item") {
    return { type: "user", message: { content: (p.content ?? []).filter((c) => c.type === "input_text").map((c) => ({ type: "text", text: c.text })) } };
  }
  // MCP calls are recorded differently across Codex versions: as server__tool or mcp__server__tool function
  // calls, or as their own mcp_tool_call items and events. All become mcp__server__tool here.
  const mcp = (server) => ({ type: "assistant", message: { content: [{ type: "tool_use", name: `mcp__${server}__call` }] } });
  if (e.type === "event_msg" && p.type === "mcp_tool_call_end" && p.invocation?.server) return mcp(p.invocation.server);
  if (e.type !== "response_item") return {};
  if (p.type === "mcp_tool_call" && p.server) return mcp(p.server);
  if (p.type === "function_call") {
    const name = p.name?.includes("__") && !p.name.startsWith("mcp__") ? `mcp__${p.name}` : p.name;
    return { type: "assistant", message: { content: [{ type: "tool_use", name, input: { arguments: p.arguments } }] } };
  }
  return {};
}

function scanSessions(days, standalone) {
  const since = Date.now() - days * DAY;
  const files = transcripts()
    .map((file) => ({ file, mtime: fs.statSync(file).mtimeMs }))
    .filter((f) => f.mtime >= since)
    .sort((a, b) => b.mtime - a.mtime)
    .slice(0, MAX_FILES);

  const used = new Map();
  const usedIn = new Map();
  const suggested = new Map();
  const taken = new Map(); // sessions where a skill was started after it was suggested
  const mcpCalls = new Map();
  const mcpIn = new Map();
  const projects = new Set();
  const prompts = [];
  let startup = null; // what the newest session with a skill listing loaded before the first prompt
  for (const { file } of files) {
    // Session-start notes count until the first prompt: compactions and resumes send them again.
    const here = { listing: null, mcp: new Map(), hookChars: 0, ownChars: 0, cwd: null, prompted: false, offered: new Set(), seen: new Set() };
    let text;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    const use = (id) => {
      add(used, id);
      addIn(usedIn, id, here.cwd);
      // "/accessibility" starts frontend:accessibility too, unless another skill has that exact name.
      for (const s of here.offered) if (s === id || (!standalone.has(id) && s.split(":").pop() === id)) here.offered.delete(s), add(taken, s);
    };
    for (const line of text.split("\n")) {
      if (!line) continue;
      let e;
      try {
        e = JSON.parse(line);
      } catch {
        continue;
      }
      if (CODEX) e = fromCodex(e);
      if (e.cwd) projects.add((here.cwd = e.cwd));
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
          if (a.hookEvent === "SessionStart") {
            if (here.prompted) continue;
            here.hookChars += String(a.content).length;
            if (String(a.content).includes("Skill suggester")) here.ownChars += String(a.content).length;
          } else if (String(a.content).includes("Skill suggester")) {
            // Prompt notes list "- /id (how)", moment notes "- /id: ...", notes from the work itself "...: /id: ...".
            for (const id of new Set([...String(a.content).matchAll(/(?:^- |: )[/$]([\w:.-]*[\w-])(?= \(|: )/gm)].map((m) => m[1]))) {
              if (here.seen.has(id)) continue;
              here.seen.add(id);
              here.offered.add(id);
              add(suggested, id);
            }
          }
        }
        continue;
      }
      const content = e.message?.content;
      const texts = typeof content === "string" ? [content] : [];
      for (const b of Array.isArray(content) ? content : []) {
        if (b?.type === "tool_use" && b.name === "Skill" && b.input?.skill) use(b.input.skill);
        if (b?.type === "tool_use" && b.name?.startsWith("mcp__")) {
          const key = b.name.split("__")[1];
          add(mcpCalls, key);
          addIn(mcpIn, key, here.cwd);
        }
        // Codex starts a skill by reading its SKILL.md.
        if (b?.type === "tool_use" && CODEX) for (const m of String(b.input?.arguments).matchAll(/skills\/([\w.-]+)\/SKILL\.md/g)) use(m[1]);
        if (b?.type === "text" && e.type === "user") texts.push(b.text);
      }
      for (const t of texts) {
        for (const m of t.matchAll(CODEX ? /(?:^|\s)\$([\w.-]+)/g : COMMAND)) use(m[1]);
        // What the user typed, for spotting needs: not commands, hook notes, tool output or Codex's AGENTS.md text.
        if (e.type === "user" && !e.isMeta && !/^\s*(<|# AGENTS\.md)/.test(t)) here.prompted = true;
        if (e.type === "user" && !e.isMeta && !/^\s*(<|# AGENTS\.md)/.test(t)) {
          const text = ownWords(t);
          if (text.split(/\s+/).length >= 4) prompts.push({ file, text });
        }
      }
    }
    if (!startup && here.listing) startup = here;
  }
  return { sessions: files.length, since, used, usedIn, suggested, taken, mcpCalls, mcpIn, projects, prompts, startup };
}

// Plugins the user's marketplaces offer but that aren't installed, as scoreable skill entries.
function availablePlugins(known) {
  const out = [];
  if (CODEX) {
    // In Codex, each skill of this collection that isn't installed yet.
    for (const plugin of subdirs(COLLECTION)) {
      if (path.basename(plugin) === "suggester") continue;
      for (const s of subdirs(path.join(plugin, "skills"))) {
        const name = path.basename(s);
        const fm = readFrontmatter(path.join(s, "SKILL.md"));
        if (known.has(name) || !fm?.description) continue;
        out.push({ id: name, description: fm.description, skills: [entry(`${name}/`, name, fm.description)], age: 0, install: `npx skills add iatee/claude-skills -g -a codex -s ${name}` });
      }
    }
    return out;
  }
  for (const dir of subdirs(path.join(CONFIG_DIR, "plugins", "marketplaces"))) {
    const file = path.join(dir, ".claude-plugin", "marketplace.json");
    const m = readJson(file, null);
    if (!m?.plugins) continue;
    const age = Math.floor((Date.now() - fs.statSync(file).mtimeMs) / DAY);
    for (const p of m.plugins) {
      const id = `${p.name}@${m.name ?? path.basename(dir)}`;
      if (known.has(id)) continue;
      const skills = [];
      // A plugin kept in the marketplace's own repo has its skills on disk; others only have their description.
      const local = typeof p.source === "string" ? path.join(dir, p.source) : null;
      for (const s of local ? subdirs(path.join(local, "skills")) : []) {
        const fm = readFrontmatter(path.join(s, "SKILL.md"));
        if (fm?.description) skills.push(entry(`${id}/${path.basename(s)}`, path.basename(s), fm.description));
      }
      if (skills.length === 0 && p.description) skills.push(entry(`${id}/`, p.name, p.description));
      out.push({ id, description: p.description ?? "", skills, age, install: `claude plugin install ${id}` });
    }
  }
  return out;
}

// Codex's MCP servers: the [mcp_servers.<name>] tables in its config.toml.
function codexServers() {
  let toml = "";
  try {
    toml = fs.readFileSync(path.join(CODEX_HOME, "config.toml"), "utf8");
  } catch {}
  return [...new Set([...toml.matchAll(/^\[mcp_servers\.("?)([^\]".]+)\1\]/gm)].map((m) => m[2]))];
}

export function audit({ days = 30, cwd = process.cwd() } = {}) {
  const skills = loadIndex(cwd);
  const standalone = new Set(skills.filter((s) => !s.id.includes(":")).map((s) => s.id));
  const scan = scanSessions(days, standalone);
  const usedBy = (s) => (scan.used.get(s.id) ?? 0) + (s.id.includes(":") ? 0 : scan.used.get(s.name) ?? 0);
  const projectsOf = (ids, keys = []) => new Set([...ids.flatMap((id) => [...(scan.usedIn.get(id) ?? [])]), ...keys.flatMap((k) => [...(scan.mcpIn.get(k) ?? [])])]);
  const enoughData = scan.sessions >= MIN_SESSIONS;

  // MCP servers loaded in the newest session, the calls each got, and the plugin or connector behind it.
  // Codex doesn't record its tools in the transcript, so there they come from its config, without a size.
  const servers = (CODEX ? codexServers().map((name) => ({ key: serverKey(name), instructions: 0, tools: new Set() })) : [...(scan.startup?.mcp.values() ?? [])]).map((s) => ({
    ...serverSource(s.key),
    key: s.key,
    tools: s.tools.size,
    chars: s.instructions + [...s.tools].reduce((n, t) => n + t.length + 1, 0),
    calls: scan.mcpCalls.get(s.key) ?? 0,
  }));
  for (const s of servers) {
    s.remove = CODEX ? `\`codex mcp remove ${s.key}\`` : s.connector ? "disconnect it in claude.ai → Settings → Connectors" : `\`claude mcp remove ${s.name}\``;
  }

  // Plugins (in Codex, each skill): skills used, what their descriptions add to the skill list, and whether
  // they do more than skills.
  const seen = new Set();
  const plugins = (
    CODEX
      ? skills.map((s) => {
          const dir = path.join(os.homedir(), ".agents", "skills", s.id);
          let installedAt = null;
          try {
            // shortcut: the folder's last change stands in for its install date; an update makes a skill look new for a month.
            installedAt = fs.statSync(dir).mtime.toISOString();
          } catch {}
          return { id: s.id, plugin: s.id, dir, installedAt, own: [s], remove: `\`npx skills remove ${s.id} -g\`` };
        })
      : installedPlugins(cwd)
          .filter((p) => p.plugin !== "suggester" && !seen.has(p.id) && seen.add(p.id))
          .map((p) => {
            const where = p.marketplace === "claude.ai" ? " (or turn it off in claude.ai, which removes it everywhere)" : "";
            return { ...p, own: skills.filter((s) => s.id.startsWith(`${p.plugin}:`)), remove: `\`claude plugin disable ${p.id}\`${where}` };
          })
  )
    .map(({ own, ...p }) => {
      const manifest = readJson(path.join(p.dir, ".claude-plugin", "plugin.json"), {});
      const hooks = fs.existsSync(path.join(p.dir, "hooks", "hooks.json")) || Boolean(manifest.hooks);
      const mine = servers.filter((s) => s.plugin === p.plugin);
      const uses = own.reduce((n, s) => n + usedBy(s), 0) + mine.reduce((n, s) => n + s.calls, 0);
      const listChars = own.filter((s) => !s.userOnly).reduce((n, s) => n + s.id.length + s.description.length + 4, 0);
      const recent = p.installedAt && Date.parse(p.installedAt) > scan.since;
      const projects = projectsOf(own.flatMap((s) => [s.id, s.name]), mine.map((s) => s.key));
      return { ...p, skills: own, servers: mine, hooks, uses, chars: listChars + mine.reduce((n, s) => n + s.chars, 0), recent, projects };
    })
    .filter((p) => p.skills.length > 0 || p.servers.length > 0);
  // Hooks can help without leaving a trace in the transcript, so plugins with hooks are only pointed out.
  const unused = enoughData ? plugins.filter((p) => p.uses === 0 && !p.hooks && !p.recent).sort((a, b) => b.chars - a.chars) : [];
  const quietHooks = enoughData ? plugins.filter((p) => p.uses === 0 && p.hooks && !p.recent) : [];
  // Servers not covered by a plugin above: claude.ai connectors and ones the user added with `claude mcp add`.
  const idleServers = enoughData ? servers.filter((s) => s.calls === 0 && !s.plugin).sort((a, b) => b.chars - a.chars) : [];
  // Used, but only ever in one of the projects worked in: it can load there alone.
  const oneProject = enoughData && scan.projects.size >= 2 ? plugins.filter((p) => p.uses > 0 && !p.hooks && p.chars > 0 && p.projects.size === 1).sort((a, b) => b.chars - a.chars) : [];

  // The skill list Claude sees: past its size limit, skills show as a bare name Claude can't match to a task.
  const listing = scan.startup?.listing;
  const entries = listing ? listing.content.split("\n").filter((l) => l.startsWith("- ")) : [];
  const nameOnly = entries.filter((l) => !l.includes(": ")).length;

  // Candidates to add: a plugin fits prompts from two or more sessions better than anything installed. These are
  // keyword matches, so the toolkit skill has Claude read the example prompts and drop the ones that don't fit.
  // Installed, or switched off on purpose: either way the user already knows the plugin.
  const known = new Set(CODEX ? skills.map((s) => s.name) : Object.keys(readJson(path.join(CONFIG_DIR, "plugins", "installed_plugins.json"), {}).plugins ?? {}));
  if (!CODEX) for (const id of Object.keys(readJson(path.join(CONFIG_DIR, "settings.json"), {}).enabledPlugins ?? {})) known.add(id);
  const available = availablePlugins(known);
  const pool = available.flatMap((p) => p.skills);
  const needs = new Map();
  if (pool.length) {
    const triggers = readJson(path.join(import.meta.dirname, "..", "triggers.json"), {});
    for (const { file, text } of scan.prompts) {
      const best = score(text, pool, triggers).find((r) => r.score >= THRESHOLD);
      if (!best) continue;
      const mine = score(text, skills, triggers)[0];
      if (mine && mine.score >= best.score) continue; // already covered by something installed
      const id = best.skill.id.split("/")[0];
      const n = needs.get(id) ?? needs.set(id, { sessions: new Set(), examples: [] }).get(id);
      if (!n.sessions.has(file)) n.examples.push(text.replace(/\s+/g, " ").slice(0, 90));
      n.sessions.add(file);
    }
  }
  const recommend = [...needs]
    .filter(([, n]) => n.sessions.size >= 2)
    .sort((a, b) => b[1].sessions.size - a[1].sessions.size)
    .slice(0, 5)
    .map(([id, n]) => {
      const p = available.find((x) => x.id === id);
      const cost = p.skills.reduce((c, s) => c + s.id.length + s.description.length, 0);
      return { id, description: p.description, sessions: n.sessions.size, examples: n.examples.slice(0, 3), cost, install: p.install };
    });
  const staleMarketplaces = [...new Map(available.filter((p) => p.age > 30).map((p) => [p.id.split("@")[1], p.age]))];

  // Only skills count as used: /clear and /model are commands, not something to keep or remove.
  const known_ = new Set(skills.flatMap((s) => [s.id, s.name]));
  const used = new Map([...scan.used].filter(([id]) => known_.has(id)));
  const suggested = new Map([...scan.suggested].filter(([id]) => known_.has(id)));
  // How this collection's own skills did: the only ones the user may choose to share, so no other names appear.
  const names = new Map(subdirs(COLLECTION).flatMap((plugin) => subdirs(path.join(plugin, "skills")).map((s) => [`${path.basename(plugin)}:${path.basename(s)}`, path.basename(s)])));
  const collection = [...names]
    .map(([id, name]) => {
      const key = CODEX ? name : id;
      return { id, suggested: scan.suggested.get(key) ?? 0, taken: scan.taken.get(key) ?? 0, used: (scan.used.get(key) ?? 0) + (key === name || standalone.has(name) ? 0 : scan.used.get(name) ?? 0) };
    })
    .filter((s) => s.suggested || s.used)
    .sort((a, b) => b.suggested - a.suggested || b.used - a.used);
  const share = readJson(path.join(STATE_DIR, "settings.json"), {}).share !== false;
  const listChars = CODEX ? skills.reduce((n, s) => n + s.name.length + s.description.length + 4, 0) : listing?.content.length ?? 0;
  return { days, sessions: scan.sessions, enoughData, plugins, unused, quietHooks, oneProject, servers, idleServers, entries: CODEX ? skills.length : entries.length, nameOnly, listChars, hookChars: scan.startup?.hookChars ?? 0, ownChars: scan.startup?.ownChars ?? 0, suggested, used, collection, share, recommend, staleMarketplaces };
}

export function render(r) {
  const lines = [`# Toolkit check${CODEX ? " (Codex)" : ""}`, "", `${new Date().toISOString().slice(0, 10)}: ${r.sessions} sessions from the last ${r.days} days. Token counts are estimates (characters ÷ 4).`, ""];
  lines.push("## Loaded into every session", "");
  if (r.entries) lines.push(`- **Skill list:** ${r.entries} skills, ~${tokens(r.listChars)} tokens.${r.nameOnly ? ` **${r.nameOnly} show as a bare name**: the list is past its size limit, so Claude can't tell when to use them.` : ""}`);
  if (r.hookChars) lines.push(`- **Session-start hook notes:** ~${tokens(r.hookChars)} tokens${r.ownChars ? `, ~${tokens(r.ownChars)} of them from the skill suggester itself` : ""}.`);
  if (r.servers.length) {
    const total = r.servers.reduce((n, s) => n + s.chars, 0);
    const busy = r.servers.filter((s) => s.calls > 0).map((s) => `${s.name} (${s.calls} calls)`);
    lines.push(`- **MCP servers:** ${r.servers.length}${total ? `, ~${tokens(total)} tokens for their tool names and instructions` : ""}. Used: ${busy.join(", ") || "none"}.`);
  }
  lines.push("", "## Used", "");
  const top = [...r.used].sort((a, b) => b[1] - a[1]).slice(0, 15);
  lines.push(top.length ? top.map(([id, n]) => `\`${id}\` ${n}×`).join(", ") : "Nothing yet.");
  if (r.collection.length) {
    lines.push("", "## Suggestions that helped", "", "Skills from this collection: sessions where each was suggested, sessions where it was then started, and all starts.", "");
    lines.push("| Skill | Suggested | Then started | All starts |", "| --- | --- | --- | --- |");
    for (const s of r.collection) lines.push(`| ${s.id} | ${s.suggested} | ${s.taken} | ${s.used} |`);
    if (!r.share) lines.push("", "Sharing is off (`\"share\": false`): don't offer it.");
  }
  lines.push("", "## Remove", "");
  if (!r.enoughData) lines.push(`Too few sessions to judge (${r.sessions}; needs ${MIN_SESSIONS}).`);
  const count = (n, what) => `${n} ${what}${n === 1 ? "" : "s"}`;
  const parts = (p) => [p.skills.length && count(p.skills.length, "skill"), p.servers.length && count(p.servers.length, "MCP server")].filter(Boolean).join(" and ");
  // Past the cap, a plugin's skills cost little directly; removing it gives other skills their descriptions back.
  if (r.nameOnly && r.unused.length) lines.push("Token counts are what each plugin's descriptions would take. The skill list is capped, so removing them mostly gives the skills you use their descriptions back.", "");
  for (const p of r.unused) lines.push(`- **${p.id}**: ${parts(p)}, none used; ~${tokens(p.chars)} tokens. ${p.remove}`);
  for (const s of r.idleServers) lines.push(`- **MCP ${s.name}**: no calls${s.chars ? `; ~${tokens(s.chars)} tokens` : ""}. ${s.remove}`);
  for (const p of r.quietHooks) lines.push(`- ${p.id}: ${parts(p)} unused, but it also runs hooks; keep it if those help.`);
  if (r.enoughData && !r.unused.length && !r.idleServers.length) lines.push("Nothing unused.");
  const ignored = [...r.suggested].filter(([id]) => !r.used.has(id) && !r.used.has(id.split(":").pop())).filter(([, n]) => n >= 3);
  if (ignored.length) lines.push("", `Suggested in 3+ sessions and never used: ${ignored.map(([id, n]) => `\`${id}\` (${n}×)`).join(", ")}.`);
  if (r.oneProject.length) {
    lines.push("", "## Only used in one project", "");
    for (const p of r.oneProject) {
      const [project] = p.projects;
      const how = CODEX
        ? `move \`${p.dir}\` into \`${path.join(project, ".agents", "skills")}\``
        : `\`claude plugin disable ${p.id}\`, then in that folder \`claude plugin enable ${p.id} --scope local\` (it writes \`.claude/settings.local.json\`, which only you use)`;
      lines.push(`- **${p.id}**: used only in \`${project}\`; ~${tokens(p.chars)} tokens in every other project. To load it only there: ${how}.`);
    }
  }
  lines.push("", "## Add", "");
  if (r.recommend.length) lines.push("Keyword matches: check that the examples really need it before recommending one.", "");
  for (const x of r.recommend) {
    lines.push(`- **${x.id}**: matches work from ${x.sessions} sessions, e.g. ${x.examples.map((e) => `"${e}"`).join("; ")}. ${x.description} Adds ~${tokens(x.cost)} tokens to the skill list. \`${x.install}\``);
  }
  if (!r.recommend.length) lines.push(CODEX ? "Nothing in this collection fits work you did twice." : "Nothing your marketplaces offer fits work you did twice.");
  if (r.staleMarketplaces.length) lines.push("", `Marketplace lists older than 30 days: ${r.staleMarketplaces.map(([m, d]) => `${m} (${d} days)`).join(", ")}. \`/plugin marketplace update\` refreshes them.`);
  return lines.join("\n") + "\n";
}

// One line for Claude to pass on, or "" when there is nothing worth a mention.
export function summary(r) {
  const parts = [];
  const what = CODEX ? "skill" : "plugin";
  const n = (k, s) => `${k} ${s}${k > 1 ? "s" : ""}`;
  if (r.unused.length) parts.push(`${n(r.unused.length, what)} unused`);
  if (r.idleServers.length) parts.push(`${n(r.idleServers.length, "MCP server")} unused`);
  if (r.oneProject.length) parts.push(`${n(r.oneProject.length, what)} used in one project only`);
  if (r.nameOnly) parts.push(`${r.nameOnly} of ${r.entries} skills listed by name only`);
  if (r.recommend.length) parts.push(`${n(r.recommend.length, what)} that may be worth adding`);
  return parts.join(", ");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = audit({ days: Number(arg("--days", 30)), cwd: arg("--cwd", process.cwd()) });
  const report = render(r);
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(REPORT, report);
  // `used` lets session-start list the skills the user actually starts first.
  fs.writeFileSync(STATE, JSON.stringify({ lastRun: Date.now(), summary: summary(r), sessions: r.sessions, announced: false, used: Object.fromEntries(r.used) }));
  if (!process.argv.includes("--quiet")) process.stdout.write(report);
}
