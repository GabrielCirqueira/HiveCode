# Roadmap — Hivecode · Parte 4

> Substitua o `ROADMAP.md` da raiz por este arquivo quando a Parte 3 estiver encerrada.
> O histórico concluído não fica aqui — ele vive em `documentation/progresso/`.
> Spec: [README.md](documentation/progresso/README.md) · depois de preencher: `make progresso`
>
> **Origem:** pedido de 6 de dezembro de 2026: criar a interface web como mediadora do CLI (conta, catálogo de modelos, cofre de chaves, vinculação por token e sincronização) e poder testar tudo no localhost e em produção. Referências visuais: portfólio preto com destaque neon, cartões com etiquetas coloridas e o site do Cyberpunk (cantos cortados, estilo HUD). Os tópicos 81 a 100 constroem a base, o pareamento e a sincronização de chaves.
>
> **Regras valem como sempre, em duas faixas.** Código do **CLI** (`cli/`): limites do `Estruturacao` (arquivo ≤ 200 linhas, função ≤ 40, complexidade ≤ 10, ≤ 4 parâmetros), `bun run verificar` limpo e teste com fakes para todo comportamento novo do núcleo. Código da **web** (`src/` e `web/`): o guia *Como escrever código neste repositório* (Controller → Service → Repository, nomes em português, sem comentários, sem `useEffect`, só Chakra e paleta gerada, exceções com factory, migration só por `make doctrine-diff`). O guia proíbe testes automatizados na web: a prova é `make lint-all` mais o roteiro de fumaça manual de cada tópico.

**Numeração:** tópicos 81–100.

## Índice

| # | Tópico |
|---|---|
| 81 | Esqueleto da web: contextos, rotas e contrato JSON |
| 82 | Contas: cadastro, login e renovação |
| 83 | Tema futurista preto e componentes base |
| 84 | Casca do app, rotas e estados de tela |
| 85 | Página inicial pública |
| 86 | Catálogo de provedores: backend e dados |
| 87 | Página Modelos (pública) |
| 88 | Cofre de chaves: backend criptografado |
| 89 | Página Chaves: voltar com a API key |
| 90 | Página CLI: instalação e versão |
| 91 | Token de vinculação |
| 92 | Credencial do dispositivo e autenticação do CLI |
| 93 | Página Dispositivos |
| 94 | CLI: `login`, `logout`, `status` e perfis local e produção |
| 95 | Sincronização de chaves e provedores: web para o CLI |
| 96 | Meu pool: ordem e liga/desliga sincronizados |
| 97 | Revogação, expiração e reconexão |
| 98 | Segurança: limites, auditoria, cabeçalhos e CORS |
| 99 | Contrato da API e documentação do pareamento |
| 100 | Roteiro de fumaça da Parte 4 e `doctor --web` |

## Checklist

- [ ] **81. Esqueleto da web: contextos, rotas e contrato JSON**
- [ ] **82. Contas: cadastro, login e renovação**
- [ ] **83. Tema futurista preto e componentes base**
- [ ] **84. Casca do app, rotas e estados de tela**
- [ ] **85. Página inicial pública**
- [ ] **86. Catálogo de provedores: backend e dados**
- [ ] **87. Página Modelos (pública)**
- [ ] **88. Cofre de chaves: backend criptografado**
- [ ] **89. Página Chaves: voltar com a API key**
- [ ] **90. Página CLI: instalação e versão**
- [ ] **91. Token de vinculação**
- [ ] **92. Credencial do dispositivo e autenticação do CLI**
- [ ] **93. Página Dispositivos**
- [ ] **94. CLI: `login`, `logout`, `status` e perfis local e produção**
- [ ] **95. Sincronização de chaves e provedores: web para o CLI**
- [ ] **96. Meu pool: ordem e liga/desliga sincronizados**
- [ ] **97. Revogação, expiração e reconexão**
- [ ] **98. Segurança: limites, auditoria, cabeçalhos e CORS**
- [ ] **99. Contrato da API e documentação do pareamento**
- [ ] **100. Roteiro de fumaça da Parte 4 e `doctor --web`**

## Ordem recomendada e dependências

1. **Base:** 81 → 82 → 83 → 84. Sem contas, tema e casca, nenhuma tela nasce certa.
2. **Catálogo e chaves:** 86 → 87 → 88 → 89. O 86 alimenta o 87 e o 88; o 89 fecha o ciclo "criar conta na plataforma e voltar com a chave".
3. **Páginas de apoio:** 85 (depende do 86 e do 90) e 90.
4. **Pareamento:** 91 → 92 → 93 → 94. O 94 é o lado do CLI e só funciona depois do 92.
5. **Sincronização:** 95 → 96 → 97.
6. **Fechamento:** 98 e 99 podem andar em paralelo com o 95–97; 100 só no fim.
7. Os tópicos 88 e 98 compartilham a trilha de auditoria: faça a entidade de auditoria no 98 e use-a retroativamente no 88 e no 92.
8. **Teste no localhost desde o começo:** o roteiro do 100 deve poder ser rodado em qualquer ponto a partir do 94.

## Detalhamento

### Tópico 81 — Esqueleto da web: contextos, rotas e contrato JSON

**O que existe hoje:** O repositório já tem Symfony (`src/`) e React (`web/`) seguindo o guia de código. Não existe nenhum contexto do Hivecode no backend, nenhuma feature no front e o CLI não conversa com servidor algum.

**Por que importa:** Sem um mapa fixo de contextos, rotas e formato de resposta, backend, front e CLI divergem e cada tópico seguinte recria decisões.

**O que precisa acontecer:**

