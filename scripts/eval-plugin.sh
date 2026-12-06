#!/usr/bin/env bash
# Runs a plugin's eval suite with the grants its cases need: the scaffold
# scripts lay each case's project into the empty workspace, the agent may write
# files there, and it may read the plugin's own files, which the skills open
# through ${CLAUDE_PLUGIN_ROOT}. The runner keeps the suite's own folder
# unreadable either way. The plugin is tutan unless the first argument names
# another folder under plugins/.
#
#   bash scripts/eval-plugin.sh [tutan|tutan-v2] [claude plugin eval options...]
set -euo pipefail

plugin=tutan
if [[ $# -gt 0 && $1 != -* ]]; then
  plugin=$1
  shift
fi

# Git Bash on Windows gives a drive path with pwd -W; elsewhere pwd is the path.
root=$(cd "$(dirname "$0")/.." && { pwd -W 2>/dev/null || pwd; })
dir="$root/plugins/$plugin"
if [[ ! -f "$dir/.claude-plugin/plugin.json" ]]; then
  echo "No plugin at $dir" >&2
  exit 2
fi

# A permission rule names an absolute path after //.
exec claude plugin eval "$dir" --scaffold --allow-tools Write Edit "Read(//${dir#/}/**)" "$@"
