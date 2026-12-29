#!/usr/bin/env bash
# The public site and the web apps run without a local Python server.
set -euo pipefail
cd "$(dirname "$0")/frontend"
if ! node -e '
  const actual = process.versions.node.split(".").map(Number);
  const minimum = require("./package.json").engines.node.replace(/^>=/, "").split(".").map(Number);
  const part = minimum.findIndex((n, i) => actual[i] !== n);
  process.exit(part !== -1 && actual[part] < minimum[part] ? 1 : 0);
'; then
  printf '%s\n' 'Update the Node.js LTS release in .nvmrc to meet the frontend package requirement.' >&2
  exit 1
fi
if [ ! -x node_modules/.bin/astro ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm ci
fi
exec npm run dev -- "$@"
