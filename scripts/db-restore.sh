#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

COMPOSE_DEV_CMD=${COMPOSE_DEV_CMD:-"docker compose --env-file devops/ports.env -f devops/docker-compose.yaml"}

if [[ $# -eq 0 ]]; then
  echo "Usage: make db-restore ARGS=\"path/to/backup.sql\""
  exit 1
fi

FILE=$1

if [[ ! -f "$FILE" ]]; then
  echo "❌ File '$FILE' not found!"
  exit 1
fi

echo "⚠️  Restoring database from '$FILE'... This will OVERWRITE existing data!"
echo "Dropping and recreating 'hivecode' database..."
$COMPOSE_DEV_CMD exec -T database mysql -u root -proot -e "DROP DATABASE IF EXISTS hivecode; CREATE DATABASE hivecode;"

echo "Running SQL dump..."
cat "$FILE" | $COMPOSE_DEV_CMD exec -T database mysql -u hivecode -phivecode hivecode

echo "✅ Database restore complete!"
