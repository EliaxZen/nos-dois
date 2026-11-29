# Nós Dois — Roadmap 2.0

> Base: v1.0.4 (Expo SDK 58, RN 0.88, JS, Expo Router). Pesquisa feita em nov/2026. Fontes como `[S#]` → lista "Fontes" no fim. Item sem `[S#]` = ideia própria a partir do código/produto.

**Legenda das tags** — `impacto` A/M/B · `esforço` P/M/G · `entrega` **OTA** (só JS, vai por EAS Update) ou **APK** (módulo nativo novo ⇒ novo build; runtimeVersion = appVersion).
Formato: `ID · Título — descrição · [A·P·OTA] [S#]`. "já existe — melhorar:" = já está no app, só evoluir.

---

## 1. Resumo executivo

- O app já cobre o núcleo (agenda, lembretes, clima, Cantinho+, sync E2E). A 2.0 deve **aprofundar o ritual a dois** (perguntas, memórias, planos, jogos) e **sair do app** (widgets, atalhos, notificações mais espertas), sem virar rede social nem app de terapia.
- Os apps do segmento convergem em 4 pilares: calendário compartilhado (Cupla, Raft), conversa/perguntas (Paired, Lovewick), álbum/memórias/mensagem (Between), finanças (Honeydue) [S16][S17][S18][S19][S24]. O Nós Dois já tem 1 e meio; falta profundidade em perguntas, memórias com foto e finanças leves.
- **Maior diferencial possível**: widgets de tela inicial (contagem regressiva, "hoje a dois") e Live Activities. `expo-widgets` foi promovido a estável no SDK 56 para iOS [S1][S23]; para Android a doc fala em suporte com subconjunto de componentes [S3] — **verificar na versão 58 antes de prometer** (como o público é Android/APK, isso é decisivo). Alternativas: Glance via config plugin [S22].
- **Animações** é a seção maior de propósito: Reanimated 4 (CSS animations, shared element estável a partir da 4.8 segundo a doc) [S13][S14][S15] já está instalado; boa parte é **OTA**.
- **Sync**: o LWW por item funciona, mas tem limites reais no código (tombstones `deletedIds` cortados em 80, polling de 4 s, relógio do aparelho como árbitro). Dá para evoluir sem backend próprio; CRDT (Yjs/Automerge) só se aparecer edição concorrente de texto [S4][S7].
- **Segurança**: o código de 6 caracteres + scrypt N=2^14 é o elo fraco de um doc público no `mantledb.sh`: quem adivinhar o código lê tudo. Subir para segredo longo (QR/link) e/ou PAKE é o item de maior retorno em privacidade [S8][S9].
- Cerca de 60% dos itens são **OTA**. Itens APK estão concentrados em: widgets, expo-image/audio/sqlite (se ainda não instalados), geofencing, CSPRNG nativo, atalhos.

---

## 2. Top 20 para a 2.0 (impacto / esforço)

| # | Item | Por quê | Tags |
|---|------|---------|------|
| 1 | PR-01 Segredo de pareamento longo (QR + link) | Fecha o maior risco: código de 6 chars adivinhável contra doc público | A·M·OTA |
| 2 | WI-01 Widget "Hoje a dois" + contagem regressiva | Maior ganho de uso diário; apps do tipo vivem de widget de contagem [S18] | A·G·APK |
| 3 | JO-01 Perguntas do dia em decks (+ histórico lado a lado) | Núcleo de Paired/Lovewick [S18][S19]; já existe base com streak | A·M·OTA |
| 4 | AN-01 Transições de página com identidade (shared element) | Cara de app premium; Reanimated 4 já instalado [S13] | A·M·OTA |
| 5 | LE-01 Lembrete "saindo de casa" + trânsito/clima no aviso | Notificação útil, não ruído; usa dados já buscados | A·M·OTA |
| 6 | ME-01 Memórias com foto (expo-image + picker) | Between gira em torno de álbum/Memory Box [S24]; timeline já existe | A·G·APK |
| 7 | SY-01 Merge por campo (não por item inteiro) | Elimina "perdi minha edição" quando os dois editam | A·M·OTA |
| 8 | AG-01 Planos com votação de datas ("quando fica bom?") | Reaproveita freeSlots e votação de ideias | A·M·OTA |
| 9 | AN-02 Celebrações (confete/coração) em marcos | Prazer barato; Reanimated puro, respeita reduced motion | M·P·OTA |
| 10 | LE-02 Lembretes recorrentes inteligentes (sonecar, "já fiz") | Hoje lembrete é só aviso; falta ação na notificação [S12] | A·M·OTA |
| 11 | QA-01 Testes unitários do merge/crypto/recorrência | Sync e criptografia sem teste = risco de perda de dados | A·M·OTA |
| 12 | PR-02 Rotação de chave / "trocar código" | Hoje não há como revogar um código vazado | A·M·OTA |
| 13 | SY-02 Indicador de estado do sync (verde/sincronizando/offline) | Confiança; hoje o usuário não sabe se foi enviado | M·P·OTA |
| 14 | VT-01 Tema noite automático (paleta neo-brutalista escura) | Uso à noite; manter tinta/papel invertidos | M·M·OTA |
| 15 | JO-02 Quiz "quanto eu te conheço" | Gamificação leve e íntima, sem placar tóxico [S18] | M·M·OTA |
| 16 | AN-03 Skeletons e empty states ilustrados | Substitui spinners; Shimmer já existe | M·P·OTA |
| 17 | WI-02 Atalhos de app (long-press: novo evento, dar um toque) | Atrito mínimo; baixo custo | M·P·APK |
| 18 | ME-02 "Neste dia" (há 1 ano) | Memória sem esforço; só depende do que já foi salvo | M·P·OTA |
| 19 | AC-01 Escala de fonte do sistema + contraste AA auditado | Acessibilidade real em borda de 2px e cores pop | M·M·OTA |
| 20 | DI-01 Canal de update + changelog "novidades" in-app | Fecha ciclo OTA já existente; comunica a 2.0 | M·P·OTA |

