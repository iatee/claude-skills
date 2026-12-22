#!/bin/sh
# Match file edits and failed commands against installed skills. Without Node.js, or if the script fails, stay silent.
command -v node >/dev/null 2>&1 || exit 0
node "${CLAUDE_PLUGIN_ROOT}/scripts/activity.mjs" || exit 0
