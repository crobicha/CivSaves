#!/bin/bash
# deploy.sh — build and deploy Next.js app to EC2
# Usage: APP_HOST=1.2.3.4 ./scripts/deploy.sh
set -euo pipefail

APP_HOST="${APP_HOST:?Set APP_HOST to your EC2 public IP}"
APP_USER="${APP_USER:-app}"
APP_DIR="/home/$APP_USER/civ5saves"
SSH_KEY="${SSH_KEY:-~/.ssh/id_rsa}"

echo "▶ Building locally…"
npm run build

echo "▶ Syncing to $APP_HOST…"
rsync -az --exclude node_modules --exclude .git \
  -e "ssh -i $SSH_KEY -o StrictHostKeyChecking=no" \
  . "$APP_USER@$APP_HOST:$APP_DIR/"

echo "▶ Installing dependencies and migrating…"
ssh -i "$SSH_KEY" "$APP_USER@$APP_HOST" bash << REMOTE
  cd $APP_DIR
  npm ci --omit=dev
  node -r dotenv/config db/migrate.mjs
  pm2 reload civ5saves --update-env || pm2 start "npm start" --name civ5saves
  pm2 save
REMOTE

echo "✓ Deployed to http://$APP_HOST"
