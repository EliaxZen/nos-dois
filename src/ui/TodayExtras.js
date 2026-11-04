import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatLong } from '../lib/dates';
import { colors, font } from '../theme';
import { PressableScale } from './motion';

function Pill({ icon, label, tone }) {
  if (!label) return null;
  const fg = tone === 'alert' ? colors.roseDark : tone === 'ok' ? colors.teal : colors.ink;
  const bg = tone === 'alert' ? '#F8E4E6' : tone === 'ok' ? '#E7F0EE' : colors.soft;
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={13} color={fg} />
      <Text style={[styles.pillText, { color: fg }]} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

function Banner({ icon, title, text, tone }) {
  if (!title && !text) return null;
  const bg = tone === 'alert' ? '#F8E4E6' : colors.peach;
  const fg = tone === 'alert' ? colors.roseDark : colors.roseDark;
  return (
    <View style={[styles.banner, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={16} color={fg} />
      <View style={{ flex: 1, minWidth: 0 }}>
        {title ? (
          <Text style={[styles.bannerTitle, { color: fg }]} numberOfLines={2}>
            {title}
          </Text>
        ) : null}
        {text ? (
          <Text style={styles.bannerText} numberOfLines={3}>
            {text}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export default function TodayExtras({ extras, selected, isToday, onUseIdea }) {
  if (!extras) return null;
  const sun = extras.sun;
  const selectedSun = extras.forecast && extras.forecast.days ? extras.forecast.days[selected] : null;
  const sunrise = isToday ? sun && sun.sunrise : selectedSun && selectedSun.sunrise;
  const sunset = isToday ? sun && sun.sunset : selectedSun && selectedSun.sunset;
  const golden = isToday && sun && sun.goldenStart ? `${sun.goldenStart}–${sun.goldenEnd}` : '';

  return (
    <View style={styles.wrap}>
      {extras.alert ? (
        <Banner
          icon="thunderstorm-outline"
          tone="alert"
          title={`INMET · ${extras.alert.evento}${extras.alert.severidade ? ` · ${extras.alert.severidade}` : ''}`}
          text={extras.alert.risco}
        />
      ) : null}

      {extras.longWeekend ? (
        <Banner
          icon="gift-outline"
          title={extras.longWeekend.current ? 'Fim de semana prolongado' : 'Feriado em ponte'}
          text={`${formatLong(extras.longWeekend.start)} a ${formatLong(extras.longWeekend.end)} · ${
            extras.longWeekend.days
          } dias${extras.longWeekend.names && extras.longWeekend.names.length ? ` · ${extras.longWeekend.names.join(', ')}` : ''}`}
        />
      ) : null}

      <View style={styles.pills}>
        {sunrise || sunset ? <Pill icon="sunny-outline" label={`${sunrise || '—'} → ${sunset || '—'}`} /> : null}
        {golden ? <Pill icon="color-wand-outline" label={`golden ${golden}`} /> : null}
        {extras.todayBr && extras.todayBr.moon ? (
          <Pill icon="moon-outline" label={`${extras.todayBr.emoji || ''} ${extras.todayBr.moon}`.trim()} />
        ) : null}
        {extras.air ? (
          <Pill
            icon={extras.air.okForPark ? 'leaf-outline' : 'alert-circle-outline'}
            tone={extras.air.okForPark ? 'ok' : 'alert'}
            label={`${extras.air.label} ${extras.air.aqi}`}
          />
        ) : null}
        {extras.waves ? (
          <Pill icon="water-outline" label={`${extras.waves.height} m${extras.waves.dir ? ` · ${extras.waves.dir}` : ''}`} />
        ) : null}
      </View>

      {extras.dateIdea ? (
        <View style={styles.idea}>
          <View style={styles.ideaTop}>
            <View style={styles.ideaIcon}>
              <Ionicons name="heart" size={16} color={colors.rose} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.ideaKicker}>bilhete do dia</Text>
              <Text style={styles.ideaTitle}>{extras.dateIdea.title}</Text>
              <Text style={styles.ideaText} numberOfLines={2}>
                {extras.dateIdea.why}
              </Text>
            </View>
          </View>
          <PressableScale onPress={() => onUseIdea && onUseIdea(extras.dateIdea.title)} style={styles.ideaBtn}>
            <View style={styles.ideaBtnInner}>
              <Ionicons name="heart" size={12} color={colors.white} />
              <Text style={styles.ideaBtnText}>combinar este plano</Text>
            </View>
          </PressableScale>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8, marginBottom: 10 },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 18,
    padding: 12,
    paddingRight: 16,
  },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
    maxWidth: '100%',
    flexShrink: 1,
  },
  pillText: { fontFamily: font, fontWeight: '700', fontSize: 12, flexShrink: 1 },
  bannerTitle: { fontFamily: font, fontWeight: '700', fontSize: 13, flexShrink: 1 },
  bannerText: { marginTop: 2, color: colors.ink, fontFamily: font, fontSize: 12, lineHeight: 17, flexShrink: 1 },
  idea: {
    backgroundColor: colors.blush,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#E8B8C4',
    gap: 10,
  },
  ideaTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  ideaIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F8E4E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ideaKicker: {
    color: colors.roseDark,
    fontFamily: font,
    fontWeight: '700',
    fontSize: 11,
    textTransform: 'lowercase',
  },
  ideaTitle: { color: colors.ink, fontFamily: font, fontWeight: '700', fontSize: 15, lineHeight: 20, flexShrink: 1 },
  ideaText: { color: colors.muted, fontFamily: font, fontSize: 12, lineHeight: 17, marginTop: 2 },
  ideaBtn: {
    backgroundColor: colors.rose,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
    alignSelf: 'flex-start',
  },
  ideaBtnInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ideaBtnText: { color: colors.white, fontFamily: font, fontWeight: '700', fontSize: 12 },
});
