# Progresso do Roadmap — Feature 5 (Hivecode · Parte 4)

> Detalhamento dos tópicos 81 ao 100.

---

### ✅ Tópico 81 — Esqueleto da web: contextos, rotas e contrato JSON
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criados os contextos do backend em subpastas (`Conta`, `Dispositivo`, `Catalogo`, `Cofre`, `Sessao`, `Relatorio`) com `Controller/`, `Service/`, `DataObject/`, `Serializer/` e `Exception/`.
  - Criadas as features do frontend em `web/features/` (`inicio`, `modelos`, `chaves`, `cli`, `dispositivos`, `pool`, `sessoes`, `relatorios`, `painel`, `uso`, `conta`).
  - Documentado o contrato inicial em `documentation/api/contrato.md` com envelope `{ success, data }` / `{ success, error, code?, details? }`, e estendidos `DefaultController` e `KernelExceptionListener` (via `ExcecaoComCodigoInterface`) para emissão de `code`.
  - Configurados dois firewalls isolados em `config/packages/security.yaml` (`dispositivo` com `AutenticadorDeDispositivo` antes de `api` JWT), garantindo isolamento total entre credenciais do CLI e JWT do navegador.
  - Adicionadas `HIVECODE_URL_PUBLICA`, `HIVECODE_CHAVE_MESTRA` e `HIVECODE_ORIGENS_PERMITIDAS` em `.tooling/env/.env.example` e `.tooling/env/.env.prod.example`.
  - Criado `GET /api/v1/saude` em `SaudeController` respondendo `{ success: true, data: { versao, ambiente, apiVersao } }`.
- **Verificação**: `curl /api/v1/saude` (HTTP 200), `curl /api/v1/dispositivo/eu` sem token e com JWT (ambos HTTP 401 `dispositivo_nao_autenticado`), `php-cs-fixer`, `biome check web` e `npm run type-check` limpos.

### ✅ Tópico 82 — Contas: cadastro, login e renovação
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Entidade `Usuario` estendida com `uuid` e `email` únicos (`UNIQ_USUARIO_EMAIL`, `UNIQ_USUARIO_UUID`), factory `fromDTO`, getters limpos e hash `argon2id`. Migration gerada via `doctrine:migrations:diff` (`Version20261206170628`) e validada com `doctrine:schema:validate`.
  - Criados `CadastrarContaDTO`, `EntrarDTO`, `ResultadoAutenticacaoDTO`, `ContaException` (sem diferenciar e-mail inexistente de senha errada), `UsuarioSerializer`, services atômicos (`EmitirSessaoService`, `CadastrarContaService`, `AutenticarUsuarioService`, `RenovarSessaoService`, `EncerrarSessaoService`), `ContaFeature` e `ContaController`.
  - Endpoints `/api/v1/conta/{cadastro,entrar,renovar,sair,eu}` com JWT curto (15 min), cookie `HttpOnly` + `SameSite=Lax` + `Secure` (produção) com rotação a cada uso e hash SHA-256 no banco, além de rate limit por IP e por e-mail.
  - Frontend em `web/features/conta/` (`types.ts`, `api.ts`, `useEntrar`, `useCadastrar`, `useUsuarioAtual`, `useSair`, `Entrar.tsx`, `Cadastrar.tsx`), `useAuthStore` 100% em memória (zero `localStorage`), `api.ts` com `withCredentials: true` e `RotaProtegida` com restauração automática por cookie.
  - Documentado o novo fluxo e pontos de extensão (Google OAuth e verificação de e-mail) em `documentation/stack/AUTH.md`.
- **Verificação**: Fluxo real `cadastro → eu → login inválido (existente vs inexistente) → renovar (rotação) → replay bloqueado (401) → sair`, `doctrine:schema:validate`, `php-cs-fixer`, `biome check web` e `npm run type-check` limpos.

