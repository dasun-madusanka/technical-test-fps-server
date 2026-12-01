#!/usr/bin/env bash
# Pull the latest code and hot-reload the server (run on the VPS as the app user).
set -euo pipefail
cd "$(dirname "$0")/.."
git pull --ff-only
npm ci
npm run build
pm2 reload fps-game-server
pm2 status fps-game-server