1. Criar os contextos do backend, **sempre em subpasta** (nada solto na raiz): `Conta`, `Dispositivo`, `Catalogo`, `Cofre`, `Sessao`, `Relatorio`, cada um com `Controller/`, `Service/`, `DataObject/`, `Serializer/` e `Exception/` conforme o guia. `Feature/` só quando houver orquestração real.
2. Criar as features do front em `web/features/`: `inicio`, `modelos`, `chaves`, `cli`, `dispositivos`, `pool`, `sessoes`, `relatorios`, `painel`, `uso`, `conta`. Sem `web/pages/`.
3. Registrar o contrato inicial em `documentation/api/contrato.md`: tabela rota, método, DTO de entrada, resposta. Prefixo `/api/v1/`, recurso no plural, envelope `{ success, data }` ou `{ success, error, code?, details? }`, chaves em inglês, `error` em frase completa em português.
4. Definir **duas autenticações** em `security.yaml`: JWT de usuário para o navegador (`/api/v1/**`) e credencial de dispositivo para o CLI (`/api/v1/dispositivo/**`). Os dois firewalls não aceitam a credencial um do outro.
5. Adicionar ao `.env.example` (sem valores reais): `HIVECODE_URL_PUBLICA`, `HIVECODE_CHAVE_MESTRA`, `HIVECODE_ORIGENS_PERMITIDAS`. Documentar como gerar cada uma.
6. Criar `GET /api/v1/saude` devolvendo `{ success, data: { versao, ambiente, apiVersao } }`. O CLI usará essa rota no `doctor --web` (tópico 100).

**Arquivos envolvidos (prováveis):** `src/Controller/*/`, `src/Service/*/`, `src/DataObject/*/`, `config/packages/security.yaml`, `.env.example`, `web/App.tsx`, `web/features/*/`, `documentation/api/contrato.md`.

**Critérios de aceite:**
- Árvore de pastas criada sem arquivo solto nas raízes proibidas.
- `GET /api/v1/saude` responde com envelope correto em localhost.
- `make lint-all` passa.

**Verificação:** `curl` na rota de saúde e `make lint-all`.

**Depende de:** Nenhum (pode andar em paralelo à Parte 3, exceto do 94 em diante). **Bloqueia:** 82 a 100.

---

### Tópico 82 — Contas: cadastro, login e renovação

**O que existe hoje:** O guia cita JWT (`AUTH.md`). Confirme o que já existe antes de criar qualquer coisa: se houver entidade de usuário e login, estenda em vez de duplicar.

**Por que importa:** Toda a vinculação parte de uma conta. É a primeira peça que o usuário toca e a que mais precisa ser segura.

**O que precisa acontecer:**

1. Entidade `Usuario` (UUID, e-mail único, nome, senha com hash `argon2id` pelo hasher do Symfony, `criadoEm`). Migration somente via `make doctrine-diff`; revisar o SQL e garantir `UNIQUE` no e-mail.
2. DTOs `CadastrarContaDTO` e `EntrarDTO` com `#[Assert]` (e-mail válido, senha com no mínimo 10 caracteres). Entrada por `#[MapRequestPayload]`.
3. Services atômicos `CadastrarContaService` e `AutenticarUsuarioService`; erros em `ContaException` com factories descritivos (`emailJaCadastrado()`, `credenciaisInvalidas()`). A mensagem de credenciais inválidas **não revela** se o e-mail existe.
4. Rotas: `POST /api/v1/conta/cadastro`, `/entrar`, `/renovar`, `/sair` e `GET /api/v1/conta/eu`. Token de acesso JWT curto (15 min) e renovação em cookie `HttpOnly`, `SameSite=Lax`, `Secure` em produção, com rotação a cada uso.
5. Rate limit nos endpoints de cadastro e login (limiter do Symfony), por IP e por e-mail.
6. Front: `web/features/conta/` com `types.ts`, `api.ts`, hooks `useEntrar`, `useCadastrar`, `useUsuarioAtual`, páginas `Entrar` e `Cadastrar`. `useAuthStore` (Zustand) guarda o token **em memória**, nunca em `localStorage`. Toast nos hooks.
7. Fora do escopo agora: login com Google e verificação de e-mail. Deixar o ponto de extensão documentado no `AUTH.md`.

**Arquivos envolvidos (prováveis):** `src/Entity/Usuario.php`, `src/Controller/Conta/`, `src/Service/Conta/`, `src/DataObject/Conta/`, `src/Exception/Conta/`, `src/Serializer/Conta/`, `web/features/conta/`, `web/stores/useAuthStore.ts`, `web/routes/RotaProtegida.tsx`.

**Critérios de aceite:**
- Cadastro, login, renovação e saída funcionam em localhost.
- Atualizar a página mantém a sessão pela renovação por cookie.
- Erro de login não diferencia e-mail inexistente de senha errada.
- Nenhum token em `localStorage`.

**Verificação:** Roteiro manual de cadastro e login; `make doctrine-validate`; `make lint-all`.

**Depende de:** 81. **Bloqueia:** 83 a 100.

---

### Tópico 83 — Tema futurista preto e componentes base

**O que existe hoje:** O front usa a paleta gerada (`hivecode.grey.*`, `hivecode.brand.*`) por `scripts/gerar-paleta-brand.sh`. As três referências enviadas mostram: portfólio preto com destaque verde e etiquetas coloridas, cartões de habilidades com borda fina, e o site de Cyberpunk com botões de cantos cortados e painéis estilo HUD.

**Por que importa:** O visual é a identidade do produto e precisa nascer como sistema de componentes, não como estilo repetido em cada página.

**O que precisa acontecer:**

1. Definir a cor de destaque (padrão proposto: **âmbar**, que remete à colmeia) e regenerar a paleta com `bash scripts/gerar-paleta-brand.sh`. Trocar a cor depois deve exigir só rodar o script de novo. Proibido hex solto.
2. Tokens semânticos: fundo preto puro com gradiente radial sutil na cor de destaque no topo; superfícies quase pretas; borda de 1 px cinza escuro; texto principal quase branco e secundário cinza médio com contraste mínimo de 4,5:1.
3. Tipografia: títulos em fonte técnica larga e em caixa alta (por exemplo Chakra Petch), corpo em Inter, e fonte mono (JetBrains Mono) para comandos, tokens e chaves. Carregar só os pesos usados.
4. Componentes em `web/shared/ui/`: `PainelHud` (cantos em L e linha de brilho), `BotaoCortado` (canto cortado via `clipPath` do Chakra, com variantes primário e fantasma), `EtiquetaDeStatus` (grátis em verde, pago em âmbar, treina dados em vermelho, rápido em ciano), `TituloDeSecao` (número `01.` + título + linha fina), `CartaoTecnico`, `CampoDeCodigo` (bloco mono com botão de copiar), `GradeDePontos` (fundo).
5. Movimento sutil (brilho em hover, entrada suave) respeitando `prefers-reduced-motion`. Sem animação que dependa de `useEffect`.
6. Página interna de galeria dos componentes em `/app/design`, visível **somente em desenvolvimento**, para revisar o visual sem montar telas reais.

