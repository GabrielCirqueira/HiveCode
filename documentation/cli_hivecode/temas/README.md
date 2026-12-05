# Temas do Hivecode CLI

O Hivecode inclui 4 famílias de tema (todas com variante escura e clara, contraste mínimo WCAG 4,5:1 validado por teste automatizado e alternativa ASCII automática quando o terminal não suporta Unicode).

Troque em tempo real com `/tema <nome>` ou alterne claro/escuro com `Ctrl+T`. A escolha é persistida em `~/.config/hivecode/config.json`.

## 1. Neon Grid (padrão · `/tema neon`)

- **Estilo:** bordas retas (`┌ ─ ┐ │ └ ┘`), rótulos em colchetes (`[VOCÊ]`, `[HIVE]`, `[SISTEMA]`, `[ERRO]`), faixa lateral `▌`.
- **Cores (escuro):** fundo `#0A0E14`, destaque ciano `#00E5FF`, ações/aprovação magenta `#FF2BD6`, sucesso `#39FF9A`, erro `#FF6B81`, texto secundário `#9FB3C8`.

```text
┌─ ◆ Hivecode 0.2.0 ── Sessão atual ────────── ◈ groq · qwen3.8-27b ─┐
[01 principal] [02 testes]
▌ [VOCÊ]
  Explique o fallback do pool
▌ [HIVE]
  O pool troca de provedor em 400, 404, 422 e 429...
┌─ INPUT ─────────────────────────────────── Shift+Enter · Ctrl+K ───┐
│ > _                                                                │
└────────────────────────────────────────────────────────────────────┘
● pronto │ groq │ qwen3.8-27b │ neon │ DIFF:UNI │ Ctrl+K comandos
```

## 2. Terminal Verde (`/tema verde`)

- **Estilo:** bordas retas, estética fósforo verde.
- **Cores (escuro):** fundo `#0A0E14`, destaque `#39FF14`, brilho `#7BFF63`, secundário `#89D68E`.

## 3. Gelo (`/tema gelo`)

- **Estilo:** bordas retas, paleta sóbria azul-gelo.
- **Cores (escuro):** fundo `#0A0E14`, destaque `#8EC9FF`, brilho `#C2E2FF`, texto `#F0F6FC`.

## 4. Honey (`/tema honey`)

- **Estilo:** bordas arredondadas (`╭ ╮ ╰ ╯`), paleta âmbar clássica do Hivecode v0.1.
- **Cores (escuro):** fundo `#111216`, destaque âmbar `#F59E0B`, brilho `#FBBF24`, texto `#F5F0E6`.
