import React from 'react';
import { StyleSheet } from 'react-native';
import { formatLong } from '../../lib/dates';
import { openEventForm, openTogether } from '../../lib/navigate';
import { space } from '../../theme';
import { ActionRow, Group } from '../primitives';

export default function GlanceGroup({ milestone, untilLabel, weekGlance, freeDays, markEventSeen }) {
  return (
    <Group title="Num olhar" style={styles.glanceGroup}>
      {milestone ? (
        <ActionRow
          key="milestone"
          icon="heart-outline"
          label={untilLabel}
          detail={milestone.title}
          onPress={openTogether}
          accessibilityLabel={`${untilLabel}: ${milestone.title}`}
          accessibilityHint="Abre o Cantinho+"
        />
      ) : null}
      {weekGlance.map((item) => (
        <ActionRow
          key={item.occurrenceKey || item.id}
          icon="calendar-outline"
          label={item.title}
          detail={formatLong(item.date)}
          onPress={() => {
            if (item.id) markEventSeen(item.id).catch(() => {});
            openEventForm({ eventId: item.id, ideaDate: item.date, ideaTitle: item.title });
          }}
          accessibilityLabel={`${formatLong(item.date)} · ${item.title}`}
        />
      ))}
      {freeDays.length ? (
        <ActionRow
          key="free"
          icon="sunny-outline"
          label="Estamos livres?"
          detail={freeDays.map((iso) => formatLong(iso)).join(' · ')}
          onPress={openTogether}
          accessibilityLabel={`Estamos livres? ${freeDays.map((iso) => formatLong(iso)).join(', ')}`}
          accessibilityHint="Abre o Cantinho+"
        />
      ) : null}
    </Group>
  );
}

const styles = StyleSheet.create({
  glanceGroup: { marginTop: space.section },
});
