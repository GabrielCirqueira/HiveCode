# Roadmap — Hivecode (CLI de agente de código) · Parte 2

> Só comece depois de concluir a Parte 1. Recursos do agente, interface no terminal, distribuição e guia de instalação.
> O histórico concluído não fica aqui — ele vive em `documentation/progresso/`.
> Spec: [README.md](documentation/progresso/README.md) · depois de preencher: `make progresso`

**Numeração:** tópicos 41–60.

## Índice

| # | Tópico |
|---|---|
| 41 | Expansão de @arquivo |
| 42 | Compactação de contexto |
| 43 | Sessões persistentes |
| 44 | Prompt de sistema e instruções do projeto |
| 45 | Comandos de barra |
| 46 | Executável e raiz de composição |
| 47 | TUI: base e layout |
| 48 | TUI: identidade visual e temas |
| 49 | TUI: markdown e blocos de código |
| 50 | TUI: diff das edições |
| 51 | TUI: entrada avançada |
| 52 | TUI: atalhos e paleta de comandos |
| 53 | TUI: painel lateral |
| 54 | TUI: aprovação interativa de permissões |
| 55 | TUI: abas e várias sessões |
| 56 | Build binário e instalação |
| 57 | Teste ponta a ponta com provedores reais |
| 58 | Guia de instalação em /web (repositório do HiveCode) |
| 59 | Documentação e progresso |
| 60 | Polimento final |

## Checklist

- [x] **41. Expansão de @arquivo**
- [x] **42. Compactação de contexto**
- [ ] **43. Sessões persistentes**
- [ ] **44. Prompt de sistema e instruções do projeto**
- [ ] **45. Comandos de barra**
- [ ] **46. Executável e raiz de composição**
- [ ] **47. TUI: base e layout**
- [ ] **48. TUI: identidade visual e temas**
- [ ] **49. TUI: markdown e blocos de código**
- [ ] **50. TUI: diff das edições**
- [ ] **51. TUI: entrada avançada**
- [ ] **52. TUI: atalhos e paleta de comandos**
- [ ] **53. TUI: painel lateral**
- [ ] **54. TUI: aprovação interativa de permissões**
- [ ] **55. TUI: abas e várias sessões**
- [ ] **56. Build binário e instalação**
- [ ] **57. Teste ponta a ponta com provedores reais**
- [ ] **58. Guia de instalação em /web (repositório do HiveCode)**
- [ ] **59. Documentação e progresso**
- [ ] **60. Polimento final**

## Detalhamento

### Tópico 41 — Expansão de @arquivo

**O que existe hoje:** Sem referência a arquivos no prompt.

**Por que importa:** É o atalho que o usuário espera para dar contexto.

**O que precisa acontecer:** `expandirArquivos` pura (texto entra, texto sai) com leitor injetado, suporte a pastas, limite de tamanho e aviso quando o arquivo não existe.

---

### Tópico 42 — Compactação de contexto

**O que existe hoje:** O histórico cresce sem controle.

**Por que importa:** Ele é reenviado a cada requisição e consome a cota gratuita.

**O que precisa acontecer:** `CompactadorDeHistorico` em três etapas (truncar saídas antigas, resumir, descartar) com mensagem de sistema e últimas trocas protegidas e limite vindo da configuração do modelo.

---

### Tópico 43 — Sessões persistentes

**O que existe hoje:** Nada sobrevive ao fechar o programa.

**Por que importa:** Retomar o trabalho é parte da experiência.

**O que precisa acontecer:** `RepositorioDeSessao` em SQLite com listar, retomar e apagar sessões e título automático.

---

### Tópico 44 — Prompt de sistema e instruções do projeto

**O que existe hoje:** Sem instruções para o modelo.

**Por que importa:** A qualidade do agente depende muito do prompt e do contexto do projeto.

**O que precisa acontecer:** Prompt de sistema enxuto e leitura opcional de `HIVECODE.md` na raiz do projeto com regras específicas.

---

### Tópico 45 — Comandos de barra

**O que existe hoje:** Sem comandos internos.

**Por que importa:** Trocar modelo, limpar e ver uso não deveriam exigir sair do programa.

**O que precisa acontecer:** Registro de `/modelo`, `/provedores`, `/uso`, `/limpar`, `/desfazer`, `/sessoes`, `/ajuda` e `/sair`, cada um num arquivo pequeno.

---

### Tópico 46 — Executável e raiz de composição

**O que existe hoje:** Não existe ponto de entrada.

**Por que importa:** É onde as portas se ligam às implementações, e só ali.

**O que precisa acontecer:** `principal.ts` montando tudo, comandos `hivecode` (interativo), `hivecode run "pedido"` (sem interface), `hivecode doctor` e `hivecode --version`.

---

### Tópico 47 — TUI: base e layout

**O que existe hoje:** Sem interface.

**Por que importa:** A base define a sensação de qualidade do produto.

**O que precisa acontecer:** Pacote `tui` com OpenTUI e React: área de conversa, entrada fixa embaixo, barra de status e redimensionamento limpo, só consumindo a API pública do núcleo.