**Arquivos envolvidos (prováveis):** `scripts/gerar-paleta-brand.sh`, `web/shared/ui/*.tsx`, `web/shared/tema/`, `web/layouts/`.

**Critérios de aceite:**
- Trocar a cor de destaque exige apenas rodar o script de paleta.
- Todos os componentes passam em contraste 4,5:1.
- Nenhum `<div>`, `className` ou hex no JSX.
- A galeria não aparece em produção.

**Verificação:** Revisão visual da galeria nos tamanhos de tela 360, 768 e 1280 px; `make lint-all`.

**Depende de:** 81. **Bloqueia:** 84 a 100.

---

### Tópico 84 — Casca do app, rotas e estados de tela

**O que existe hoje:** Não há layouts nem rotas do Hivecode. O guia manda rotas só em `web/App.tsx`, guard em `web/routes/` e header/footer em `web/layouts/`.

**Por que importa:** Todas as páginas dos próximos tópicos entram nessa casca. Estados de carregando, vazio e erro padronizados evitam retrabalho.

**O que precisa acontecer:**

1. `LayoutPublico`: header com logo `< HIVECODE />`, navegação (Início, Modelos, CLI) e botões Entrar e Criar conta; footer curto. Páginas públicas: `/`, `/modelos`, `/cli`, `/entrar`, `/cadastrar`.
2. `LayoutDoApp`: barra lateral (Painel, Modelos, Chaves, Meu pool, CLI, Dispositivos, Sessões, Relatórios, Uso, Conta) e topo com o estado do dispositivo vinculado. Em telas estreitas a barra vira menu.
3. Rotas lazy em `App.tsx` com `lazyWithRetry`. As autenticadas ficam sob `/app/*` envolvidas por `RotaProtegida`. Rota 404 própria.
4. Componentes de estado em `web/shared/ui/`: `EstadoDeCarregamento` (esqueleto), `EstadoVazio` (com ação sugerida) e `EstadoDeErro` (com botão de tentar de novo).
5. Redirecionamento: usuário logado que abre `/entrar` vai ao painel; deslogado em `/app/*` vai a `/entrar` e volta ao destino depois.

**Arquivos envolvidos (prováveis):** `web/App.tsx`, `web/layouts/LayoutPublico.tsx`, `web/layouts/LayoutDoApp.tsx`, `web/routes/RotaProtegida.tsx`, `web/shared/ui/Estado*.tsx`.

**Critérios de aceite:**
- Navegação pública e autenticada funciona em desktop e celular.
- Cada página futura reaproveita os três estados sem recriar.
- Nenhuma página monta header ou footer por conta própria.

**Verificação:** Navegação manual com e sem login; `make lint-all`.

**Depende de:** 82, 83. **Bloqueia:** 85 a 100.

---

### Tópico 85 — Página inicial pública

**O que existe hoje:** Não existe página de apresentação. É a primeira coisa que alguém vê antes de criar conta.

**Por que importa:** Explica o que é o Hivecode, o que é grátis e o que a pessoa precisa fazer, em menos de um minuto de leitura.

**O que precisa acontecer:**

1. Hero: selo com a versão atual (vinda de `/api/v1/cli/versao`, tópico 90), título forte em caixa alta, uma frase sobre o pool de IAs gratuitas com troca automática quando uma esgota, e dois botões (Criar conta, Instalar o CLI).
2. Seção **Como funciona** em 4 passos numerados: criar conta, pegar chaves nas plataformas, instalar o CLI e vincular com o token, programar com troca automática de modelo.
3. Seção de recursos (cada um com ícone e uma linha): troca automática entre provedores, espera inteligente de cotas, verificação de erros de TypeScript depois de editar, sessões na web, relatório de erro com um comando.
4. Prévia de modelos: três provedores reais do catálogo (tópico 86) com etiquetas, e link para `/modelos`.
5. Demonstração de terminal em componente estático com animação por CSS (sem `useEffect`), mostrando uma troca de provedor.
6. FAQ curta: é grátis, o que acontece com meu código, onde ficam minhas chaves, funciona offline. Respostas fiéis ao que o sistema faz de fato (tópicos 88, 103 e 119).
7. Regra de conteúdo: **nenhum número inventado**. Contagens (quantidade de provedores, etc.) vêm da API.

**Arquivos envolvidos (prováveis):** `web/features/inicio/Inicio.tsx`, `web/features/inicio/components/`, `web/features/modelos/api.ts` (reuso).

**Critérios de aceite:**
- Página legível em celular e desktop.
- Todos os números exibidos vêm da API.
- Os dois botões levam a cadastro e instalação.

**Verificação:** Revisão visual e leitura de ponta a ponta; `make lint-all`.

**Depende de:** 84, 86 (prévia de modelos) e 90 (versão). **Bloqueia:** Nenhum.

---

### Tópico 86 — Catálogo de provedores: backend e dados

**O que existe hoje:** O conhecimento sobre provedores (links, planos, limites, privacidade, ordem de poder) está só em conversas e em `hivecode-providers.json`. O sistema não sabe nada disso.

**Por que importa:** A página de Modelos, o cofre de chaves e o pool precisam de uma fonte única e versionada sobre cada provedor.

**O que precisa acontecer:**

