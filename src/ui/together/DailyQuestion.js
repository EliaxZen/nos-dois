import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { dailyStreak } from '../../lib/coupleBag';
import { answeredHistory, QUESTION_DECKS, questionOfDay } from '../../lib/dailyQuestions';
import { formatLong } from '../../lib/dates';
import { colors, otherPerson, personColor, personName, radius, space, themedStyles, type } from '../../theme';
import ThemedTextInput from '../ThemedTextInput';
import { Celebrate, FadeIn } from '../motion';
import { Button, Chip, ChipRow, SettingBlock } from '../primitives';
import { softAlert } from '../softDialogBus';

const STREAK_MARKS = [3, 7, 14, 21, 30, 50, 100, 365];

/** JO-01: pergunta do dia em decks + histórico lado a lado. */
export default function DailyQuestion({ who, bag, updateBag, today }) {
  const other = otherPerson(who);
  const [draft, setDraft] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const deck = (bag.qDeck && bag.qDeck.id) || 'leves';
  // dailyQ (formato antigo, só hoje) entra por baixo do dailyLog pra não perder resposta de versão velha
  const legacy = (bag.dailyQ && bag.dailyQ.date === today && bag.dailyQ.answers) || {};
  const todayLog = { ...legacy, ...((bag.dailyLog || {})[today] || {}) };
  const legacyQ = bag.dailyQ && bag.dailyQ.date === today && bag.dailyQ.question;
  const anyAnswered = !!(todayLog.elias || todayLog.erica);
  const storedQ = (todayLog.elias && todayLog.elias.q) || (todayLog.erica && todayLog.erica.q);
  // resposta de hoje vinda da 1.0 (sem `q`): vale a pergunta que ela gravou no dailyQ
  const qText = (anyAnswered && !storedQ && legacyQ) || questionOfDay(todayLog, today, deck);
  const mine = todayLog[who];
  const theirs = todayLog[other.id];
  const both = !!(mine && theirs);
  const streak = dailyStreak({ ...(bag.dailyLog || {}), [today]: todayLog }, today);
  const history = historyOpen ? answeredHistory(bag.dailyLog, today) : [];

  const answer = async () => {
    const text = draft.trim();
    if (!text) {
      await softAlert('Falta a resposta', 'Escreve qualquer coisinha — só revela quando os dois responderem.');
      return;
    }
    await updateBag((prev) => {
      const entry = { text, at: Date.now(), q: qText };
      const base =
        prev.dailyQ && prev.dailyQ.date === today
          ? prev.dailyQ
          : { date: today, question: qText, answers: {}, updatedAt: Date.now() };
      return {
        ...prev,
        dailyQ: { ...base, question: qText, updatedAt: Date.now(), answers: { ...(base.answers || {}), [who]: entry } },
        dailyLog: {
          ...(prev.dailyLog || {}),
          [today]: { ...((prev.dailyLog || {})[today] || {}), [who]: entry },
        },
      };
    });
    setDraft('');
  };

  const pickDeck = (id) =>
    updateBag((prev) => ({ ...prev, qDeck: { id, updatedAt: Date.now() } })).catch(() =>
      softAlert('Não trocou', 'Tenta de novo com internet.')
    );

  return (
    <SettingBlock icon="chatbubble-ellipses-outline" title="Pergunta do dia" text={qText}>
      <ChipRow>
        {Object.entries(QUESTION_DECKS).map(([id, d]) => (
          <Chip
            key={id}
            label={d.label}
            active={deck === id}
            onPress={() => pickDeck(id)}
            accessibilityHint={anyAnswered ? 'Vale a partir de amanhã — a de hoje já foi respondida' : undefined}
          />
        ))}
      </ChipRow>
      <Text style={styles.streak} accessibilityLabel={streak ? `Sequência de ${streak} dias` : 'Sem sequência ainda'}>
        {streak
          ? `🔥 ${streak} ${streak === 1 ? 'dia seguido' : 'dias seguidos'} respondendo juntos`
          : 'Respondam no mesmo dia pra começar uma sequência.'}
      </Text>
      {mine ? (
        <Text style={styles.meta}>Você: {mine.text}</Text>
      ) : (
        <View>
          <ThemedTextInput
            variant="field"
            style={styles.inputGap}
            placeholder="Sua resposta…"
            accessibilityLabel="Sua resposta da pergunta do dia"
            value={draft}
            onChangeText={setDraft}
            placeholderTextColor={colors.muted}
          />
          <Button style={styles.btnGap} label="Responder" onPress={answer} />
        </View>
      )}
      <Celebrate when={both && STREAK_MARKS.includes(streak)} replayKey={`streak-${today}-${streak}`} />
      {both ? (
        opened ? (
          <FadeIn>
            <Text style={styles.reveal}>
              {other.name}: {theirs.text}
            </Text>
          </FadeIn>
        ) : (
          <Pressable
            style={styles.envelope}
            accessibilityRole="button"
            accessibilityLabel={`Abrir a resposta de ${other.name}`}
            onPress={() => setOpened(true)}
          >
            <Text style={styles.envelopeText}>✉️ Os dois responderam — toque pra abrir a resposta de {other.name}</Text>
          </Pressable>
        )
      ) : mine ? (
        <Text style={styles.meta}>✉️ Envelope fechado — esperando {other.name} responder pra revelar.</Text>
      ) : theirs ? (
        <Text style={styles.meta}>✉️ {other.name} já respondeu. Responde pra abrir o envelope.</Text>
      ) : null}
      <Button
        variant="ghost"
        style={styles.btnGap}
        label={historyOpen ? 'Fechar respostas antigas' : 'Ver respostas antigas'}
        onPress={() => setHistoryOpen((v) => !v)}
      />
      {historyOpen && !history.length ? (
        <Text style={styles.meta}>Quando os dois responderem num dia, a conversa fica guardada aqui.</Text>
      ) : null}
      {history.map((h) => (
        <View key={h.date} style={styles.histCard}>
          <Text style={styles.histDate}>{formatLong(h.date)}</Text>
          <Text style={styles.histQ}>{h.q}</Text>
          <View style={styles.sideBySide}>
            {['elias', 'erica'].map((id) => (
              <View key={id} style={[styles.side, { borderColor: personColor(id) }]}>
                <Text style={[styles.sideWho, { color: colors.ink }]}>{personName(id)}</Text>
                <Text style={styles.sideText}>{h[id]}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </SettingBlock>
  );
}

const styles = themedStyles(() => ({
  meta: { ...type.meta, marginTop: space.sm },
  streak: { ...type.label, color: colors.ink, marginTop: space.sm },
  reveal: { ...type.body, marginTop: space.sm, color: colors.roseDark, fontWeight: '600' },
  envelope: {
    marginTop: space.sm,
    minHeight: 48,
    justifyContent: 'center',
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.warnSoft,
  },
  envelopeText: { ...type.label, color: colors.ink },
  inputGap: { marginTop: space.sm },
  btnGap: { marginTop: space.sm },
  histCard: {
    marginTop: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.soft,
  },
  histDate: { ...type.caption, color: colors.muted },
  histQ: { ...type.label, marginTop: 2 },
  sideBySide: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
  side: {
    flexGrow: 1,
    flexBasis: 130,
    padding: space.sm,
    borderRadius: radius.sm,
    borderLeftWidth: 4,
    backgroundColor: colors.card,
  },
  sideWho: { ...type.caption },
  sideText: { ...type.body, marginTop: 2 },
}));
