# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Casal Elias e Érica (dois usuários nomeados). Usam o app no dia a dia no celular (Android/iOS) e às vezes no web preview, para manter uma agenda compartilhada sem depender de redes sociais ou Firebase.

## Product Purpose

**Nós Dois** é a agenda privada do casal: criar um espaço compartilhado com código, ver o mesmo calendário, marcar compromissos, receber lembretes e puxar clima/localização da cidade certa. Sucesso = os dois abrem o app e enxergam a mesma vida juntos, sem atrito.

## Positioning

Espaço íntimo só deles (Elias / Érica), pareamento por código curto, sync simples — não é rede social nem app genérico de “casais”.

## Operating Context

- Um cria o espaço e manda o código; o outro entra.
- Cada um escolhe quem é (Elias ou Érica).
- Agenda, eventos, notificações no dia / um dia antes.
- Clima e horário do sol via localização.
- Rodam Expo Go / APK; stack Expo SDK 58 + React Native.

## Capabilities and Constraints

- App Expo/React Native (`expo` ~58), JS (não TypeScript no app atual).
- Tokens e UI em `src/theme/` (+ `src/ui/*`), rotas Expo Router em `src/app/`, telas em `src/screens/*`.
- Sem Firebase (ver `COMO-USAR.txt`).
- Idioma da interface: português (BR), tom próximo e carinhoso.
- Nomes Elias/Érica e cores de pessoa são identidade do produto.

## Brand Commitments

- Nome: **Nós Dois**.
- Voz: íntima, clara, sem corporativês; PT-BR.
- Paleta warm cream + rose (`#D46A86`) + lilac (`#9A7BB8`) — identidade do casal, **não** tratar como “AI slop” a evitar; preservar e refinar.
- Splash / adaptive icon: fundo `#F8EFE8`.
- Bundle: `com.eliaserica.nosdois`.

## Evidence on Hand

- `app.json`, `COMO-USAR.txt`, `src/theme/`, `src/app/`, `src/ui/primitives.js`, telas em `src/screens/`.
- Não fabricar depoimentos, pricing ou claims externos.

## Product Principles

1. Intimidade de dois — UI e copy sempre “nós”, nunca marketplace.
2. Clareza na agenda — hierarquia legível no celular primeiro.
3. Carinho sem kitsch — warmth intencional, não clutter de emojis.
4. Paridade iOS/Android/web — mesmo produto, respeito a affordances nativas.
5. Preservar identidade visual existente ao evoluir telas.

## Accessibility & Inclusion

Contraste legível no creme/rose; alvos de toque confortáveis; respeitar reduced motion quando houver animação.
