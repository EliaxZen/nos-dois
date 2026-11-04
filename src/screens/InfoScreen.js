import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, font } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn } from '../ui/motion';
import { CoupleAvatars, SectionTitle, SettingBlock } from '../ui/primitives';

function IconRow({ name, title, text, color = colors.teal }) {
  return (
    <View style={styles.iconRow}>
      <View style={[styles.iconBubble, { backgroundColor: color === colors.rose ? colors.blush : color === colors.lilac ? colors.lilacSoft : colors.soft }]}>
        <Ionicons name={name} size={16} color={color} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.iconTitle}>{title}</Text>
        <Text style={styles.iconText}>{String(text || '').replace(/([/?&=])/g, '$1\u200B')}</Text>
      </View>
    </View>
  );
}

export default function InfoScreen() {
  const { titleSize } = useLayout();
  return (
    <Screen scroll>
      <FadeIn>
        <View style={styles.head}>
          <CoupleAvatars size={48} />
          <Text style={styles.kicker}>guia do app</Text>
          <Text style={[styles.title, { fontSize: titleSize, lineHeight: titleSize + 6 }]}>Como tudo funciona</Text>
          <Text style={styles.sub}>
            Agenda local-first dos dois, sem Firebase. Sincroniza um JSON na nuvem, agenda lembretes no próprio aparelho e puxa clima e extras de APIs públicas.
          </Text>
        </View>
      </FadeIn>

      <SectionTitle title="O que é o Nós Dois" />
      <SettingBlock
        icon="heart-outline"
        title="Um datastore compartilhado + UI de casal"
        text="Cada plano é um evento com id, date, repeat, forWho e flags de notify. A Home deriva ocorrências com expandOccurrences. Não tem servidor próprio: Expo/React Native no client, MantleDB como KV HTTP."
      />
      <SettingBlock
        icon="phone-portrait-outline"
        title="Stack"
        text="Expo + React Native + React Navigation native stack. Persistência local em AsyncStorage. Sem FCM, sem auth OAuth, sem banco SQL. Perfil em nosdois:profile; estado da agenda em nosdois:state:{código}."
      />

      <SectionTitle title="Código do casal e sync" />
      <SettingBlock
        icon="key-outline"
        title="Código de 6 caracteres"
        text="Alfabeto sem I, O, 0, 1 (menos ambiguidade). Formato ABC-DEF. Não expira e não tem TTL. O docId é o código sem hífen. GET/POST em mantledb.sh no path /v2/nosdois-eliaserica-agenda/{docId}."
      />
      <SettingBlock
        icon="sync-outline"
        title="Poll de 4s + merge"
        text="subscribeEvents faz pull a cada 4 segundos. Merge last-write-wins por event.updatedAt. Delete usa tombstone em deletedIds (últimos 80). Se a nuvem 404 e o local tem dados, faz POST. Offline: a UI segue no cache local e o pill fica dourado."
      />
      <SettingBlock
        icon="refresh-outline"
        title="Sincronizar agora / Gerar novo código"
        text="Sincronizar força um pull. Gerar novo código copia o state (events + deletedIds) para um doc novo. O outro celular precisa Sair e joinCouple com o código novo. O doc antigo fica órfão na MantleDB."
      />

      <SectionTitle title="Home e ícones" />
      <View style={styles.card}>
        <IconRow name="heart" color={colors.rose} title="Coração (avatares, Combinar, bilhete)" text="Identidade do casal. Lilás = Elias, rosa = Érica. O FAB Combinar abre EventForm sem eventId (create). No card, o coração do bilhete pré-preenche title + date." />
        <IconRow name="settings-outline" color={colors.lilac} title="ajustes" text="Prefs: cidade (GPS/CEP/chip), weekendStart, defaultRepeat, defaultForWho, notify*. Também copia/reset do código." />
        <IconRow name="information-circle-outline" color={colors.teal} title="info" text="Esta tela. Só documentação de produto + arquitetura, sem side effects." />
        <IconRow name="pulse-outline" color={colors.teal} title="juntos · CÓDIGO" text="Status do last HTTP. Verde = último pull/push ok. Amarelo = catch de rede. Não é WebSocket; é health do poll." />
        <IconRow name="time-outline" color={colors.teal} title="Horário no card" text="Campo opcional time do evento. Se notifyAtTime estiver on, agenda trigger no Date local desse horário." />
        <IconRow name="cafe-outline" color={colors.rose} title="Dia só de vocês" text="Empty state: selectedISO sem visibleItems. O bilhete do dia, se existir, substitui esse empty." />
        <IconRow name="moon-outline" color={colors.roseDark} title="Cantinho do fim de semana" text="Bloco peach com getWeekendISOs (sáb+dom ou sex–dom). Tap no dia setSelected; os planos do dia aberto ficam na lista de cima, não duplicados embaixo." />
      </View>

      <SectionTitle title="Faixa de dias e clima" />
      <View style={styles.card}>
        <IconRow name="sunny-outline" color={colors.gold} title="Céu limpo / quase limpo" text="Open-Meteo daily.weather_code WMO 0–1. Dica outdoor." />
        <IconRow name="partly-sunny-outline" color={colors.teal} title="Sol e nuvem / instável" text="WMO 2 ou fallback. Serve rua ou sofá." />
        <IconRow name="cloudy-outline" color={colors.teal} title="Nublado / neblina" text="WMO 3, 45, 48." />
        <IconRow name="rainy-outline" color={colors.teal} title="Chuvisco, chuva, pancadas" text="WMO 51–67 e 80–82. Se rainChance ≥ 60, a dica vira indoor." />
        <IconRow name="thunderstorm-outline" color={colors.roseDark} title="Trovoada no clima" text="WMO ≥ 95 no forecast. Diferente do banner INMET (alerta oficial)." />
        <IconRow name="snow-outline" color={colors.teal} title="Frio úmido" text="WMO 71–77. Raro no BR, o label é de propósito." />
        <IconRow name="heart" color={colors.rose} title="Coração na faixa (hoje)" text="Só aparece se aquele dia não tem ícone de clima ainda. Hoje também ganha borda rosa." />
        <IconRow name="ellipse-outline" color={colors.rose} title="Bolinha embaixo do dia" text="Tem pelo menos uma ocorrência visível naquela ISO. Derived de marks = unique(visibleItems.date)." />
        <IconRow name="flag-outline" color={colors.teal} title="Feriado no card" text="Se não houver forecast do dia, mas holidays[iso] da BrasilAPI existir." />
      </View>

      <SectionTitle title="Extras do dia" />
      <View style={styles.card}>
        <IconRow name="thunderstorm-outline" color={colors.roseDark} title="Banner INMET" text="GET radarmeteorologico.com.br/api/v1/alertas?uf=XX. Pega o de maior nivel. Sem UF (GPS/CEP/chip) não busca." />
        <IconRow name="gift-outline" color={colors.roseDark} title="Fim de semana prolongado" text="caldays.com/api/long-weekends/br. Mostra o próximo bloco com end ≥ hoje. current = estamos dentro do range." />
        <IconRow name="sunny-outline" color={colors.gold} title="Nascer → pôr do sol" text="Hoje: sunandmoon.app/api/sun/{slug}. Outros dias: sunrise/sunset do próprio Open-Meteo." />
        <IconRow name="color-wand-outline" color={colors.gold} title="golden HH:MM–HH:MM" text="Golden hour da noite (sun.goldenHour.evening). Fallback: sunset − 30 min. Só no dia de hoje." />
        <IconRow name="moon-outline" color={colors.lilac} title="Fase da lua" text="whathappen.today/api/today?tz=America/Sao_Paulo&country=BR. Também alimenta a quote/linha do hero se a API de frase falhar." />
        <IconRow name="leaf-outline" color={colors.teal} title="Ar bom / Ar ok + AQI" text="Open-Meteo air-quality, US AQI. Abaixo de 51 bom, 51–100 ok, 101+ pesado (okForPark false), 151+ ruim." />
        <IconRow name="alert-circle-outline" color={colors.roseDark} title="Ar pesado / ruim" text="Mesmo endpoint. A ideia de encontro filtra parque se okForPark === false." />
        <IconRow name="water-outline" color={colors.teal} title="Ondas · metros" text="Só litoral (nome da cidade ou flag coastal). BrasilAPI CPTEC ondas. Height + direção." />
        <IconRow name="heart" color={colors.rose} title="Bilhete do dia" text="Tenta dateidea.connectorbay.com; se falhar, pickLocalIdea com seed do dia + weather kind. Combinar navega EventForm com ideaTitle e ideaDate = selected." />
      </View>
      <SettingBlock
        icon="cloud-outline"
        title="Cache e fail-soft"
        text="loadExtras guarda in-memory 20 min por chave cidade+lat+lon+uf. Cada fetch tem try/catch e timeout ~8–10s. Uma API morta não derruba as outras. fetchJson 404 com empty não throw."
      />

      <SectionTitle title="Planos" />
      <SettingBlock
        icon="calendar-outline"
        title="Ocorrências"
        text="repeat: once, daily, every2days, weekly, biweekly, weekends, altWeekends, monthly. visibleItems explode o range à frente e gera occurrenceKey = id-ISO. Card sem id é ignorado. Legado repeatWeekly ainda mapeia para weekly."
      />
      <SettingBlock
        icon="people-outline"
        title="Pra quem + cor da barra"
        text="forWho ambos | elias | erica. A barra do card usa personColor(forWho), ou createdBy se for ambos. Lembrete ainda agenda nos dois aparelhos — forWho hoje é label visual, não ACL de notify."
      />
      <SettingBlock
        icon="notifications-outline"
        title="Lembretes locais"
        text="expo-notifications. Não é push: cada device, no callback do subscribe, faz cancelAll + schedule DATE. Kinds: twoDays, dayBefore, onDay (notifyHour, default 10:00), atTime (usa event.time). Passado (when ≤ now) é skip. Web: no-op."
      />

      <SectionTitle title="Ajustes e permissões" />
      <SettingBlock
        icon="navigate-outline"
        title="Cidade do clima"
        text="placeSource gps | cep | manual. GPS: expo-location precise, Promise.race 14s. CEP: BrasilAPI v2, vira lat/lon/uf. Chip da lista grava coords fixas. Boot pede location + notifications; se placeSource já for manual/cep, não sobrescreve o GPS."
      />
      <SettingBlock
        icon="options-outline"
        title="Defaults"
        text="weekendStart, defaultRepeat, defaultForWho e os notify* só valem para plano NOVO (buildForm). Editar um plano existente não herda de novo as prefs, a não ser que você mude no form."
      />

      <View style={{ height: 24 }} />
      <Text style={styles.foot}>
        APIs públicas, sem key no client. Se uma cair, a agenda dos dois continua — o extra que falhou some até o próximo cache miss.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingTop: 8, paddingBottom: 4 },
  kicker: {
    marginTop: 12,
    color: colors.roseDark,
    fontWeight: '700',
    fontFamily: font,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'lowercase',
  },
  title: { marginTop: 4, fontWeight: '700', color: colors.ink, fontFamily: font },
  sub: { marginTop: 8, color: colors.muted, lineHeight: 22, fontFamily: font },
  card: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  iconRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  iconTitle: { fontWeight: '700', color: colors.ink, fontFamily: font, fontSize: 14, lineHeight: 20, flexShrink: 1 },
  iconText: { marginTop: 2, color: colors.muted, fontFamily: font, fontSize: 13, lineHeight: 19, flexShrink: 1 },
  foot: { color: colors.muted, fontFamily: font, lineHeight: 20, fontSize: 13, paddingBottom: 12 },
});
