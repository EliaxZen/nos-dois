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
export default function TodayExtras({ extras, selected, isToday, onUseIdea, skyLine, pending, hideIdea }) {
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
  // hideIdea: o empty state da Home já oferece esta ideia — evita dois "Combinar" com ideias diferentes
  const hasIdea = !hideIdea && !wait.idea && !!(extras && extras.dateIdea);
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
        <View style={[styles.row, styles.bridgeRow]}>
          <Ionicons name="calendar-outline" size={16} color={colors.warnInk} accessibilityElementsHidden />
          <Text style={styles.bridge} numberOfLines={2}>
            {extras.longWeekend.current ? 'Fim de semana prolongado' : 'Feriado em ponte'}
            {' · '}
            {formatLong(extras.longWeekend.start)} a {formatLong(extras.longWeekend.end)}
          </Text>
        </View>
      ) : null}

      {wait.meta ? <MetaLoader /> : null}
      {showMetaLine && !hasIdea && !wait.idea ? (
        <View style={styles.metaRow}>
          <Ionicons name="partly-sunny-outline" size={14} color={colors.teal} accessibilityElementsHidden />
          <Text style={styles.meta}>{metaLine}</Text>
        </View>
      ) : null}

      {wait.idea ? <IdeaLoader /> : null}
      {hasIdea ? (
        <View style={styles.idea}>
          <View style={styles.ideaBody}>
            <Text style={styles.ideaKicker}>Ideia pra hoje</Text>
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
            <Text style={styles.ideaBtnText}>Combinar</Text>
          </PressableScale>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm, marginTop: space.sm, marginBottom: space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.line,
    padding: space.md,
  },
  alert: { backgroundColor: colors.alertSoft },
  alertTitle: { ...type.label, color: colors.roseDark, flexShrink: 1 },
  alertText: { ...type.meta, marginTop: 2, color: colors.ink, flexShrink: 1 },
  bridgeRow: { backgroundColor: colors.warnSoft, alignItems: 'center' },
  bridge: { ...type.meta, color: colors.warnInk, fontWeight: '600', flex: 1, flexShrink: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
  meta: { ...type.meta, color: colors.teal, fontWeight: '600', flex: 1, flexShrink: 1 },
  idea: {
    backgroundColor: colors.gold,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    boxShadow: '4px 4px 0px #141210',
    padding: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  ideaBody: { flex: 1, minWidth: 0, gap: 2 },
  ideaKicker: { ...type.caption, color: colors.ink },
  ideaTitle: { ...type.section, color: colors.ink },
  ideaWhy: { ...type.meta, color: colors.ink },
  ideaMeta: { ...type.caption, color: colors.ink, marginTop: space.xs },
  ideaBtn: {
    backgroundColor: colors.ink,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    minHeight: 44,
    justifyContent: 'center',
  },
  ideaBtnText: { ...type.label, color: colors.white, fontWeight: '700' },
});
