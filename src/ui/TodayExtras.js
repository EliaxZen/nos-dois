import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatLong } from '../lib/dates';
import { colors, radius, space, type } from '../theme';
import { PressableScale } from './motion';

/**
 * Um só momento visual sob o dia: alerta (se houver), um fio de contexto,
 * e no máximo uma ideia íntima — sem tag cloud de pills.
 */
export default function TodayExtras({ extras, selected, isToday, onUseIdea, skyLine }) {
  if (!extras && !skyLine) return null;

  const sun = extras && extras.sun;
  const selectedSun = extras && extras.forecast && extras.forecast.days ? extras.forecast.days[selected] : null;
  const sunrise = isToday ? sun && sun.sunrise : selectedSun && selectedSun.sunrise;
  const sunset = isToday ? sun && sun.sunset : selectedSun && selectedSun.sunset;

  const metaBits = [];
  if (skyLine) metaBits.push(skyLine);
  if (sunrise || sunset) metaBits.push(`${sunrise || '—'} → ${sunset || '—'}`);
  if (extras && extras.air) metaBits.push(`${extras.air.label} ${extras.air.aqi}`);
  const metaLine = metaBits.slice(0, 2).join(' · ');

  const hasAlert = !!(extras && extras.alert);
  const hasBridge = !!(extras && extras.longWeekend);
  const hasIdea = !!(extras && extras.dateIdea);
  if (!hasAlert && !hasBridge && !hasIdea && !metaLine) return null;

  return (
    <View style={styles.wrap}>
      {hasAlert ? (
        <View
          style={[styles.row, styles.alert]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Ionicons name="thunderstorm-outline" size={16} color={colors.roseDark} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.alertTitle} numberOfLines={2}>
              {`INMET · ${extras.alert.evento}${extras.alert.severidade ? ` · ${extras.alert.severidade}` : ''}`}
            </Text>
            {extras.alert.risco ? (
              <Text style={styles.alertText} numberOfLines={2}>
                {extras.alert.risco}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {hasBridge ? (
        <Text style={styles.bridge} numberOfLines={2}>
          {extras.longWeekend.current ? 'Fim de semana prolongado' : 'Feriado em ponte'}
          {' · '}
          {formatLong(extras.longWeekend.start)} a {formatLong(extras.longWeekend.end)}
        </Text>
      ) : null}

      {metaLine && !hasIdea ? <Text style={styles.meta}>{metaLine}</Text> : null}

      {hasIdea ? (
        <View style={styles.idea}>
          <View style={styles.ideaBody}>
            <Text style={styles.ideaTitle} numberOfLines={2}>
              {extras.dateIdea.title}
            </Text>
            {extras.dateIdea.why ? (
              <Text style={styles.ideaWhy} numberOfLines={2}>
                {extras.dateIdea.why}
              </Text>
            ) : null}
            {metaLine ? (
              <Text style={styles.ideaMeta} numberOfLines={1}>
                {metaLine}
              </Text>
            ) : null}
          </View>
          <PressableScale
            accessibilityLabel={`Combinar: ${extras.dateIdea.title}`}
            accessibilityHint="Abre o formulário com este plano"
            onPress={() => onUseIdea && onUseIdea(extras.dateIdea.title)}
            style={styles.ideaBtn}
            center
          >
            <Text style={styles.ideaBtnText}>combinar</Text>
          </PressableScale>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm, marginBottom: space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    borderRadius: radius.md,
    padding: space.md,
  },
  alert: { backgroundColor: colors.alertSoft },
  alertTitle: { ...type.label, color: colors.roseDark, flexShrink: 1 },
  alertText: { ...type.meta, marginTop: 2, color: colors.ink, flexShrink: 1 },
  bridge: { ...type.meta, color: colors.roseDark, fontWeight: '600' },
  meta: { ...type.meta, color: colors.teal, fontWeight: '600' },
  idea: {
    backgroundColor: colors.blush,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.roseLine,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  ideaBody: { flex: 1, minWidth: 0, gap: 2 },
  ideaTitle: { ...type.label, color: colors.ink },
  ideaWhy: { ...type.meta, color: colors.muted },
  ideaMeta: { ...type.caption, color: colors.teal, marginTop: 4, fontWeight: '600' },
  ideaBtn: {
    backgroundColor: colors.roseDark,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    minHeight: 40,
    justifyContent: 'center',
  },
  ideaBtnText: { ...type.caption, color: colors.white, fontWeight: '700' },
});