### ✅ Tópico 83 — Tema futurista preto e componentes base
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Regenerada a paleta `hivecode` com cor de destaque âmbar (`#f59e0b`) via `bash scripts/gerar-paleta-brand.sh`, atualizando `scripts/gerar-paleta-brand.mjs` com degraus `grey.975`/`grey.1000` e tipografia `Chakra Petch`, `Inter` e `JetBrains Mono` (carregadas em `templates/base.html.twig` somente nos pesos usados).
  - Criados os tokens semânticos HUD em `web/shared/tema/tokensHud.ts` (zero hex no JSX, contraste ≥ 4,5:1).
  - Criados os componentes base em `web/shared/ui/`: `PainelHud`, `BotaoCortado`, `EtiquetaDeStatus`, `TituloDeSecao`, `CartaoTecnico`, `CampoDeCodigo` e `GradeDePontos`, todos com Chakra UI e suporte a `prefers-reduced-motion`.
  - Criada a galeria interna `/app/design` (`web/features/design/GaleriaDesign.tsx`) restrita a `import.meta.env.DEV`.
- **Verificação**: `biome check web`, `npm run type-check`, `npm run build` e `php-cs-fixer` limpos.

### ✅ Tópico 84 — Casca do app, rotas e estados de tela
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criado `LayoutPublico` (`web/layouts/LayoutPublico.tsx`) com logo `< HIVECODE />`, navegação pública (`Início`, `Modelos`, `CLI`), botões `Entrar`/`Criar conta` (ou `Abrir painel` quando logado), menu móvel e footer curto.
  - Criado `LayoutDoApp` (`web/layouts/LayoutDoApp.tsx`) com barra lateral completa (Painel, Modelos, Chaves, Meu pool, CLI, Dispositivos, Sessões, Relatórios, Uso, Conta), menu responsivo em telas estreitas, cabeçalho com status do dispositivo e ação de sair.
  - Criados os estados reutilizáveis em `web/shared/ui/`: `EstadoDeCarregamento`, `EstadoVazio` e `EstadoDeErro`.
  - Mapeadas todas as rotas lazy com `lazyWithRetry` em `web/App.tsx`, rotas `/app/*` protegidas por `RotaProtegida` com retorno ao destino após login e página `NotFound` no tema HUD.
- **Verificação**: `biome check web`, `npm run type-check`, `npm run build` e `php-cs-fixer` limpos.

### ✅ Tópico 85 — Página inicial pública
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Construída a página inicial pública em `web/features/inicio/Inicio.tsx` com Hero dinâmico (versão vinda de `/api/v1/cli/versao` e contagem de provedores de `/api/v1/provedores`, zero números inventados), botões **Criar conta** (`/cadastrar`) e **Instalar o CLI** (`/cli`).
  - Adicionados os componentes `DemonstracaoTerminal.tsx` (animação CSS pura sem `useEffect` respeitando `prefers-reduced-motion`), `PreviaModelos.tsx` (reaproveitando `web/features/modelos/api.ts` e `useProvedores`) e `PerguntasFrequentes.tsx` (FAQ fiel ao funcionamento do cofre, privacidade e modo offline).
  - Adicionadas as seções **Como funciona** (4 passos numerados) e **Recursos** (5 recursos com ícones `lucide-react`).
- **Verificação**: `biome check web`, `npm run type-check`, `npm run build` e `php-cs-fixer` limpos.

### ✅ Tópico 86 — Catálogo de provedores: backend e dados
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criados enums `FormatoDeProvedor`, `PlanoDeProvedor` e `PrivacidadeDeProvedor` em `src/Enum/` e entidades `ProvedorDoCatalogo` e `ModeloDoCatalogo` com migration gerada por `doctrine:migrations:diff` (`Version20261206171950`).
  - Criado o catálogo versionado `documentation/catalogo/provedores.json` (zero chaves) com os 14 provedores verificados em 2026-12-06 (Google AI Studio, NVIDIA NIM, Groq, Cerebras, Mistral, OpenRouter, Kilo, Cohere, Z.ai, DeepSeek, Moonshot/Kimi, MiniMax, SiliconFlow e Ollama Cloud) e 19 modelos com notas do benchmark de 06/12/2026.
  - Criados `LeitorDeCatalogoLocal` (`src/Infra/Catalogo/`), `ImportarCatalogoService`, `ListarProvedoresService`, `BuscarProvedorPorSlugService`, `ProvedorDoCatalogoSerializer`, `CatalogoException`, comando idempotente `hivecode:catalogo:importar` e rotas públicas `GET /api/v1/provedores` e `GET /api/v1/provedores/{slug}` com cache HTTP de 1 hora.