---

### Tópico 48 — TUI: identidade visual e temas

**O que existe hoje:** Sem estilo.

**Por que importa:** Visual agradável é requisito, não enfeite.

**O que precisa acontecer:** Paleta própria do Hivecode (honey e dark), tema claro e escuro, detecção do terminal, ícones com alternativa para terminais simples e troca de tema por comando.

---

### Tópico 49 — TUI: markdown e blocos de código

**O que existe hoje:** Sem renderização rica.

**Por que importa:** Respostas sem formatação são difíceis de ler.

**O que precisa acontecer:** Renderização de markdown, destaque de sintaxe em blocos de código, listas e tabelas, com rolagem suave e acompanhamento do final.

---

### Tópico 50 — TUI: diff das edições

**O que existe hoje:** O usuário não vê o que mudou.

**Por que importa:** Confiar no agente exige ver cada alteração.

**O que precisa acontecer:** Visualização de diff unificado e lado a lado nas edições, com cores, números de linha e resumo de arquivos alterados.

---

### Tópico 51 — TUI: entrada avançada

**O que existe hoje:** Entrada simples.

**Por que importa:** A entrada é o que o usuário mais usa.

**O que precisa acontecer:** Multilinha, histórico com setas, autocomplete de `@arquivo` e `/comando`, colar texto grande e cancelar com Esc.

---

### Tópico 52 — TUI: atalhos e paleta de comandos

**O que existe hoje:** Sem atalhos.

**Por que importa:** Usuário avançado quer fluidez sem mouse.

**O que precisa acontecer:** Mapa de atalhos configurável (nova sessão, trocar modelo, abrir paleta, rolar, interromper, alternar tema), paleta de comandos com busca (Ctrl+K) e tela de ajuda com todos os atalhos.

---

### Tópico 53 — TUI: painel lateral

**O que existe hoje:** Sem visão de estado.

**Por que importa:** Ver provedor ativo, cota e arquivos alterados evita surpresa.

**O que precisa acontecer:** Painel recolhível com provedores (ativo, em cooldown, esgotado e hora do reset), uso da sessão e arquivos modificados.

---

### Tópico 54 — TUI: aprovação interativa de permissões

**O que existe hoje:** A porta de aprovação não tem tela.

**Por que importa:** O pedido de permissão precisa ser claro e rápido.

**O que precisa acontecer:** Diálogo com o comando ou diff, opções permitir uma vez, sempre ou negar, e atalhos de uma tecla.

---

### Tópico 55 — TUI: abas e várias sessões

**O que existe hoje:** Uma conversa por vez.

**Por que importa:** Alternar entre tarefas sem perder contexto é o que o OpenCode oferece.

**O que precisa acontecer:** Barra de abas com sessões abertas, atalho para criar, fechar e alternar, cada aba com seu próprio loop e estado.

---

### Tópico 56 — Build binário e instalação

**O que existe hoje:** Só roda pelo código-fonte e o projeto não publica versões.

**Por que importa:** O usuário precisa instalar com um comando.

**O que precisa acontecer:** `bun build --compile` para Linux, macOS e Windows, publicação de binários em GitHub Releases por tag (`hivecode-vX.Y.Z`), script de instalação e atualização com URL pública e `hivecode --version`.

---

### Tópico 57 — Teste ponta a ponta com provedores reais

**O que existe hoje:** Só existem testes com fakes.

**Por que importa:** Cada provedor tem particularidades que só aparecem na prática.

**O que precisa acontecer:** Roteiro de fumaça com as suas chaves: tarefa real de edição, forçar um 429 para ver a troca de provedor, queda de rede e chave inválida, registrando o que cada provedor aceita.

---

### Tópico 58 — Guia de instalação em /web (repositório do HiveCode)

**O que existe hoje:** O `web/` do HiveCode tem Home, Login e Cadastro, e nada sobre o Hivecode.

**Por que importa:** O usuário precisa saber instalar e configurar sem ler código.

**O que precisa acontecer:** Feito no repositório do HiveCode (Symfony + React), não no projeto do Hivecode: feature `web/features/hivecode/` com uma página só, com requisitos, comando de instalação apontando para o script publicado no tópico 56, configuração do `.env`, primeiro uso e atalhos, seguindo o design system do Chakra e sem alterar a autenticação.

---

### Tópico 59 — Documentação e progresso

**O que existe hoje:** Os guias estão só em `documentation/guias/` desde o tópico 23; falta o restante.

**Por que importa:** A documentação precisa viver junto do resto do projeto.

**O que precisa acontecer:** README do projeto com instalação, configuração e exemplos, guias atualizados com o que mudou durante a construção e `make progresso` executado.

---

### Tópico 60 — Polimento final

**O que existe hoje:** Funciona, mas falta acabamento.

**Por que importa:** É o que separa uma ferramenta usável de uma agradável.

**O que precisa acontecer:** Mensagens de erro que dizem o que fazer, `hivecode doctor` verificando chaves e conexão, tempo de inicialização medido, revisão de todos os limites do guia e checklist final do PR.
