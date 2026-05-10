#!/usr/bin/env bash
# =============================================================================
# setup-runner.sh — prepare a fresh Ubuntu 24.04 VM as a GitHub Actions
#                   self-hosted runner.
#
# This script installs dependencies only.
# The runner REGISTRATION (--token) must be done manually — see README.
#
# Usage: sudo bash scripts/setup-runner.sh [RUNNER_USER]
# =============================================================================
set -euo pipefail

RUNNER_USER="${1:-ubuntu}"
RUNNER_DIR="/home/${RUNNER_USER}/actions-runner"

log() { echo "[$(date '+%H:%M:%S')] $*"; }
die() { echo "ERROR: $*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || die "Run as root: sudo bash scripts/setup-runner.sh"

# ── 1. System packages ────────────────────────────────────────────────────────
log "Installing system packages..."
apt-get update -qq
apt-get install -y -qq \
  curl jq git unzip ca-certificates openssh-client shellcheck \
  python3-pip

# ── 2. yamllint (for lint job) ────────────────────────────────────────────────
log "Installing yamllint..."
pip3 install --quiet yamllint

# ── 3. Docker (needed for build-push job if runner builds images) ─────────────
if ! command -v docker &>/dev/null; then
  log "Installing Docker..."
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
  usermod -aG docker "$RUNNER_USER"
else
  log "Docker already installed — skipping"
fi

# ── 4. Download GitHub Actions Runner ─────────────────────────────────────────
log "Downloading GitHub Actions Runner..."
RUNNER_VERSION=$(curl -s \
  https://api.github.com/repos/actions/runner/releases/latest \
  | jq -r '.tag_name' | sed 's/v//')

sudo -u "$RUNNER_USER" bash -c "
  mkdir -p '${RUNNER_DIR}'
  cd '${RUNNER_DIR}'
  curl -fsSL -o runner.tar.gz \
    'https://github.com/actions/runner/releases/download/v${RUNNER_VERSION}/actions-runner-linux-x64-${RUNNER_VERSION}.tar.gz'
  tar xzf runner.tar.gz
  rm runner.tar.gz
"

# ── Done ──────────────────────────────────────────────────────────────────────
log "=============================================="
log "Runner dependencies installed."
log ""
log "Next — register the runner manually as '${RUNNER_USER}':"
log ""
log "  cd ${RUNNER_DIR}"
log "  ./config.sh \\"
log "    --url https://github.com/YOUR_USERNAME/YOUR_REPO \\"
log "    --token YOUR_ONE_TIME_TOKEN \\"
log "    --name my-deploy-runner \\"
log "    --labels 'self-hosted,linux,deploy' \\"
log "    --unattended"
log ""
log "  # Install as a systemd service:"
log "  sudo ./svc.sh install && sudo ./svc.sh start"
log ""
log "Get the token from:"
log "  GitHub → Settings → Actions → Runners → New self-hosted runner"
log "=============================================="
