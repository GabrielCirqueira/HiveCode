# Backup e chave mestra

A chave mestra não entra no repositório nem no mesmo lugar do dump do banco. Sem ela, o dump restaura as linhas, mas as chaves do cofre continuam ilegíveis.

## Gerar

Fora do repositório, em duas cópias que não viajam com o banco:

```bash
openssl rand -base64 32
```

Uma cópia fica no `.env.prod` do servidor (`HIVECODE_CHAVE_MESTRA`). A outra fica fora da VPS. A senha do backup (`HIVECODE_BACKUP_SENHA`) também fica só no ambiente do root, não no git.

## Backup

No host, todo dia:

```bash
30 3 * * * cd /opt/hivecode && HIVECODE_BACKUP_SENHA="$SENHA" bash scripts/backup.sh
```

Com a senha definida, `scripts/backup.sh` grava `db_AAAAMMDD_HHMMSS.sql.gz.enc` em `/var/backups/hivecode` e apaga arquivos com mais de 7 dias. `make backup-db` chama o mesmo script.

## Restaurar

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -pass env:HIVECODE_BACKUP_SENHA -in db_AAAAMMDD_HHMMSS.sql.gz.enc \
  | gzip -dc \
  | docker compose -f devops/docker-compose.prod.yaml exec -T database \
      sh -c 'mysql -u "$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'
```

Confirme que `HIVECODE_CHAVE_MESTRA` do ambiente é a mesma que cifrou aquele banco. Aí as chaves do cofre voltam a abrir. Se a chave mestra mudou de propósito, use `php bin/console hivecode:cofre:rotacionar-chave-mestra` com a chave antiga e a nova, e só então descarte a antiga.

## Perder a chave mestra

Não há recuperação das chaves cifradas. O usuário precisa gravar as chaves de provedor de novo. O restante da conta (sessões, relatórios, dispositivos) continua no banco.
