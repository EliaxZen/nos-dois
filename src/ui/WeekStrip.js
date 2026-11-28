import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { dayMeta, nextDays } from '../lib/dates';
import { colors, radius, space, type } from '../theme';
import { useLayout } from './layout';
import { PressableScale } from './motion';

export default function WeekStrip({ selected, onSelect, marks = [], weather = {} }) {
  const { tiny, compact, width, pad } = useLayout();
  const days = nextDays(10).map(dayMeta);
  const busy = new Set(marks);
  const usable = Math.max(280, width - pad * 2);
  const chipW = Math.max(tiny ? 48 : 52, Math.min(compact ? 58 : 64, Math.floor((usable - 40) / 5.35)));

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.strip}
    >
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
              Haptics.selectionAsync().catch(() => {});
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
                  color={active ? colors.white : colors.teal}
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

const styles = StyleSheet.create({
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
    borderWidth: 1,
    borderColor: colors.border,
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
  weekend: { backgroundColor: colors.soft, borderColor: colors.peach },
  today: { borderColor: colors.rose, borderWidth: 1.5 },
  // roseDark: texto branco 11px sobre rose dá 3.4:1 (falha AA); roseDark passa de 5.7:1
  active: {
    backgroundColor: colors.roseDark,
    borderColor: colors.roseDark,
  },
  dow: { ...type.caption, fontWeight: '700', textTransform: 'lowercase' },
  dowTiny: { fontSize: 11 },
  num: { ...type.numeral, marginTop: 2 },
  numTiny: { fontSize: 16, lineHeight: 20 },
  tabular: { fontVariant: ['tabular-nums'] },
  on: { color: colors.white },
  todayInk: { color: colors.roseDark },
  mark: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 2,
    backgroundColor: 'transparent',
  },
  markBusy: { backgroundColor: colors.roseDark },
  markOn: { backgroundColor: colors.white },
});
