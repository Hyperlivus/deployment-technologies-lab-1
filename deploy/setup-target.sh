#!/usr/bin/env bash
# =============================================================================
# setup-target.sh — prepare the target node for containerised deployment
# Run as root on the target VM (Ubuntu 24.04) ONCE before the first deploy.
# Usage: sudo bash setup-target.sh [DEPLOY_USER]
# =============================================================================
set -euo pipefail

DEPLOY_USER="${1:-ubuntu}"
APP_DIR="/opt/mywebapp"
SYSTEMD_UNIT="/etc/systemd/system/mywebapp.service"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

log()  { echo "[$(date '+%H:%M:%S')] $*"; }
die()  { echo "ERROR: $*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || die "Run as root: sudo bash setup-target.sh"

# ── 1. Install Docker ─────────────────────────────────────────────────────────
log "Installing Docker..."
apt-get update -qq
apt-get install -y -qq ca-certificates curl

install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
  https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  > /etc/apt/sources.list.d/docker.list

apt-get update -qq
apt-get install -y -qq \
  docker-ce docker-ce-cli containerd.io docker-compose-plugin

systemctl enable docker
systemctl start docker

# ── 2. Grant docker access to the deploy user ─────────────────────────────────
log "Adding ${DEPLOY_USER} to docker group..."
usermod -aG docker "$DEPLOY_USER"

# ── 3. Create application directory ──────────────────────────────────────────
log "Creating ${APP_DIR}..."
mkdir -p "$APP_DIR"
chown "${DEPLOY_USER}:${DEPLOY_USER}" "$APP_DIR"

# ── 4. Create skeleton .env (secrets must be filled in manually) ──────────────
ENV_FILE="${APP_DIR}/.env"
if [[ ! -f "$ENV_FILE" ]]; then
  log "Creating skeleton ${ENV_FILE} — fill in DB_PASSWORD before first start"
  cat > "$ENV_FILE" <<'ENV'
# Managed by setup-target.sh — do NOT commit this file
DB_NAME=mywebapp
DB_USER=mywebapp
DB_PASSWORD=CHANGEME
APP_IMAGE=ghcr.io/OWNER/REPO:stable
ENV
  chown "${DEPLOY_USER}:${DEPLOY_USER}" "$ENV_FILE"
  chmod 600 "$ENV_FILE"
else
  log "${ENV_FILE} already exists — skipping"
fi

# ── 5. Grant deploy user passwordless systemctl for mywebapp ──────────────────
log "Writing sudoers rule for ${DEPLOY_USER}..."
cat > /etc/sudoers.d/mywebapp-deploy <<SUDOERS
${DEPLOY_USER} ALL=(root) NOPASSWD: \
    /bin/systemctl start mywebapp, \
    /bin/systemctl stop mywebapp, \
    /bin/systemctl restart mywebapp, \
    /bin/systemctl status mywebapp, \
    /bin/systemctl is-active mywebapp
SUDOERS
chmod 440 /etc/sudoers.d/mywebapp-deploy
visudo -cf /etc/sudoers.d/mywebapp-deploy

# ── 6. Install systemd unit ───────────────────────────────────────────────────
log "Installing systemd unit..."
cp "${SCRIPT_DIR}/mywebapp-container.service" "$SYSTEMD_UNIT"
systemctl daemon-reload
systemctl enable mywebapp

# ── Done ──────────────────────────────────────────────────────────────────────
log "=============================================="
log "Target node setup complete."
log ""
log "Next steps:"
log "  1. Edit ${ENV_FILE}:"
log "       DB_PASSWORD=<strong-password>"
log "       APP_IMAGE=ghcr.io/<owner>/<repo>:stable"
log "  2. Copy docker-compose.prod.yml and nginx.conf to ${APP_DIR}/"
log "     (the CD pipeline does this automatically on each deploy)"
log "  3. Start the service for the first time:"
log "       sudo systemctl start mywebapp"
log "=============================================="
