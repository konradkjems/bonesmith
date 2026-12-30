#!/bin/sh
# Copies the Bonesmith skills to where a coding agent reads them: .claude/skills here, or the folder given. Deletes nothing.
#   curl -fsSL https://raw.githubusercontent.com/konradkjems/bonesmith/main/install.sh | sh
#   curl -fsSL https://raw.githubusercontent.com/konradkjems/bonesmith/main/install.sh | sh -s -- ~/.claude/skills
set -eu
main() {
  to=${1:-.claude/skills}
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  curl -fsSL "${BONESMITH_URL:-https://codeload.github.com/konradkjems/bonesmith/tar.gz/refs/heads/main}" -o "$tmp/b.tgz"
  tar -xzf "$tmp/b.tgz" -C "$tmp"
  mkdir -p "$to"
  cp -R "$tmp"/*/skills/. "$to/"
  echo "The Bonesmith skills are in $to"
  echo 'Next, ask your agent: "Use the studio skill. Make a small game where ..."'
}
main "$@"
