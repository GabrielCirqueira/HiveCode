# Spike — OpenTUI: Mouse, Seleção de Texto e Área de Transferência (OSC 52)

## Conclusão

A inspeção da versão instalada de `@opentui/core` e `@opentui/react` confirmou suporte nativo aos três pilares:

1. **Rastreamento de mouse e rolagem:** `createCliRenderer({ exitOnCtrlC: false, useMouse })` ativa/desativa o rastreamento de mouse globalmente; componentes `<scrollbox>`, `<box>` e `<text>` recebem eventos de roda do mouse e cliques (`onMouseDown` / `onMouseUp`). Desligar `useMouse: false` devolve a seleção nativa do terminal (além de `Shift+arrastar` com mouse ativo).
2. **Seleção de texto:** `@opentui/core` expõe `Selection`, `renderer.getSelection()`, `renderer.hasSelection` e `renderer.clearSelection()`. `@opentui/react` expõe o hook `useSelectionHandler((selection) => { ... selection.getSelectedText() })`, disparado quando o usuário seleciona texto na TUI.
3. **OSC 52:** `@opentui/core` possui `renderer.copyToClipboardOSC52(text)`, porém sem envelopamento automático específico de passthrough `tmux` com política de limite configurável (100 KB) nem fallback determinístico para comandos nativos (`wl-copy`, `xclip`, `xsel`, `pbcopy`, `clip.exe`) testável sem TTY.

## Decisão adotada no Hivecode

- Usar o mouse e a seleção nativa do OpenTUI (`useMouse`, `useSelectionHandler`, `onMouseDown` nos botões `[copiar]` dos blocos de código), respeitando as opções `mouse` e `copiarAoSelecionar` em `~/.config/hivecode/config.json`.
- Manter um modelo puro de seleção e extração em `cli/packages/tui/src/selecao/extrairTextoSelecionado.ts` (coordenadas linha/coluna, normalização, remoção de espaços finais, seleção por palavra e por linha) totalmente coberto por testes unitários.
- Centralizar a cópia na porta `AreaDeTransferencia` (`cli/packages/tui/src/areaDeTransferencia/`), priorizando OSC 52 (com passthrough `tmux`, obrigatório em SSH e limite de 100 KB com aviso) e recorrendo aos comandos nativos do sistema operacional quando necessário.
