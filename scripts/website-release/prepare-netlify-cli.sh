#!/usr/bin/env bash
# Install a reviewed, locked CLI without deployment credentials.
set -euo pipefail
if [[ -v NETLIFY_AUTH_TOKEN ]]; then
  printf '%s\n' 'Refusing to prepare tooling with deploy credentials in scope.' >&2
  exit 1
fi
src="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
dest="${1:?Supply a new CLI directory}"
mkdir -- "$dest"
cp -- "$src/netlify-cli/package.json" "$src/netlify-cli/package-lock.json" "$dest/"
npm ci --prefix "$dest" --ignore-scripts --no-audit --no-fund
npm audit --prefix "$dest" --audit-level=high
node -e 'const p=require(process.argv[1]);if(p.version!=="27.22.0")process.exit(1)' "$dest/node_modules/netlify-cli/package.json"
mkdir -- "$dest/.cli-config"
help="$(XDG_CONFIG_HOME="$dest/.cli-config" "$dest/node_modules/.bin/netlify" deploy --help)"
for flag in --no-build --functions --json; do
  grep -Fq -- "$flag" <<<"$help"
done
sha256sum "$dest/package-lock.json"
