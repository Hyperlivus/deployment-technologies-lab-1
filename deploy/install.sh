#!/usr/bin/env bash
# =============================================================================
# mywebapp — automated deployment script
# N=21  |  V2=2 (PostgreSQL, YAML config)  |  V3=1 (Notes Service)  |  V5=2 (port 5200)
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(dirname "$SCRIPT_DIR")"

APP_SRC="${REPO_ROOT}/app"
APP_DIR="/opt/mywebapp"
CONFIG_DIR="/etc/mywebapp"
SYSTEMD_DIR="/etc/systemd/system"
NGINX_AVAILABLE="/etc/nginx/sites-available"
NGINX_ENABLED="/etc/nginx/sites-enabled"

APP_USER="mywebapp"
APP_PORT="5200"
DB_NAME="mywebapp"
DB_USER="mywebapp"
DEFAULT_PASSWORD="12345678"
GRADEBOOK_N="21"

log() { echo "[$(date '+%H:%M:%S')] $*"; }
die() { echo "ERROR: $*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || die "Run this script as root (sudo bash install.sh)"

# ── 1. System packages ────────────────────────────────────────────────────────
log "Installing system packages..."
apt-get update -qq

# Node.js 20.x via NodeSource
if ! command -v node &>/dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
fi

DEBIAN_FRONTEND=noninteractive apt-get install -y -qq \
    nodejs \
    nginx \
    postgresql \
    openssl \
    sudo \
    curl

# ── 2. Create users ───────────────────────────────────────────────────────────
log "Creating users..."

create_login_user() {
    local name="$1" extra_groups="${2:-}"
    if ! id -u "$name" &>/dev/null; then
        useradd -m -s /bin/bash "$name"
    fi
    echo "${name}:${DEFAULT_PASSWORD}" | chpasswd
    chage -d 0 "$name"   # force password change on first login
    [[ -n "$extra_groups" ]] && usermod -aG "$extra_groups" "$name"
}

create_login_user student  sudo
create_login_user teacher  sudo
create_login_user operator

if ! id -u "$APP_USER" &>/dev/null; then
    useradd -r -s /usr/sbin/nologin -d "$APP_DIR" "$APP_USER"
fi

# ── 3. PostgreSQL ─────────────────────────────────────────────────────────────
log "Configuring PostgreSQL..."
systemctl enable postgresql --quiet
systemctl start  postgresql

DB_PASSWORD="$(openssl rand -base64 32 | tr -dc 'A-Za-z0-9' | head -c 32)"

if sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='${DB_USER}'" | grep -q 1; then
    sudo -u postgres psql -c "ALTER USER ${DB_USER} WITH PASSWORD '${DB_PASSWORD}';"
else
    sudo -u postgres psql -c "CREATE USER ${DB_USER} WITH PASSWORD '${DB_PASSWORD}';"
fi

sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1 \
    || sudo -u postgres psql -c "CREATE DATABASE ${DB_NAME} OWNER ${DB_USER};"

# ── 4. Deploy application ─────────────────────────────────────────────────────
log "Deploying application to ${APP_DIR}..."
mkdir -p "$APP_DIR"
cp -r "${APP_SRC}/." "$APP_DIR/"
chown -R "${APP_USER}:${APP_USER}" "$APP_DIR"

# ── 5. Install Node dependencies and build ────────────────────────────────────
log "Installing npm dependencies and building..."
cd "$APP_DIR"
npm install --omit=dev --silent
npm run build --silent

# ── 6. Configuration file ─────────────────────────────────────────────────────
log "Writing ${CONFIG_DIR}/config.yaml..."
mkdir -p "$CONFIG_DIR"
cat > "${CONFIG_DIR}/config.yaml" <<EOF
host: 127.0.0.1
port: ${APP_PORT}

database:
  host: 127.0.0.1
  port: 5432
  name: ${DB_NAME}
  user: ${DB_USER}
  password: ${DB_PASSWORD}
EOF
chown "${APP_USER}:${APP_USER}" "${CONFIG_DIR}/config.yaml"
chmod 640 "${CONFIG_DIR}/config.yaml"

# ── 7. systemd ────────────────────────────────────────────────────────────────
log "Installing systemd units..."
cp "${SCRIPT_DIR}/mywebapp.socket"  "${SYSTEMD_DIR}/"
cp "${SCRIPT_DIR}/mywebapp.service" "${SYSTEMD_DIR}/"
systemctl daemon-reload
systemctl enable mywebapp.socket  --quiet
systemctl enable mywebapp.service --quiet
systemctl start  mywebapp.socket
systemctl start  mywebapp.service

# ── 8. Nginx ──────────────────────────────────────────────────────────────────
log "Configuring nginx..."
cp "${SCRIPT_DIR}/nginx-mywebapp.conf" "${NGINX_AVAILABLE}/mywebapp"
ln -sf "${NGINX_AVAILABLE}/mywebapp"   "${NGINX_ENABLED}/mywebapp"
rm -f "${NGINX_ENABLED}/default"
nginx -t
systemctl enable nginx --quiet
systemctl restart nginx

# ── 9. Operator sudo rules ────────────────────────────────────────────────────
log "Writing sudo rules for operator..."
cat > /etc/sudoers.d/operator <<'SUDOERS'
operator ALL=(root) NOPASSWD: \
    /bin/systemctl start mywebapp, \
    /bin/systemctl stop mywebapp, \
    /bin/systemctl restart mywebapp, \
    /bin/systemctl status mywebapp, \
    /bin/systemctl reload nginx
SUDOERS
chmod 440 /etc/sudoers.d/operator
visudo -cf /etc/sudoers.d/operator

# ── 10. Gradebook ─────────────────────────────────────────────────────────────
log "Creating /home/student/gradebook..."
echo "$GRADEBOOK_N" > /home/student/gradebook
chown student:student /home/student/gradebook
chmod 644 /home/student/gradebook

# ── 11. Lock default system user ──────────────────────────────────────────────
log "Locking default system users..."
for candidate in ubuntu debian vagrant pi; do
    if id -u "$candidate" &>/dev/null 2>&1; then
        usermod -L "$candidate"
        log "  Locked: $candidate"
    fi
done

# ── Done ──────────────────────────────────────────────────────────────────────
log "=============================================="
log "Installation complete!"
log "  App:   http://127.0.0.1:${APP_PORT}"
log "  Proxy: http://<VM-IP>:80"
log "Users (default password ${DEFAULT_PASSWORD}, must change on first login):"
log "  student  — sudo"
log "  teacher  — sudo"
log "  operator — restricted sudo"
log "=============================================="
