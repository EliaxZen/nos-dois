---
name: Nós Dois
description: Agenda íntima do casal — warm cream, rose e lilac
colors:
  bg: "#F8F1EA"
  card: "#FFFCFA"
  soft: "#FFF7F2"
  peach: "#F6E2D6"
  mist: "#F3E6F0"
  blush: "#FBE8EE"
  lilacSoft: "#EEE4F5"
  alertSoft: "#F8E4E6"
  okSoft: "#E7F0EE"
  warnSoft: "#FFF4D6"
  warnInk: "#7A5B14"
  roseLine: "#E8B8C4"
  ink: "#2F2723"
  muted: "#6B5A54"
  border: "#EBDCD2"
  rose: "#D46A86"
  roseDark: "#A9445F"
  lilac: "#9A7BB8"
  lilacDark: "#76589A"
  teal: "#3D6B66"
  gold: "#D4A05A"
  goldDark: "#86601F"
  white: "#FFFFFF"
  danger: "#B42318"
  splash: "#F8EFE8"
typography:
  family: "System / Segoe UI (web) / sans-serif (Android)"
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
  field: "12px"
  button: "16px"
  chip: "999px"
  card: "20px"
  hero: "28px"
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

Visual language íntima e warm: fundo creme, tipografia de sistema, acentos rose (Érica) e lilac (Elias). Superfícies em cards suaves com sombra lilac; ações primárias em rose. Fonte da verdade dos tokens: `src/theme/` (`colors`, `typography`, `spacing`, `shadows`, `motion`, `people`).

## Colors

- **Surface:** `bg`, `card`, `soft`, `peach`, `mist`, `blush`, `lilacSoft`
- **Text:** `ink` (principal), `muted` (secundário)
- **Brand:** `rose` / `roseDark` (Érica + CTA), `lilac` (Elias), `gold` (neutro do casal), `teal` (chips ativos)
- **Feedback washes:** `alertSoft`, `okSoft`, `warnSoft` / `warnInk`, `roseLine` — nunca hex solto nas telas
- **Feedback:** `danger`
- **AA sólido:** branco nunca sobre `rose`/`lilac`/`gold` puros (3.4 / 3.6 / 2.3:1). Fundo sólido com texto branco usa `roseDark` / `lilacDark` / `goldDark` (`solidOf(cor)`); `roseDark` passa 4.5:1 em todos os washes.
- Manter a paleta warm; ao evoluir, refinar contraste e hierarquia — não trocar por dark/purple SaaS genérico.

## Typography

Famílias de sistema (iOS System, Android sans-serif, web Segoe UI) via `font` / `type` em `src/theme/typography.js`. Escala única: `display` → `title` → `titleSm` → `section` → `body` / `bodyMuted` → `label` → `meta` → `caption`. Sem kickers ALL-CAPS; o título carrega a hierarquia. Copy em PT-BR, tom próximo.

## Layout

Mobile-first, portrait. Safe areas; cards empilhados; week strip e calendário como âncoras da home. Evitar dashboard multi-coluna no telefone.

## Elevation & Depth

- Sombras em `boxShadow` (nativo + web), três níveis: `shadow.card`, `shadow.raised` (diálogo), `shadow.fab`
- Preferir elevação leve + borda `border` em vez de multi-layer glow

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
- Substituir a paleta cream/rose por “AI purple gradient” ou dark mode sem pedido
- FAB genérico em toda tela; hamburger no lugar de navegação clara
- Cards idênticos com sombra cinza genérica fora do sistema
- Inter / Roboto forçados no web quando Segoe/System já definem a voz
