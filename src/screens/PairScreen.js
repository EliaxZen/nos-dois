import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useApp } from '../context/AppContext';
import { explainCoupleCode, explainPairNetworkError } from '../lib/pairCode';
import { colors, otherPerson, personName, radius, space, type } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import ThemedTextInput from '../ui/ThemedTextInput';
import { FadeIn } from '../ui/motion';
import { Avatar, Button, CoupleAvatars } from '../ui/primitives';

export default function PairScreen() {
  const { ready, who, coupleCode, prepareCouple, commitCouple, joinCouple, chooseWho } = useApp();
  const { compact } = useLayout();
  const router = useRouter();
  const [code, setCode] = useState('');
  const [sharedCode, setSharedCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const other = otherPerson(who);

  useEffect(() => {
    // Antes do boot `who` ainda é null: não redireciona (deep link pra /pair quicava).
    if (!ready) return;
    if (!who) router.replace('/welcome');
    else if (coupleCode) router.replace('/home');
  }, [ready, who, coupleCode, router]);

  const run = async (fn) => {
    setError('');
    setLoading(true);
    try {
      return await fn();
    } catch (err) {
      setError(explainPairNetworkError(err, other.name));
      return null;
    } finally {
      setLoading(false);
    }
  };

  if (!who) return null;

  if (sharedCode) {
    return (
      <Screen scroll>
        <FadeIn>
          <View style={styles.shareTop}>
            <CoupleAvatars size={52} />
            <Text style={styles.title}>Manda este código para {other.name}</Text>
            <Text style={styles.sub}>
              Com ele, os dois abrem a mesma agenda. O código não expira — pode mandar por WhatsApp ou anotar.
            </Text>
          </View>
        </FadeIn>

        <FadeIn delay={80}>
          <View style={styles.codeBox}>
            <Text
              style={[styles.code, compact && styles.codeCompact]}
              selectable
              accessibilityLabel={`Código ${sharedCode}`}
            >
              {sharedCode}
            </Text>
            <Text style={styles.codeHint}>três + hífen + três</Text>
          </View>
        </FadeIn>

        <FadeIn delay={140}>
          <View style={{ height: space.md }} />
          <Button
            label={copied ? 'Código copiado' : 'Copiar código'}
            icon={copied ? 'checkmark' : 'copy-outline'}
            variant="outline"
            onPress={async () => {
              try {
                await Clipboard.setStringAsync(sharedCode);
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              } catch (_err) {
                setError('Não deu para copiar. Anota o código que está na tela e manda para ' + other.name + '.');
              }
            }}
          />
          <Button
            label={loading ? 'abrindo…' : 'Já mandei — abrir a agenda'}
            icon="heart"
            loading={loading}
            onPress={() => run(() => commitCouple(sharedCode))}
          />
          {error ? (
            <Text style={styles.error} accessibilityLiveRegion="polite" accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
        </FadeIn>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <FadeIn>
        <View style={styles.top}>
          <Avatar personId={who} size={48} />
          <Text style={styles.hello}>Oi, {personName(who)}</Text>
          <Text style={styles.title}>O cantinho com {other.name}</Text>
          <Text style={styles.sub}>
            Um cria o espaço e manda o código. O outro cola o código neste celular. Em segundos a agenda é a mesma nos
            dois.
          </Text>
        </View>
      </FadeIn>

      <FadeIn delay={100}>
        <Button
          label={loading ? 'preparando…' : 'Criar nosso cantinho'}
          icon="heart"
          loading={loading}
          onPress={() =>
            run(async () => {
              const next = await prepareCouple();
              if (next) setSharedCode(next);
            })
          }
        />
      </FadeIn>

      <FadeIn delay={160}>
        <View style={styles.joinCard}>
          <Text style={styles.joinTitle}>Já tenho o código</Text>
          <Text style={styles.joinHint}>
            Cola o que {other.name} te mandou — 6 caracteres, no formato ABC-DEF.
          </Text>
          <ThemedTextInput
            value={code}
            onChangeText={(value) => {
              setCode(value);
              if (error) setError('');
            }}
            placeholder="ABC-DEF"
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            accessibilityLabel="Código do casal"
            accessibilityHint="Seis caracteres no formato ABC hífen DEF"
            style={[styles.input, compact && styles.inputCompact, error ? styles.inputError : null]}
            maxLength={8}
            returnKeyType="done"
            onSubmitEditing={() => {
              const check = explainCoupleCode(code);
              if (!check.ok) {
                setError(check.message);
                return;
              }
              run(() => joinCouple(check.code));
            }}
          />
          <View style={{ height: space.md }} />
          <Button
            label={loading ? 'entrando…' : 'Entrar no espaço'}
            variant="outline"
            icon="enter-outline"
            loading={loading}
            onPress={() => {
              const check = explainCoupleCode(code);
              if (!check.ok) {
                setError(check.message);
                return;
              }
              run(() => joinCouple(check.code));
            }}
          />
        </View>
      </FadeIn>

      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <View style={{ height: space.xl }} />
      <Button
        label={`Não sou ${personName(who)}`}
        variant="ghost"
        onPress={() => chooseWho(null).catch(() => {})}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingTop: space.xxl, paddingBottom: space.xl },
  shareTop: { paddingTop: space.xxl, paddingBottom: space.lg },
  hello: { ...type.meta, color: colors.roseDark, fontWeight: '600', marginTop: space.md },
  title: { ...type.title, marginTop: space.sm },
  sub: { ...type.bodyMuted, marginTop: space.sm, maxWidth: 360 },
  codeBox: {
    backgroundColor: colors.teal,
    borderRadius: radius.xl,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
    alignItems: 'center',
  },
  code: { ...type.display, color: colors.white, letterSpacing: 4, textAlign: 'center' },
  codeCompact: { fontSize: 30, lineHeight: 36, letterSpacing: 2 },
  codeHint: { ...type.meta, marginTop: space.sm, color: colors.okSoft, textAlign: 'center' },
  joinCard: {
    marginTop: space.xl,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
  },
  joinTitle: { ...type.section },
  joinHint: { ...type.meta, marginTop: space.xs, marginBottom: space.md },
  input: {
    backgroundColor: colors.soft,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    minHeight: 56,
    fontSize: 22,
    letterSpacing: 4,
    color: colors.ink,
    fontWeight: '700',
    fontFamily: type.body.fontFamily,
    textAlign: 'center',
  },
  inputCompact: { fontSize: 20, letterSpacing: 3 },
  inputError: { borderColor: colors.danger },
  error: { ...type.meta, marginTop: space.md, color: colors.danger, fontWeight: '600' },
});
