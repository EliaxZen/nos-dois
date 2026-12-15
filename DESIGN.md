---
name: Nós Dois
description: Agenda íntima do casal — neo-brutalista pop: papel creme, tinta preta, coral, cobalto e amarelo
colors:
  bg: "#FFF4E0"
  card: "#FFFFFF"
  soft: "#FFF9EE"
  peach: "#FFE2B8"
  mist: "#E4E9FF"
  blush: "#FFE0D9"
  lilacSoft: "#E1E7FF"
  alertSoft: "#FFD9D2"
  okSoft: "#D3F2E8"
  warnSoft: "#FFEFB0"
  warnInk: "#6B4A00"
  roseLine: "#FFAE9F"
  ink: "#141210"
  line: "#141210"
  muted: "#57514A"
  border: "#141210"
  rose: "#FF6B57"
  roseDark: "#C2341F"
  lilac: "#5B7CFF"
  lilacDark: "#2F49C9"
  teal: "#11806A"
  gold: "#FFC83D"
  goldDark: "#7A5200"
  white: "#FFFFFF"
  danger: "#C21F1F"
  splash: "#FFF4E0"
typography:
  family: "Bricolage Grotesque 800/700 (display, title, section, code) + System para texto"
  display: { size: 36, weight: 700, tracking: -0.7 }
  title: { size: 28, weight: 700, tracking: -0.4 }
  titleSm: { size: 22, weight: 700 }
  section: { size: 17, weight: 700 }
  body: { size: 16, weight: 400, lineHeight: 24 }
  label: { size: 14, weight: 600 }
  meta: { size: 13, weight: 400 }
  caption: { size: 12, weight: 600 }
  button: { size: 16, weight: 700 }
  chip: { size: 13, weight: 600 }
  numeral: { size: 18, weight: 700, tabular: true }
  code: { size: 34, weight: 700, tracking: 4, tabular: true }
  source: "src/theme/ → type"
rounded:
  field: "8px"
  button: "12px"
  chip: "999px"
  card: "14px"
  hero: "20px"
  avatar: "999px"
  fab: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "16px"
  chip-active:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.white}"
    rounded: "{rounded.chip}"
  fab:
    backgroundColor: "{colors.roseDark}"
    textColor: "{colors.white}"
    rounded: "{rounded.fab}"
  avatar-elias:
    backgroundColor: "{colors.lilac}"
    textColor: "{colors.white}"
    rounded: "{rounded.avatar}"
  avatar-erica:
    backgroundColor: "{colors.rose}"
    textColor: "{colors.white}"
    rounded: "{rounded.avatar}"
---

# Design System — Nós Dois

## Overview

Visual neo-brutalista pop: fundo papel creme, títulos em Bricolage Grotesque, coral (Érica), cobalto (Elias) e amarelo (nós dois). Superfícies com borda tinta de 2px e sombra dura deslocada; ações primárias coral com texto tinta; ao tocar, o bloco afunda até a sombra. Fonte da verdade dos tokens: `src/theme/` (`colors`, `typography`, `spacing`, `shadows`, `motion`, `people`).

## Colors

- **Surface:** `bg`, `card`, `soft`, `peach`, `mist`, `blush`, `lilacSoft`
- **Text:** `ink` (principal), `muted` (secundário)
- **Brand:** `rose` / `roseDark` (Érica + CTA), `lilac` (Elias), `gold` (neutro do casal), `teal` (chips ativos)
- **Feedback washes:** `alertSoft`, `okSoft`, `warnSoft` / `warnInk`, `roseLine` — nunca hex solto nas telas
- **Feedback:** `danger`
- **AA sólido:** branco nunca sobre `rose`/`lilac`/`gold` puros (3.4 / 3.6 / 2.3:1). Fundo sólido com texto branco usa `roseSolid` / `lilacSolid` / `goldSolid` / `tealSolid` / `dangerSolid` (`solidOf(cor)`). `roseDark`, `lilacDark`, `goldDark`, `teal`, `warnInk`, `danger` são cor de **texto/ícone** de destaque (clareiam no escuro).
- **Sobre cor viva:** texto em cima de coral/amarelo/cobalto usa `onPop` (escuro nos dois temas); em cima de bloco `ink` usa `inkOn`.
- **Tema escuro (VT-01):** `palettes.light` / `palettes.dark` em `src/theme/colors.js`, mesmas chaves. `colors.x` lê o tema ativo; estilos em `themedStyles(() => ({ … }))` (nunca `StyleSheet.create` com cor) e cada tela chama `useScheme()`. Modo por celular (Automático 19h–6h / Claro / Escuro) em `src/theme/scheme.js`. O teste de contraste em `tests/unit.mjs` cobre os dois temas.
- **Tema da estação:** `src/lib/seasonTheme.js` (por casal, sincroniza) pinta topo da Home/Welcome, manchas do fundo (`Screen`) e marca-texto dos títulos; `useSeason()` dá os tons no tema ativo.
- Manter a paleta warm; ao evoluir, refinar contraste e hierarquia — não trocar por dark/purple SaaS genérico.

## Typography

Famílias de sistema (iOS System, Android sans-serif, web Segoe UI) via `font` / `type` em `src/theme/typography.js`. Escala única: `display` → `title` → `titleSm` → `section` → `body` / `bodyMuted` → `label` → `meta` → `caption`. Sem kickers ALL-CAPS; o título carrega a hierarquia. Copy em PT-BR, tom próximo.

## Layout

Mobile-first, portrait. Safe areas; cards empilhados; week strip e calendário como âncoras da home. Evitar dashboard multi-coluna no telefone.

## Elevation & Depth

- Sombras em `boxShadow` (nativo + web), três níveis: `shadow.card`, `shadow.raised` (diálogo), `shadow.fab`
- Sombra dura sem blur (`3px 3px 0 <line>`, `hardShadow(n)`) + borda `line` 2px; no escuro a sombra é clara; nunca glow ou sombra difusa

## Shapes

Cantos generosos em cards (~20); pills/chips e avatares circulares. FAB circular.

## Components

Primitivos em `src/ui/primitives.js` e motion em `src/ui/motion.js`: Avatar, CoupleAvatars, Chip, cards, loaders com heart. Reutilizar antes de inventar novos.

## Do's and Don'ts

**Do**
- Usar tokens de `src/theme/` (colors, type, space, radius, shadow, motion) — nunca hardcode de cores soltas em telas novas
- Tratar rose/lilac como identidade das pessoas
- Motion sutil (`PressableScale`, `FloatBreath`) — preferir `expo-animation` / Reanimated quando evoluir
- Press: botões escalam (`pressScale`), cards quase nada (`pressScaleSoft`), rows de lista mudam o fundo (`colors.pressed`). Entrada só em troca de estado; stagger ≤ 120ms; reduced motion = estado final, loops parados
- Listas de ações/atalhos: `Group` + `ActionRow` (linhas finas), não um card ou botão outline por item
- Manter PT-BR íntimo

**Don't**
- Substituir a paleta cream/rose por “AI purple gradient”; o escuro é o papel escuro da própria marca, não um dark SaaS genérico
- FAB genérico em toda tela; hamburger no lugar de navegação clara
- Cards idênticos com sombra cinza genérica fora do sistema
- Inter / Roboto forçados no web quando Segoe/System já definem a voz
