#!/bin/sh
set -e

# Generate config from environment variables.
# Written to /tmp since the container runs as a non-root user.
export MYWEBAPP_CONFIG="/tmp/config.yaml"

cat > "$MYWEBAPP_CONFIG" <<EOF
host: 0.0.0.0
port: ${APP_PORT:-5200}

database:
  host: ${DB_HOST:-db}
  port: ${DB_PORT:-5432}
  name: ${DB_NAME:-mywebapp}
  user: ${DB_USER:-mywebapp}
  password: ${DB_PASSWORD:?DB_PASSWORD env variable is required}
EOF

echo "Running database migration..."
node /app/dist/db/migrate.js

echo "Starting application..."
exec node /app/dist/index.js