- **Verificação**: `hivecode:catalogo:importar` executado 2 vezes (14 criados → 0 criados / 14 atualizados), `curl /api/v1/provedores` e `/api/v1/provedores/groq` com `Cache-Control: max-age=3600, public`, `doctrine:schema:validate`, `php-cs-fixer` e `biome check web` limpos.

### ✅ Tópico 87 — Página Modelos (pública)
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Implementada a página `/modelos` (e `/app/modelos`) em `web/features/modelos/Modelos.tsx` consumindo `GET /api/v1/provedores` via `useProvedores`.
  - Adicionados chips de filtro (`todos`, `grátis sem cartão`, `grátis com cartão / crédito`, `pagos baratos`, `não treina com meus dados`, `com ferramentas`) e ordenação (`melhor para programar`, `preço`, `velocidade`).
  - Criado `CartaoProvedor.tsx` com posição `#N`, etiquetas de plano/privacidade/cartão/telefone, passo a passo expansível, links externos estritamente validados para `https://` com `target="_blank" rel="noopener noreferrer"`, e botão **Já tenho a chave** quando logado.
  - Criada a aba **Pagos baratos** (`TabelaPagosBaratos.tsx`) com preços entrada/saída por 1M tokens e aviso explícito de envio de código para servidores do provedor, além do aviso fixo com a data da última verificação.
- **Verificação**: `biome check web`, `npm run type-check`, `npm run build` e `php-cs-fixer` limpos.

### ✅ Tópico 88 — Cofre de chaves: backend criptografado
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criados `EstadoDaChave`, entidade `ChaveDeProvedor` e `ChaveDeProvedorRepository` com migration via `doctrine:migrations:diff` (`Version20261206172411`).
  - Implementado `CifradorDeChaves` (`src/Infra/Cofre/`) usando libsodium `secretbox` com nonce aleatório único por gravação, `idDaChaveMestra`, limpeza de memória (`sodium_memzero`) e chave mestra via `HIVECODE_CHAVE_MESTRA`.
  - Implementado `VerificadorDeChave` (`src/Infra/Provedores/`) validando chaves contra `/models` com timeout curto enviando apenas a chave.
  - Criados os services atômicos (`GuardarChaveService`, `RemoverChaveService`, `VerificarChaveService`, `ListarChavesService`, `RevelarChavesParaDispositivoService`, `RotacionarChaveMestraService`), `CofreFeature`, `CofreException`, `ChaveDeProvedorSerializer` (sempre mascarado, nunca devolve chave em claro), `ChavesController` (`/api/v1/chaves`), comando `hivecode:cofre:rotacionar-chave-mestra` e documentação de riscos em `documentation/seguranca/cofre.md`.
- **Verificação**: Teste real de prefixo inválido (422), salvamento cifrado (201), listagem mascarada, inspeção SQL confirmando ciphertext libsodium, rotação ida e volta da chave mestra (1 chave recifrada) e remoção (204); `doctrine:schema:validate` e `php-cs-fixer` limpos.

### ✅ Tópico 89 — Página Chaves: voltar com a API key
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Implementada a feature `web/features/chaves/` (`types.ts`, `api.ts`, `hooks/useChaves.ts`, `components/ModalAdicionarChave.tsx` e `Chaves.tsx`).
  - Cartão por provedor do catálogo exibindo estado (`válida`, `inválida`, `sem cota`, `não verificada`), máscara `••••XXXX`, tempo relativo da verificação, mensagem traduzida e ações Verificar, Substituir e Remover (com confirmação inline).
  - `ModalAdicionarChave` pré-seleciona o provedor vindo de `/modelos`, permite revelar apenas enquanto digita, valida localmente contra `padraoDaChave` antes de enviar e limpa o estado do segredo imediatamente no disparo da requisição.
  - Barra de progresso `X de Y provedores configurados` no topo, estado vazio com link para `/app/modelos` e integração do selo **Chave cadastrada** + modal direto em `Modelos.tsx`.