---

## 3. Plano em 3 fases

**Fase 1 — 2.0 OTA-only (quick wins, sem novo APK)**
Segurança e base: PR-01, PR-02, SY-01, SY-02, QA-01. Experiência: LE-01, LE-02, JO-01, JO-02, AG-01, ME-02, AN-01..AN-12, VT-01, AC-01, DI-01. Tudo que depender só de JS/Reanimated já instalado.

**Fase 2 — 2.0 APK (um único build novo, juntar tudo)**
Widgets (WI-01..), atalhos, expo-image/picker para fotos (ME-01), CSPRNG nativo (expo-crypto/`getRandomValues`) para nonces/segredos, expo-sqlite/armazenamento se for migrar do AsyncStorage, geofencing opcional. Bump de `version` ⇒ novo `runtimeVersion` ⇒ quem não instalar o APK fica sem OTA — plano de distribuição no §21.

**Fase 3 — 2.x depois**
CRDT (Yjs/Automerge) se houver edição de texto concorrente [S4][S7], PAKE completo [S8][S9], Live Activities, Wear/relógio, finanças com import de extrato, modo viagem completo, IA local de sugestão de encontros.

---

## 4. Agenda & planos

- AG-01 · Planos com votação de datas — propor 2-3 horários, o outro vota; vira evento ao fechar · [A·M·OTA] [S17]
- AG-02 · Já existe (semana → mês, recorrência) — melhorar: arrastar evento para outro dia (long-press + soltar) · [M·M·OTA]
- AG-03 · Já existe (free days / "Estamos livres?") — melhorar: sugerir os 3 melhores horários e criar evento em 1 toque · [A·M·OTA]
- AG-04 · Visão "só nós dois" × "só meus" × "só dela/dele" — filtro por pessoa com cores coral/cobalto/amarelo · [M·P·OTA] [S16]
- AG-05 · Eventos privados (só o dono vê o título; o outro vê "ocupado") — cuida de surpresas e presentes · [M·M·OTA]
- AG-06 · Evento-surpresa — esconde detalhes até a data; notificação misteriosa · [M·M·OTA]
- AG-07 · Modelos de evento ("Date night", "Mercado", "Academia") — um toque preenche tudo · [M·P·OTA]
- AG-08 · Duração e "bloco de tempo" visual na linha do dia (timeline vertical) · [M·M·OTA]
- AG-09 · Detecção de conflito entre eventos dos dois com aviso gentil · [M·P·OTA]
- AG-10 · Já existe (.ics export) — melhorar: importar .ics e assinar feed de feriados/futebol · [M·M·OTA] [S17]
- AG-11 · Ler o calendário do celular (expo-calendar, só leitura) para mostrar "ocupado" sem copiar títulos · [A·M·APK] [S1]
- AG-12 · Rotinas semanais ("terça é dia de cozinhar pra você") com rodízio de quem faz · [M·M·OTA]
- AG-13 · Aniversários e datas (namoro, primeiro beijo, amigos) com ano de origem e "faz X anos" · [M·P·OTA]
- AG-14 · Busca global (eventos, listas, memórias) com atalho na Home · [M·M·OTA]
- AG-15 · Desfazer exclusão ("Apagado — desfazer") via toast com snackbar · [A·P·OTA]
- AG-16 · Anexar link/endereço ao evento com "abrir no Maps" (já há navigate.js — estender) · [M·P·OTA]
- AG-17 · Agenda de datas especiais do mês (feriados × aniversários × marcos) em uma tela só · [B·P·OTA]
- AG-18 · Tarefas com data (to-do no calendário) separadas de eventos · [M·M·OTA] [S17]

## 5. Lembretes & notificações

- LE-01 · Lembrete "hora de sair" com tempo de trajeto (manual por evento) + clima do destino · [A·M·OTA]
- LE-02 · Ações na notificação (Adiar 10 min, Feito, Responder 👍) via categorias do expo-notifications · [A·M·OTA] [S12]
- LE-03 · Já existe (lembretes padrão) — melhorar: vários lembretes por evento (1 dia, 1 h, 10 min) · [M·P·OTA]
- LE-04 · Resumo da manhã ("Hoje vocês têm 2 coisas; vai chover às 17h") · [A·M·OTA]
- LE-05 · Resumo da noite (o que ficou pendente, pergunta do dia não respondida) · [M·P·OTA]
- LE-06 · Horário de silêncio por pessoa (não acordar às 6h) · [M·P·OTA]
- LE-07 · Já existe (dar um toque) — melhorar: toques com significado ("pensando em você", "saudade", "bora jantar?") · [M·P·OTA]
- LE-08 · Notificação quando o outro responde a pergunta do dia / vota ideia · [M·M·OTA]
- LE-09 · Alarme exato no Android 12+ quando for lembrete crítico (permissão SCHEDULE_EXACT_ALARM) — avaliar se vale o aviso de permissão · [B·M·APK] [S12]
- LE-10 · Agrupar notificações por tipo (canais Android: agenda, toques, perguntas) com som/vibração distintos · [M·P·OTA] [S12]
- LE-11 · Lembrete de "agradecer / elogiar" opcional (nudge amoroso 1×/semana, desligável) · [B·P·OTA] [S18]
- LE-12 · Lembrete de data comemorativa com sugestão de presente a partir de Desejos · [M·P·OTA]
- LE-13 · Painel "por que não recebi?" (diagnóstico de permissão, bateria, token push) — já há notifyStatus.js · [M·P·OTA]
- LE-14 · Lembrete baseado em local (chegou/saiu de casa) via geofencing — limite de 100 geofences no Android; não reinicia o app terminado [S10] · [M·G·APK] [S10][S11]
- LE-15 · Lembrar de pendência da lista de mercado ao passar perto do mercado (opt-in explícito) · [B·G·APK] [S10]

## 6. Momentos & memórias