1. Entidade `ProvedorDoCatalogo`: `slug` único, `nome`, `urlCadastro`, `urlChaves`, `urlDocumentacao`, `urlBaseApi`, `formato` (OpenAI-compatível, Gemini, Cohere), `plano` (grátis, grátis com cartão, crédito inicial, pago), `limitesResumo`, `resetDeCota` (UTC, Pacífico, rolante), `privacidade` (não treina, pode treinar, exige aceite), `exigeCartao`, `exigeTelefone`, `qualidadeParaCodigo` (posição na ordem de poder), `padraoDaChave` (prefixo ou expressão para validar o formato), `notas`, `verificadoEm`, `ativo`.
2. Entidade `ModeloDoCatalogo` ligada ao provedor: `idDoModelo`, `nome`, `contexto`, `suportaFerramentas`, `gratis`, `precoEntradaPorMilhao`, `precoSaidaPorMilhao`, `notaDeCodigo` e `fonteDaNota`.
3. Migration por `make doctrine-diff`. Seed por comando `bin/console hivecode:catalogo:importar`, idempotente por `slug`, lendo `documentation/catalogo/provedores.json` **versionado no Git e sem nenhuma chave**.
4. Dados iniciais: Groq, OpenRouter, Google AI Studio, Mistral, Cerebras, NVIDIA NIM, Kilo, Z.ai, Cohere, Ollama Cloud (pago), SiliconFlow (pago), DeepSeek, MiniMax e Moonshot (Kimi). Cada um com `verificadoEm` e a fonte. A ordem de poder inicial vem do benchmark de 6 de dezembro de 2026 (3 tarefas) e deve ser marcada como tal.
5. Rotas públicas `GET /api/v1/provedores` e `GET /api/v1/provedores/{slug}`, com cache HTTP de 1 hora e `Serializer` próprio.
6. Regra de manutenção: limites e preços mudam. A página mostra a data de verificação, e o JSON do catálogo é a única coisa a editar para atualizar.

**Arquivos envolvidos (prováveis):** `src/Entity/ProvedorDoCatalogo.php`, `src/Entity/ModeloDoCatalogo.php`, `src/Repository/`, `src/Service/Catalogo/ImportarCatalogoService.php`, `src/Controller/Catalogo/`, `documentation/catalogo/provedores.json`.

**Critérios de aceite:**
- Importar duas vezes não duplica registros.
- A API pública não devolve nada que seja segredo.
- Cada provedor tem links de cadastro e de chave funcionando (conferidos à mão uma vez).

**Verificação:** Rodar o importador duas vezes; `curl` nas duas rotas; `make doctrine-validate`.

**Depende de:** 81. **Bloqueia:** 87, 88, 95, 96.

---

### Tópico 87 — Página Modelos (pública)

**O que existe hoje:** Não existe uma tela que mostre quais IAs gratuitas a pessoa pode usar nem onde pegar a chave.

**Por que importa:** É a porta de entrada: a pessoa vê as opções, entra no site de cada plataforma, cria a conta e volta com a chave.

**O que precisa acontecer:**

1. Rota pública `/modelos` usando `GET /api/v1/provedores`.
2. Filtros por chips: todos, grátis sem cartão, grátis com cartão, pagos baratos, não treina com meus dados, com ferramentas. Ordenação padrão **melhor para programar**; alternativas por preço e velocidade.
3. Cartão por provedor: nome, posição na ordem de poder, etiquetas (grátis, treina dados, exige cartão ou telefone), limites resumidos, melhores modelos e a data de verificação.
4. Botões **Criar conta** (`urlCadastro`) e **Onde pegar a chave** (`urlChaves`) abrindo em nova aba com `rel="noopener noreferrer"`; aceitar apenas `https`.
5. Passo a passo expansível por provedor (3 a 5 linhas: entrar com Google, abrir a área de chaves, criar, copiar).
6. Quando logado: selo **chave cadastrada** no cartão e botão **Já tenho a chave** abrindo o modal do tópico 89.
7. Aba **Pagos baratos** com preço por milhão de tokens (entrada e saída) e aviso de que o código vai para servidores do provedor.
8. Aviso fixo: limites e preços mudam; a página sempre mostra a data da última verificação.

**Arquivos envolvidos (prováveis):** `web/features/modelos/Modelos.tsx`, `web/features/modelos/components/`, `web/features/modelos/hooks/useProvedores.ts`.

**Critérios de aceite:**
- Todos os links externos abrem em nova aba e só em `https`.
- O filtro por privacidade esconde provedores que podem treinar com dados.
- Página usável em celular.

**Verificação:** Clicar em todos os links do catálogo; revisão visual; `make lint-all`.

**Depende de:** 83, 84, 86. **Bloqueia:** 89.

---

### Tópico 88 — Cofre de chaves: backend criptografado

**O que existe hoje:** As chaves ficam em `.env` local do CLI. Nada guarda chaves de forma segura do lado do servidor.

**Por que importa:** Guardar chaves de terceiros é a parte mais sensível do sistema. Um erro aqui vaza acesso às contas do usuário.

**O que precisa acontecer:**

1. Entidade `ChaveDeProvedor`: UUID, usuário, provedor, `rotulo`, `textoCifrado`, `nonce`, `idDaChaveMestra`, `ultimosQuatro`, `estado` (não verificada, válida, inválida, sem cota), `verificadaEm`, `criadoEm`, `removidaEm`.
2. `CifradorDeChaves` em `src/Infra/Cofre/`: libsodium `secretbox` com a chave mestra de `HIVECODE_CHAVE_MESTRA` (32 bytes em base64). Nonce novo por registro. `idDaChaveMestra` permite rotacionar sem perder dados.
3. Services atômicos: `GuardarChaveService`, `RemoverChaveService`, `VerificarChaveService`, `RevelarChavesParaDispositivoService` (usado só pelo sync do tópico 95). Falhas em `CofreException` com factories descritivos.
4. `VerificadorDeChave` em `src/Infra/Provedores/`: chama a rota de listagem de modelos do provedor com timeout curto. **Só a chave sai do servidor**, nenhum dado do usuário. O resultado atualiza o `estado`.
5. Rotas: `GET /api/v1/chaves` (somente máscara e `ultimosQuatro`), `POST /api/v1/chaves`, `DELETE /api/v1/chaves/{uuid}`, `POST /api/v1/chaves/{uuid}/verificar`. **Depois de salva, a chave nunca volta ao navegador.**
6. Comando `hivecode:cofre:rotacionar-chave-mestra` para recifrar tudo com uma nova chave mestra.
7. Documentar o risco: sem a chave mestra as chaves são irrecuperáveis (backup no tópico 118). Avisar na interface que chaves coladas em conversas ou prints devem ser rotacionadas.

