#!/usr/bin/env bash
# =============================================================================
# verify.sh — post-deploy verification
# Runs on the self-hosted runner after "deploy" job completes.
# Required env vars: TARGET_HOST
# Optional env vars: TARGET_SSH_HOST, TARGET_SSH_USER, TARGET_SSH_PORT, TARGET_SSH_KEY
# =============================================================================
set -uo pipefail

TARGET_HOST="${TARGET_HOST:?TARGET_HOST env var is required}"
BASE_URL="http://${TARGET_HOST}"
PASS=0
FAIL=0
EXIT_CODE=0

# ── Helpers ───────────────────────────────────────────────────────────────────

pass() { echo "[PASS] $*"; ((PASS++)) || true; }
fail() { echo "[FAIL] $*"; ((FAIL++)) || true; EXIT_CODE=1; }

check_http() {
  local desc="$1" url="$2" expected="$3"
  local actual
  actual=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "$url" 2>/dev/null || echo "000")
  if [[ "$actual" == "$expected" ]]; then
    pass "$desc (HTTP $actual)"
  else
    fail "$desc — expected HTTP $expected, got $actual"
  fi
}

check_header() {
  local desc="$1" url="$2" pattern="$3"
  local headers
  headers=$(curl -s -I --max-time 10 "$url" 2>/dev/null || true)
  if echo "$headers" | grep -qi "$pattern"; then
    pass "$desc"
  else
    fail "$desc — pattern '$pattern' not found in response headers"
  fi
}

# ── HTTP checks (via nginx on port 80) ────────────────────────────────────────

echo "=== Verification: ${BASE_URL} ==="
echo ""

check_http  "GET /       → 200 (root endpoint proxied)"         "${BASE_URL}/"            "200"
check_http  "GET /notes  → 200 (notes endpoint proxied)"        "${BASE_URL}/notes"        "200"
check_http  "GET /health/alive → 404 (blocked by nginx)"        "${BASE_URL}/health/alive" "404"

check_header "nginx is the edge server (Server: nginx header)"  "${BASE_URL}/" "server:.*nginx"

# ── SSH check: systemd service state ─────────────────────────────────────────

if [[ -n "${TARGET_SSH_HOST:-}" && -n "${TARGET_SSH_USER:-}" && -n "${TARGET_SSH_KEY:-}" ]]; then
  KEY_FILE=$(mktemp)
  chmod 600 "$KEY_FILE"
  printf '%s' "${TARGET_SSH_KEY}" > "$KEY_FILE"

  SERVICE_STATUS=$(ssh -i "$KEY_FILE" \
    -o StrictHostKeyChecking=no \
    -o BatchMode=yes \
    -p "${TARGET_SSH_PORT:-22}" \
    "${TARGET_SSH_USER}@${TARGET_SSH_HOST}" \
    "sudo systemctl is-active mywebapp 2>/dev/null || echo inactive")

  rm -f "$KEY_FILE"

  if [[ "$SERVICE_STATUS" == "active" ]]; then
    pass "systemd unit 'mywebapp' is active"
  else
    fail "systemd unit 'mywebapp' is NOT active (status: ${SERVICE_STATUS})"
  fi
else
  echo "[SKIP] SSH service check — TARGET_SSH_HOST/USER/KEY not set"
fi

# ── Summary ───────────────────────────────────────────────────────────────────

echo ""
echo "=== Results: ${PASS} passed, ${FAIL} failed ==="
exit $EXIT_CODE