- **Verificação**: `biome check web`, `npm run type-check`, `npm run build` e `php-cs-fixer` limpos.

### ✅ Tópico 90 — Página CLI: instalação e versão
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criado o manifesto `documentation/release/manifesto.json` (versão `0.2.3`, notas e comandos/URLs/checksums para Linux, macOS, WSL e Windows).
  - Criados `LeitorDeManifestoCli` (`src/Infra/Catalogo/`), `ObterVersaoCliService` e `CliController` expondo `GET /api/v1/cli/versao` com cache HTTP público de 10 minutos.
  - Implementada a página `/cli` (e `/app/cli`) em `web/features/cli/Cli.tsx` com abas por sistema operacional pré-selecionadas pelo navegador, blocos `CampoDeCodigo` copiáveis, aviso resiliente quando sem manifesto, passos **Verifique** e **Vincule** (com botão **Gerar token** quando logado ou link para entrar), seção de desenvolvimento local (`--url http://localhost:8010`) e FAQ.
- **Verificação**: `curl /api/v1/cli/versao` (HTTP 200), `php-cs-fixer`, `biome check web`, `npm run type-check` e `npm run build` limpos.

### ✅ Tópico 91 — Token de vinculação
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criados entidade `TokenDeVinculacao` (apenas hash SHA-256 no banco, TTL 10 min, `ipDeCriacao`) e `TokenDeVinculacaoRepository` (incluindo atualização condicional atômica para o pareamento), com migration via `doctrine:migrations:diff`.
  - Implementado `GerarTokenDeVinculacaoService` com formato `HIVE-XXXX-XXXX` sem caracteres ambíguos (sem `I`, `L`, `O`, `U`, `0`, `1`), fonte criptográfica `random_int` e teto de 5 tokens ativos (o 6º invalida automaticamente o mais antigo).
  - Criado `VinculacoesController` (`POST /api/v1/vinculacoes`, JWT + rate limit `vinculacao_gerar_usuario`, `Cache-Control: no-store`) e `FiltroDeLogSensivelProcessor` (Monolog) redigindo tokens, credenciais `hvc_*` e API keys de logs.
  - Criado `ModalDeVinculacao.tsx` com contagem regressiva (`useRelogioSegundo` via `useMountEffect`), botão copiar, botão **Gerar outro** e `CampoDeCodigo` pronto para `hivecode login`.
- **Verificação**: Geração de 6 tokens reais em localhost (6º invalidou o 1º no banco; apenas hashes SHA-256 na tabela `token_vinculacao`), `doctrine:schema:validate`, `php-cs-fixer`, `biome check web` e `npm run type-check` limpos.

### ✅ Tópico 92 — Credencial do dispositivo e autenticação do CLI
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criados entidade `Dispositivo` (implementando `UserInterface` com `ROLE_DISPOSITIVO`, apenas hash SHA-256 e `prefixoVisivel`, expiração por 90 dias de inatividade e aviso aos 60 dias) e `DispositivoRepository`, com migration via `doctrine:migrations:diff`.
  - Implementado `ParearDispositivoService` com atualização condicional atômica (`consumirAtomicamentePorHash`) impedindo corrida em requisições simultâneas e emitindo credencial `hvc_` + 32 bytes base64url uma única vez.
  - Atualizado `AutenticadorDeDispositivo` para autenticar `Authorization: Bearer hvc_*`, atualizar `ultimoAcessoEm` no máximo 1x por minuto e retornar 401 com `code: dispositivo_revogado` ou `dispositivo_expirado`.
  - Criados `DispositivoCliController` (`POST /api/v1/dispositivo/parear` com rate limit `dispositivo_parear_ip`, `GET /api/v1/dispositivo/eu` e `POST /api/v1/dispositivo/sair`), `DispositivoException` e `DispositivoSerializer`.
- **Verificação**: Pareamento real (`201`), reuso de token bloqueado (`409 token_ja_utilizado`), `/dispositivo/eu` (`200`), isolamento cruzado de firewalls (JWT no dispositivo `401`, `hvc_*` em `/conta/eu` `401`) e revogação (`401 dispositivo_revogado`); `doctrine:schema:validate` e `php-cs-fixer` limpos.

