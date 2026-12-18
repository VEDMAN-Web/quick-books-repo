#!/usr/bin/env bash
# Updates the live site. The new version is built in a side folder first,
# so the site keeps working during the build, then swapped in.
set -euo pipefail
cd "$(dirname "$0")/.."
before=$(sha1sum package-lock.json | cut -c1-40)
git pull -q
after=$(sha1sum package-lock.json | cut -c1-40)
[ "$before" != "$after" ] && npm ci --no-audit --no-fund --silent
rm -rf .next-new
NEXT_DIST_DIR=.next-new npm run build > ../build.log 2>&1 || { echo "Build failed, live site unchanged. See ../build.log"; exit 1; }
rm -rf .next-old
[ -d .next ] && mv .next .next-old
mv .next-new .next
pm2 restart mirandy-rose --update-env > /dev/null
rm -rf .next-old
echo "Deployed: $(git log --oneline -1)"
