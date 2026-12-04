# Checklist final do Hivecode

Use antes de abrir o PR ou cortar uma release `hivecode-vX.Y.Z`.

## Qualidade automatizada

- [ ] `cd cli && bun run verificar` limpo
- [ ] `make fumaca` passa
- [ ] `make build` gera `dist/hivecode` e `./dist/hivecode --version` responde

## Limites do PARA-IA (`cli/PARA-IA-cli.md`)

- [ ] arquivo ≤ 200 linhas, função ≤ 40, complexidade ≤ 10, ≤ 4 parâmetros
- [ ] sem `any`, `!`, `@ts-ignore`, `console.*`, `export default`, `export *`
- [ ] `aplicacao` sem import de `infra`
- [ ] nomes em português; zero comentário no código
- [ ] caminhos restritos à raiz; segredos fora de log/evento/modelo

## Experiência

- [ ] `hivecode doctor` orienta chave ausente / recusada / rede
- [ ] erros tipados dizem o que fazer (`.env`, `providers.json`, `doctor`)
- [ ] tempo de montagem aparece no modo REPL e nos logs
- [ ] instalação: `cli/scripts/instalar.sh` e página `/hivecode`

## Documentação

- [ ] `cli/README.md` e `documentation/cli_hivecode/README.md` alinhados
- [ ] `ROADMAP.md` e `documentation/progresso/` atualizados (`make progresso`)
- [ ] roteiro manual em `documentation/cli_hivecode/ROTEIRO_FUMACA.md` se validou provedores reais
