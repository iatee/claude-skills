#!/bin/sh
# Match file edits and failed commands against installed skills. Without Node.js, or if the script fails, stay silent.
command -v node >/dev/null 2>&1 || exit 0
input=$(cat)
# Starting Node.js takes most of this hook's time, so edits that can't match any signal stop here.
# shortcut: a looser copy of the patterns in activity.json, extend it when a new signal needs more (test-suggester.mjs checks).
printf '%s' "$input" | LC_ALL=C grep -Eiq 'PostToolUseFailure|"file_path" *: *"[^"]*(\.(html|css|scss|jsx|tsx|vue|svelte|astro|rules|sql|webmanifest)"|database\.rules\.json|(claude|agents|skill)\.md|supabase|auth|login|sign-?(in|up)|upload|webhook|sw\.[jt]s|service-?worker)|stripe|constructEvent|@keyframes|framer-motion|motion/react|gsap|googletagmanager|gtag\(|fbq\(|posthog-js|mixpanel-browser|@amplitude/|@sentry/' || exit 0
printf '%s' "$input" | node "${CLAUDE_PLUGIN_ROOT}/scripts/activity.mjs" || exit 0