**Arquivos envolvidos (prováveis):** `src/Entity/ChaveDeProvedor.php`, `src/Infra/Cofre/CifradorDeChaves.php`, `src/Infra/Provedores/VerificadorDeChave.php`, `src/Service/Cofre/`, `src/Controller/Cofre/`, `src/Exception/Cofre/`.

**Critérios de aceite:**
- Nenhuma resposta da API contém a chave em claro, exceto o sync autenticado por dispositivo.
- Banco e logs não contêm a chave em claro.
- Rotacionar a chave mestra mantém todas as chaves legíveis.

**Verificação:** Inspecionar a tabela no banco; checar logs após salvar; rodar a rotação; `make doctrine-validate`; `make lint-all`.

**Depende de:** 82, 86. **Bloqueia:** 89, 95.

---

### Tópico 89 — Página Chaves: voltar com a API key

**O que existe hoje:** Não há tela para a pessoa trazer a chave que criou na plataforma.

**Por que importa:** É a segunda metade do fluxo: o usuário foi ao site do provedor, criou a conta e volta aqui com a chave.

**O que precisa acontecer:**

1. Rota `/app/chaves` com um cartão por provedor do catálogo: estado, últimos 4 caracteres, verificada há quanto tempo e ações Verificar, Substituir e Remover.
2. Modal **Adicionar chave**: seletor de provedor (já preenchido quando vem de `/modelos`), campo de senha com botão de revelar apenas enquanto digita, validação do formato por `padraoDaChave`, botão **Salvar e verificar**.
3. Resultado claro após verificar: válida, inválida ou sem cota, com a mensagem do provedor traduzida em frase curta.
4. Progresso no topo: `3 de 8 provedores configurados` e estado vazio chamativo com link para `/modelos`.
5. Hooks da feature chamam a API; toast no hook; a chave digitada some do estado do componente assim que a requisição é enviada.

**Arquivos envolvidos (prováveis):** `web/features/chaves/Chaves.tsx`, `web/features/chaves/components/ModalAdicionarChave.tsx`, `web/features/chaves/hooks/`.

**Critérios de aceite:**
- Depois de salvar, a chave não aparece em nenhum lugar da interface.
- Prefixo errado para o provedor é recusado antes de enviar.
- Estado da chave reflete a verificação real.

**Verificação:** Fluxo manual com uma chave válida e uma inválida; revisão visual; `make lint-all`.

**Depende de:** 87, 88. **Bloqueia:** 95, 96.

---

### Tópico 90 — Página CLI: instalação e versão

**O que existe hoje:** O instalador existe (tópico 78, com checksum), mas não há página que explique a instalação nem entregue o comando certo para cada sistema.

**Por que importa:** Depois de criar conta e chaves, o próximo passo do usuário é instalar o CLI e vincular. A página precisa ser curta e copiável.

**O que precisa acontecer:**

1. Backend: `GET /api/v1/cli/versao` devolve versão atual, data, notas, e para cada plataforma a URL de download e o checksum. Fonte: `documentation/release/manifesto.json`, gerado no release (tópico 120).
2. Abas por sistema (Linux, macOS, WSL, Windows) pré-selecionadas pelo navegador, cada uma com o comando em `CampoDeCodigo` e botão de copiar.
3. Passo **Verifique**: `hivecode --versao`. Passo **Vincule**: `hivecode login`, com botão **Gerar token** (se logado) ou link para entrar.
4. Seção para desenvolvimento: como apontar o CLI para o localhost (`hivecode login --url http://localhost:<porta>`).
5. FAQ: requisitos, WSL e cópia no `clip.exe`, como atualizar, como desinstalar.

**Arquivos envolvidos (prováveis):** `src/Controller/Catalogo/CliController.php`, `web/features/cli/Cli.tsx`, `documentation/release/manifesto.json`.

**Critérios de aceite:**
- Os comandos copiados funcionam em cada sistema.
- A versão mostrada é a do manifesto, não um texto fixo.
- Sem manifesto, a página mostra aviso claro e não quebra.

**Verificação:** Executar cada comando copiado em ambiente limpo; `make lint-all`.

**Depende de:** 84; manifesto final no 120. **Bloqueia:** 93.

---

### Tópico 91 — Token de vinculação

**O que existe hoje:** O CLI não tem como provar a qual conta pertence.

**Por que importa:** O token curto, de uso único, é a ponte entre o navegador logado e o terminal.

**O que precisa acontecer:**

1. Entidade `TokenDeVinculacao`: UUID, usuário, `hashDoToken` (SHA-256), `expiraEm` (10 minutos), `usadoEm`, `criadoEm`, `ipDeCriacao`. O token em claro **nunca** é gravado.
2. Formato legível `HIVE-XXXX-XXXX` com alfabeto sem caracteres ambíguos (sem I, L, O, U). Gerado com fonte criptográfica.
3. `GerarTokenDeVinculacaoService`: no máximo 5 tokens ativos por usuário; o mais antigo é invalidado ao passar disso.
4. Rota `POST /api/v1/vinculacoes` (JWT de usuário) devolve o token em claro **uma única vez** e o horário de expiração. Rate limit por usuário.
5. Front: modal com contagem regressiva, botão copiar, botão **Gerar outro** e o comando pronto para colar (`hivecode login`).
6. Filtro de log para nunca registrar o corpo dessa resposta.

**Arquivos envolvidos (prováveis):** `src/Entity/TokenDeVinculacao.php`, `src/Service/Dispositivo/GerarTokenDeVinculacaoService.php`, `src/Controller/Dispositivo/`, `web/features/dispositivos/components/ModalDeVinculacao.tsx`.

