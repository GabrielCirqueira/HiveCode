# Progresso do Roadmap

> [!IMPORTANT]
> Sempre que detalhar um tópico concluído, atualize também [FRONTEND.md](../stack/FRONTEND.md) e/ou [BACKEND.md](../stack/BACKEND.md) conforme o lado alterado.
> Melhorias pontuais ficam em [MELHORIAS.md](melhorias/MELHORIAS.md).

> Os detalhes de cada tópico estão nos arquivos paginados desta pasta:
> - **Tópicos 1+** → [PROGRESSO_ROADMAP_1.md](PROGRESSO_ROADMAP_1.md)
> - **Tópicos 21+** → [PROGRESSO_ROADMAP_2.md](PROGRESSO_ROADMAP_2.md)
> - **Tópicos 41+** → [PROGRESSO_ROADMAP_3.md](PROGRESSO_ROADMAP_3.md)
> - **Tópicos 61+** → [PROGRESSO_ROADMAP_4.md](PROGRESSO_ROADMAP_4.md)
> - **Tópicos 81+** → [PROGRESSO_ROADMAP_5.md](PROGRESSO_ROADMAP_5.md)
> - **Tópicos 101+** → [PROGRESSO_ROADMAP_6.md](PROGRESSO_ROADMAP_6.md)