### ✅ Tópico 93 — Página Dispositivos
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criados `RenomearDispositivoDTO`, services (`ListarDispositivosService`, `RenomearDispositivoService`, `RevogarDispositivoService`, `RevogarTodosDispositivosService`), `DispositivoFeature` e `DispositivosController` (`GET /api/v1/dispositivos`, `PATCH /api/v1/dispositivos/{uuid}`, `DELETE /api/v1/dispositivos/{uuid}` e `DELETE /api/v1/dispositivos`).
  - Criados os hooks TanStack Query em `web/features/dispositivos/hooks/useDispositivos.ts` e a página `/app/dispositivos` com versão desatualizada comparada ao manifesto, aviso de inatividade > 60 dias, renomear inline, revogar com confirmação, **Sair de todos os dispositivos** e modal de vinculação.
  - Atualizado o topo de `LayoutDoApp.tsx` exibindo a contagem real de CLIs vinculados.
- **Verificação**: Fluxo real listar → renomear → revogar → CLI recebe `401 dispositivo_revogado`, `php-cs-fixer`, `biome check web`, `npm run type-check` e `npm run build` limpos.

### ✅ Tópico 94 — CLI: `login`, `logout`, `status` e perfis local e produção
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criados domínio `CredencialDeDispositivo` (validação `HIVE-XXXX-XXXX`, bloqueio de `http://` exceto `localhost`, `127.0.0.1` e `[::1]`, perfis `local` e `producao` com override `HIVECODE_URL`), `ErroDeServidorWeb` e portas `ArmazemDeCredenciais` e `ClienteDoServidorWeb`.
  - Implementados `ArmazemDeCredenciaisEmArquivo` (`~/.config/hivecode/credenciais.<perfil>.json` em modo `0600`, recusando permissões mais abertas com instrução `chmod 600`), `ClienteDoServidorHttp` com Zod e `User-Agent`/`X-Hivecode-Cli`, e `ServicoDeContaDoCli` + fakes e testes completos.
  - Implementados os subcomandos `hivecode login [--token] [--url] [--perfil] [--nome]`, `hivecode logout` e `hivecode status`, além de `/conta` na TUI e indicador `web:<perfil>` na `BarraDeStatus`, preservando o funcionamento offline sem conta e suporte a `exigirConta` em `config.json`.
- **Verificação**: `bun run verificar` limpo (tsc, biome, depcruise 0 violações, knip 0 avisos, todos os testes incluindo servidor HTTP falso em `127.0.0.1` e verificação de permissão `0600`).

### ✅ Tópico 95 — Sincronização de chaves e provedores: web para o CLI
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criados `MontarConfiguracaoDoDispositivoFeature` e `ConfiguracaoController` (`GET /api/v1/dispositivo/configuracao` autenticado por dispositivo) com cálculo de `versao`, `ETag`, suporte a `If-None-Match` (`304 Not Modified`), `Cache-Control: no-store` e exclusão de provedores que podem treinar por padrão.
  - Implementados no CLI `ConfiguracaoSincronizada`, porta `ArmazemDeChavesSincronizadas`, `ArmazemDeChavesSincronizadasEmArquivo` (`~/.config/hivecode/chaves.<perfil>.json` em modo `0600` separado das credenciais) e `SincronizadorDeConfiguracao` (sync com ETag, fallback offline não-bloqueante, detecção de revogação e remoção de chaves excluídas na web).
  - Adicionado `hivecode sincronizar`, sincronização automática na abertura com timeout de 3s (`mesclarConfiguracaoComWeb.ts`), precedência preservada do `.env`, registro de todas as chaves sincronizadas em `LeitorDeChavesDeAmbiente` (redação automática em logs/eventos/TUI), indicador de origem (`web`, `.env`, `arquivo`) em `/provedores` e suporte no `hivecode doctor`.
