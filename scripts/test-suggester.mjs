#!/usr/bin/env node
// Runs the suggester's prompt hook against a throwaway Claude config folder with a few fake
// plugins and transcripts, and checks what it tells Claude. Needs nothing installed.

import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Most of the time goes to starting Node.js for each hook call, so the cases are split over parallel copies of this script.
const SHARDS = 4;
if (!process.env.SHARD) {
  const run = (shard) => new Promise((done) => spawn(process.execPath, [import.meta.filename], { env: { ...process.env, SHARD: String(shard) }, stdio: "inherit" }).on("close", done));
  const codes = await Promise.all(Array.from({ length: SHARDS }, (_, shard) => run(shard)));
  process.exit(codes.every((code) => code === 0) ? 0 : 1);
}

const HOOK = path.resolve(import.meta.dirname, "..", "plugins", "suggester", "scripts", "suggest.mjs");
const config = fs.mkdtempSync(path.join(os.tmpdir(), "suggester-test-"));
const write = (file, text) => {
  fs.mkdirSync(path.dirname(path.join(config, file)), { recursive: true });
  fs.writeFileSync(path.join(config, file), text);
};
const skill = (dir, description, name = path.basename(dir)) => write(`${dir}/SKILL.md`, `---\nname: ${name}\ndescription: ${description}\n---\n`);

// "web" keeps its skills in a custom folder named in plugin.json, plus one command;
// its seo skill's folder name differs from its frontmatter name, as in canva's plugin.
write("plugins/web/.claude-plugin/plugin.json", JSON.stringify({ name: "web", skills: ["./skills/nested"] }));
skill("plugins/web/skills/nested/impeccable", "Design, critique and polish frontend interfaces.");
skill("plugins/web/skills/nested/seo-audit", "Run an SEO audit on a website.", "web-seo-audit");
write("plugins/web/commands/write-article.md", "---\ndescription: Write an SEO-optimized blog article with headings, meta description and schema markup.\n---\n");
skill("plugins/dev/skills/code-review", "Review a branch against the spec and coding standards.");
skill("plugins/ours/skills/diagnosing-bugs", "Diagnosis loop for hard bugs.");
write("plugins/ours/skills/grill-me/SKILL.md", "---\nname: grill-me\ndescription: Stop. A relentless interview to sharpen a plan.\ndisable-model-invocation: true\n---\n");
skill("plugins/dev/skills/handoff", "Write a handoff document so a fresh session can continue.");
// "ours" comes from the preferred marketplace; "pack" from another, with a closer wording for newsletters.
skill("plugins/ours/skills/mail-draft", "Draft a newsletter issue for subscribers.");
skill("plugins/pack/skills/mailer-pro", "Write a newsletter issue for your subscribers.");
skill("plugins/sec/skills/vibe-security", "Audits apps for security holes AI assistants leave: exposed keys, open database rules, payments.");
skill("plugins/sec/skills/vibesec", "Secure coding rules for web apps: access control, XSS, CSRF, SSRF, file uploads.");
skill("plugins/pack/skills/podcast-planner", "Plan a podcast episode outline and guest questions.");
// A skill synced from claude.ai, which Claude Code lists with a plugin prefix.
skill("skills/synced/bucket/deep-research", "Research a question in depth across many web sources and write a cited report.");
skill("skills/brand-check", "Check copy against my brand voice.");
skill("skills/change-request", "Create a change management request with impact analysis and a rollback plan.");
skill("skills/review-reputation", "Watches what customers say about your work in public and does something about it, too.");
// Codex reads skills from ~/.agents/skills (HOME is the config folder here).
skill(".agents/skills/impeccable", "Design, critique and polish frontend interfaces.");
skill(".agents/skills/code-review", "Review a branch against the spec and coding standards.");
write(
  "plugins/installed_plugins.json",
  JSON.stringify({ plugins: { "web@m": [{ installPath: path.join(config, "plugins/web") }], "dev@m": [{ installPath: path.join(config, "plugins/dev") }],
      "ours@iatee-skills": [{ installPath: path.join(config, "plugins/ours") }],
      "pack@big": [{ installPath: path.join(config, "plugins/pack") }],
      "sec@iatee-skills": [{ installPath: path.join(config, "plugins/sec") }],
    },
  }),
);

