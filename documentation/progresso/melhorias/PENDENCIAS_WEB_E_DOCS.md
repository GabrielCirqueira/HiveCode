# Pendências fora do escopo do CLI (`web/`, `scripts/` e documentação geral)

Registro dos apontamentos do relatório externo (`analise_completa_hivecode.md`) que pertencem a outras frentes do repositório HiveCode e não fazem parte do Roadmap Parte 3 do CLI (tópicos 61–80):

1. **Plataforma Web (`web/`):**
   - Conferir a URL de refresh do JWT na camada de autenticação do frontend.
   - Tratar corretamente erros HTTP `422` no componente `ModalAuth`.
   - Verificar dependência `date-fns` ausente ou não declarada onde utilizada.
   - Revisar regex de validação de `username` para consistência entre frontend e backend.
2. **Docker, Scripts e Infraestrutura (`scripts/`, `Dockerfile.prod`):**
   - Corrigir referências legadas `cli/` → `scripts/` onde aplicável.
   - Revisar `Dockerfile.prod` e `scripts/update.sh` para reprodutibilidade e tratamento de erro.
3. **Documentação geral do monorepo:**
   - Alinhar eventuais contradições entre documentos antigos da raiz e do backend/frontend.
   - Verificar codificação UTF-8 consistente em todos os arquivos markdown fora de `cli/`.
