import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatLong } from '../lib/dates';
import { colors, radius, space, type } from '../theme';
import { AlertLoader, BridgeLoader, IdeaLoader, MetaLoader } from './CuteLoaders';
import { PressableScale } from './motion';

/**
 * Um só momento visual sob o dia — cada fatia com loading próprio.
 */
export default function TodayExtras({ extras, selected, isToday, onUseIdea, skyLine, pending }) {
  const wait = pending || {};
  const sun = extras && extras.sun;
  const selectedSun = extras && extras.forecast && extras.forecast.days ? extras.forecast.days[selected] : null;
  const sunrise = isToday ? sun && sun.sunrise : selectedSun && selectedSun.sunrise;
  const sunset = isToday ? sun && sun.sunset : selectedSun && selectedSun.sunset;

  const metaBits = [];
  if (skyLine) {
    // Sem a dica longa — ela já aparece no card da ideia / ocupa a linha.
    const shortSky = String(skyLine)
      .split(' · ')
      .filter((part) => part && part.length <= 28 && !part.includes(':'))
      .slice(0, 3)
      .join(' · ');
    if (shortSky) metaBits.push(shortSky);
  }
  if (!wait.meta && (sunrise || sunset)) metaBits.push(`${sunrise || '—'} → ${sunset || '—'}`);
  if (!wait.meta && extras && extras.air) metaBits.push(`${extras.air.label} ${extras.air.aqi}`);
  const metaLine = metaBits.slice(0, 3).join(' · ');

  const hasAlert = !wait.alert && !!(extras && extras.alert);
  const hasBridge = !wait.bridge && !!(extras && extras.longWeekend);
  const hasIdea = !wait.idea && !!(extras && extras.dateIdea);
  const showMetaLine = !wait.meta && !!metaLine;

  const anything =
    wait.alert ||
    wait.bridge ||
    wait.meta ||
    wait.idea ||
    hasAlert ||
    hasBridge ||
    hasIdea ||
    showMetaLine;

  if (!anything) return null;

  return (
    <View style={styles.wrap}>
      {wait.alert ? <AlertLoader /> : null}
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

      {wait.bridge ? <BridgeLoader /> : null}
      {hasBridge ? (
        <Text style={styles.bridge} numberOfLines={2}>
          {extras.longWeekend.current ? 'Fim de semana prolongado' : 'Feriado em ponte'}
          {' · '}
          {formatLong(extras.longWeekend.start)} a {formatLong(extras.longWeekend.end)}
        </Text>
      ) : null}

      {wait.meta ? <MetaLoader /> : null}
      {showMetaLine && !hasIdea && !wait.idea ? <Text style={styles.meta}>{metaLine}</Text> : null}

      {wait.idea ? <IdeaLoader /> : null}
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
            {showMetaLine ? (
              <Text style={styles.ideaMeta} numberOfLines={2}>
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
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  ideaBtnText: { ...type.caption, color: colors.white, fontWeight: '700' },
});
