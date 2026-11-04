import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { colors, font, people } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn, PressableScale } from '../ui/motion';
import { Avatar, CoupleAvatars } from '../ui/primitives';

export default function WelcomeScreen() {
  const { chooseWho } = useApp();
  const { compact, titleSize } = useLayout();

  return (
    <Screen scroll>
      <FadeIn>
        <LinearGradient colors={['#F4D5E4', '#E8D4F0', colors.bg]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <CoupleAvatars size={48} />
          <Text style={styles.kicker}>o cantinho de vocês</Text>
          <Text style={[styles.title, { fontSize: titleSize, lineHeight: titleSize + 6 }]}>Elias & Érica</Text>
          <View style={styles.heartsRow}>
            <Ionicons name="heart" size={12} color={colors.lilac} />
            <Text style={styles.hearts} numberOfLines={1}>agenda calma, só dos dois</Text>
            <Ionicons name="heart" size={12} color={colors.rose} />
          </View>
          <Text style={styles.sub}>
            Combina o fim de semana, o filme, o café. Sem pressa, sem barulho — só o que importa para vocês.
          </Text>
        </LinearGradient>
      </FadeIn>

      <Text style={styles.ask}>Quem está com este celular agora?</Text>
      <View style={[styles.row, compact && styles.rowWrap]}>
        {Object.values(people).map((person, index) => (
          <FadeIn key={person.id} delay={80 + index * 80} style={compact ? styles.cardFull : styles.cardFlex}>
            <PressableScale
              center
              style={[styles.card, { borderColor: person.color, flex: 1 }]}
              onPress={() => chooseWho(person.id).catch(() => {})}
            >
              <Avatar personId={person.id} size={52} />
              <Text style={[styles.name, { color: person.color }]}>{person.name}</Text>
              <Text style={styles.hint}>este sou eu</Text>
            </PressableScale>
          </FadeIn>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: 28,
    padding: 24,
    marginTop: 18,
    alignItems: 'flex-start',
  },
  kicker: {
    color: colors.roseDark,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    fontSize: 12,
    marginTop: 12,
    marginBottom: 8,
    fontFamily: font,
  },
  title: { color: colors.ink, fontWeight: '700', fontFamily: font },
  heartsRow: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', maxWidth: '100%' },
  hearts: { color: colors.lilac, fontFamily: font, fontSize: 13, fontWeight: '700', letterSpacing: 0.4, flexShrink: 1 },
  sub: { marginTop: 10, color: colors.muted, fontSize: 16, lineHeight: 24, fontFamily: font, maxWidth: 420 },
  ask: { marginTop: 28, marginBottom: 12, color: colors.ink, fontWeight: '700', fontSize: 16, fontFamily: font, lineHeight: 22 },
  row: { flexDirection: 'row', gap: 12 },
  rowWrap: { flexDirection: 'column' },
  cardFlex: { flex: 1 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 26,
    paddingVertical: 24,
    alignItems: 'center',
    borderWidth: 2,
    minHeight: 176,
    justifyContent: 'center',
  },
  cardFull: { width: '100%' },
  name: { marginTop: 10, fontSize: 22, fontWeight: '700', fontFamily: font },
  hint: { marginTop: 4, color: colors.muted, fontSize: 13, fontFamily: font },
});
