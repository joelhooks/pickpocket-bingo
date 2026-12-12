#!/usr/bin/env bash
# This repo is public. Refuse a push whose tree carries private desk or agent
# state, so a stray `git add` can't publish it. Harm without it: private Brain
# notes, Muster state or local credentials on GitHub.
set -euo pipefail

blocked='(^|/)(\.brain/|BRAIN\.md$|\.pi/(notes-bridge|muster)/|\.pi-subagents/|\.agent[-_]sources/|\.muster/|\.seo/|\.alchemy/|\.env($|\.)|.*\.pem$)'

found="$(git ls-files | grep -E "$blocked" || true)"

if [ -n "$found" ]; then
  echo "public-guard: refused. These paths must never be in this public repo:" >&2
  echo "$found" >&2
  echo "Remove them from the index (git rm --cached <path>), commit, then push again." >&2
  exit 1
fi
