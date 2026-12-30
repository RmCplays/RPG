#!/bin/bash
# bash tools/publish.sh "message": raise the version shown in the menu by 0.0.1, build, stamp the version, play-test, commit and push to main (GitHub Pages)
set -e
cd "$(dirname "$0")/.."
git fetch -q origin main; node tools/version.mjs "$V"; node tools/build.mjs; sed -i "s#src=\"game.js[^\"]*\"#src=\"game.js?v=$(date +%s)\"#" index.html
node tools/serve.mjs 8124 & S=$!; trap 'kill $S' EXIT; sleep 1
timeout 90 node tools/smoke.cjs "http://localhost:8124/?pre=low" /tmp/smoke.png | tee /tmp/smoke.log
if ! grep -q ready /tmp/smoke.log || grep -q "ERR\|^C " /tmp/smoke.log; then echo ABORTED; exit 1; fi
git add -A; git commit -m "$1"; git push origin HEAD:main