**Critérios de aceite:**
- Token expira em 10 minutos.
- Só o hash aparece no banco.
- Gerar o sexto token invalida o mais antigo.

**Verificação:** Gerar tokens, esperar a expiração, conferir o banco; `make lint-all`.

**Depende de:** 82, 88 (padrões de segurança). **Bloqueia:** 92, 93, 94.

---

### Tópico 92 — Credencial do dispositivo e autenticação do CLI

**O que existe hoje:** Não existe forma de o CLI se autenticar na API.

**Por que importa:** Depois de vincular, o CLI precisa de uma credencial própria, revogável, separada da senha e do JWT do navegador.

**O que precisa acontecer:**

1. Entidade `Dispositivo`: UUID, usuário, `nome` (padrão o nome da máquina), `sistema`, `versaoDoCli`, `hashDaCredencial`, `prefixoVisivel` (`hvc_xxxx`), `ultimoAcessoEm`, `ultimoIp`, `criadoEm`, `revogadoEm`.
2. Rota pública `POST /api/v1/dispositivo/parear` com `{ token, nome, sistema, versaoDoCli }` e rate limit forte por IP. `ParearDispositivoService` valida o hash e a expiração e marca o token como usado com **atualização condicional** (evita duas vinculações simultâneas com o mesmo token).
3. A credencial é `hvc_` mais 32 bytes aleatórios em base64url, devolvida em claro **uma única vez** junto com o e-mail da conta. No banco fica só o hash.
4. `AutenticadorDeDispositivo`: authenticator do Symfony para `Authorization: Bearer hvc_...`. Atualiza `ultimoAcessoEm` no máximo uma vez por minuto.
5. `GET /api/v1/dispositivo/eu` para o CLI validar a credencial. Credencial revogada devolve 401 com `code: dispositivo_revogado`.
6. Exceções em `DispositivoException` com frases completas em português (`tokenExpirado()`, `tokenJaUtilizado()`).

**Arquivos envolvidos (prováveis):** `src/Entity/Dispositivo.php`, `src/Security/AutenticadorDeDispositivo.php`, `src/Service/Dispositivo/ParearDispositivoService.php`, `src/Exception/Dispositivo/`.

**Critérios de aceite:**
- Usar o mesmo token duas vezes falha na segunda.
- Duas requisições simultâneas com o mesmo token geram no máximo um dispositivo.
- A credencial do dispositivo não acessa rotas do navegador, e o JWT não acessa rotas do dispositivo.

**Verificação:** `curl` com token válido, expirado e repetido; tentativa de corrida com duas chamadas paralelas; `make lint-all`.

**Depende de:** 91. **Bloqueia:** 93, 94, 95, 97, 104.

---

### Tópico 93 — Página Dispositivos

**O que existe hoje:** Não há tela para ver ou controlar quais máquinas estão vinculadas.

**Por que importa:** Dá controle ao usuário: ele precisa conseguir ver e cortar o acesso de qualquer terminal.

**O que precisa acontecer:**

1. Rota `/app/dispositivos`: lista com nome, sistema, versão do CLI, último acesso ("há 3 min") e indicador de versão desatualizada (compara com `/api/v1/cli/versao`).
2. Ações: renomear, revogar (com confirmação clara) e **Vincular novo CLI** abrindo o modal do tópico 91.
3. Botão **Sair de todos os dispositivos** (usado também no tópico 97).
4. Rotas `GET /api/v1/dispositivos`, `PATCH /api/v1/dispositivos/{uuid}` e `DELETE /api/v1/dispositivos/{uuid}` (revogação lógica).
5. Estado vazio explicando como vincular o primeiro CLI.

**Arquivos envolvidos (prováveis):** `web/features/dispositivos/Dispositivos.tsx`, `src/Controller/Dispositivo/DispositivosController.php`, `src/Service/Dispositivo/RevogarDispositivoService.php`.

**Critérios de aceite:**
- Revogar corta o acesso do CLI na requisição seguinte.
- Lista mostra só dispositivos do próprio usuário.

**Verificação:** Vincular, revogar e conferir que o CLI recebe `dispositivo_revogado`; `make lint-all`.

**Depende de:** 91, 92, 90. **Bloqueia:** 97.

---

### Tópico 94 — CLI: `login`, `logout`, `status` e perfis local e produção

**O que existe hoje:** O CLI funciona sem conta. Configuração e chaves vêm de arquivos locais e do `.env`.

**Por que importa:** Este é o lado do terminal do pareamento. Precisa funcionar contra o localhost e contra produção sem mexer em código.

**O que precisa acontecer:**

1. Porta `ArmazemDeCredenciais` e implementação em arquivo `~/.config/hivecode/credenciais.<perfil>.json` com **modo 0600**. Se a permissão estiver mais aberta, o CLI recusa usar e explica como corrigir. Fake para testes.
2. `ClienteDoServidor` em `infra/servidor/`: `fetch` com timeout, erros tipados, cabeçalho `User-Agent` com versão. Respostas validadas com zod (esquemas em `infra/servidor/esquemas/`).
3. `hivecode login`: pede o token (aceita `--token`, `--url`, `--perfil`, `--nome`), valida o formato `HIVE-XXXX-XXXX` localmente, chama `/dispositivo/parear`, grava a credencial e mostra a conta vinculada.
4. `hivecode logout` apaga a credencial local e avisa o servidor se estiver online (melhor esforço). `hivecode status` mostra perfil, servidor, conta, dispositivo, última sincronização e se está online.
5. Perfis: `local` (padrão `http://localhost:<porta>` do compose) e `producao` (URL compilada, sobreposta por `HIVECODE_URL`). Regra de segurança: **recusar `http` exceto para localhost, 127.0.0.1 e [::1]**.
6. Primeiro uso interativo: o CLI pergunta "Cole o token de vinculação ou Enter para continuar sem conta". Enter segue offline. Opção `exigirConta` na configuração para quem quiser tornar o login obrigatório.
7. Slash `/conta` na TUI com o mesmo resumo do `status`. A barra de status mostra o perfil ativo (`web: local`) para evitar confundir ambientes.

