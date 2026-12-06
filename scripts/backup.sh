#!/usr/bin/env bash

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

BACKUP_DIR="/var/backups/hivecode"
RETENTION_DAYS=7
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
mkdir -p "$BACKUP_DIR"

dump() {
    docker compose -f "$PROJECT_ROOT/devops/docker-compose.prod.yaml" exec -T database \
        sh -c 'mysqldump -u $MYSQL_USER -p$MYSQL_PASSWORD $MYSQL_DATABASE'
}

if [ -n "${HIVECODE_BACKUP_SENHA:-}" ]; then
    FILENAME="$BACKUP_DIR/db_$TIMESTAMP.sql.gz.enc"
    dump | gzip | openssl enc -aes-256-cbc -pbkdf2 -salt -pass env:HIVECODE_BACKUP_SENHA -out "$FILENAME"
else
    FILENAME="$BACKUP_DIR/db_$TIMESTAMP.sql.gz"
    echo "HIVECODE_BACKUP_SENHA ausente: o arquivo ficou só compactado."
    dump | gzip > "$FILENAME"
fi

find "$BACKUP_DIR" -name "db_*" -mtime +$RETENTION_DAYS -delete

echo "✅ Backup criado: $FILENAME (Retenção: $RETENTION_DAYS dias)"
ls -lh "$BACKUP_DIR"