const line = (entry) => JSON.stringify(entry);
const editOf = (file) => line({ type: "assistant", message: { content: [{ type: "tool_use", name: "Edit", input: { file_path: file } }] } });
const listing = (names, content) => line({ type: "attachment", attachment: { type: "skill_listing", names, content } });
write("web.jsonl", editOf("site/index.astro"));
write("go.jsonl", editOf("api/server.go"));
write("used.jsonl", [editOf("site/index.astro"), line({ type: "assistant", message: { content: [{ type: "tool_use", name: "Skill", input: { skill: "web:impeccable" } }] } })].join("\n"));
write(
  "listed.jsonl",
  [editOf("api/server.go"), listing(["dev:code-review", "simplify", "anthropic-skills:deep-research"], "- simplify: Clean up changed code.\n- anthropic-skills:deep-research: Research.")].join("\n"),
);

// The monthly toolkit check counts as just run, so session-start tests don't start it in the background.
write("skill-suggester/toolkit.json", JSON.stringify({ lastRun: Date.now(), announced: true }));
const TOOLKIT = path.join(path.dirname(HOOK), "toolkit.mjs");
const sessionStart = (extra = {}, args = []) => {
  const out = execFileSync("node", [path.join(path.dirname(HOOK), "session-start.mjs"), ...args], { input: JSON.stringify({ cwd: config, ...extra }), env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config }, encoding: "utf8" });
  return out ? JSON.parse(out).hookSpecificOutput.additionalContext : "";
};

let session = 0;
const run = (prompt, transcript = "go.jsonl", { sameSession = false, codex = false } = {}) => {
  if (!sameSession) session++;
  const input = JSON.stringify({ prompt, session_id: `test-${session}`, transcript_path: path.join(config, transcript), cwd: config });
  const out = execFileSync("node", codex ? [HOOK, "--codex"] : [HOOK], { input, env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config }, encoding: "utf8" });
  return out ? JSON.parse(out).hookSpecificOutput.additionalContext : "";
};
// Several tool calls in one session; returns the note after each.
const work = (calls, transcript = "go.jsonl", extra = {}) => {
  session++;
  return calls.map(([hook_event_name, tool_input]) => {
    const input = JSON.stringify({ hook_event_name, tool_input, session_id: `test-${session}`, transcript_path: path.join(config, transcript), cwd: config, ...extra });
    const out = execFileSync("sh", [path.join(path.dirname(HOOK), "activity.sh")], { input, env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config, CLAUDE_PLUGIN_ROOT: path.dirname(path.dirname(HOOK)) }, encoding: "utf8" });
    return out ? JSON.parse(out).hookSpecificOutput.additionalContext : "";
  });
};
const edit = (file_path, new_string = "") => ["PostToolUse", { file_path, new_string }];
const fail = (command) => ["PostToolUseFailure", { command }];
const suggested = (context) => [...context.matchAll(/^- [/$](\S+?):? /gm)].map((m) => m[1]);

