import React, { useEffect } from 'react';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { hapticSelect } from '../lib/haptics';
import { dayMeta, nextDays } from '../lib/dates';
import { colors, motion, radius, space, themedStyles, type } from '../theme';
import { useLayout } from './layout';
import { PressableScale } from './motion';

/**
 * Marca do dia escolhido: um bloco só, que desliza de um dia para o outro com mola
 * (como o seletor segmentado do iOS) e dá um "carimbo" ao chegar.
 */
function SelectionBlock({ index, step, width }) {
  const reduce = useReducedMotion();
  const x = useSharedValue(index * step);
  const scale = useSharedValue(1);
  const shown = index >= 0;

  useEffect(() => {
    if (!shown) return;
    const to = index * step;
    if (reduce) {
      x.set(to);
      return;
    }
    x.set(withSpring(to, motion.spring.snappy));
    scale.set(withSequence(withTiming(motion.selectPulse, { duration: 110 }), withSpring(1, motion.spring.bouncy)));
  }, [index, step, shown, reduce, x, scale]);

  const anim = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { scale: scale.get() }],
  }));

  if (!shown) return null;
  return <Animated.View pointerEvents="none" style={[styles.selection, { width }, anim]} />;
}

export default function WeekStrip({ selected, onSelect, marks = [], weather = {} }) {
  const { tiny, compact, width, pad } = useLayout();
  const days = nextDays(10).map(dayMeta);
  const busy = new Set(marks);
  const usable = Math.max(280, width - pad * 2);
  const chipW = Math.max(tiny ? 48 : 52, Math.min(compact ? 58 : 64, Math.floor((usable - 40) / 5.35)));
  const selectedIndex = days.findIndex((day) => day.iso === selected);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.strip}
    >
      <SelectionBlock index={selectedIndex} step={chipW + space.sm} width={chipW} />
      {days.map((day) => {
        const active = selected === day.iso;
        const sky = weather[day.iso];
        return (
          <PressableScale
            key={day.iso}
            center
            accessibilityRole="button"
            accessibilityLabel={`${day.isToday ? 'hoje' : day.dow} dia ${day.num}${busy.has(day.iso) ? ', com planos' : ''}`}
            accessibilityState={{ selected: active }}
            accessibilityHint="Mostra os planos deste dia"
            onPress={() => {
              hapticSelect();
              onSelect(day.iso);
            }}
            style={[
              styles.chip,
              { width: chipW },
              day.isWeekend && !active && styles.weekend,
              day.isToday && !active && styles.today,
              active && styles.active,
            ]}
          >
            <Text
              style={[
                styles.dow,
                tiny && styles.dowTiny,
                day.isToday && !active && styles.todayInk,
                active && styles.on,
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              {day.isToday ? 'hoje' : day.dow}
            </Text>
            <Text
              style={[styles.num, tiny && styles.numTiny, active && styles.on, styles.tabular]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              {day.num}
            </Text>
            <View style={styles.iconSlot}>
              {sky && sky.icon ? (
                <Ionicons
                  name={sky.icon}
                  size={14}
                  color={active ? colors.activeIcon : colors.teal}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                />
              ) : null}
            </View>
            <View style={[styles.mark, busy.has(day.iso) ? (active ? styles.markOn : styles.markBusy) : null]} />
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = themedStyles(() => ({
  strip: { flexGrow: 0 },
  row: {
    gap: space.sm,
    paddingVertical: space.xs,
    paddingRight: space.lg,
    alignItems: 'stretch',
  },
  chip: {
    minHeight: 88,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: space.md,
    paddingBottom: space.sm,
    paddingHorizontal: 2,
  },
  iconSlot: {
    height: 18,
    marginTop: space.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekend: { backgroundColor: colors.peach },
  today: { backgroundColor: colors.blush, borderWidth: 3 },
  // tinta chapada + texto invertido: contraste máximo, cara de etiqueta (no escuro vira bloco creme)
  // o fundo do dia ativo é o SelectionBlock que desliza por baixo
  active: {
    backgroundColor: 'transparent',
  },
  selection: {
    position: 'absolute',
    left: 0,
    top: space.xs,
    bottom: space.xs,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.ink,
    boxShadow: '3px 3px 0px #FF6B57',
  },
  dow: { ...type.caption, fontWeight: '700', textTransform: 'lowercase' },
  dowTiny: { fontSize: 11 },
  num: { ...type.numeral, marginTop: 2 },
  numTiny: { fontSize: 16, lineHeight: 20 },
  tabular: { fontVariant: ['tabular-nums'] },
  on: { color: colors.inkOn },
  todayInk: { color: colors.roseDark },
  mark: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 2,
    backgroundColor: 'transparent',
  },
  markBusy: { backgroundColor: colors.roseDark },
  markOn: { backgroundColor: colors.inkOn },
}));
