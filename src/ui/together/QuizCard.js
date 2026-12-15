import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { nextQuizQuestion, quizResults, quizWaiting } from '../../lib/quiz';
import { colors, otherPerson, space, themedStyles, type } from '../../theme';
import { Button, Chip, ChipRow, SettingBlock } from '../primitives';
import { softAlert } from '../softDialogBus';

/** JO-02: quanto eu te conheço — sem placar de competição, só "quantas vezes a gente acertou". */
export default function QuizCard({ who, bag, updateBag }) {
  const other = otherPerson(who);
  const [self, setSelf] = useState(null);
  const [guess, setGuess] = useState(null);
  const current = nextQuizQuestion(bag.quiz, who);
  const results = quizResults(bag.quiz, who, other.id);
  const hits = results.filter((r) => r.iGotIt).length + results.filter((r) => r.theyGotIt).length;
  const waiting = quizWaiting(bag.quiz, who, other.id);

  const save = async () => {
    if (self == null || guess == null) {
      await softAlert('Falta um toque', `Marca a sua resposta e o seu chute pra ${other.name}.`);
      return;
    }
    const id = current.id;
    await updateBag((prev) => {
      const quiz = { ...(prev.quiz || {}) };
      quiz[id] = { ...(quiz[id] || {}), [who]: { self, guess, at: Date.now() } };
      return { ...prev, quiz };
    });
    setSelf(null);
    setGuess(null);
  };

  return (
    <SettingBlock
      icon="help-buoy-outline"
      title="Quanto eu te conheço"
      text={
        results.length
          ? `Vocês acertaram ${hits} de ${results.length * 2} chutes até agora.`
          : `Você responde por você e chuta o que ${other.name} diria. Revela quando os dois fizerem.`
      }
    >
      {current ? (
        <View>
          <Text style={styles.q}>{current.q}</Text>
          <Text style={styles.step}>Você</Text>
          <ChipRow>
            {current.options.map((opt, i) => (
              <Chip key={opt} label={opt} active={self === i} onPress={() => setSelf(i)} />
            ))}
          </ChipRow>
          <Text style={styles.step}>E {other.name}?</Text>
          <ChipRow>
            {current.options.map((opt, i) => (
              <Chip key={opt} label={opt} active={guess === i} onPress={() => setGuess(i)} color={colors.lilac} />
            ))}
          </ChipRow>
          <Button style={styles.gap} label="Guardar e ver a próxima" onPress={save} />
        </View>
      ) : (
        <Text style={styles.meta}>Você respondeu todas. 💛</Text>
      )}
      {waiting > 0 ? (
        <Text style={styles.meta}>
          {waiting === 1 ? '1 pergunta esperando' : `${waiting} perguntas esperando`} {other.name} responder pra
          revelar.
        </Text>
      ) : null}
      {results
        .slice(-5)
        .reverse()
        .map((r) => (
          <View key={r.id} style={styles.result} accessible>
            <Text style={styles.resultQ}>{r.q}</Text>
            <Text style={styles.meta}>
              {other.name}: {r.theirSelf} · seu chute: {r.myGuess} {r.iGotIt ? '✓' : '✗'}
            </Text>
            <Text style={styles.meta}>
              Você: {r.mySelf} · chute d{other.id === 'elias' ? 'o' : 'a'} {other.name}: {r.theirGuess}{' '}
              {r.theyGotIt ? '✓' : '✗'}
            </Text>
          </View>
        ))}
    </SettingBlock>
  );
}

const styles = themedStyles(() => ({
  q: { ...type.section, marginTop: space.sm },
  step: { ...type.label, marginTop: space.md, marginBottom: space.xs, color: colors.muted },
  gap: { marginTop: space.md },
  meta: { ...type.meta, marginTop: space.sm },
  result: { marginTop: space.md, paddingTop: space.sm, borderTopWidth: 2, borderTopColor: colors.line },
  resultQ: { ...type.label },
}));
