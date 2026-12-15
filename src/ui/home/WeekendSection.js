import React from 'react';
import { Platform, Text, View } from 'react-native';
import { formatLong } from '../../lib/dates';
import { openEventForm } from '../../lib/navigate';
import { colors, radius, shadow, space, themedStyles, type } from '../../theme';
import { ListEnter, PressableScale } from '../motion';
import { EventCard, SectionTitle } from '../primitives';

const tapVerb = Platform.OS === 'web' ? 'Clique' : 'Toque';

export default function WeekendSection({ weekend, weekendItems, forecastDays, selected, onSelect, markEventSeen }) {
  return (
    <>
      <SectionTitle title="Este fim de semana" count={weekendItems.length || undefined} />
      <View style={styles.weekend}>
        <Text style={styles.weekendLead}>
          {weekendItems.length
            ? `${tapVerb} num dia para ver os planos lá em cima`
            : 'Fim de semana livre por enquanto.'}
        </Text>
        {weekend.map((iso) => {
          const dayItems = weekendItems.filter((item) => item.date === iso);
          const daySky = forecastDays ? forecastDays[iso] : null;
          const isOpen = iso === selected;
          return (
            <View key={iso} style={[styles.dayBlock, isOpen && styles.dayBlockOn]}>
              <PressableScale
                accessibilityLabel={formatLong(iso)}
                accessibilityState={{ selected: isOpen }}
                accessibilityHint="Seleciona este dia na agenda"
                onPress={() => onSelect(iso)}
                style={{ width: '100%' }}
              >
                <View style={styles.dayLabelRow}>
                  <Text style={styles.dayLabel} numberOfLines={2}>
                    {formatLong(iso)}
                  </Text>
                  {daySky ? (
                    <Text style={styles.daySky} numberOfLines={1}>
                      {daySky.label} · {daySky.max}°
                    </Text>
                  ) : null}
                </View>
              </PressableScale>
              {isOpen && dayItems.length ? (
                <Text style={styles.emptyDay}>Os planos deste dia estão acima.</Text>
              ) : dayItems.length ? (
                dayItems.map((item, index) => (
                  <ListEnter key={item.occurrenceKey} index={index}>
                    <EventCard
                      item={item}
                      onPress={() => {
                        markEventSeen(item.id).catch(() => {});
                        openEventForm({ eventId: item.id });
                      }}
                    />
                  </ListEnter>
                ))
              ) : isOpen ? (
                <Text style={styles.emptyDay}>Livre neste dia.</Text>
              ) : null}
            </View>
          );
        })}
      </View>
    </>
  );
}

const styles = themedStyles(() => ({
  weekend: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    ...shadow.card,
    padding: space.lg,
    marginBottom: space.md,
  },
  weekendLead: { ...type.meta, marginBottom: space.md },
  dayBlock: { marginBottom: space.sm },
  dayBlockOn: {
    backgroundColor: colors.blush,
    borderRadius: radius.md,
    padding: space.sm,
  },
  dayLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 44,
    flexWrap: 'wrap',
    width: '100%',
    alignSelf: 'stretch',
  },
  dayLabel: { ...type.label, color: colors.ink, flexShrink: 1 },
  daySky: { ...type.caption, color: colors.teal, flexShrink: 1 },
  emptyDay: { ...type.meta, marginBottom: space.sm },
}));