- ME-01 · Memórias com foto (expo-image + image-picker), compressão e miniatura · [A·G·APK]
- ME-02 · "Neste dia" — o que aconteceu há 1, 2, 3 anos na timeline · [M·P·OTA]
- ME-03 · Já existe (timeline) — melhorar: filtro por ano/pessoa/lugar e linha do tempo "scrubável" · [M·M·OTA]
- ME-04 · Já existe (cápsulas do tempo) — melhorar: cápsula para ambos abrirem juntos na mesma data com contagem · [M·M·OTA]
- ME-05 · Cartas de amor (texto longo, papel creme, selo de cera animado) · [M·M·OTA] [S24]
- ME-06 · Áudio-recado de até 30 s guardado como memória (expo-audio) — E2E obriga cifrar blobs; ver SY-12 · [M·G·APK] [S1]
- ME-07 · Álbum de lugares ("onde fomos") com mapa e pino · [M·G·APK]
- ME-08 · Selos/lembranças de datas (ingresso, print do cardápio) como "figurinhas" · [B·M·OTA]
- ME-09 · Retrospectiva anual "Nosso ano" em cartões (estilo story) com números reais do app (sem inventar) · [A·G·OTA]
- ME-10 · Retrospectiva mensal curta (eventos feitos, perguntas respondidas, dias juntos) · [M·M·OTA]
- ME-11 · Contador "dias juntos / semanas / horas" e marcos redondos (100, 500, 1000 dias) com celebração · [M·P·OTA]
- ME-12 · Tag de humor/clima por memória (🌧️ preguiça, ☀️ passeio) · [B·P·OTA]
- ME-13 · Memória fixada no topo da Home por um dia ("lembra disso?") · [M·P·OTA]
- ME-14 · Exportar tudo como álbum/PDF/ZIP local ("livro do casal") · [M·G·OTA]
- ME-15 · Compartilhar um cartão bonito (imagem) de um marco para o Instagram/WhatsApp, sem dados sensíveis · [M·M·APK]
- ME-16 · Playlist do casal: guardar link de música por memória · [B·P·OTA]
- ME-17 · Gratidões — "3 coisas que gostei em você esta semana" lado a lado no domingo · [M·P·OTA] [S18]

## 7. Jogos & conexão

- JO-01 · Decks de perguntas (leves, apimentadas, futuro, memórias) com histórico lado a lado · [A·M·OTA] [S18][S19]
- JO-02 · Quiz "quanto eu te conheço" (cada um responde por si e adivinha o outro) · [M·M·OTA] [S18]
- JO-03 · Já existe (pergunta do dia + streak) — melhorar: revelar só quando os dois respondem (envelope fechado animado) · [A·P·OTA]
- JO-04 · "Isto ou aquilo" rápido (swipe) com placar de afinidade, sem ranking · [M·M·OTA]
- JO-05 · Desafios da semana (cozinhar juntos, caminhada, um dia sem celular) com checklist · [M·M·OTA] [S19]
- JO-06 · Linguagens do amor — mini-teste e "dica da semana" (sem diagnosticar nada) · [M·M·OTA] [S18]
- JO-07 · Cartões de conversa para viagem de carro/jantar (modo "sem celular", só um cartão por vez) · [M·P·OTA]
- JO-08 · Roleta de decisão ("onde comer?", "que filme?") com opções salvas e animação de roleta · [M·P·OTA]
- JO-09 · Cara ou coroa/dado/par-ou-ímpar animado com haptic · [B·P·OTA]
- JO-10 · Bingo de encontros (cartela 3×3 de coisas para fazer no ano) · [M·M·OTA]
- JO-11 · "Balde de desejos" a dois (lista de 100 coisas) com progresso · [M·P·OTA]
- JO-12 · Já existe (ideias de encontro com like/pass) — melhorar: "match" quando os dois curtem + sugerir data livre · [A·M·OTA]
- JO-13 · Ideias de encontro por orçamento, tempo, clima e energia ("noite preguiçosa") · [M·P·OTA]
- JO-14 · Conquistas leves ("10 perguntas", "primeiro mês de streak") — sem pontos competitivos · [M·M·OTA]
- JO-15 · Streak "suave" (perdoa 1 dia, congela nas viagens) para não gerar culpa · [M·P·OTA]
- JO-16 · Mensagem secreta datada ("abra quando estiver triste") — variação de cápsula · [M·P·OTA]
- JO-17 · Check-in de humor opcional (emoji do dia) visível só quando o outro também faz · [M·P·OTA] [S21]
- JO-18 · Combinados do casal (ex.: "sem celular na mesa") com revisão mensal · [B·P·OTA] [S21]
- JO-19 · Hora do abraço: botão que vibra os dois aparelhos em sincronia (haptic pairing) · [M·M·OTA]
- JO-20 · Jogos de papel (forca, jogo da velha, adedonha) em turnos assíncronos · [B·G·OTA]
- JO-21 · Trilha "Primeiros 30 dias de 2.0" (onboarding gamificado, 1 mini tarefa/dia) · [B·M·OTA]

## 8. Finanças leves do casal

- FI-01 · Caixinha de metas ("viagem", "casa") com valor alvo e progresso — manual, sem banco · [M·M·OTA] [S18]
- FI-02 · Divisão de contas "quem deve a quem" (acerto de contas) com saldo corrente · [M·M·OTA] [S18]
- FI-03 · Gasto rápido (valor + categoria + quem pagou) em 2 toques · [M·M·OTA]
- FI-04 · Resumo do mês por categoria, com gráfico simples e paleta do app · [M·M·OTA]
- FI-05 · Contas fixas/recorrentes com lembrete de vencimento · [M·M·OTA] [S18]
- FI-06 · Orçamento de encontro (quanto sobra este mês para passeios) · [B·P·OTA]
- FI-07 · Regra de divisão configurável (50/50, proporcional à renda, por item) · [M·M·OTA]
- FI-08 · Exportar CSV mensal · [B·P·OTA]
- FI-09 · Fotografar cupom para anexar ao gasto (cifrado) · [B·G·APK]
- FI-10 · Importar extrato CSV (sem acesso a bancos — evita Open Finance e riscos) · [B·G·OTA]
- FI-11 · Cofre de presentes (valor reservado para a data do outro, escondido) · [B·M·OTA]
- Nota: sem integração bancária de propósito; Honeydue faz isso e tem peso regulatório próprio [S18].

