#!/bin/sh
set -eu

# 持久卷首次启动时自动初始化内容、公开版简历与媒体目录。
if [ ! -f "${DATA_DIR:-/data}/drafts/store.json" ]; then
  echo "[portfolio] Initializing content volume at ${DATA_DIR:-/data} ..."
  node scripts/seed.mjs
fi

exec node dist/server/entry.mjs
