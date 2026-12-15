import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, radius, space, themedStyles, type } from '../theme';
import { FloatBreath } from './motion';

const EASE = Easing.out(Easing.cubic);

/** Tons no tema ativo. */
const tones = () => ({
  blush: { bg: colors.blush, ink: colors.roseDark, icon: colors.rose },
  // lilac puro em 13px sobre mist dá ~3:1 — texto usa lilacDark
  mist: { bg: colors.mist, ink: colors.lilacDark, icon: colors.lilac },
  soft: { bg: colors.soft, ink: colors.teal, icon: colors.teal },
  peach: { bg: colors.peach, ink: colors.warnInk, icon: colors.gold },
  alert: { bg: colors.alertSoft, ink: colors.roseDark, icon: colors.roseDark },
});

function Dots() {
  const reduce = useReducedMotion();
  const a = useSharedValue(0.35);
  const b = useSharedValue(0.35);
  const c = useSharedValue(0.35);

  useEffect(() => {
    if (reduce) {
      a.set(0.55);
      b.set(0.55);
      c.set(0.55);
      return undefined;
    }
    const pulse = (v, delay) => {
      v.set(
        withRepeat(
          withSequence(
            withTiming(0.35, { duration: delay, easing: EASE }),
            withTiming(1, { duration: 420, easing: EASE }),
            withTiming(0.35, { duration: 420, easing: EASE })
          ),
          -1,
          false
        )
      );
    };
    pulse(a, 0);
    pulse(b, 140);
    pulse(c, 280);
    return () => {
      cancelAnimation(a);
      cancelAnimation(b);
      cancelAnimation(c);
    };
  }, [a, b, c, reduce]);

  const sa = useAnimatedStyle(() => ({ opacity: a.get() }));
  const sb = useAnimatedStyle(() => ({ opacity: b.get() }));
  const sc = useAnimatedStyle(() => ({ opacity: c.get() }));

  return (
    <View style={styles.dots} accessibilityElementsHidden>
      <Animated.View style={[styles.dot, sa]} />
      <Animated.View style={[styles.dot, sb]} />
      <Animated.View style={[styles.dot, sc]} />
    </View>
  );
}

/** Loading fofinho por fatia — ícone + frase + pontinhos. */
export function CuteWait({ icon, label, tone = 'soft', compact = false }) {
  const all = tones();
  const t = all[tone] || all.soft;
  return (
    <View
      style={[styles.wrap, { backgroundColor: t.bg }, compact && styles.wrapCompact]}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
    >
      <FloatBreath distance={4} duration={2200}>
        <View style={[styles.iconBubble, { backgroundColor: colors.card }]}>
          <Ionicons name={icon} size={compact ? 16 : 18} color={t.icon} />
        </View>
      </FloatBreath>
      <View style={styles.copy}>
        <Text style={[styles.label, { color: t.ink }]} numberOfLines={2}>
          {label}
        </Text>
        <Dots />
      </View>
    </View>
  );
}

export function QuoteLoader() {
  return <CuteWait icon="heart-outline" label="Buscando a frase do dia…" tone="blush" compact />;
}

export function WeatherLoader() {
  return <CuteWait icon="partly-sunny-outline" label="Buscando a previsão do tempo…" tone="mist" />;
}

export function MetaLoader() {
  return <CuteWait icon="sunny-outline" label="Buscando sol e qualidade do ar…" tone="soft" compact />;
}

export function AlertLoader() {
  return <CuteWait icon="rainy-outline" label="Conferindo alertas de chuva e tempestade…" tone="alert" />;
}

export function BridgeLoader() {
  return <CuteWait icon="calendar-outline" label="Conferindo feriados e pontes…" tone="peach" compact />;
}

export function IdeaLoader() {
  return <CuteWait icon="gift-outline" label="Pensando numa ideia de programa…" tone="blush" />;
}

const styles = themedStyles(() => ({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    marginBottom: space.sm,
  },
  wrapCompact: {
    paddingVertical: space.sm,
    gap: space.md,
    marginBottom: space.xs,
  },
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, minWidth: 0, gap: 4 },
  label: { ...type.meta, fontWeight: '600' },
  dots: { flexDirection: 'row', gap: 4, marginTop: 2 },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.rose,
  },
}));
