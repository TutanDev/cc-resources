#!/usr/bin/env bash
# Runs the tutan plugin's eval suite with the grants its cases need: the
# scaffold scripts lay each case's project into the empty workspace, the agent
# may write files there, and it may read the plugin's own files, which the
# skills open through ${CLAUDE_PLUGIN_ROOT}. The runner keeps the suite's own
# folder unreadable either way.
#
#   bash scripts/eval-plugin.sh [claude plugin eval options...]
set -euo pipefail

# Git Bash on Windows gives a drive path with pwd -W; elsewhere pwd is the path.
root=$(cd "$(dirname "$0")/.." && { pwd -W 2>/dev/null || pwd; })
dir="$root/plugins/tutan"

# A permission rule names an absolute path after //.
exec claude plugin eval "$dir" --scaffold --allow-tools Write Edit "Read(//${dir#/}/**)" "$@"
