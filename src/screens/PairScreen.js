import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { colors, font, otherPerson, personName } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn } from '../ui/motion';
import { Avatar, Button } from '../ui/primitives';

export default function PairScreen() {
  const { who, createCouple, joinCouple, chooseWho } = useApp();
  const { titleSize, compact } = useLayout();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const other = otherPerson(who);

  const run = async (fn) => {
    setError('');
    setLoading(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message || 'Não deu para conectar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll>
      <FadeIn>
        <View style={styles.top}>
          <Avatar personId={who} size={48} />
          <Text style={styles.hello}>Oi, {personName(who)}</Text>
          <Text style={[styles.title, { fontSize: titleSize, lineHeight: titleSize + 6 }]}>Chama {other.name}</Text>
          <Text style={styles.sub}>
            Um cria o espaço e manda o código. O outro entra com o mesmo. Aí a agenda fica uma só — calma, dos dois.
          </Text>
        </View>
      </FadeIn>

      <Button
        label={loading ? 'preparando o cantinho…' : 'Criar nosso cantinho'}
        icon="heart"
        loading={loading}
        onPress={() => run(createCouple)}
      />

      <Text style={styles.or}>já temos um código</Text>
      <TextInput
        value={code}
        onChangeText={setCode}
        placeholder="ABC-DEF"
        placeholderTextColor={colors.muted}
        autoCapitalize="characters"
        style={[styles.input, compact && styles.inputCompact]}
        maxLength={8}
      />
      <View style={{ height: 10 }} />
      <Button
        label={loading ? 'entrando no espaço…' : 'Entrar no espaço'}
        variant="outline"
        icon="enter-outline"
        loading={loading}
        onPress={() => run(() => joinCouple(code))}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={{ height: 16 }} />
      <Button label={`Não sou ${personName(who)}`} variant="ghost" onPress={() => chooseWho(null).catch(() => {})} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingTop: 28, paddingBottom: 22 },
  hello: { marginTop: 12, color: colors.rose, fontWeight: '700', fontFamily: font, lineHeight: 20 },
  title: { fontWeight: '700', color: colors.ink, marginTop: 4, fontFamily: font },
  sub: { marginTop: 10, color: colors.muted, fontSize: 16, lineHeight: 24, fontFamily: font },
  or: {
    marginTop: 28,
    marginBottom: 10,
    color: colors.muted,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontSize: 12,
    fontFamily: font,
  },
  input: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    minHeight: 56,
    fontSize: 20,
    letterSpacing: 3,
    color: colors.ink,
    fontWeight: '700',
    fontFamily: font,
    textAlign: 'center',
  },
  inputCompact: { fontSize: 18, letterSpacing: 2 },
  error: { marginTop: 14, color: colors.danger, fontWeight: '600', fontFamily: font },
});
