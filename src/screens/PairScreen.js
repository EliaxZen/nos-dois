import React, { useEffect, useRef, useState } from 'react';
import { Share, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '../context/AppContext';
import { codeFingerprint, formatCoupleCode } from '../lib/ids';
import { explainCoupleCode, explainPairNetworkError, inviteMessage } from '../lib/pairCode';
import { colors, hardShadow, otherPerson, palettes, personName, radius, space, themedStyles, type } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import ThemedTextInput from '../ui/ThemedTextInput';
import { FadeIn } from '../ui/motion';
import { softAlert } from '../ui/softDialogBus';
import { Avatar, Button, CoupleAvatars } from '../ui/primitives';
import { useScheme } from '../theme/scheme';

export default function PairScreen() {
  useScheme(); // re-pinta a tela quando o tema claro/escuro troca
  const { ready, who, coupleCode, prepareCouple, commitCouple, joinCouple, acceptInvite, chooseWho } = useApp();
  const params = useLocalSearchParams();
  const invite = typeof params.c === 'string' ? params.c : '';
  const usedInvite = useRef(false);
  const [inviteDone, setInviteDone] = useState(!invite);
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
    if (!who) router.replace(invite ? { pathname: '/welcome', params: { c: invite } } : '/welcome');
    else if (coupleCode && inviteDone) router.replace('/home');
  }, [ready, who, coupleCode, router, inviteDone, invite]);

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

  // link de convite (nosdois://pair?c=…): preenche e entra sozinho.
  // Já pareado só troca se o código atual foi aposentado — link estranho não sequestra o cantinho.
  useEffect(() => {
    if (!ready || !who || !invite || usedInvite.current) return;
    usedInvite.current = true;
    const check = explainCoupleCode(invite);
    // microtask: run() mexe em estado; fora do corpo síncrono do effect
    Promise.resolve().then(async () => {
      if (!check.ok) {
        setError(check.message);
      } else {
        const result = await run(() => acceptInvite(check.code));
        if (result === 'busy') {
          await softAlert('Vocês já têm um cantinho', 'Pra trocar de cantinho, sai primeiro em Ajustes.');
        }
      }
      setInviteDone(true);
    });
  }, [ready, who, invite]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!who) return null;

  if (sharedCode) {
    return (
      <Screen scroll>
        <FadeIn>
          <View style={styles.shareTop}>
            <CoupleAvatars size={52} />
            <Text style={styles.title}>Manda o convite para {other.name}</Text>
            <Text style={styles.sub}>
              O link abre direto no cantinho. Ele é a chave de vocês: manda só pra {other.name}, de preferência no
              privado.
            </Text>
          </View>
        </FadeIn>

        <FadeIn delay={80}>
          <View style={styles.codeBox}>
            <Text
              style={[styles.code, styles.codeStrong, compact && styles.codeCompact]}
              selectable
              accessibilityLabel={`Código ${formatCoupleCode(sharedCode)}`}
            >
              {formatCoupleCode(sharedCode)}
            </Text>
            <Text style={styles.codeHint}>
              Confere com {other.name}: final {codeFingerprint(sharedCode)}
            </Text>
          </View>
        </FadeIn>

        <FadeIn delay={140}>
          <View style={{ height: space.md }} />
          <Button
            label="Mandar convite"
            icon="share-outline"
            onPress={async () => {
              try {
                await Share.share({ message: inviteMessage(sharedCode) });
              } catch (_err) {
                setError('Não abriu o compartilhar. Copia o convite e cola no WhatsApp.');
              }
            }}
          />
          <Button
            label={copied ? 'Convite copiado' : 'Copiar convite'}
            icon={copied ? 'checkmark' : 'copy-outline'}
            variant="outline"
            onPress={async () => {
              try {
                await Clipboard.setStringAsync(inviteMessage(sharedCode));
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
            variant="ghost"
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
          <Text style={styles.joinTitle}>Já tenho o convite</Text>
          <Text style={styles.joinHint}>Toca no link que {other.name} te mandou, ou cola aqui a mensagem inteira.</Text>
          <ThemedTextInput
            value={code}
            onChangeText={(value) => {
              setCode(value);
              if (error) setError('');
            }}
            placeholder="cola o convite"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Código do casal"
            accessibilityHint="Link de convite ou código do cantinho"
            variant="field"
            invalid={!!error}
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
      <Button label={`Não sou ${personName(who)}`} variant="ghost" onPress={() => chooseWho(null).catch(() => {})} />
    </Screen>
  );
}

const styles = themedStyles(() => ({
  top: { paddingTop: space.xxl, paddingBottom: space.xl },
  shareTop: { paddingTop: space.xxl, paddingBottom: space.lg },
  hello: { ...type.label, color: colors.roseDark, marginTop: space.lg },
  title: { ...type.title, marginTop: space.sm },
  sub: { ...type.bodyMuted, marginTop: space.sm, maxWidth: 360 },
  // bloco do código: sempre escuro (como um cartão), sombra coral
  codeBox: {
    backgroundColor: colors.codeBg,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: radius.xl,
    boxShadow: hardShadow(6, colors.rose),
    marginRight: 6,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
    alignItems: 'center',
  },
  code: { ...type.code, color: colors.gold, textAlign: 'center' },
  codeStrong: { fontSize: 22, lineHeight: 30, letterSpacing: 1 },
  codeCompact: { fontSize: 18, lineHeight: 26, letterSpacing: 0.5 },
  codeHint: { ...type.meta, marginTop: space.sm, color: palettes.light.okSoft, textAlign: 'center' },
  joinCard: {
    marginTop: space.xl,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    padding: space.lg,
  },
  joinTitle: { ...type.section },
  joinHint: { ...type.meta, marginTop: space.xs, marginBottom: space.md },
  error: { ...type.label, marginTop: space.md, color: colors.danger },
}));
