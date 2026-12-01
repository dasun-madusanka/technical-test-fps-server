#!/usr/bin/env bash
# One-shot provisioning for a fresh Ubuntu 22.04 / 24.04 VPS.
#   curl -fsSL <raw url of this file> -o setup.sh && sudo bash setup.sh <GAME_HOST> <REPO_URL>
# Example:
#   sudo bash setup.sh 129-146-12-34.sslip.io https://github.com/you/technical-test-fps-server.git
set -euo pipefail

GAME_HOST="${1:?usage: setup-ubuntu.sh <GAME_HOST> <REPO_URL>}"
REPO_URL="${2:?usage: setup-ubuntu.sh <GAME_HOST> <REPO_URL>}"
APP_USER="${SUDO_USER:-ubuntu}"
APP_DIR="/home/${APP_USER}/fps-game-server"

echo "==> Updating packages"
apt-get update -y
DEBIAN_FRONTEND=noninteractive apt-get upgrade -y
apt-get install -y curl git ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https iptables-persistent

echo "==> Installing Node.js 22 LTS"
if ! command -v node >/dev/null || [[ "$(node -v)" != v22* ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
npm install -g pm2

echo "==> Installing Caddy (automatic HTTPS reverse proxy)"
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

echo "==> Opening ports 80/443 in the OS firewall (Oracle images block them by default)"
for port in 80 443; do
  iptables -C INPUT -p tcp -m state --state NEW --dport "$port" -j ACCEPT 2>/dev/null || \
    iptables -I INPUT 6 -p tcp -m state --state NEW --dport "$port" -j ACCEPT
done
netfilter-persistent save

echo "==> Fetching the game server"
if [[ -d "$APP_DIR/.git" ]]; then
  sudo -u "$APP_USER" git -C "$APP_DIR" pull --ff-only
else
  sudo -u "$APP_USER" git clone "$REPO_URL" "$APP_DIR"
fi
cd "$APP_DIR"
if [[ ! -f .env ]]; then
  cp .env.example .env
  chown "$APP_USER":"$APP_USER" .env
  chmod 600 .env
  echo ""
  echo "!!  Edit $APP_DIR/.env now (JWT_SECRET + CLIENT_ORIGIN), then re-run this script."
  exit 0
fi
sudo -u "$APP_USER" npm ci
sudo -u "$APP_USER" npm run build

echo "==> Starting with PM2"
sudo -u "$APP_USER" pm2 startOrReload deploy/ecosystem.config.cjs
sudo -u "$APP_USER" pm2 save
env PATH="$PATH" pm2 startup systemd -u "$APP_USER" --hp "/home/$APP_USER" >/dev/null

echo "==> Configuring Caddy for $GAME_HOST"
sed "s/GAME_HOST/${GAME_HOST}/" deploy/Caddyfile.example > /etc/caddy/Caddyfile
systemctl reload caddy || systemctl restart caddy

echo ""
echo "Done. Check: curl https://${GAME_HOST}/health"
echo "Then set NEXT_PUBLIC_GAME_SERVER_URL=https://${GAME_HOST} in Vercel and redeploy."