## 9. Listas & casa

- LI-01 · Já existe (listas a dois) — melhorar: reordenar por arrastar, seções e itens riscados animados · [M·M·OTA]
- LI-02 · Lista de mercado por corredor/categoria com autocompletar do histórico · [M·M·OTA]
- LI-03 · Marcar quem vai comprar/fazer cada item · [M·P·OTA]
- LI-04 · Lista fixa recorrente ("compras do mês") que reabre sozinha · [M·P·OTA]
- LI-05 · Divisão de tarefas da casa com rodízio e histórico ("quem lavou a louça") · [M·M·OTA] [S18]
- LI-06 · Já existe (desejos) — melhorar: wishlist com link, preço e "reservar sem o outro ver" para presentes · [M·M·OTA] [S17]
- LI-07 · Cardápio da semana com ingredientes que viram lista de mercado · [M·G·OTA]
- LI-08 · Watchlist de filmes/séries com "vamos ver hoje?" aleatório · [M·P·OTA]
- LI-09 · Lista de restaurantes para conhecer, com "visitado" e nota dos dois · [M·P·OTA]
- LI-10 · Notas rápidas fixadas (Wi-Fi, códigos, tamanhos de roupa) com bloqueio opcional · [B·P·OTA]
- LI-11 · Compartilhar lista via texto (cola no WhatsApp) em 1 toque · [B·P·OTA]
- LI-12 · Manutenção da casa (trocar filtro, pagar IPTU) como recorrentes · [B·M·OTA]
- LI-13 · Modo offline dedicado para o mercado (sinal ruim) com sync ao voltar · [M·P·OTA]

## 10. Viagens

- VI-01 · Viagem como entidade: datas, destino, hospedagem, check-in, tudo em um cartão · [A·G·OTA]
- VI-02 · Roteiro dia a dia com eventos ligados à viagem · [M·M·OTA]
- VI-03 · Checklist de mala compartilhado, com modelos (praia, frio, viagem de carro) · [M·P·OTA]
- VI-04 · Contagem regressiva da viagem na Home · [M·P·OTA]
- VI-05 · Clima do destino na semana da viagem (usa as mesmas APIs de clima) · [M·P·OTA]
- VI-06 · Documentos (reserva, passagem) guardados cifrados — texto/link; arquivos só com SY-12 · [M·G·APK]
- VI-07 · Orçamento da viagem ligado a FI-01 · [B·M·OTA]
- VI-08 · Fuso horário e "que horas são aí" quando um está viajando · [B·P·OTA]
- VI-09 · Modo "longe": contagem para se ver, atividades à distância, perguntas à noite · [M·M·OTA] [S19]
- VI-10 · Diário da viagem (1 linha por dia) que alimenta a retrospectiva · [M·P·OTA]
- VI-11 · Feriados prolongados com sugestão de destino por orçamento (usa dados de long weekends que já existem) — já existe, melhorar: botão "planejar esse feriado" · [M·P·OTA]

## 11. Saúde & bem-estar a dois (sem diagnosticar nada)

- BE-01 · Hábito a dois (beber água, caminhar, dormir cedo) com check simples, sem metas médicas · [M·M·OTA]
- BE-02 · Rotina de sono: "boa noite" com horário e lembrete para os dois · [B·P·OTA]
- BE-03 · Treino/caminhada marcada com o outro como evento recorrente · [B·P·OTA]
- BE-04 · Respiração guiada de 1 minuto (animação) para fazerem juntos · [B·M·OTA]
- BE-05 · Diário de gratidão compartilhado (ver ME-17) · [M·P·OTA]
- BE-06 · Registro opcional de ciclo/medicamento NÃO recomendado sem criptografia local adicional — tratar como dado sensível; só considerar com consentimento explícito e bloqueio do app · [B·G·OTA]
- BE-07 · Dia sem tela / hora de desconexão combinada · [B·P·OTA]
- BE-08 · Lembrete de consulta/exame como evento privado (AG-05) · [M·P·OTA]
- BE-09 · Agradecer e pedir ajuda: cartão "hoje estou cansado(a)" que o outro vê com carinho · [M·P·OTA]
- BE-10 · Aviso: sem conselhos clínicos; textos curtos, tom de cuidado, nada de score de relacionamento · [A·P·OTA]

## 12. Clima & cidade

- CL-01 · Já existe (clima/sol/ar/INMET/feriados) — melhorar: sugerir encontro conforme tempo ("vai chover: cinema") · [A·P·OTA]
- CL-02 · Previsão por hora na Home do dia do evento · [M·P·OTA]
- CL-03 · Alerta quando o evento ao ar livre tem chuva prevista (card no evento) · [M·P·OTA]
- CL-04 · Fase da lua e pôr do sol com "hora dourada" para fotos (já há lua/sol — expor melhor) · [B·P·OTA]
- CL-05 · Mapa "nossos lugares" (casa, trabalhos, favoritos) para trajetos · [M·G·APK]
- CL-06 · Tempo de trajeto até o trabalho do outro ("chega em 25 min") · [B·G·APK]
- CL-07 · Eventos da cidade (agenda cultural pública) filtrados por gosto — checar APIs públicas e termos de uso antes · [M·G·OTA]
- CL-08 · Qualidade do ar/UV com dica ("passe protetor") · [B·P·OTA]
- CL-09 · Dois fusos/duas cidades (quando um mora em outro lugar) · [M·M·OTA]
- CL-10 · Calendário de maré/ondas para cidades litorâneas já listadas (Santos, Rio…) · [B·M·OTA]
- CL-11 · Feriados municipais e pontes por CEP · [M·M·OTA]

