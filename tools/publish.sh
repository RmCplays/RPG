#!/bin/bash
# bash tools/publish.sh "message": commit the sources, bring in the latest main (other work may have been published meanwhile),
# raise the version shown in the menu by 0.0.1, rebuild game.js from the joined sources, play-test, and push to main (GitHub Pages)
set -e
cd "$(dirname "$0")/.."
git add -A; git diff --cached --quiet || git commit -qm "$1"
git fetch -q origin main
if ! git merge -q --no-edit origin/main; then
 for f in game.js index.html package.json package-lock.json; do if git diff --name-only --diff-filter=U | grep -qx "$f"; then git checkout --theirs "$f"; git add "$f"; fi; done
 if git diff --name-only --diff-filter=U | grep .; then echo "ABORTED: resolve the files above, commit, and run again"; exit 1; fi
 git commit -q --no-edit
fi
node tools/version.mjs "$V"; node tools/build.mjs; sed -i "s#src=\"game.js[^\"]*\"#src=\"game.js?v=$(date +%s)\"#" index.html
node tools/serve.mjs 8124 & S=$!; trap 'kill $S' EXIT; sleep 1
timeout 90 node tools/smoke.cjs "http://localhost:8124/?pre=low" /tmp/smoke.png | tee /tmp/smoke.log
if ! grep -q ready /tmp/smoke.log || grep -q "ERR\|^C " /tmp/smoke.log; then echo ABORTED; exit 1; fi
git add -A; git commit -qm "$1"
# someone else published during the test: join their work and go again
if ! git push origin HEAD:main; then N=$((${N:-0}+1)); [ $N -gt 5 ] && { echo "ABORTED: push refused"; exit 1; }; kill $S; trap - EXIT; N=$N exec bash "$0" "$1"; fi
