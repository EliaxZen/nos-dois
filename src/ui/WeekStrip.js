import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { dayMeta, nextDays } from '../lib/dates';
import { colors, font } from '../theme';
import { useLayout } from './layout';
import { PressableScale } from './motion';

export default function WeekStrip({ selected, onSelect, marks = [], weather = {} }) {
  const { tiny, compact, width, pad } = useLayout();
  const days = nextDays(10).map(dayMeta);
  const busy = new Set(marks);
  const usable = Math.max(280, width - pad * 2);
  const chipW = Math.max(tiny ? 48 : 52, Math.min(compact ? 58 : 64, Math.floor((usable - 40) / 5.35)));

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {days.map((day) => {
        const active = selected === day.iso;
        const sky = weather[day.iso];
        return (
          <PressableScale
            key={day.iso}
            center
            onPress={() => onSelect(day.iso)}
            style={[
              styles.chip,
              { width: chipW },
              day.isWeekend && styles.weekend,
              day.isToday && !active && styles.today,
              active && styles.active,
            ]}
          >
            <Text style={[styles.dow, tiny && styles.dowTiny, active && styles.on]} numberOfLines={1}>
              {day.isToday ? 'hoje' : day.dow}
            </Text>
            <Text style={[styles.num, tiny && styles.numTiny, active && styles.on]} numberOfLines={1}>
              {day.num}
            </Text>
            {sky && sky.icon ? (
              <Ionicons name={sky.icon} size={13} color={active ? colors.white : colors.teal} style={{ marginTop: 3 }} />
            ) : day.isToday ? (
              <Ionicons name="heart" size={11} color={active ? colors.white : colors.rose} style={{ marginTop: 4 }} />
            ) : (
              <View style={styles.markSpacer} />
            )}
            <View style={[styles.mark, busy.has(day.iso) ? (active ? styles.markOn : styles.markBusy) : null]} />
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 4, paddingRight: 16 },
  chip: {
    minHeight: 84,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 2,
    overflow: 'hidden',
  },
  weekend: { backgroundColor: colors.peach },
  today: { borderColor: colors.rose, borderWidth: 1.5, backgroundColor: colors.blush },
  active: {
    backgroundColor: colors.rose,
    borderColor: colors.rose,
  },
  dow: { color: colors.muted, fontWeight: '700', fontSize: 11, textTransform: 'lowercase', fontFamily: font },
  dowTiny: { fontSize: 10 },
  num: { color: colors.ink, fontWeight: '700', fontSize: 18, marginTop: 2, fontFamily: font },
  numTiny: { fontSize: 16 },
  on: { color: colors.white },
  markSpacer: { height: 13, marginTop: 3 },
  mark: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 4,
    backgroundColor: 'transparent',
  },
  markBusy: { backgroundColor: colors.rose },
  markOn: { backgroundColor: colors.white },
});
