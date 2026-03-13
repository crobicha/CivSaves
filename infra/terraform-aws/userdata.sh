#!/bin/bash
set -euo pipefail

# ─── System ────────────────────────────────────────────────────────────────────
apt-get update -y
apt-get install -y curl git nginx certbot python3-certbot-nginx

# ─── Node.js 20 ────────────────────────────────────────────────────────────────
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
npm install -g pm2

# ─── App user ──────────────────────────────────────────────────────────────────
useradd -m -s /bin/bash app || true
mkdir -p /home/app/civ5saves
chown app:app /home/app/civ5saves

# ─── Environment ──────────────────────────────────────────────────────────────
cat > /home/app/civ5saves/.env.local << 'ENVEOF'
DATABASE_URL="${db_url}"
AUTH_SECRET="REPLACE_WITH_OPENSSL_RAND_BASE64_32"
AUTH_GITHUB_ID="REPLACE_ME"
AUTH_GITHUB_SECRET="REPLACE_ME"
STORAGE_ENDPOINT="https://s3.amazonaws.com"
STORAGE_REGION="${s3_region}"
STORAGE_ACCESS_KEY_ID="${s3_access_key}"
STORAGE_SECRET_ACCESS_KEY="${s3_secret_key}"
STORAGE_BUCKET="${s3_bucket}"
STORAGE_PUBLIC_URL="https://${s3_bucket}.s3.amazonaws.com"
NEXT_PUBLIC_APP_URL="https://REPLACE_WITH_YOUR_DOMAIN"
ENVEOF
chown app:app /home/app/civ5saves/.env.local
chmod 600 /home/app/civ5saves/.env.local

# ─── nginx ────────────────────────────────────────────────────────────────────
cat > /etc/nginx/sites-available/civ5saves << 'NGINXEOF'
server {
    listen 80;
    server_name _;

    client_max_body_size 25M;

    location / {
        proxy_pass         http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection 'upgrade';
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
NGINXEOF

ln -sf /etc/nginx/sites-available/civ5saves /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

# ─── PM2 startup ──────────────────────────────────────────────────────────────
sudo -u app pm2 startup systemd -u app --hp /home/app
# App is deployed separately via CI; PM2 config is created by deploy script.
