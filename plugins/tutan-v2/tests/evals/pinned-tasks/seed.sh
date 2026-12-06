#!/usr/bin/env bash
# Lays the Taskdeck app the request is about into the empty workspace.
set -euo pipefail
cp -R "$(dirname "$0")/../taskdeck/." .