- **Verificação**: Smoke test real em localhost (`200` com `ETag` + `Cache-Control: no-store`, `If-None-Match` retornando `304`), `php-cs-fixer` (0/93) e `bun run verificar` limpos (205 testes passando, 0 violações de camadas, 0 knip).

### ✅ Tópico 96 — Meu pool: ordem e liga/desliga sincronizados
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criados entidade `PreferenciaDePool` (`usuario`, `provedor`, `modelo`, `ordem`, `ligado`, `papeis`, `privacidadeConfirmadaEm`), `PreferenciaDePoolRepository` e migration `Version20261206175357` via `doctrine:migrations:diff`.
  - Criados `ItemDoPoolDTO`, `AtualizarPoolDTO`, `ObterPoolService`, `AtualizarPoolService` (bloqueando ativação de provedor sem chave e exigindo confirmação explícita de privacidade para provedores `pode_treinar`) e `PoolController` (`GET/PUT /api/v1/pool`), integrando as preferências em `MontarConfiguracaoDoDispositivoFeature`.
  - Implementada a página `/app/pool` (`web/features/pool/Pool.tsx`, `api.ts`, `hooks/usePool.ts`, `types.ts`) com contagem de provedores prontos no topo, reordenação acessível por botões subir/descer e arrastar-e-soltar, confirmação inline de privacidade e botão **Ordenar por poder**.
  - Atualizado `ordenarEntradasParaPedido.ts` no CLI para obedecer a ordem sincronizada da web preservando o rebaixamento de roteadores dinâmicos e a preferência fixada via `/modelo`, com testes em `ordenarEntradasParaPedido.test.ts`.
- **Verificação**: Smoke test real (`prontos=1`, `googleLigado=false`, `422 provedor_sem_chave`, `422 privacidade_nao_confirmada`, `PUT 200` refletido em `/dispositivo/configuracao`), `doctrine:schema:validate`, `php-cs-fixer`, `biome check web`, `npm run type-check`, `npm run build` e `bun run verificar` (207 testes) limpos.

### ✅ Tópico 97 — Revogação, expiração e reconexão
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criado `tratarRevogacao.ts` no CLI (`tratarRevogacaoDoDispositivo` e `avaliarPrazoOffline`) com remoção simultânea de `credenciais.<perfil>.json` e `chaves.<perfil>.json` em respostas `401 dispositivo_revogado`/`dispositivo_expirado`, aviso único orientando `hivecode login` e janela offline configurável (`diasMaximoOffline`, padrão 30 dias).
  - Integrado tratamento de revogação e limpeza local em `SincronizadorDeConfiguracao`, `ServicoDeContaDoCli`, `executarLogout`, `executarStatus` e `mesclarConfiguracaoComWeb`, com testes unitários em `tratarRevogacao.test.ts`.
  - Criados `LimparVinculacoesService` e o comando `hivecode:vinculacoes:limpar` (`src/Command/LimparVinculacoesCommand.php`) para remover tokens expirados e dispositivos revogados antigos, agendado diariamente em `devops/crontab`.
- **Verificação**: Execução real de `php bin/console hivecode:vinculacoes:limpar`, `php-cs-fixer` (0/102) e `bun run verificar` limpos (209 testes passando, 0 violações de camadas, 0 knip).

### ✅ Tópico 98 — Segurança: limites, auditoria, cabeçalhos e CORS
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Centralizados os rate limiters nomeados em `config/packages/rate_limiter.yaml` (incluindo `sessao_ingestao_dispositivo` além de cadastro, login, vinculação, pareamento e verificação de chave).
  - Criados enum `TipoEventoAuditoria`, entidade `EventoDeAuditoria` (`usuario`, `dispositivo`, `tipo`, `detalhe`, `ip`, `ocorridoEm`), `EventoDeAuditoriaRepository`, migration `Version20261206180501`, `RegistrarAuditoriaService` e `ListarAtividadeService`, registrando login/falha, chave criada/verificada/removida, entrega de chaves ao dispositivo (`/dispositivo/configuracao`), token gerado/usado e revogação de dispositivo.
  - Exposto `GET /api/v1/conta/atividade` e criada a seção **Atividade de Segurança** (`web/features/conta/Atividade.tsx`) integrada em `/app/conta`.
  - Criados `CabecalhosDeSegurancaListener` (CSP restritiva, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, HSTS em `prod` e `Cache-Control: no-store` nas rotas sensíveis) e `CorsRestritoListener` restringindo CORS exatamente às origens de `HIVECODE_ORIGENS_PERMITIDAS`.
