#!/bin/sh
set -eu
base=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
for candidate in "$(command -v node || true)" "/opt/homebrew/bin/node" "/usr/local/bin/node" "/Applications/ChatGPT.app/Contents/Resources/node"; do
  if test -x "$candidate" && "$candidate" -p 'typeof WebSocket === "function" && Number(process.versions.node.split(".")[0]) >= 22' | /usr/bin/grep -qx true; then
    if test "$#" -gt 0; then
      exec "$candidate" "$base/cosmo-dual.mjs" "$@"
    fi
    "$candidate" "$base/cosmo-dual.mjs" install
    exec "$candidate" "$base/cosmo-dual.mjs" open
  fi
done
printf '%s\n' '需要 Node.js 22 或更新版本。'
exit 1