**Arquivos envolvidos (prováveis):** `cli/packages/core/src/aplicacao/conta/`, `cli/packages/core/src/infra/servidor/`, `cli/packages/executavel/src/comandos/executarLogin.ts`, `executarStatus.ts`, `cli/packages/tui/src/componentes/BarraDeStatus.tsx`.

**Critérios de aceite:**
- `hivecode login` funciona contra localhost e contra produção.
- Arquivo de credenciais criado com 0600.
- `http` para host remoto é recusado.
- Sem conta o CLI continua funcionando.

**Verificação:** Testes com servidor HTTP falso (token válido, expirado, rede fora); `bun run verificar`.

**Depende de:** 92. **Bloqueia:** 95, 97, 100.

---

### Tópico 95 — Sincronização de chaves e provedores: web para o CLI

**O que existe hoje:** As chaves do CLI vêm de `.env` e `providers.json` editados à mão.

**Por que importa:** É o ponto do pedido: o usuário cadastra as chaves na web e o CLI passa a usá-las sem copiar nada.

**O que precisa acontecer:**

1. Backend: `GET /api/v1/dispositivo/configuracao` (autenticação de dispositivo) devolve `{ versao, provedores: [{ slug, urlBase, formato, modelo, chave, prioridade, ligado, privacidade, suportaFerramentas, limites }] }`. `ETag` e `If-None-Match`, `Cache-Control: no-store`. Corpo **nunca** vai para log.
2. `MontarConfiguracaoDoDispositivoFeature` orquestra catálogo, cofre e preferências de pool (tópico 96). A auditoria registra cada entrega de chaves (tópico 98).
3. CLI: `hivecode sincronizar` e sincronização automática ao abrir (timeout de 3 s). Falha de rede **não bloqueia** o uso: segue com a última configuração.
4. Armazenamento das chaves sincronizadas em `~/.config/hivecode/chaves.<perfil>.json` com modo 0600, separado das credenciais. O `.env` continua prevalecendo para quem preferir.
5. Mesclagem com `providers.json`: provedores vindos da web substituem os de mesmo `id`; os locais extras continuam. `/provedores` indica a origem de cada um (web, `.env`, arquivo).
6. Chave removida na web some do CLI no próximo sync. `doctor` testa as chaves sincronizadas.
7. Chaves nunca aparecem em log, evento, TUI nem mensagem ao modelo (reaproveitar `ocultarSegredosEmEstruturas`).

**Arquivos envolvidos (prováveis):** `src/Controller/Dispositivo/ConfiguracaoController.php`, `src/Feature/Dispositivo/MontarConfiguracaoDoDispositivoFeature.php`, `cli/packages/core/src/aplicacao/sincronizacao/`, `cli/packages/executavel/src/comandos/executarSincronizar.ts`, `cli/providers.json`.

**Critérios de aceite:**
- Cadastrar uma chave na web e rodar `hivecode sincronizar` deixa o provedor utilizável.
- Sem rede, o CLI usa a última configuração.
- Nenhuma chave aparece em saída, log ou evento.

**Verificação:** Testes com fakes (sync com e sem mudança, rede fora, 401); roteiro manual do tópico 100; `bun run verificar`.

**Depende de:** 86, 88, 89, 92, 94. **Bloqueia:** 96, 97, 100.

---

### Tópico 96 — Meu pool: ordem e liga/desliga sincronizados

**O que existe hoje:** A ordem e o estado dos provedores ficam em `providers.json`, editado à mão.

**Por que importa:** O usuário quer ver e ordenar seu pool pela web, do melhor para programar ao reserva, e que o CLI obedeça.

**O que precisa acontecer:**

1. Entidade `PreferenciaDePool`: usuário, provedor, `modelo`, `ordem`, `ligado`, `papeis` (editar, explorar, compactar).
2. Rotas `GET /api/v1/pool` e `PUT /api/v1/pool` (substitui a lista inteira, validando que todo item tem chave ou é opção local).
3. Página `/app/pool`: lista reordenável (arrastar e soltar acessível, mais botões subir e descer), alternância de ligado, selo de chave presente e botão **Ordenar por poder** (usa `qualidadeParaCodigo`).
4. Provedores que podem treinar com dados vêm **desligados** e só ligam com confirmação explícita.
5. O CLI aplica a ordem no sync preservando as regras do pool existentes (rebaixar roteadores dinâmicos, esperas curtas). O comando local `/modelo` continua fixando um provedor na sessão.
6. Mostrar no topo quantos provedores estão prontos (com chave e ligados).

**Arquivos envolvidos (prováveis):** `src/Entity/PreferenciaDePool.php`, `src/Controller/Cofre/PoolController.php`, `web/features/pool/Pool.tsx`, `cli/packages/core/src/aplicacao/pool/ordenarEntradasParaPedido.ts`.

**Critérios de aceite:**
- Reordenar na web muda a ordem real no CLI após o sync.
- Provedor sem chave não pode ser ligado.
- Provedor que treina dados nunca vem ligado por padrão.

**Verificação:** Reordenar, sincronizar e rodar um pedido no CLI observando o primeiro provedor; `make lint-all`; `bun run verificar`.

**Depende de:** 87, 89, 95. **Bloqueia:** 115.

---

### Tópico 97 — Revogação, expiração e reconexão

**O que existe hoje:** Sem vínculo não existe o que revogar. Com o vínculo, o CLI precisa reagir bem a perder o acesso.

**Por que importa:** Um dispositivo perdido ou revogado não pode continuar com chaves de terceiros na máquina.

**O que precisa acontecer:**

1. CLI: ao receber 401 com `dispositivo_revogado`, apaga a credencial **e as chaves sincronizadas**, avisa uma vez e orienta a rodar `hivecode login` de novo.
2. Modo offline: se o servidor estiver fora do ar, o CLI usa a última configuração sincronizada por até 30 dias (valor configurável) e depois avisa que precisa reconectar.
3. Credencial expira após 90 dias sem uso, com renovação deslizante a cada acesso. A web avisa quando um dispositivo está há mais de 60 dias sem aparecer.
4. **Sair de todos os dispositivos** revoga tudo de uma vez.
5. Comando `hivecode:vinculacoes:limpar` remove tokens expirados e dispositivos revogados antigos, agendado por cron.