| ID | Tarefa | Status | Documentação |
|---|---|---|---|
| 1 | Stack núcleo PHP 8.4 + Symfony 7.3 + Docker Compose | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 2 | Autenticação JWT RS256 com refresh token | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 3 | Entidade Usuario, Repository e migration | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 4 | AuthController — login, registro, me e refresh | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 5 | Frontend React 19 + TypeScript 5.9 + Vite 7 | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 6 | Chakra UI v3 + cor brand | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 7 | ThemeProvider (claro / escuro) | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 8 | Primitivos de layout e texto | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 9 | Header e Footer globais no MainLayout | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 10 | Landing Home com showcase de componentes | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 11 | Modal de autenticação (login / cadastro) | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 12 | Páginas Login e Cadastro | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 13 | RotaProtegida e store Zustand de auth | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 14 | TanStack Query + Axios com interceptores JWT | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 15 | ErrorBoundary e página 404 | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 16 | Documentação técnica do hivecode | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 17 | Makefile, Biome, PHPStan e PHP-CS-Fixer | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 18 | Módulos opt-in (async, observability, ui-extra) | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 19 | PHPUnit e pasta tests/ removidos | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 20 | Sistema de progresso, roadmap e melhorias | ✅ Concluído | [ver](PROGRESSO_ROADMAP_1.md) |
| 21 | Criar o projeto Hivecode do zero | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 22 | Configurações de qualidade | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 23 | Esqueleto das camadas e automação | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 24 | Domínio e portas do núcleo | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 25 | Configuração validada com zod e providers.json | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 26 | Chaves via .env do próprio projeto | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 27 | Cliente OpenAI-compatível | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 28 | Streaming SSE e chamadas de ferramenta em partes | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 29 | Pool de provedores: escolha e prioridade | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 30 | Pool: cooldown, reset em UTC e chave inválida | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 31 | Registro de uso local em SQLite | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 32 | Sandbox de caminhos e ferramentas de leitura | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 33 | Ferramentas de busca | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 34 | Ferramenta editarArquivo | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 35 | Ferramenta escreverArquivo e desfazer | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 36 | Ferramenta executarComando | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 37 | Permissões | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 38 | Loop do agente | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 39 | Eventos tipados do agente | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 40 | Logs e diagnóstico sem segredos | ✅ Concluído | [ver](PROGRESSO_ROADMAP_2.md) |
| 41 | Expansão de @arquivo | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 42 | Compactação de contexto | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 43 | Sessões persistentes | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 44 | Prompt de sistema e instruções do projeto | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 45 | Comandos de barra | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 46 | Executável e raiz de composição | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 47 | TUI: base e layout | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 48 | TUI: identidade visual e temas | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 49 | TUI: markdown e blocos de código | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 50 | TUI: diff das edições | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 51 | TUI: entrada avançada | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 52 | TUI: atalhos e paleta de comandos | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 53 | TUI: painel lateral | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 54 | TUI: aprovação interativa de permissões | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 55 | TUI: abas e várias sessões | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 56 | Build binário e instalação | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 57 | Teste ponta a ponta com provedores reais | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 58 | Guia de instalação em /web (repositório do HiveCode) | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 59 | Documentação e progresso | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 60 | Polimento final | ✅ Concluído | [ver](PROGRESSO_ROADMAP_3.md) |
| 61 | Fallback em 400, 404 e 422 e descarte de texto parcial | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 62 | Compatibilidade do Gemini: `thought_signature` e `suportaFerramentas` | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 63 | `doctor --ferramentas` e catálogo de provedores atualizável | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 64 | Pool com provedor fixo na sessão e estimativa de tokens | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 65 | Provedor, modelo e motivo da troca nos eventos e na barra de status | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 66 | Chamadas repetidas, falhas seguidas e erros de ferramenta úteis | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 67 | Verificação automática depois de editar e dependências inexistentes | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 68 | Linha de atividade única e grupos recolhidos de ferramentas | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 69 | Ctrl+C seguro e salvamento contínuo da sessão | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 70 | Seleção com mouse e cópia automática | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 71 | Retomar e gerenciar conversas | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 72 | Animações e indicadores de progresso | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 73 | Tema futurista e layout quadrado | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 74 | Markdown: cabeçalhos, inline em tabelas e streaming parcial | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 75 | Diff por trechos com contexto | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 76 | Ambiente filtrado nos comandos e proteção de segredos | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 77 | Correções do relatório externo | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 78 | Instalador com checksum, Windows e CI reprodutível | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 79 | Roteiro de fumaça preenchido e testes de regressão | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 80 | Documentação, versão e release | ✅ Concluído | [ver](PROGRESSO_ROADMAP_4.md) |
| 81 | Esqueleto da web: contextos, rotas e contrato JSON | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 82 | Contas: cadastro, login e renovação | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 83 | Tema futurista preto e componentes base | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 84 | Casca do app, rotas e estados de tela | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 85 | Página inicial pública | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 86 | Catálogo de provedores: backend e dados | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 87 | Página Modelos (pública) | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 88 | Cofre de chaves: backend criptografado | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 89 | Página Chaves: voltar com a API key | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 90 | Página CLI: instalação e versão | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 91 | Token de vinculação | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 92 | Credencial do dispositivo e autenticação do CLI | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 93 | Página Dispositivos | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 94 | CLI: `login`, `logout`, `status` e perfis local e produção | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 95 | Sincronização de chaves e provedores: web para o CLI | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 96 | Meu pool: ordem e liga/desliga sincronizados | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 97 | Revogação, expiração e reconexão | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 98 | Segurança: limites, auditoria, cabeçalhos e CORS | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 99 | Contrato da API e documentação do pareamento | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 100 | Roteiro de fumaça da Parte 4 e `doctor --web` | ⏳ Pendente | [ver](PROGRESSO_ROADMAP_5.md) |
| 101 | Formato do registro de sessão | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 102 | Journal local append-only da sessão | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 103 | Redação de segredos antes de sair da máquina | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 104 | Backend de sessões: modelo e ingestão em lote | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 105 | Sincronização contínua das sessões com a web | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 106 | Página Sessões: lista e busca | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 107 | Detalhe da sessão: visualizador completo | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 108 | Sessão ao vivo (tempo real) | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 109 | Comando `/reportar` | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 110 | Conteúdo do relatório e limites de tamanho | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 111 | Backend de relatórios | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 112 | Página Relatórios: ver o erro | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 113 | Corrigir a partir do relatório: pacote pronto | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 114 | Painel (início autenticado) | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 115 | Uso e saúde dos provedores | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 116 | Preferências do CLI sincronizadas | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 117 | Ambientes: localhost e produção | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 118 | Deploy de produção | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 119 | Privacidade e controle dos dados do usuário | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
| 120 | Roteiro final, documentação, versão e release | ✅ Concluído | [ver](PROGRESSO_ROADMAP_6.md) |
