SHELL := /bin/bash

ENTRY := packages/executavel/src/principal.ts
DIST := dist

.PHONY: help verificar testar formatar build build-linux build-macos build-windows build-all progresso sincronizar-versao fumaca fumaca-real

help: ## Listar comandos disponíveis do Hivecode
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-18s\033[0m %s\n", $$1, $$2}'

verificar: ## Rodar tsc, biome, depcruise, knip e testes
	bun run verificar

testar: ## Executar testes automatizados
	bun test

formatar: ## Formatar e corrigir lint com Biome
	bun run formatar

sincronizar-versao: ## Sincronizar package.json e VERSAO_DO_HIVECODE (make sincronizar-versao V=0.2.0)
	bun run scripts/sincronizar-versao.ts $(V)

build: ## Compilar binário do host atual
	mkdir -p $(DIST)
	bun build $(ENTRY) --compile --no-compile-autoload-dotenv --outfile $(DIST)/hivecode

build-linux: ## Compilar binários Linux x64 e arm64
	mkdir -p $(DIST)
	bun build $(ENTRY) --compile --no-compile-autoload-dotenv --target=bun-linux-x64 --outfile $(DIST)/hivecode-linux-x64
	bun build $(ENTRY) --compile --no-compile-autoload-dotenv --target=bun-linux-arm64 --outfile $(DIST)/hivecode-linux-arm64

build-macos: ## Compilar binários macOS x64 e arm64
	mkdir -p $(DIST)
	bun build $(ENTRY) --compile --no-compile-autoload-dotenv --target=bun-darwin-x64 --outfile $(DIST)/hivecode-darwin-x64
	bun build $(ENTRY) --compile --no-compile-autoload-dotenv --target=bun-darwin-arm64 --outfile $(DIST)/hivecode-darwin-arm64

build-windows: ## Compilar binário Windows x64
	mkdir -p $(DIST)
	bun build $(ENTRY) --compile --no-compile-autoload-dotenv --target=bun-windows-x64 --outfile $(DIST)/hivecode-windows-x64.exe

build-all: build-linux build-macos build-windows ## Compilar todos os alvos de release

fumaca: ## Rodar o roteiro de fumaça automatizado (pool + edição)
	bun test packages/core/src/aplicacao/agente/roteiroDeFumaca.test.ts packages/core/src/aplicacao/agente/regressaoParte3.test.ts

fumaca-real: ## Rodar roteiro mínimo contra provedores reais (máx. 10 requisições, nunca no CI)
	bun run scripts/executar-fumaca-real.ts

progresso: ## Sincronizar ROADMAP.md com documentation/progresso/
	cd .. && python3 scripts/update_roadmap.py
