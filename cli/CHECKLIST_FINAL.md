# Checklist final do Hivecode

Use antes de abrir o PR ou cortar uma release `hivecode-vX.Y.Z`.

## Qualidade automatizada

- [ ] `cd cli && bun run verificar` limpo (`tsc`, `biome`, `depcruise`, `knip`, `bun test` sem avisos de `act`)
- [ ] `make fumaca` passa (incluindo `regressaoParte3.test.ts`)
- [ ] `make fumaca-real` validado com chaves reais (≤ 10 requisições, nunca no CI)
- [ ] `make build` gera `dist/hivecode` e `./dist/hivecode --version` responde a versão esperada
- [ ] Contraste WCAG ≥ 4,5:1 validado em todas as paletas (`contrastePaletas.test.ts`)

## Limites do PARA-IA (`cli/PARA-IA-cli.md`)

- [ ] arquivo ≤ 200 linhas, função ≤ 40, complexidade ≤ 10, ≤ 4 parâmetros
- [ ] sem `any`, `!`, `@ts-ignore`, `console.*`, `export default`, `export *`
- [ ] `aplicacao` sem import de `infra`
- [ ] nomes em português; zero comentário no código
- [ ] caminhos restritos à raiz; ambiente filtrado em comandos; segredos fora de log/evento/diálogo/modelo

## Distribuição e segurança

- [ ] Instaladores `cli/scripts/instalar.sh` e `cli/scripts/instalar.ps1` validam `SHA256SUMS` e ignoram `draft`/`prerelease`
- [ ] Workflow `cli-release.yml` gera e publica `SHA256SUMS`; Bun fixado em `cli/.bun-version`
- [ ] Binários compilados com `--no-compile-autoload-dotenv`

## Experiência

- [ ] `hivecode doctor` e `hivecode doctor --ferramentas` orientam chave ausente / recusada / rede / ferramentas
- [ ] `hivecode -c`, `hivecode -r <id>` e `Ctrl+R` retomam sessões com histórico fiel
- [ ] `/ajuda`, `F1` e página `/hivecode` exibem os mesmos atalhos e comandos

## Documentação

- [ ] `cli/README.md`, `documentation/cli_hivecode/README.md` e `DOCUMENTACAO_TECNICA.md` alinhados
- [ ] `cli/CHANGELOG.md` atualizado para a versão da release
- [ ] `ROADMAP.md` e `documentation/progresso/` atualizados (`make progresso`)
- [ ] `documentation/cli_hivecode/ROTEIRO_FUMACA.md` preenchido com data, commit e resultados reais