## 13. Widgets & atalhos do sistema

> Widgets não rodam no runtime JS; exigem build nativo [S22]. `expo-widgets` está estável no iOS no SDK 56 [S1][S23]; a doc "unversioned" cita Android com subconjunto de componentes [S3] — confirmar na doc v58 antes de implementar. Alternativas: Glance via plugin [S22], Voltra/react-native-android-widget (não verifiquei versões/estado).

- WI-01 · Widget "Hoje a dois" (próximo evento + clima) · [A·G·APK] [S3][S22]
- WI-02 · Atalhos de app (long-press no ícone): Novo evento, Dar um toque, Pergunta do dia · [M·P·APK]
- WI-03 · Widget de contagem regressiva (dias para o marco) · [A·M·APK] [S18]
- WI-04 · Widget "dias juntos" estilo Couple Widget [S18] · [M·M·APK]
- WI-05 · Widget de lista de mercado (marcar do widget) · [M·G·APK]
- WI-06 · Widget "dar um toque" (1 toque envia) · [M·G·APK]
- WI-07 · Live Activity de evento em andamento/contagem (só iOS) · [B·G·APK] [S1][S23]
- WI-08 · Quick Settings tile Android "Novo evento" · [B·G·APK]
- WI-09 · Share target: compartilhar link/endereço de outro app → criar evento ou item de lista · [A·G·APK]
- WI-10 · Deep links (nosdois://evento/ID) e links de convite · [M·M·OTA]
- WI-11 · Notificação fixa "hoje" (opcional) com ações · [B·M·OTA]
- WI-12 · Assistente de voz/Google Assistant ("adicionar no Nós Dois") — App Actions · [B·G·APK]
- WI-13 · Tela de bloqueio: Live Activity iOS/Notificação expandida Android · [B·G·APK]
- WI-14 · Relógio (Wear OS) com próximo evento e toque — fora do escopo 2.0 · [B·G·APK]
- WI-15 · Ícone alternativo por estação/aniversário (expo icon switch) · [B·M·APK]

## 14. Animações & micro-interações

> Tudo sob `useReducedMotion`: sem movimento → fade curto ou nada. Base: `src/ui/motion.js` (PressableScale, FadeIn, ListEnter, Shimmer, FloatBreath, PulseDot, HeartLoader, SettleIn, ScreenExit). Reanimated 4.7.1 já instalado; CSS animations/transitions disponíveis [S14]; shared element estável/ligado por padrão a partir da 4.8 (hoje 4.7.1: flag) [S13][S15].

**Transições e navegação**
- AN-01 · Transições de página com identidade: slide curto + sombra dura que "afunda", cabeçalho mantendo a fonte Bricolage · [A·M·OTA] [S13]
- AN-02 · Celebrações: confete de formas retas (quadrados/estrelas) em marcos, streak e meta cumprida · [M·P·OTA]
- AN-03 · Skeletons com papel creme "respirando" no lugar de spinners (Shimmer existente) · [M·P·OTA]
- AN-04 · Shared element do cartão do evento para a tela de edição (sharedTransitionTag) · [M·M·OTA] [S13]
- AN-05 · Gesto de voltar com preview (Stack v5/predictive back no Android — experimental) · [B·M·OTA] [S1]
- AN-06 · Toque na aba com bounce de "carimbo" (escala + sombra dura) · [M·P·OTA]
- AN-07 · Mudança semana ⇄ mês: morph contínuo (altura + opacidade) em vez de troca seca · [M·M·OTA]
- AN-08 · Transição de dia na faixa semanal com deslize e "fita" selecionada · [M·P·OTA]
- AN-09 · Bottom sheet para criação rápida de evento (gesto de arrastar com snap) · [M·M·OTA] [S2]
- AN-10 · Parallax leve no hero da Home com o scroll (giroscópio fica de fora) · [B·P·OTA]

**Feedback e estados**
- AN-11 · Pull-to-refresh com coração/relógio animado marcando "sincronizado há Xs" · [M·P·OTA]
- AN-12 · Empty states ilustrados e animados (calendário vazio, lista vazia) com frases carinhosas · [M·P·OTA]
- AN-13 · Check de lista: risco desenhado + carimbo + leve colapso da linha · [M·P·OTA]
- AN-14 · Exclusão com "puff" (some em pedaços) + desfazer · [B·P·OTA]
- AN-15 · Botão de enviar: estado enviando → ✔ (morph) · [M·P·OTA]
- AN-16 · Toast/snackbar com mola e sombra dura · [M·P·OTA]
- AN-17 · Campo com erro treme 3× (shake) + haptic de erro · [M·P·OTA]
- AN-18 · Contador numérico rolando (dias juntos) estilo odômetro · [M·P·OTA]
- AN-19 · Barra de progresso de metas com preenchimento elástico · [B·P·OTA]
- AN-20 · Loader coração/dueto (CuteLoaders existente) com 2 corações que se encontram · [B·P·OTA]

**Personalidade e avatares**
- AN-21 · Avatares Elias/Érica com reações (piscar, sorrir) quando o outro entra · [M·M·OTA]
- AN-22 · "Presença": bolinha pulsando quando o outro está online (PulseDot existente — usar em mais lugares) · [M·P·OTA]
- AN-23 · Animação de "toque recebido": coração que sobe e some, com haptic em onda · [M·P·OTA]
- AN-24 · Envelope se abrindo (cápsula, pergunta do dia, carta) · [M·M·OTA]
- AN-25 · Selo de cera/carimbo para cápsulas lacradas · [B·M·OTA]
- AN-26 · Mascote opcional (coração 2D estilo adesivo) que reage a datas · [B·G·OTA]
- AN-27 · Fotos com efeito polaroid ao revelar (se ME-01) · [B·M·APK]
- AN-28 · Easter eggs: tocar 7× no logo, dia 12/06 · [B·P·OTA]

**Tema, dia/noite e estações**
- AN-29 · Céu animado atrás do cabeçalho por hora (nascer/pôr do sol reais) · [M·M·OTA]
- AN-30 · Transição de tema claro/escuro em círculo (revelação) · [B·M·OTA]
- AN-31 · Estações: partículas leves (folhas, flocos, flores) respeitando reduced motion — já existe tema de estação, melhorar · [B·M·OTA]
- AN-32 · Chuva animada quando a previsão é de chuva (só um "fio", baixo custo) · [B·P·OTA]
- AN-33 · Lua que muda de fase animada no widget de lua · [B·P·OTA]

**Técnicas e libs (avaliar custo/bundle antes)**
- AN-34 · Lottie (lottie-react-native) para celebrações — fácil, mas exige módulo nativo ⇒ APK; preferir Reanimated puro primeiro · [B·M·APK]
- AN-35 · Skia (@shopify/react-native-skia) para confete/partículas e shaders — pesado; só se AN-02 não bastar · [B·G·APK]
- AN-36 · Haptics pareados com animação (sucesso, erro, "batida de coração" ritmada) — haptics.js já existe · [M·P·OTA]
- AN-37 · Moti é opcional: com Reanimated 4 CSS animations, dispensa dependência extra [S14] · [B·P·OTA]
- AN-38 · Orçamento de animação: ≤ 1 animação "grande" por tela, 60 fps no Android de entrada · [A·P·OTA]
- AN-39 · Configuração "Movimento": Normal / Reduzido / Desligado dentro do app, além do sistema · [M·P·OTA]
- AN-40 · Testes visuais de motion (screenshots em Reduced Motion) · [B·M·OTA]

## 15. Visual / tema

- VT-01 · Tema escuro neo-brutalista (papel escuro, tinta creme, sombra clara) · [A·M·OTA]
- VT-02 · Já existe (tema da estação) — melhorar: cada estação também troca ilustrações e sons · [B·M·OTA]
- VT-03 · Cor de acento por casal (além de coral/cobalto): amarelo "nós" personalizável · [B·P·OTA]
- VT-04 · Fundo com textura de papel/ruído sutil (SVG/PNG pequeno) · [B·P·OTA]
- VT-05 · Ícones próprios (traço grosso 2px) no lugar de Ionicons genéricos · [M·M·OTA]
- VT-06 · Biblioteca de adesivos/emoji próprios para eventos e memórias · [M·M·OTA]
- VT-07 · Capas por lista/memória com padrões geométricos · [B·P·OTA]
- VT-08 · Fonte: usar Bricolage em números do calendário e contadores · [B·P·OTA]
- VT-09 · Guia visual vivo (tela de dev com todos os componentes) · [B·M·OTA]
- VT-10 · Layout adaptativo tablet/web (colunas) — Platform é "adaptive" no PRODUCT.md · [M·M·OTA]
- VT-11 · Ícone do app e splash alinhados ao DESIGN.md (checar divergência do PRODUCT.md, que ainda cita rosa/lilás) · [M·P·APK]
- VT-12 · Modo "foco" (esconde extras e deixa só agenda) · [B·P·OTA]

## 16. Acessibilidade

- AC-01 · Escala de fonte do sistema sem quebrar layouts (testar 130-200%) · [M·M·OTA]
- AC-02 · Auditoria de contraste AA (coral/amarelo sobre creme, textos `muted`) · [M·P·OTA]
- AC-03 · Rótulos e papéis (`accessibilityLabel/Role`) em toda ação · [A·M·OTA]
- AC-04 · Ordem de foco/leitor de tela na faixa semanal e calendário · [M·M·OTA]
- AC-05 · Alvos de toque ≥ 44 dp · [M·P·OTA]
- AC-06 · Não depender só de cor (coral/cobalto): ícone ou inicial junto · [M·P·OTA]
- AC-07 · Haptics e sons opcionais (já há Configurações) · [B·P·OTA]
- AC-08 · Modo "texto grande" dedicado · [B·P·OTA]
- AC-09 · Respeitar `reduceMotion` e "remover animações" do Android em todos os componentes novos · [A·P·OTA]
- AC-10 · Mensagens de erro em linguagem simples, nunca só código · [M·P·OTA]
- AC-11 · Teclado e foco no web (acessibilidade do preview) · [B·M·OTA]

## 17. Sync, offline & dados

> Hoje: JSON único em KV público, LWW por item (`updatedAt`), `deletedIds` limitado a 80, polling de 4 s, AsyncStorage.

- SY-01 · Merge por campo (título, hora, notas com timestamp próprio) em vez de item inteiro · [A·M·OTA]
- SY-02 · Indicador de estado do sync (sincronizado, enviando, offline, conflito resolvido) · [M·P·OTA]
- SY-03 · Relógio híbrido (HLC) para evitar vencer por relógio do celular errado · [M·M·OTA]
- SY-04 · Tombstones com idade (apagar após N dias) em vez do corte fixo de 80 — evita "ressuscitar" itens · [A·M·OTA]
- SY-05 · Polling adaptativo (rápido com app aberto, lento em segundo plano, backoff em erro) · [M·P·OTA]
- SY-06 · Fila de saída (outbox) persistente para edições offline · [M·M·OTA]
- SY-07 · Histórico/desfazer por versão (últimas N versões do documento, cifradas) · [M·G·OTA]
- SY-08 · Migração de schema versionada do doc (`schemaVersion`) com testes · [A·M·OTA]
- SY-09 · Particionar o doc (eventos, listas, memórias em chaves separadas) para escalar além de um blob · [M·G·OTA]
- SY-10 · Avaliar TinyBase como store reativo + persister (MMKV/SQLite) — ganha reatividade fina e CRDT opcional [S5][S7] · [M·G·APK]
- SY-11 · Avaliar Legend State (sync/persist declarativo; guia usa Supabase, mas vale pelo modelo) [S6] · [B·G·OTA]
- SY-12 · Blobs/fotos fora do doc principal, cifrados, com limite de tamanho do KV (verificar limites do mantledb antes) · [A·G·APK]
- SY-13 · CRDT (Yjs ou Automerge) apenas se surgir edição colaborativa de texto; custo FFI/bundle sem benchmark confiável encontrado [S4][S7] · [B·G·APK]
- SY-14 · expo-sqlite como storage local (consultas, índices; novos recursos de changeset no SDK 56) [S1] · [M·G·APK]
- SY-15 · Fallback de servidor: segundo KV/endpoint se o mantledb sair do ar, e plano de saída (self-host simples) · [A·M·OTA]
- SY-16 · Backup/restauração manual (arquivo cifrado) · [A·M·OTA]
- SY-17 · Detector de conflito visível ("o outro editou isto também") com escolha · [M·M·OTA]
- SY-18 · Já existe (presença) — melhorar: "visto por último" com fuso e sem vigilância (opcional) · [B·P·OTA]
- SY-19 · Sincronizar ao reabrir/voltar rede (AppState + NetInfo) · [M·P·OTA]

## 18. Privacidade & segurança

> Código atual: 6 caracteres → docId + chave (scrypt N=2^14, r=8, p=1) com sal fixo do app; nonce aleatório sem CSPRNG nativo (comentário em `cryptoSync.js`).

- PR-01 · Segredo longo (≥128 bits) em QR/link de convite; código curto só para "confirmar", não como segredo · [A·M·OTA]
- PR-02 · Rotação de chave: gerar novo segredo, recriptografar e migrar o doc, invalidar o antigo · [A·M·OTA]
- PR-03 · PAKE (SPAKE2, RFC 9382) para transformar código curto em chave forte sem expor ao servidor; exige cuidado de implementação [S8] · [M·G·OTA]
- PR-04 · OPAQUE (RFC 9807) é assimétrico/precisa de servidor — provavelmente excessivo aqui, registrar como avaliado [S9] · [B·G·OTA]
- PR-05 · Aumentar custo do KDF (scrypt N maior / Argon2id) com calibragem no aparelho mais fraco; não achei valores OWASP na pesquisa — consultar o cheat sheet antes · [M·M·OTA]
- PR-06 · Sal por casal (não fixo do app) para impedir tabelas pré-computadas · [M·P·OTA]
- PR-07 · CSPRNG nativo para nonces e segredo (expo-crypto / getRandomValues) · [A·P·APK]
- PR-08 · Bloqueio do app por biometria/PIN (expo-local-authentication) · [M·M·APK]
- PR-09 · Esconder prévia no seletor de apps (privacy screen) · [B·P·APK]
- PR-10 · Notificações sem conteúdo sensível na tela de bloqueio (opção "ocultar") · [M·P·OTA]
- PR-11 · Autenticação de mensagens: AAD ligando ciphertext ao docId e versão · [M·P·OTA]
- PR-12 · Confirmação visual do par ("seguro com Érica" — emoji/frase curta comparável nos dois aparelhos) contra impostor · [M·M·OTA]
- PR-13 · Apagar tudo (aparelho + doc) com confirmação · [A·P·OTA]
- PR-14 · Política de privacidade/aviso "o doc é cifrado, mas o KV é público: quem tiver o segredo lê" · [M·P·OTA]
- PR-15 · Revisão de tokens push: onde ficam, quem lê (hoje vão no doc cifrado) · [M·P·OTA]
- PR-16 · Revisão do que vai no log/crash report: nada de eventos em texto claro · [M·P·OTA]
- PR-17 · Dependências: `npm audit` e travar versões de @noble/* em CI · [B·P·OTA]

## 19. Qualidade, testes & arquitetura

- QA-01 · Testes unitários: merge LWW, recorrência, ICS, crypto round-trip, datas/fuso (já existe `__checks__`/`ideaCatalog.check.js` — evoluir para Jest) · [A·M·OTA]
- QA-02 · TypeScript gradual (JSDoc + `// @ts-check`, depois `.ts` nos libs) · [M·G·OTA]
- QA-03 · Lint/format em CI + `expo-doctor` · [M·P·OTA]
- QA-04 · Testes de integração do fluxo "parear → criar evento → ver no outro aparelho" com 2 instâncias · [A·G·OTA]
- QA-05 · Testes E2E (Maestro) para APK · [M·G·OTA]
- QA-06 · Error boundary + relatório local de falhas (já há ErrorBoundary) com botão "copiar diagnóstico" · [M·P·OTA]
- QA-07 · Telemetria opt-in mínima ou nenhuma — decidir e documentar · [B·P·OTA]
- QA-08 · Dividir arquivos grandes (`extras.js` 610 linhas, `SettingsScreen` 580, `TogetherScreen` 592) em módulos · [M·M·OTA]
- QA-09 · Feature flags simples no doc cifrado para liberar recursos por etapa · [B·M·OTA]
- QA-10 · Storybook leve/galeria de componentes (VT-09) · [B·M·OTA]
- QA-11 · Fixtures de estados de borda (offline, doc vazio, doc corrompido) · [M·P·OTA]
- QA-12 · Revisar `safe.js`: todas as chamadas externas com timeout e fallback · [M·P·OTA]
- QA-13 · Checklist de release (changelog, versão, runtimeVersion, teste de OTA) em arquivo · [M·P·OTA]
- QA-14 · Expo Router novo (SDK 56 não depende mais de React Navigation) — planejar remoção de `@react-navigation/*` diretos [S1] · [B·M·OTA]

## 20. Performance

- PF-01 · Memoizar listas e usar FlashList/`getItemLayout` onde houver listas longas · [M·M·OTA]
- PF-02 · Evitar re-render global no polling (comparação estrutural já existe — estender) · [M·P·OTA]
- PF-03 · Carregar Cantinho+/Info sob demanda (lazy) · [M·P·OTA]
- PF-04 · Cache de clima/extras com stale-while-revalidate (já há `extrasCache`) · [M·P·OTA]
- PF-05 · Hermes v1 (padrão no SDK 56) e bytecode diffing nos updates OTA [S1] · [M·P·OTA] [S1]
- PF-06 · Cuidado: regressão de memória conhecida com Hermes v1 + Reanimated/worklets no SDK 56 (corrigida no 57) — já estamos no 58, apenas medir [S1] · [B·P·OTA]
- PF-07 · Imagens: expo-image com cache em disco e placeholders (blurhash) · [M·M·APK]
- PF-08 · Reduzir tamanho do bundle (tree-shaking de ícones, remover libs sem uso) · [M·P·OTA]
- PF-09 · Medir tempo de abertura a frio e TTI; meta definida em ms · [M·M·OTA]
- PF-10 · Scrypt em worker/ocioso para não travar a UI (async já existe — conferir) · [M·P·OTA]
- PF-11 · Bateria: pausar polling com app em segundo plano; usar expo-background-task só se realmente necessário [S11] · [M·M·APK]
- PF-12 · Compressão do doc antes de cifrar (gzip/fflate) para reduzir tráfego · [B·P·OTA]

## 21. Distribuição (EAS, lojas)

- DI-01 · Changelog "novidades" in-app após OTA (modal com `.md`) · [M·P·OTA]
- DI-02 · Canais EAS (preview × production) e teste de OTA antes de publicar · [M·P·OTA]
- DI-03 · Já existe (otaUpdate) — melhorar: mostrar "atualização pronta, reiniciar agora?" com versão e tamanho · [M·P·OTA]
- DI-04 · Aviso "esta versão precisa do APK novo" quando runtimeVersion divergir · [A·P·OTA]
- DI-05 · Assinatura do APK estável + `eas credentials` documentado · [A·P·APK]
- DI-06 · Distribuição por link direto/GitHub Releases + QR de download para a Érica · [M·P·OTA]
- DI-07 · Play Store: teste interno/fechado (dois testers) — evita sideload · [M·M·APK]
- DI-08 · iOS via TestFlight se um dia houver iPhone (Live Activities dependem) · [B·G·APK]
- DI-09 · Perfil EAS Build `development` com expo-dev-client para widgets/geofencing · [M·P·APK]
- DI-10 · Versionamento semântico + tag no git + `CHANGELOG.md` · [B·P·OTA]
- DI-11 · EAS Observe/diagnóstico (em breve no SDK 56 segundo o changelog; avaliar quando sair) [S1] · [B·P·OTA]
- DI-12 · Ícone/descrição/capturas de tela para a ficha da loja (se ir para Play Store), sem fabricar depoimentos · [B·M·OTA]

---

## 22. Limites desta pesquisa (honestidade)

- **Não verifiquei** versões exatas/estado de `react-native-android-widget`, Voltra, Lottie, Skia, Moti, Legend State — só citei como candidatos.
- **expo-widgets no Android**: fontes divergem (SDK 56 fala em iOS estável [S1]; página "unversioned" cita Android com subconjunto [S3]). Confirmar em `docs.expo.dev/versions/v58.0.0/sdk/widgets` antes de prometer.
- **expo-notifications v58 / expo-background-task / atalhos / share extension**: não achei páginas específicas; itens WI-02/WI-09/LE-09 são plausíveis, mas precisam de checagem na doc oficial.
- **fivestones/family-organizer**: busca não confirmou o repositório. Open source de casais encontrado: both-app, UpLove, two-app [S20][S21][S25] — só olhei descrições, não o código.
- **Apps comerciais** (Paired, Lovewick, Between, Cupla, Honeydue, Raft, Love Nudge): informações vêm de listagens e artigos com viés de marketing; preços e funções podem estar desatualizados. Não encontrei material sobre Agapé, Couple Joy, Klymb.
- **Parâmetros OWASP/Argon2** não foram pesquisados em profundidade.
- Nenhum número de "eficácia" de app de casal foi usado.

---

## Fontes

- [S1] https://expo.dev/changelog/sdk-56
- [S2] https://expo.dev/blog/expo-ui-stable-sdk-56
- [S3] https://docs.expo.dev/versions/unversioned/sdk/widgets
- [S4] https://docs.expo.dev/guides/local-first/
- [S5] https://expo.dev/blog/how-to-synchronize-reactive-local-first-apps-with-tinybase
- [S6] https://supabase.com/blog/local-first-expo-legend-state
- [S7] https://tinybase.org/guides/persistence/third-party-crdt-persistence/
- [S8] https://www.rfc-editor.org/rfc/rfc9382.html
- [S9] https://www.rfc-editor.org/rfc/rfc9807.html
- [S10] https://docs.expo.dev/versions/v56.0.0/sdk/location
- [S11] https://docs.expo.dev/versions/v56.0.0/sdk/task-manager/
- [S12] https://docs.expo.dev/versions/v58.0.0/sdk/notifications/
- [S13] https://docs.swmansion.com/react-native-reanimated/docs/shared-element-transitions/overview
- [S14] https://swmansion.com/blog/introducing-reanimated-4-2-0
- [S15] https://swmansion.com/changelog/reanimated-4-5-0/
- [S16] https://www.paired.com/articles/best-calendar-apps-for-couples
- [S17] https://apps.apple.com/us/app/cupla/id1557764033
- [S18] https://www.betterhelp.com/advice/relations/11-fun-love-apps-for-couples-that-could-improve-your-relationship
- [S19] https://apps.apple.com/us/app/id1516199115?l=en-us
- [S20] https://github.com/both-app/both-app
- [S21] https://github.com/dgodoy-dev/UpLove
- [S22] https://reactnativerelay.com/article/react-native-android-widgets-expo-glance-2026
- [S23] https://expo.dev/blog/ios-widgets-and-live-activities-in-expo
- [S24] https://www.digitaltrends.com/mobile/best-apps-for-couples/
- [S25] https://github.com/two-app
