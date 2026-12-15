import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, themedStyles, type } from '../theme';
import { Screen } from '../ui/layout';
import { FadeIn } from '../ui/motion';
import { CoupleAvatars } from '../ui/primitives';
import { useScheme } from '../theme/scheme';

function Chapter({ title, children }) {
  return (
    <View style={styles.chapter}>
      <Text style={styles.chapterTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function P({ children }) {
  return <Text style={styles.p}>{children}</Text>;
}

function Lead({ children }) {
  return <Text style={styles.lead}>{children}</Text>;
}

function Note({ children }) {
  return (
    <View style={styles.note}>
      <Text style={styles.noteText}>{children}</Text>
    </View>
  );
}

export default function InfoScreen() {
  useScheme(); // re-pinta a tela quando o tema claro/escuro troca
  return (
    <Screen scroll>
      <FadeIn>
        <View style={styles.masthead}>
          <CoupleAvatars size={44} />
          <Text style={styles.docTitle} accessibilityRole="header">
            Guia do Nós Dois
          </Text>
          <Text style={styles.docDeck}>
            Como a agenda dos dois funciona — sem Firebase, sem rede social, só o cantinho de vocês.
          </Text>
        </View>
      </FadeIn>

      <View style={styles.toc}>
        <Text style={styles.tocLabel}>Neste guia</Text>
        {[
          'O que é',
          'Código e sync',
          'Home e planos',
          'Clima e extras',
          'Lembretes',
          'Avisos no Android',
          'Ajustes',
        ].map((item, index) => (
          <View key={item} style={styles.tocRow}>
            <Text style={styles.tocNum}>{index + 1}</Text>
            <Text style={styles.tocItem}>{item}</Text>
          </View>
        ))}
      </View>

      <Chapter title="O que é">
        <Lead>
          Nós Dois é a agenda privada do Elias e da Érica. Cada um escolhe quem é neste celular, um cria o espaço e
          manda o código; o outro entra. Em alguns segundos os dois veem a mesma vida juntos.
        </Lead>
        <P>
          Não tem servidor próprio: o app grava localmente e sincroniza um JSON na nuvem (MantleDB). Sem FCM, sem OAuth,
          sem banco SQL no client.
        </P>
      </Chapter>

      <Chapter title="Código e sync">
        <P>
          O convite é um link com um código forte de 26 caracteres (sem I, O, 0, 1). Não expira. Ele é a chave de vocês:
          a nuvem só guarda um resumo dele, e os dados vão cifrados.
        </P>
        <P>
          A cada ~4 segundos o app puxa mudanças. Merge last-write-wins por updatedAt. Apagar usa tombstone. Sem
          internet, a agenda local continua; o indicador fica dourado.
        </P>
        <Note>
          Gerar código novo copia os planos deste celular. No outro aparelho: sair do espaço e entrar com o código novo.
        </Note>
      </Chapter>

      <Chapter title="Home e planos">
        <P>
          A Home mostra a faixa de dias, o dia selecionado, o fim de semana e o que vem depois. Combinar abre o
          formulário de plano. Lilás é Elias; rosa é Érica; juntos usam os dois.
        </P>
        <P>
          Repetições: uma vez, diário, a cada 2 dias, semanal, quinzenal, fins de semana, fins alternados, mensal. O
          card mostra horário, lembrete e pra quem.
        </P>
      </Chapter>

      <Chapter title="Clima e extras">
        <P>
          Cidade vem de GPS, CEP ou lista. Open-Meteo traz o céu; feriados e extras (lua, ar, ondas no litoral, bilhete
          do dia) entram quando a API responde. Se uma falhar, o resto segue.
        </P>
      </Chapter>

      <Chapter title="Lembretes">
        <P>
          Lembretes de planos são locais neste aparelho. O “toque” tenta push remoto quando o outro já abriu o app e
          liberou avisos; se não der, avisa quando sincronizar. Em Ajustes dá pra ver se os avisos estão liberados aqui.
        </P>
      </Chapter>

      <Chapter title="Avisos no Android">
        <Lead>Se o lembrete chega num celular e no outro não:</Lead>
        <P>
          1. Ajustes do celular → Apps → Nós Dois → Notificações → tudo liberado (incluindo o canal “Lembretes
          urgentes”).
        </P>
        <P>2. Bateria → sem restrição / sem “otimizar” o Nós Dois (Xiaomi, Samsung e Motorola adoram silenciar app).</P>
        <P>3. No app: Ajustes → Liberar avisos + Tocar lembretes neste celular (teste local).</P>
        <Note>
          Xiaomi/HyperOS: Autostart ligado + sem economia agressiva. Samsung: Coloque o app em “Sem limite” na bateria.
        </Note>
      </Chapter>

      <Chapter title="Ajustes">
        <P>
          Em Ajustes ficam o código, mandar código, sincronizar, toque, buscar atualização, cidade do clima e padrões
          dos planos. O ícone de brilho na Home abre o Cantinho+ (listas, datas, cápsulas…).
        </P>
      </Chapter>

      <Text style={styles.foot}>
        APIs públicas, sem key no client. Se uma cair, a agenda dos dois continua — some só o extra que falhou.
      </Text>
    </Screen>
  );
}

const styles = themedStyles(() => ({
  masthead: {
    marginTop: space.sm,
    paddingBottom: space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  docTitle: { ...type.title, marginTop: space.md },
  docDeck: { ...type.bodyMuted, marginTop: space.sm, maxWidth: 420 },
  toc: {
    marginTop: space.xl,
    marginBottom: space.md,
    padding: space.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    gap: space.sm,
  },
  tocLabel: { ...type.label, color: colors.roseDark, marginBottom: space.xs },
  tocRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.md },
  tocNum: { ...type.caption, color: colors.muted, width: 16, fontVariant: ['tabular-nums'] },
  tocItem: { ...type.body, flex: 1 },
  chapter: {
    marginTop: space.xxl,
    paddingBottom: space.md,
  },
  chapterTitle: { ...type.titleSm, marginBottom: space.md },
  lead: { ...type.body, marginBottom: space.md },
  p: { ...type.bodyMuted, marginBottom: space.md },
  note: {
    backgroundColor: colors.blush,
    borderRadius: radius.md,
    padding: space.lg,
  },
  noteText: { ...type.meta, color: colors.ink },
  foot: { ...type.meta, marginTop: space.xxl, marginBottom: space.lg },
}));
