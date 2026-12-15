import React from 'react';
import { Text, View } from 'react-native';
import { formatLong } from '../../lib/dates';
import { openEventForm } from '../../lib/navigate';
import { colors, space, themedStyles, type } from '../../theme';
import { ListEnter } from '../motion';
import { EventCard, SectionTitle } from '../primitives';

export default function LaterSection({ later, laterShown, laterHidden, markEventSeen }) {
  return (
    <>
      <SectionTitle title="Por vir" count={later.length} />
      {laterShown.map((iso) => {
        const dayItems = later.filter((item) => item.date === iso);
        return (
          <View key={iso} style={styles.dayBlock}>
            <Text style={styles.dayLabel}>{formatLong(iso)}</Text>
            {dayItems.map((item, index) => (
              <ListEnter key={item.occurrenceKey} index={index}>
                <EventCard
                  item={item}
                  onPress={() => {
                    markEventSeen(item.id).catch(() => {});
                    openEventForm({ eventId: item.id });
                  }}
                />
              </ListEnter>
            ))}
          </View>
        );
      })}
      {laterHidden > 0 ? (
        <Text style={styles.moreLater}>
          + {laterHidden} dia{laterHidden > 1 ? 's' : ''} além
        </Text>
      ) : null}
    </>
  );
}

const styles = themedStyles(() => ({
  dayBlock: { marginBottom: space.sm },
  dayLabel: { ...type.label, color: colors.ink, flexShrink: 1 },
  moreLater: { ...type.meta, marginBottom: space.lg, fontWeight: '600' },
}));
