import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, type } from '../theme';
import { Screen } from '../ui/layout';
import { FadeIn } from '../ui/motion';
import { CoupleAvatars } from '../ui/primitives';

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
          'Ajustes',
        ].map((item) => (
          <Text key={item} style={styles.tocItem}>
            {item}
          </Text>
        ))}
      </View>

      <Chapter title="O que é">
        <Lead>
          Nós Dois é a agenda privada do Elias e da Érica. Cada um escolhe quem é neste celular, um cria o espaço e manda
          o código; o outro entra. Em alguns segundos os dois veem a mesma vida juntos.
        </Lead>
        <P>
          Não tem servidor próprio: o app grava localmente e sincroniza um JSON na nuvem (MantleDB). Sem FCM, sem OAuth,
          sem banco SQL no client.
        </P>
      </Chapter>

      <Chapter title="Código e sync">
        <P>
          O código tem 6 caracteres no formato ABC-DEF (sem I, O, 0, 1). Não expira. O documento na nuvem usa o código sem
          hífen.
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
          A Home mostra a faixa de dias, o dia selecionado, o fim de semana e o que vem depois. Combinar abre o formulário
          de plano. Lilás é Elias; rosa é Érica; juntos usam os dois.
        </P>
        <P>
          Repetições: uma vez, diário, a cada 2 dias, semanal, quinzenal, fins de semana, fins alternados, mensal. O card
          mostra horário, lembrete e pra quem.
        </P>
      </Chapter>

      <Chapter title="Clima e extras">
        <P>
          Cidade vem de GPS, CEP ou lista. Open-Meteo traz o céu; feriados e extras (lua, ar, ondas no litoral, bilhete do
          dia) entram quando a API responde. Se uma falhar, o resto segue.
        </P>
      </Chapter>

      <Chapter title="Lembretes">
        <P>
          Lembretes são locais (expo-notifications), neste aparelho — não é push remoto. Dá para avisar 2 dias antes, 1
          dia antes, no dia e no horário do plano.
        </P>
      </Chapter>

      <Chapter title="Ajustes">
        <P>
          Em Ajustes ficam o código, sincronizar, gerar código novo, cidade do clima, o que conta como fim de semana e os
          padrões dos planos novos. Passar o celular para a outra pessoa só troca quem está neste aparelho.
        </P>
      </Chapter>

      <Text style={styles.foot}>
        APIs públicas, sem key no client. Se uma cair, a agenda dos dois continua — some só o extra que falhou.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
    backgroundColor: colors.soft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  tocLabel: { ...type.caption, color: colors.roseDark, marginBottom: space.xs },
  tocItem: { ...type.label, color: colors.ink },
  chapter: {
    marginTop: space.xxl,
    paddingBottom: space.md,
  },
  chapterTitle: { ...type.section, marginBottom: space.md },
  lead: { ...type.body, marginBottom: space.md },
  p: { ...type.bodyMuted, marginBottom: space.md },
  note: {
    backgroundColor: colors.blush,
    borderRadius: radius.sm,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  noteText: { ...type.meta, color: colors.ink, lineHeight: 20 },
  foot: { ...type.meta, marginTop: space.xxl, marginBottom: space.lg },
});