const cases = {
  "publishing a site suggests the design and SEO checks"() {
    assert.deepEqual(suggested(run("ok deploy it", "web.jsonl")), ["web:impeccable", "sec:vibe-security", "web:seo-audit"]);
  },
  "a milestone is mentioned once per session"() {
    run("ok deploy it", "web.jsonl");
    assert.equal(run("ok deploy it", "web.jsonl", { sameSession: true }), "");
  },
  "publishing without web files says nothing"() {
    assert.equal(run("ok deploy it", "go.jsonl"), "");
  },
  "milestone phrases match in other languages"() {
    assert.match(run("Parfait, on fait la mise en ligne", "web.jsonl"), /publish a website/);
    assert.match(run("Die Website ist fertig, bitte live schalten", "web.jsonl"), /publish a website/);
  },
  "a skill already used this session is left out"() {
    assert.deepEqual(suggested(run("ok deploy it", "used.jsonl")), ["sec:vibe-security", "web:seo-audit"]);
  },
  "built-ins come from builtins.json until Claude Code lists the session's skills"() {
    // Without coding:code-review, a plain "code-review" means the built-in, ahead of another plugin's skill of that name.
    assert.deepEqual(suggested(run("looks good, open a pr")), ["code-review", "security-review", "sec:vibe-security", "simplify"]);
    assert.deepEqual(suggested(run("looks good, open a pr", "listed.jsonl")), ["dev:code-review", "sec:vibe-security", "simplify"]);
  },
  "plugin commands in custom folders are suggested"() {
    assert.ok(suggested(run("write an seo optimized blog article with a meta description")).includes("web:write-article"));
  },
  "synced skills take their listed id"() {
    assert.ok(suggested(run("research this question in depth across web sources", "listed.jsonl")).includes("anthropic-skills:deep-research"));
  },
  "the work itself brings up a skill, once, with no prompt about it"() {
    const pages = Array(9).fill(edit("/p/src/Home.tsx"));
    const notes = work(pages);
    assert.deepEqual(notes.map(Boolean), [false, false, false, false, false, false, false, true, false]);
    assert.match(notes[7], /interface work.*\/web:impeccable: .*\nUse it before you finish/);
    assert.ok(work(pages, "used.jsonl").every((n) => n === ""));
    assert.ok(work(pages, "go.jsonl", { agent_id: "a" }).every((n) => n === ""));
  },
  "sign-in code brings up vibesec, lookalike names don't"() {
    assert.match(work([edit("/p/api/auth.ts"), edit("/p/ui/LoginForm.tsx")])[1], /\/sec:vibesec/);
    assert.ok(work([edit("/p/author.ts"), edit("/p/authors/list.ts"), edit("/p/docs/auth.md")]).every((n) => n === ""));
  },
  "only the same check failing three times brings up debugging"() {
    assert.match(work([fail("npm test"), fail("npm run build"), fail("npm test"), fail("npm test")])[3], /\/ours:diagnosing-bugs/);
    assert.ok(work([fail("npm test"), fail("npm run build"), fail("npm run lint"), fail("ls x"), fail("ls x"), fail("ls x")]).every((n) => n === ""));
  },
  "skills only the user can start are offered, never run, and off silences them"() {
    write("plugins/sec/skills/stripe-best-practices/SKILL.md", "---\nname: stripe-best-practices\ndescription: Stripe integration.\ndisable-model-invocation: true\n---\n");
    const pay = [edit("/p/pay.ts", 'import Stripe from "stripe";')];
    assert.match(work(pay)[0], /\/sec:stripe-best-practices.*\nOnly the user starts it/);
    run("/suggester off");
    assert.equal(work(pay)[0], "");
    run("/suggester on");
    fs.rmSync(path.join(config, "plugins/sec/skills/stripe-best-practices"), { recursive: true });
  },
  "users can add milestones for their own skills"() {
    write("skill-suggester/settings.json", JSON.stringify({ milestones: { newsletter: { when: ["send the newsletter"], message: "the user is sending a newsletter", skills: ["brand-check"] } } }));
    assert.deepEqual(suggested(run("now send the newsletter")), ["brand-check"]);
    fs.rmSync(path.join(config, "skill-suggester/settings.json"));
  },
  "suggester off silences everything"() {
    run("/suggester off");
    assert.equal(run("ok deploy it", "web.jsonl"), "");
    run("/suggester on");
  },
  "trigger phrases match other word endings"() {
    assert.ok(suggested(run("the app crashes on startup every time")).includes("ours:diagnosing-bugs"));
  },
  "session start lists the skills only the user can start"() {
    const input = JSON.stringify({ cwd: config });
    const out = execFileSync("node", [path.join(path.dirname(HOOK), "session-start.mjs")], { input, env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config }, encoding: "utf8" });
    assert.match(JSON.parse(out).hookSpecificOutput.additionalContext, /^- \/ours:grill-me: Stop\. A relentless interview to sharpen a plan\.$/m);
  },
  "launching any app suggests the security check"() {
    assert.deepEqual(suggested(run("looks good, let's go to production")), ["sec:vibe-security", "security-review"]);
    assert.deepEqual(suggested(run("ok, make the repo public")), ["sec:vibe-security", "security-review"]);
    assert.deepEqual(suggested(run("switch stripe to live mode")), ["sec:vibe-security", "security-review"]);
  },
  "a moment covers its overlaps and skills aren't named twice"() {
    assert.match(run("ok deploy it", "web.jsonl"), /publish a website/);
    assert.equal(run("great, now go live", "web.jsonl", { sameSession: true }), "");
    assert.deepEqual(suggested(run("make the repo public", "web.jsonl", { sameSession: true })), ["security-review"]);
  },
  "installed skills are listed, with a notice after an install or update"() {
    const start = () => {
      const out = execFileSync("node", [path.join(path.dirname(HOOK), "session-start.mjs")], { input: JSON.stringify({ cwd: config }), env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config }, encoding: "utf8" });
      return JSON.parse(out).hookSpecificOutput.additionalContext;
    };
    const file = path.join(config, "skill-suggester", "installed-skills.md");
    fs.rmSync(file, { force: true });
    assert.match(start(), /installed skills are listed in/);
    assert.doesNotMatch(start(), /installed skills are listed in/);
    assert.match(fs.readFileSync(file, "utf8"), /^## ours\n\n- `\/ours:diagnosing-bugs`: .*\n- `\/ours:grill-me` \(you start it\): /m);
    assert.match(run("/suggester skills"), /installed-skills\.md/);
  },
  "claude.ai plugins turned off in Claude Code are skipped"() {
    skill("plugins/synced/bucket/podcasts/skills/podcast-pro", "Plan a podcast episode outline with guest questions and show notes.");
    assert.ok(suggested(run("plan podcast show notes and an episode outline with guest questions")).includes("podcasts:podcast-pro"));
    write("settings.json", JSON.stringify({ enabledPlugins: { "podcasts@synced": false } }));
    assert.ok(!suggested(run("plan podcast show notes and an episode outline with guest questions")).includes("podcasts:podcast-pro"));
    fs.rmSync(path.join(config, "settings.json"));
  },
  "unrelated prompts say nothing"() {
    assert.equal(run("what is the capital of peru"), "");
  },
  "milestone phrases accept any article"() {
    assert.deepEqual(suggested(run("could you create the pull request and push our changes")), ["code-review", "security-review", "sec:vibe-security", "simplify"]);
  },
  "\"pull request\" doesn't match skills about requests"() {
    assert.ok(!suggested(run("please create a summary of the pull request changes")).includes("change-request"));
  },
  "skills from our marketplace win a close match"() {
    assert.equal(suggested(run("help me draft a newsletter issue for my subscribers"))[0], "ours:mail-draft");
  },
  "a skill installed twice is suggested once"() {
    skill("skills/synced/bucket/mail-draft", "Draft a newsletter issue for subscribers.");
    const names = suggested(run("help me draft a newsletter issue for my subscribers")).map((id) => id.split(":").pop());
    assert.equal(names.filter((n) => n === "mail-draft").length, 1);
    fs.rmSync(path.join(config, "skills/synced/bucket/mail-draft"), { recursive: true });
  },
  "a common word in a skill's name isn't enough"() {
    skill("plugins/pack/skills/image-to-code", "Turn an image of a design into code for your repo.");
    assert.ok(!suggested(run("how many lines of code are in this repo")).includes("pack:image-to-code"));
    assert.ok(suggested(run("is the code base clean?")).includes("dev:code-review"));
    fs.rmSync(path.join(config, "plugins/pack/skills/image-to-code"), { recursive: true });
  },
  "other plugins still come up when only they fit"() {
    assert.ok(suggested(run("plan a podcast episode outline with guest questions")).includes("pack:podcast-planner"));
  },
  "security prompts bring up the security skills"() {
    assert.ok(suggested(run("is my app safe to launch?")).includes("sec:vibe-security"));
    assert.ok(suggested(run("add a file upload for profile pictures")).includes("sec:vibesec"));
    assert.equal(run("the session timer in the game is off by one second"), "");
  },
  "app-like requests bring up pwa"() {
    skill("plugins/ours/skills/pwa", "Turn a web app into a Progressive Web App that installs on phones and desktops, opens full screen, works offline and updates cleanly.");
    for (const prompt of ["can people add my app to their home screen?", "make it look native on iphone with a splash screen", "make the site work offline", "users keep seeing an old version after I deploy"]) {
      assert.ok(suggested(run(prompt)).includes("ours:pwa"), prompt);
    }
    assert.ok(!suggested(run("push the commit")).includes("ours:pwa"));
    fs.rmSync(path.join(config, "plugins/ours/skills/pwa"), { recursive: true });
  },
  "the toolkit check finds unused plugins and recommends only for needs from two sessions"() {
    const prompt = (text) => line({ type: "user", message: { role: "user", content: text } });
    const used = (id) => line({ type: "assistant", message: { content: [{ type: "tool_use", name: "Skill", input: { skill: id } }] } });
    // A marketplace the user added, offering an invoicing plugin and a weather plugin they don't have.
    write("plugins/marketplaces/mk/.claude-plugin/marketplace.json", JSON.stringify({ name: "mk", plugins: [{ name: "billing", source: "./billing" }, { name: "weather", source: "./weather" }] }));
    skill("plugins/marketplaces/mk/billing/skills/invoices", "Create and send invoices to clients, track payments and send payment reminders.");
    skill("plugins/marketplaces/mk/weather/skills/forecast", "Check the weather forecast and rain radar for a city.");
    const toolkit = () => execFileSync("node", [TOOLKIT, "--cwd", config], { env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config }, encoding: "utf8" });
    write("projects/p/s1.jsonl", [prompt("polish the landing page layout please"), used("web:impeccable")].join("\n"));
    write("projects/p/s2.jsonl", prompt("create an invoice for my client and send payment reminders"));
    assert.match(toolkit(), /Too few sessions to judge \(2; needs 5\)/);
    write("projects/p/s3.jsonl", prompt("please create the invoice for this client and track the payment"));
    write("projects/p/s4.jsonl", prompt("what is the weather forecast for berlin tomorrow"));
    write("projects/p/s5.jsonl", prompt("rename the variables in this file"));
    const report = toolkit();
    assert.match(report, /\*\*dev@m\*\*: 2 skills, none used/);
    assert.doesNotMatch(report, /\*\*web@m\*\*/);
    assert.match(report, /\*\*billing@mk\*\*: matches work from 2 sessions, e\.g\. "[^"]*invoice[^"]*"; "[^"]*invoice/);
    assert.doesNotMatch(report, /weather@mk/);
    assert.match(fs.readFileSync(path.join(config, "skill-suggester/toolkit.md"), "utf8"), /# Toolkit check/);
    fs.rmSync(path.join(config, "projects"), { recursive: true });
    fs.rmSync(path.join(config, "plugins/marketplaces"), { recursive: true });
  },
  "the toolkit check counts which suggestions were then started, for this collection only"() {
    const note = (hookEvent, content) => line({ type: "attachment", attachment: { type: "hook_additional_context", hookEvent, content: [content] } });
    const used = (id) => line({ type: "assistant", message: { content: [{ type: "tool_use", name: "Skill", input: { skill: id } }] } });
    const pwa = note("UserPromptSubmit", "Skill suggester: these might fit.\n- /frontend:pwa (you may use it yourself): PWA.\n- /web:secret-client (suggest to the user): X.");
    write("projects/p/s1.jsonl", [pwa, pwa, used("frontend:pwa")].join("\n"));
    write("projects/p/s2.jsonl", [used("frontend:pwa"), pwa].join("\n")); // started before, so not because of it
    write("projects/p/s3.jsonl", note("PostToolUse", "Skill suggester: web pages are being built, and an installed skill covers that: /frontend:accessibility: Build."));
    write("projects/p/s4.jsonl", note("UserPromptSubmit", "Skill suggester: the user is about to publish.\n- /security:privacy: Privacy."));
    // The session-start list comes again after a compaction; it suggests nothing.
    write("projects/p/s5.jsonl", [line({ type: "user", message: { role: "user", content: "rename the variables in this file" } }), note("SessionStart", "Skill suggester: only the user can start these.\n- /writing:teach: Teach.")].join("\n"));
    const table = () => execFileSync("node", [TOOLKIT, "--cwd", config], { env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config }, encoding: "utf8" }).match(/## Suggestions that helped[^]*?(?=\n## )/)[0];
    assert.match(table(), /\| frontend:pwa \| 2 \| 1 \| 2 \|/);
    assert.match(table(), /\| frontend:accessibility \| 1 \| 0 \| 0 \|/);
    assert.match(table(), /\| security:privacy \| 1 \| 0 \| 0 \|/);
    assert.doesNotMatch(table(), /secret-client|teach|Sharing is off/);
    const settings = path.join(config, "skill-suggester/settings.json");
    const before = fs.existsSync(settings) ? fs.readFileSync(settings, "utf8") : null;
    write("skill-suggester/settings.json", JSON.stringify({ share: false }));
    assert.match(table(), /Sharing is off/);
    before === null ? fs.rmSync(settings) : fs.writeFileSync(settings, before);
    fs.rmSync(path.join(config, "projects"), { recursive: true });
  },
  "the toolkit check finds plugins used in one project only"() {
    const at = (cwd, ...lines) => lines.map((l) => ({ ...JSON.parse(l), cwd })).map(line).join("\n");
    const used = (id) => line({ type: "assistant", message: { content: [{ type: "tool_use", name: "Skill", input: { skill: id } }] } });
    write("projects/a/s1.jsonl", at("/work/site", used("web:impeccable")));
    write("projects/a/s2.jsonl", at("/work/site", used("web:impeccable"), used("dev:code-review")));
    write("projects/b/s3.jsonl", at("/work/api", used("dev:code-review")));
    write("projects/b/s4.jsonl", at("/work/api", used("sec:vibesec")));
    write("projects/b/s5.jsonl", at("/work/api", used("ours:grill-me")));
    const report = execFileSync("node", [TOOLKIT, "--cwd", config], { env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config }, encoding: "utf8" });
    assert.match(report, /\*\*web@m\*\*: used only in `\/work\/site`.*`claude plugin disable web@m`, then in that folder `claude plugin enable web@m --scope local`/);
    assert.doesNotMatch(report, /\*\*dev@m\*\*: used only/);
    fs.rmSync(path.join(config, "projects"), { recursive: true });
  },
  "the toolkit check works for codex, recommending this collection's skills"() {
    const rollout = (...items) => items.map((payload) => line({ type: "response_item", payload })).join("\n");
    const say = (text) => ({ type: "message", role: "user", content: [{ type: "input_text", text }] });
    const call = (name, args = "{}") => ({ type: "function_call", name, arguments: args });
    write(".codex/config.toml", '[mcp_servers.linear]\ncommand = "npx"\n\n[mcp_servers.notion]\nurl = "https://mcp.notion.com"\n\n[mcp_servers.github]\nurl = "x"\n\n[mcp_servers.figma]\nurl = "y"\n');
    write(".codex/sessions/2026/12/01/rollout-1.jsonl", rollout(say("<environment_context>cwd</environment_context>"), say("$impeccable polish the hero section")));
    write(".codex/sessions/2026/12/02/rollout-2.jsonl", rollout(say("audit my app for exposed api keys and open database rules before launch"), call("mcp__notion__search")));
    write(".codex/sessions/2026/12/03/rollout-3.jsonl", rollout(say("check the app for exposed api keys and open database rules"), call("shell", '{"command":["cat","/h/.agents/skills/impeccable/SKILL.md"]}')));
    // Older and newer Codex versions record MCP calls in other shapes.
    write(".codex/sessions/2026/12/04/rollout-4.jsonl", [rollout(say("rename these variables please now"), call("github__create_issue")), line({ type: "event_msg", payload: { type: "mcp_tool_call_end", invocation: { server: "figma", tool: "get" } } })].join("\n"));
    write(".codex/sessions/2026/12/05/rollout-5.jsonl", rollout(say("what does this function do exactly")));
    const old = new Date(Date.now() - 60 * 864e5);
    fs.utimesSync(path.join(config, ".agents/skills/code-review"), old, old);
    const report = execFileSync("node", [TOOLKIT, "--cwd", config, "--codex"], { env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config }, encoding: "utf8" });
    assert.match(report, /^# Toolkit check \(Codex\)/);
    assert.match(report, /`impeccable` 2×/);
    assert.match(report, /\*\*code-review\*\*: 1 skill, none used.*`npx skills remove code-review -g`/);
    assert.match(report, /\*\*MCP linear\*\*: no calls\. `codex mcp remove linear`/);
    assert.doesNotMatch(report, /MCP (notion|github|figma)/);
    assert.match(report, /\*\*vibe-security\*\*: matches work from 2 sessions.*npx skills add iatee\/claude-skills -g -a codex -s vibe-security/);
    assert.ok(fs.existsSync(path.join(config, "skill-suggester/toolkit-codex.json")));
    fs.rmSync(path.join(config, ".codex"), { recursive: true });
  },
  "the session-start note lists at most eight user-only skills, the ones used most first"() {
    for (let i = 1; i <= 9; i++) write(`plugins/ours/skills/extra-${i}/SKILL.md`, `---\nname: extra-${i}\ndescription: Extra skill number ${i}.\ndisable-model-invocation: true\n---\n`);
    write("skill-suggester/toolkit.json", JSON.stringify({ lastRun: Date.now(), announced: true, used: { "ours:extra-9": 4 } }));
    const listed = [...sessionStart().matchAll(/^- \/(ours:[\w-]+): /gm)].map((m) => m[1]);
    assert.equal(listed.length, 8);
    assert.equal(listed[0], "ours:extra-9");
    for (let i = 1; i <= 9; i++) fs.rmSync(path.join(config, `plugins/ours/skills/extra-${i}`), { recursive: true });
  },
  "the install note skips compactions and older versions"() {
    const file = path.join(config, "skill-suggester", "installed-skills.md");
    fs.rmSync(file, { force: true });
    assert.doesNotMatch(sessionStart({ source: "compact" }), /installed skills are listed in/);
    fs.writeFileSync(file, "<!-- suggester 99.0.0 -->\n");
    assert.doesNotMatch(sessionStart(), /installed skills are listed in/);
    assert.equal(fs.readFileSync(file, "utf8"), "<!-- suggester 99.0.0 -->\n");
    fs.writeFileSync(file, "<!-- suggester 1.0.0 -->\n");
    assert.match(sessionStart(), /installed skills are listed in/);
  },
  "the next session mentions the toolkit check once"() {
    write("skill-suggester/toolkit.json", JSON.stringify({ lastRun: Date.now(), summary: "2 plugins unused", sessions: 6, announced: false }));
    assert.match(sessionStart(), /monthly toolkit check \(6 sessions in the last 30 days\): 2 plugins unused\..*🧰/);
    assert.doesNotMatch(sessionStart(), /toolkit/);
    write("skill-suggester/toolkit-codex.json", JSON.stringify({ lastRun: Date.now(), summary: "1 skill unused", sessions: 6, announced: false }));
    assert.match(sessionStart({}, ["--codex"]), /1 skill unused\..*read .*skills\/toolkit\/SKILL\.md and follow it/);
  },
  "the shell prefilter lets every signal through, and nothing else"() {
    // A stand-in for Node.js that only says it was started.
    write("fake/node", "#!/bin/sh\ncat >/dev/null\nprintf ran");
    fs.chmodSync(path.join(config, "fake/node"), 0o755);
    const env = { ...process.env, PATH: `${path.join(config, "fake")}:${process.env.PATH}`, CLAUDE_PLUGIN_ROOT: config };
    const passes = ([hook_event_name, tool_input]) =>
      execFileSync("sh", [path.join(path.dirname(HOOK), "activity.sh")], { input: JSON.stringify({ hook_event_name, tool_input }), env, encoding: "utf8" }) === "ran";
    const samples = {
      failing: [fail("npm test")],
      "firebase-rules": ["/p/firestore.rules", "/p/storage.rules", "/p/database.rules.json"].map((f) => edit(f)),
      stripe: ['"@stripe/stripe-js"', "'stripe'", "import stripe", "api.stripe.com", "constructEvent"].map((text) => edit("/p/pay.py", text)),
      tracking: ["googletagmanager.com/gtag/js", "gtag('config')", "fbq('init')", "'posthog-js'", '"mixpanel-browser"', '"@amplitude/analytics-browser"', "'@sentry/browser'"].map((text) => edit("/p/a.js", text)),
      postgres: ["/p/supabase/migrations/1.ts", "/p/supabase/schemas/a.txt", "/p/db/migrations/1.sql", "C:\\p\\supabase\\migrations\\1.sql"].map((f) => edit(f)),
      "sign-in-and-uploads": ["auth", "Login", "signIn", "sign-up", "Uploads", "webhook"].map((name) => edit(`/p/${name}.go`)),
      offline: ["/p/site.webmanifest", "/p/sw.js", "/p/sw.ts", "/p/serviceWorker.js", "/p/service-worker.ts"].map((f) => edit(f)),
      motion: ["@keyframes a", '"framer-motion"', "'motion/react'", '"gsap"'].map((text) => edit("/p/a.ts", text)),
      "agent-docs": ["/p/CLAUDE.md", "/p/AGENTS.md", "/p/SKILL.md"].map((f) => edit(f)),
      "web-pages": ["html", "jsx", "tsx", "vue", "svelte", "astro"].map((ext) => edit(`/p/a.${ext}`)),
      "web-design": ["css", "scss"].map((ext) => edit(`/p/a.${ext}`)),
    };
    const signals = Object.keys(JSON.parse(fs.readFileSync(path.join(path.dirname(HOOK), "..", "activity.json"), "utf8"))).filter((key) => !key.startsWith("$"));
    assert.deepEqual(Object.keys(samples).sort(), signals.sort());
    for (const [key, calls] of Object.entries(samples)) for (const call of calls) assert.ok(passes(call), `${key}: ${JSON.stringify(call)}`);
    for (const call of [edit("/p/README.md"), edit("/p/server.ts", "const a = 1;"), edit("/p/data.json")]) assert.ok(!passes(call), JSON.stringify(call));
  },
  "only the user's own words are matched"() {
    const bug = "the login page is broken and crashes every time";
    assert.ok(suggested(run(bug)).includes("ours:diagnosing-bugs"));
    for (const prompt of [
      `<task-notification>\n<summary>${bug}</summary>\n</task-notification>`,
      `This session is being continued from a previous conversation that ran out of context. ${bug}`,
      `here is what it printed\n<pasted_content id="a1">\n${bug}\n</pasted_content id="a1">`,
      `rename the title in this file\n\`\`\`\n${bug}\n\`\`\``,
      `please condense this log ${"with many plain lines in it ".repeat(30)} ${bug}`,
      `<task-notification>ok deploy it</task-notification>`,
    ]) assert.equal(run(prompt, "web.jsonl"), "", prompt.slice(0, 60));
    // What the user writes around a paste still counts.
    assert.ok(suggested(run(`<pasted_content id="a1">\nlog\n</pasted_content id="a1">\n${bug}`)).includes("ours:diagnosing-bugs"));
  },
  "everyday words don't bring up a skill"() {
    skill("plugins/pack/skills/setup-pre-commit", "Set up commit hooks that run checks before each commit and push.");
    skill("plugins/pack/skills/build", "Build the project and fix build errors.");
    skill("plugins/pack/skills/firebase-rules", "Audit the security rules files of a Firebase project, including Firestore and Storage access, ownership, validation, privilege escalation and public reads.");
    for (const prompt of ["ok do it but plan the week view first", "could we build a small window for this project", "audit all the rules files in this project", "explain what this error in the dashboard was", "put the review at the top of the page"]) {
      assert.equal(run(prompt), "", prompt);
    }
    for (const name of ["setup-pre-commit", "build", "firebase-rules"]) fs.rmSync(path.join(config, `plugins/pack/skills/${name}`), { recursive: true });
  },
  "everyday wording finds the skill"() {
    for (const [prompt, id] of [["the settings page looks kind of outdated", "web:impeccable"], ["die bilder werden seit gestern nicht mehr angezeigt", "ours:diagnosing-bugs"], ["der button geht nciht auf meinem handy", "ours:diagnosing-bugs"], ["i have an idea for a small budgeting tool", "ours:grill-me"]]) {
      assert.deepEqual(suggested(run(prompt)), [id], prompt);
    }
  },
  "a milestone doesn't hide a fitting skill"() {
    const context = run("the login button crashes the app, fix it, then commit and push");
    assert.ok(suggested(context).includes("code-review") && suggested(context).includes("ours:diagnosing-bugs"));
  },
  "a broken trigger pattern of the user's own is ignored"() {
    write("skill-suggester/settings.json", JSON.stringify({ triggers: { "code-review": ["(broken|pattern"] } }));
    assert.ok(suggested(run("the app crashes on startup every time")).includes("ours:diagnosing-bugs"));
    fs.rmSync(path.join(config, "skill-suggester/settings.json"));
  },
  "one skill at most, and none when the user already picked one"() {
    assert.equal(suggested(run("polish the ui, it looks bad, and fix the bug that crashes it")).length, 1);
    assert.equal(run("fix the ui bugs and then run /impeccable polish"), "");
  },
  "german prompts match, split verbs included"() {
    for (const prompt of ["der feedback button funktioniert seit gestern leider nicht", "die seite stürzt immer ab, warum"]) assert.ok(suggested(run(prompt)).includes("ours:diagnosing-bugs"), prompt);
    assert.ok(suggested(run("das menü sieht auf dem handy hässlich aus")).includes("web:impeccable"));
  },
  "the user sees each suggestion, not only claude"() {
    const shown = (script, input) => {
      session++;
      const out = execFileSync("node", [path.join(path.dirname(HOOK), script)], { input: JSON.stringify({ session_id: `test-${session}`, transcript_path: path.join(config, "web.jsonl"), cwd: config, ...input }), env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config }, encoding: "utf8" });
      return JSON.parse(out).systemMessage;
    };
    assert.equal(shown("suggest.mjs", { prompt: "the app crashes on startup every time" }), "💡 /ours:diagnosing-bugs could help here: Diagnosis loop for hard bugs.");
    assert.equal(shown("suggest.mjs", { prompt: "ok deploy it" }), "💡 Before you publish: /web:impeccable  /sec:vibe-security  /web:seo-audit");
    skill("plugins/sec/skills/firebase-security-rules-auditor", "Audits Firestore rules.");
    assert.match(shown("activity.mjs", { hook_event_name: "PostToolUse", tool_input: { file_path: "/p/storage.rules" } }), /^💡 \/sec:firebase-security-rules-auditor could help here: /);
    fs.rmSync(path.join(config, "plugins/sec/skills/firebase-security-rules-auditor"), { recursive: true });
    assert.equal(shown("suggest.mjs", { prompt: "/suggester skills" }), undefined);
  },
  "filler words alone don't make a match"() {
    assert.equal(run("can we get the sugester to work in codek too? and btw my suggester never suggested something"), "");
  },
  "codex suggests only its own skills, as $name"() {
    const context = run("ok deploy it", "web.jsonl", { codex: true });
    assert.deepEqual(suggested(context), ["impeccable"]);
    assert.match(context, /\$<skill>/);
    assert.deepEqual(suggested(run("looks good, open a pr", "go.jsonl", { codex: true })), ["code-review"]);
  },
};

let failed = 0;
for (const [name, test] of Object.entries(cases).filter((_, i) => i % SHARDS === Number(process.env.SHARD))) {
  try {
    test();
    console.log(`✔ ${name}`);
  } catch (error) {
    failed++;
    console.log(`✘ ${name}\n  ${error.message.split("\n").join("\n  ")}`);
  }
}
fs.rmSync(config, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