**Arquivos envolvidos (prováveis):** `cli/packages/core/src/aplicacao/conta/tratarRevogacao.ts`, `src/Command/LimparVinculacoesCommand.php`, `src/Service/Dispositivo/`.

**Critérios de aceite:**
- Revogar na web faz o CLI limpar credencial e chaves na próxima chamada.
- Sem rede, o CLI continua funcionando dentro do prazo.
- Dispositivos sem uso por 90 dias deixam de funcionar.

**Verificação:** Testes com fakes de 401 e rede fora; roteiro manual de revogação; `bun run verificar`.

**Depende de:** 93, 94, 95. **Bloqueia:** 100.

---

### Tópico 98 — Segurança: limites, auditoria, cabeçalhos e CORS

**O que existe hoje:** Cada tópico anterior aplicou sua parte; falta a camada comum e a trilha de auditoria.

**Por que importa:** O sistema guarda chaves de terceiros e código do usuário. Precisa deixar rastro do que foi acessado e resistir a abuso.

**O que precisa acontecer:**

1. Rate limiters nomeados e centralizados: login, cadastro, vinculação, pareamento, verificação de chave, ingestão de sessão.
2. Entidade `EventoDeAuditoria` (usuário, dispositivo, tipo, IP, instante): login e falha, chave criada, verificada e removida, **chave entregue ao dispositivo**, token gerado e usado, dispositivo revogado.
3. Página **Atividade de segurança** dentro de Conta, listando os eventos recentes.
4. Cabeçalhos: CSP restritiva, `X-Content-Type-Options`, `Referrer-Policy: no-referrer`, HSTS em produção. CORS restrito às origens de `HIVECODE_ORIGENS_PERMITIDAS`.
5. Logs **sem corpo** de requisição para `/chaves`, `/vinculacoes`, `/dispositivo/*` e `/conta/*`. Revisar manualmente um log real.
6. Proteção contra enumeração de contas nas mensagens de cadastro e login.

**Arquivos envolvidos (prováveis):** `config/packages/rate_limiter.yaml`, `src/Entity/EventoDeAuditoria.php`, `src/EventListener/`, `web/features/conta/Atividade.tsx`.

**Critérios de aceite:**
- Cada chave entregue a um dispositivo gera linha de auditoria.
- Nenhum corpo sensível aparece em log.
- Origem não listada recebe erro de CORS.

**Verificação:** Disparar os limites; conferir cabeçalhos com `curl -I`; ler o log após um fluxo completo; `make lint-all`.

**Depende de:** 82, 88, 91, 92. **Bloqueia:** 100, 118.

---

### Tópico 99 — Contrato da API e documentação do pareamento

**O que existe hoje:** O contrato existe só no código e na tabela inicial do tópico 81.

**Por que importa:** CLI e web evoluem em ritmos diferentes. Um contrato escrito e versionado evita quebrar quem está com CLI antigo.

**O que precisa acontecer:**

1. Gerar `documentation/api/openapi.yaml` por comando do Makefile e mantê-lo atualizado junto com os controllers.
2. Diagramas de sequência (Mermaid) em `documentation/api/fluxos.md`: cadastro, vinculação, sincronização de chaves, revogação.
3. Tabela de `code` estáveis em `snake_case` e em inglês (`dispositivo_revogado`, `token_expirado`, `chave_invalida`, `cli_desatualizado`) com o significado e o que o CLI faz ao recebê-los.
4. Versionamento: campo `apiVersao` na saúde e cabeçalho `X-Hivecode-Cli` com a versão do CLI. CLI antigo demais recebe **426** com mensagem pedindo atualização, e o CLI exibe isso de forma clara.
5. Esquemas zod do CLI correspondentes a cada resposta, num único lugar (`infra/servidor/esquemas/`), citando a seção do contrato.

**Arquivos envolvidos (prováveis):** `documentation/api/openapi.yaml`, `documentation/api/fluxos.md`, `Makefile`, `cli/packages/core/src/infra/servidor/esquemas/`.

**Critérios de aceite:**
- Toda rota `/api/v1/` aparece no OpenAPI.
- Um CLI com versão simulada antiga recebe 426 e mostra a mensagem correta.

**Verificação:** Validar o YAML; chamar o servidor com versão antiga simulada; `bun run verificar`.

**Depende de:** 92, 95. **Bloqueia:** 100.

---

### Tópico 100 — Roteiro de fumaça da Parte 4 e `doctor --web`

**O que existe hoje:** O guia proíbe criar testes automatizados no sistema web, mas o fluxo de vinculação precisa ser provado em localhost e produção.

**Por que importa:** Fecha a Parte 4 com prova de ponta a ponta de que o pareamento e a sincronização funcionam.

**O que precisa acontecer:**

1. Escrever `documentation/progresso/roteiro-web.md` com o roteiro numerado: subir o ambiente, criar conta, abrir Modelos, salvar uma chave, gerar token, `hivecode login --url http://localhost:<porta>`, `hivecode status`, `hivecode sincronizar`, rodar um pedido simples, revogar na web e ver o CLI reagir.
2. `hivecode doctor --web`: servidor alcançável, versão da API compatível, credencial válida, relógio do sistema coerente, TLS válido em produção, chaves sincronizadas respondendo.
3. Executar o roteiro em localhost e depois em produção (ou homologação), registrando data e resultado.
4. Garantir `make lint-all` e `bun run verificar` limpos e corrigir o que o roteiro apontar.

**Arquivos envolvidos (prováveis):** `documentation/progresso/roteiro-web.md`, `cli/packages/executavel/src/comandos/executarDoctor.ts`.

**Critérios de aceite:**
- Roteiro completo passa em localhost.
- `doctor --web` aponta cada falha com uma instrução de correção.
- Lint e verificação sem avisos.

**Verificação:** O próprio roteiro.

**Depende de:** 81 a 99. **Bloqueia:** Parte 5.

---