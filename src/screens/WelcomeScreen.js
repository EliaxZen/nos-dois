import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { hapticSelect } from '../lib/haptics';
import { useApp } from '../context/AppContext';
import { colors, hardShadow, people, radius, space, themedStyles, type } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn, PressableScale, ScreenExit } from '../ui/motion';
import { Avatar, CoupleAvatars } from '../ui/primitives';
import { useScheme } from '../theme/scheme';
import { useSeason } from '../ui/useSeason';

export default function WelcomeScreen() {
  useScheme(); // re-pinta a tela quando o tema claro/escuro troca
  const season = useSeason();
  const { ready, chooseWho, who, coupleCode } = useApp();
  const { compact } = useLayout();
  const router = useRouter();
  const { c } = useLocalSearchParams();
  // convite (?c=) atravessa a escolha de quem é
  const pairHref = useMemo(() => (typeof c === 'string' && c ? { pathname: '/pair', params: { c } } : '/pair'), [c]);
  const [departing, setDeparting] = useState(false);

  useEffect(() => {
    if (departing || !ready) return undefined;
    if (who && coupleCode) router.replace('/home');
    else if (who) router.replace(pairHref);
    return undefined;
  }, [ready, who, coupleCode, router, departing, pairHref]);

  const pick = async (personId) => {
    if (departing) return;
    setDeparting(true);
    hapticSelect();
    try {
      await chooseWho(personId);
    } catch (_err) {
      setDeparting(false);
      return;
    }
    // Deixa a saída respirar antes do Pair entrar (continuidade).
    setTimeout(() => {
      router.replace(pairHref);
    }, 220);
  };

  return (
    <ScreenExit active={departing}>
      <Screen scroll>
        <FadeIn>
          <LinearGradient
            colors={season.hero}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, compact && styles.heroCompact]}
          >
            <CoupleAvatars size={compact ? 60 : 72} />
            <Text style={styles.brand} accessibilityRole="header">
              Nós Dois
            </Text>
            <Text style={styles.names}>Elias & Érica</Text>
            <Text style={styles.sub}>A agenda calma dos dois. Sem feed. Sem barulho.</Text>
          </LinearGradient>
        </FadeIn>

        <Text style={styles.ask} accessibilityRole="header">
          Quem está com este celular?
        </Text>
        <Text style={styles.askHint}>Isso fica só neste aparelho — dá para trocar depois.</Text>

        <View style={[styles.row, compact && styles.rowWrap]}>
          {Object.values(people).map((person, index) => {
            return (
              <FadeIn key={person.id} delay={50 + index * 60} style={compact ? styles.cardFull : styles.cardFlex}>
                <PressableScale
                  center
                  disabled={departing}
                  accessibilityRole="button"
                  accessibilityLabel={`Sou ${person.name}`}
                  style={[styles.card, { backgroundColor: person.color }]}
                  onPress={() => pick(person.id)}
                >
                  <Avatar personId={person.id} size={60} />
                  <Text style={styles.name}>{person.name}</Text>
                  <Text style={styles.hint}>Sou eu</Text>
                </PressableScale>
              </FadeIn>
            );
          })}
        </View>
      </Screen>
    </ScreenExit>
  );
}

const styles = themedStyles(() => ({
  hero: {
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.line,
    boxShadow: hardShadow(6),
    marginRight: 6,
    paddingTop: space.xxl,
    paddingBottom: space.xl,
    paddingHorizontal: space.xl,
    marginTop: space.md,
    minHeight: 248,
    justifyContent: 'flex-end',
  },
  heroCompact: {
    paddingTop: space.xxl,
    paddingHorizontal: space.lg,
    minHeight: 220,
  },
  brand: { ...type.display, marginTop: space.lg },
  names: { ...type.titleSm, color: colors.ink, marginTop: space.xs },
  sub: { ...type.body, color: colors.ink, marginTop: space.md, maxWidth: 320 },
  ask: { ...type.section, marginTop: space.xxl },
  askHint: { ...type.meta, marginTop: space.xs, marginBottom: space.lg },
  row: { flexDirection: 'row', gap: space.md },
  rowWrap: { flexDirection: 'column' },
  cardFlex: { flex: 1 },
  cardFull: { width: '100%' },
  card: {
    borderRadius: radius.lg,
    paddingVertical: space.xl,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.line,
    boxShadow: hardShadow(4),
    minHeight: 176,
    justifyContent: 'center',
    flex: 1,
  },
  name: { ...type.titleSm, color: colors.onPop, marginTop: space.md },
  hint: { ...type.meta, color: colors.onPop, marginTop: space.xs, fontWeight: '700' },
}));
