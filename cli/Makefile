SHELL := /bin/bash

.PHONY: help verificar testar formatar build progresso

help: ## Listar comandos disponíveis do Hivecode
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-18s\033[0m %s\n", $$1, $$2}'

verificar: ## Rodar tsc, biome, depcruise, knip e testes
	bun run verificar

testar: ## Executar testes automatizados
	bun test

formatar: ## Formatar e corrigir lint com Biome
	bun run formatar

build: ## Compilar binário único do Hivecode
	mkdir -p dist
	bun build packages/executavel/src/principal.ts --compile --outfile dist/hivecode

progresso: ## Sincronizar ROADMAP.md com documentation/progresso/
	cd .. && python3 scripts/update_roadmap.py

