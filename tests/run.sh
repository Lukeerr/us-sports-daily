#!/bin/sh
# 两个版本都跑一遍：sh tests/run.sh
set -e
cd "$(dirname "$0")/.."
for v in classic-red us-dark; do
  echo "== $v"
  node tests/data.test.js "$PWD/$v"
  node tests/live.test.js "$PWD/$v"
  node tests/box.test.js "$PWD/$v"
done
