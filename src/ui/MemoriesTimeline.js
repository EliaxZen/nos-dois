import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatLong } from '../lib/dates';
import { colors, personColor, personName, radius, space, type } from '../theme';
import { Button } from './primitives';

const PAGE = 8;
const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

function monthLabel(ym) {
  const [y, m] = ym.split('-');
  return `${MONTHS[Number(m) - 1] || ym} de ${y}`;
}

/** Linha do tempo dos planos que já passaram, agrupada por mês (mais novo primeiro). */
export default function MemoriesTimeline({ events, today }) {
  const [shown, setShown] = useState(PAGE);
  const past = useMemo(
    () =>
      (events || [])
        .filter((e) => e && e.date && String(e.date) <= today && !e.privateDraft && !e.deleted)
        .sort((a, b) => String(b.date).localeCompare(String(a.date))),
    [events, today]
  );

  if (!past.length) return <Text style={styles.meta}>Ainda sem planos passados. Os próximos viram memória.</Text>;

  return (
    <View>
      {past.slice(0, shown).map((item, i, arr) => {
        const ym = String(item.date).slice(0, 7);
        const header = i === 0 || String(arr[i - 1].date).slice(0, 7) !== ym ? monthLabel(ym) : null;
        const by = item.createdBy;
        return (
          <View key={item.id || `${item.date}-${item.title}`}>
            {header ? <Text style={styles.month}>{header}</Text> : null}
            <View
              style={styles.row}
              accessible
              accessibilityLabel={`${formatLong(item.date)}, ${item.title}${by ? `, por ${personName(by)}` : ''}`}
            >
              <View style={[styles.dot, { backgroundColor: personColor(by) }]} />
              <View style={styles.body}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.meta}>
                  {formatLong(item.date)}
                  {by ? ` · por ${personName(by)}` : ''}
                </Text>
              </View>
            </View>
          </View>
        );
      })}
      {past.length > shown ? (
        <Button
          style={styles.more}
          label={`Ver mais (${past.length - shown})`}
          variant="outline"
          onPress={() => setShown((n) => n + PAGE)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  month: { ...type.label, color: colors.ink, marginTop: space.md, textTransform: 'capitalize' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, marginTop: space.sm },
  dot: { width: 12, height: 12, borderRadius: radius.md, borderWidth: 2, borderColor: colors.ink, marginTop: 4 },
  body: { flex: 1 },
  title: { ...type.body, color: colors.ink },
  meta: { ...type.meta, marginTop: 2 },
  more: { marginTop: space.md },
});