- **Verificação**: Verificação real com `curl -I` (todos os cabeçalhos de segurança), origem não listada bloqueada (`403 origem_nao_permitida`), trilha completa em `/api/v1/conta/atividade` (`login_falha`, `login_sucesso`, `chave_criada`, `token_gerado`, `token_usado`, `chaves_entregues_dispositivo`), auditoria do `var/log/dev.log` sem vazamento (0 ocorrências), `doctrine:schema:validate`, `php-cs-fixer`, `biome check web`, `npm run type-check` e `npm run build` limpos.

### ✅ Tópico 99 — Contrato da API e documentação do pareamento
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Criado o comando `hivecode:api:openapi` (`src/Command/GerarOpenApiCommand.php`) e o alvo `make openapi` no `Makefile`, gerando `documentation/api/openapi.yaml` (OpenAPI 3.1.0) com todos os 24 caminhos / 28 operações `/api/v1/`.
  - Criado `documentation/api/fluxos.md` com 4 diagramas de sequência Mermaid (cadastro, vinculação, sincronização de chaves e revogação) e a tabela oficial de códigos estáveis `code` em `snake_case` com o comportamento esperado do CLI.
  - Adicionado parâmetro `hivecode_versao_minima_cli` (`0.2.0`), exposição de `versaoMinimaCli` e `agoraUtc` em `/api/v1/saude` e o listener `VersaoMinimaCliListener` retornando HTTP `426 Upgrade Required` (`code: cli_desatualizado`) quando `X-Hivecode-Cli` está abaixo do mínimo.
  - Alinhados os esquemas Zod centralizados em `cli/packages/core/src/infra/servidor/esquemas/esquemasDoServidor.ts` e `ClienteDoServidorHttp` ao contrato OpenAPI.
- **Verificação**: `make openapi` + parse YAML válido (`OpenAPI 3.1.0 valid! paths=24`), teste real com `X-Hivecode-Cli: 0.0.1` (`HTTP 426 cli_desatualizado`) e `0.2.3` (`HTTP 200`), `php-cs-fixer` (0/111) e `bun run verificar` (209 testes) limpos.

### ✅ Tópico 100 — Roteiro de fumaça da Parte 4 e `doctor --web`
- **Status**: Concluído
- **Data**: 2026-12-06
- **Resumo**:
  - Implementado `hivecode doctor --web [--perfil local|producao]` (`diagnosticarConexaoWeb.ts` e `verificacoesDoctorWeb.ts`), verificando TLS/HTTPS em produção, alcançabilidade do servidor (`/api/v1/saude`), compatibilidade de versão API/CLI, desvio de relógio (NTP), validade da credencial do dispositivo (`/api/v1/dispositivo/eu`, com limpeza em revogação) e resposta das chaves sincronizadas (`/models`), apontando correção concreta para cada falha e nunca vazando segredos.
  - Adicionados testes unitários em `diagnosticarConexaoWeb.test.ts` e recompilado/instalado o binário `hivecode 0.2.3`.
  - Criado e executado integralmente em localhost o roteiro numerado `documentation/progresso/roteiro-web.md`, que revelou e levou à correção de um bug de prefixo no firewall `dispositivo` em `config/packages/security.yaml` (`^/api/v1/dispositivo` → `^/api/v1/dispositivo/`), restaurando `/api/v1/dispositivos` no firewall JWT web.
- **Verificação**: Roteiro E2E completo passando em localhost com binário real `hivecode 0.2.3` (cadastro → catálogo → cofre → token → `login` → `status` → `sincronizar` 200/304 → `doctor --web` → revogação na web → limpeza local de credencial e chaves → auditoria), além de `php-cs-fixer`, `doctrine:schema:validate`, `biome check web`, `npm run type-check`, `npm run build` e `bun run verificar` (210 testes) 100% limpos.
