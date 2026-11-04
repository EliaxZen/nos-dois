import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { formatLong, getWeekendISOs, todayISO, visibleItems } from '../lib/dates';
import { loadExtras, planTip } from '../lib/extras';
import { colors, font, greeting, personName, shadow } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import { ExtrasSkeleton, FadeIn, PressableScale, Shimmer } from '../ui/motion';
import { CoupleAvatars, EmptyState, EventCard, SectionTitle, StatusPill } from '../ui/primitives';
import TodayExtras from '../ui/TodayExtras';
import WeekStrip from '../ui/WeekStrip';

export default function HomeScreen({ navigation }) {
  const { who, events, coupleCode, synced, city, prefs } = useApp();
  const { compact, tiny, titleSize, fabClear, bottomSafe } = useLayout();
  const [selected, setSelected] = useState(todayISO());
  const weekend = getWeekendISOs(new Date(), prefs && prefs.weekendStart === 'friday');
  const items = useMemo(() => {
    try {
      return visibleItems(events);
    } catch (error) {
      return [];
    }
  }, [events]);
  const weekendItems = items.filter((item) => weekend.includes(item.date));
  const selectedItems = items.filter((item) => item.date === selected);
  const later = items.filter((item) => item.date > selected && !weekend.includes(item.date));
  const marks = useMemo(() => [...new Set(items.map((item) => item.date))], [items]);
  const [extras, setExtras] = useState({ forecast: { city, days: {} }, holidays: {} });
  const [extrasReady, setExtrasReady] = useState(false);

  useEffect(() => {
    let alive = true;
    loadExtras(city, prefs)
      .then((next) => {
        if (alive && next && next.forecast) setExtras(next);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setExtrasReady(true);
      });
    return () => {
      alive = false;
    };
  }, [city, prefs.lat, prefs.lon, prefs.uf]);

  const sky = extras && extras.forecast && extras.forecast.days ? extras.forecast.days[selected] : null;
  const holiday = extras && extras.holidays ? extras.holidays[selected] : null;
  const tip = planTip(sky);

  const groupedLater = later.reduce((acc, item) => {
    if (!acc[item.date]) acc[item.date] = [];
    acc[item.date].push(item);
    return acc;
  }, {});

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: fabClear }}>
        <FadeIn>
          <LinearGradient colors={['#F4D5E4', '#E8D4F0', colors.bg]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, compact && styles.heroCompact]}>
            <View style={styles.heroTop}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.kicker} numberOfLines={1}>{greeting()}, {personName(who)}</Text>
                <Text style={[styles.title, { fontSize: titleSize, lineHeight: titleSize + 6 }]} numberOfLines={1}>Nós Dois</Text>
                <View style={styles.heartsRow}>
                  <Ionicons name="heart" size={11} color={colors.lilac} />
                  <Text style={styles.hearts}>vocês dois</Text>
                  <Ionicons name="heart" size={11} color={colors.rose} />
                </View>
                {extras.quote && extras.quote.text ? (
                  <Text style={styles.quote} numberOfLines={2}>
                    “{extras.quote.text}”
                  </Text>
                ) : extras.todayBr && extras.todayBr.line ? (
                  <Text style={styles.quote} numberOfLines={2}>
                    {extras.todayBr.line}
                  </Text>
                ) : (
                  <Text style={styles.quote} numberOfLines={2}>
                    o cantinho calmo da agenda de vocês
                  </Text>
                )}
              </View>
              <CoupleAvatars size={compact ? 40 : 48} />
            </View>
            <View style={[styles.heroRow, compact && styles.heroRowStack]}>
              <StatusPill synced={synced} code={coupleCode} />
              <View style={[styles.heroActions, compact && styles.heroActionsStart]}>
                <PressableScale style={styles.codeBtn} onPress={() => navigation.navigate('Info')}>
                  <View style={styles.codeInner}>
                    <Ionicons name="information-circle-outline" size={16} color={colors.teal} />
                    <Text style={[styles.codeText, { color: colors.teal }]}>info</Text>
                  </View>
                </PressableScale>
                <PressableScale style={styles.codeBtn} onPress={() => navigation.navigate('Settings')}>
                  <View style={styles.codeInner}>
                    <Ionicons name="settings-outline" size={16} color={colors.lilac} />
                    <Text style={styles.codeText}>ajustes</Text>
                  </View>
                </PressableScale>
              </View>
            </View>
          </LinearGradient>
        </FadeIn>

        <SectionTitle title="Próximos dias" />
        <WeekStrip selected={selected} onSelect={setSelected} marks={marks} weather={(extras.forecast && extras.forecast.days) || {}} />

        <FadeIn replayKey={selected}>
          <SectionTitle title={formatLong(selected)} count={selectedItems.length || undefined} />
          {!extrasReady && !sky && !holiday ? <Shimmer height={86} radius={22} style={{ marginBottom: 12 }} /> : null}
          {sky || holiday ? (
            <LinearGradient
              colors={sky && sky.rainChance >= 50 ? ['#E7EEF3', colors.card] : ['#F8E6D8', colors.card]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.weather}
            >
              <View style={styles.weatherTop}>
                <View style={styles.weatherIcon}>
                  <Ionicons name={sky ? sky.icon : 'flag-outline'} size={22} color={colors.teal} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.weatherTitle} numberOfLines={2}>
                    {sky ? `${sky.label} em ${(extras.forecast && extras.forecast.city) || city}` : holiday}
                  </Text>
                  {sky ? (
                    <View style={styles.weatherPills}>
                      {sky.min != null ? <Text style={styles.tempPill}>{sky.min}° / {sky.max}°</Text> : null}
                      {sky.rainChance != null ? <Text style={styles.tempPill}>{sky.rainChance}% chuva</Text> : null}
                    </View>
                  ) : null}
                </View>
              </View>
              {holiday ? <Text style={styles.holiday}>Feriado · {holiday}</Text> : null}
              {tip ? <Text style={styles.tip}>{tip}</Text> : null}
            </LinearGradient>
          ) : null}
          {selectedItems.length ? (
            selectedItems.map((item) => (
              <EventCard
                key={item.occurrenceKey}
                item={item}
                onPress={() => navigation.navigate('EventForm', { eventId: item.id })}
              />
            ))
          ) : extras.dateIdea ? null : (
            <EmptyState
              icon="cafe-outline"
              title="Dia só de vocês"
              text="Nada combinado ainda. Um cafezinho, um filme, o sofá… toca em Combinar."
            />
          )}
          {extrasReady ? (
            <TodayExtras
              extras={extras}
              selected={selected}
              isToday={selected === todayISO()}
              onUseIdea={(title) => navigation.navigate('EventForm', { ideaTitle: title, ideaDate: selected })}
            />
          ) : (
            <ExtrasSkeleton />
          )}
        </FadeIn>

        <SectionTitle title="Este fim de semana" count={weekendItems.length || undefined} />
        <View style={styles.weekend}>
          <View style={styles.weekendHead}>
            <View style={styles.weekendIcon}>
              <Ionicons name="moon-outline" size={16} color={colors.roseDark} />
            </View>
            <Text style={styles.weekendCount}>
              {weekendItems.length ? 'toque no dia para ver em cima' : 'o cantinho do descanso — combina um plano'}
            </Text>
          </View>
          {weekend.map((iso) => {
            const dayItems = weekendItems.filter((item) => item.date === iso);
            const daySky = extras.forecast && extras.forecast.days ? extras.forecast.days[iso] : null;
            const isOpen = iso === selected;
            return (
              <View key={iso} style={[styles.dayBlock, isOpen && styles.dayBlockOn]}>
                <PressableScale onPress={() => setSelected(iso)} style={{ width: '100%' }}>
                  <View style={styles.dayLabelRow}>
                    <Text style={styles.dayLabel} numberOfLines={2}>{formatLong(iso)}</Text>
                    {daySky ? <Text style={styles.daySky} numberOfLines={1}>{daySky.label} · {daySky.max}°</Text> : null}
                  </View>
                </PressableScale>
                {isOpen && dayItems.length ? (
                  <Text style={styles.emptyDay}>Os planos deste dia estão acima.</Text>
                ) : dayItems.length ? (
                  dayItems.map((item) => (
                    <EventCard
                      key={item.occurrenceKey}
                      item={item}
                      onPress={() => navigation.navigate('EventForm', { eventId: item.id })}
                    />
                  ))
                ) : isOpen ? (
                  <Text style={styles.emptyDay}>ainda livre neste dia</Text>
                ) : null}
              </View>
            );
          })}
        </View>

        {Object.keys(groupedLater).length ? (
          <>
            <SectionTitle title="Por vir" count={later.length} />
            {Object.keys(groupedLater).map((iso) => (
              <View key={iso} style={styles.dayBlock}>
                <Text style={styles.dayLabel}>{formatLong(iso)}</Text>
                {groupedLater[iso].map((item) => (
                  <EventCard
                    key={item.occurrenceKey}
                    item={item}
                    onPress={() => navigation.navigate('EventForm', { eventId: item.id })}
                  />
                ))}
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>

      <View style={[styles.fabWrap, { right: tiny ? 10 : 14, bottom: bottomSafe + 10 }]} pointerEvents="box-none">
        <PressableScale style={[styles.fab, shadow.fab]} onPress={() => navigation.navigate('EventForm')} center>
          <View style={[styles.fabInner, compact && styles.fabInnerCompact]}>
            <Ionicons name="heart" size={16} color={colors.white} />
            {compact ? null : <Text style={styles.fabText}>Combinar</Text>}
          </View>
        </PressableScale>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 28, padding: 18, marginTop: 8 },
  heroCompact: { padding: 14, borderRadius: 24 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  kicker: { color: colors.roseDark, fontWeight: '700', fontFamily: font, textTransform: 'lowercase', fontSize: 13, lineHeight: 18, flexShrink: 1 },
  title: { fontWeight: '700', color: colors.ink, fontFamily: font, flexShrink: 1 },
  heartsRow: { marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  hearts: { color: colors.lilac, fontFamily: font, fontSize: 12, letterSpacing: 0.8, fontWeight: '700' },
  quote: { marginTop: 8, color: colors.ink, fontFamily: font, fontSize: 13, lineHeight: 19, opacity: 0.78, flexShrink: 1 },
  heroRow: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  codeBtn: {
    backgroundColor: colors.card,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  codeInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heroRowStack: { flexDirection: 'column', alignItems: 'flex-start' },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' },
  heroActionsStart: { justifyContent: 'flex-start' },
  codeText: { color: colors.lilac, fontWeight: '700', fontFamily: font },
  weekend: { backgroundColor: colors.peach, borderRadius: 24, padding: 14, marginBottom: 8 },
  weekendHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  weekendIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,253,251,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekendCount: { color: colors.roseDark, fontWeight: '700', fontFamily: font, fontSize: 13, flex: 1, lineHeight: 18 },
  weather: {
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    gap: 6,
  },
  weatherTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  weatherIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,253,251,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherTitle: { fontWeight: '700', color: colors.ink, fontFamily: font, flexShrink: 1 },
  weatherPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  tempPill: {
    backgroundColor: colors.soft,
    color: colors.teal,
    fontFamily: font,
    fontWeight: '700',
    fontSize: 12,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  holiday: { color: colors.roseDark, fontWeight: '700', fontFamily: font },
  tip: { color: colors.teal, fontFamily: font, lineHeight: 20 },
  dayBlock: { marginBottom: 10 },
  dayBlockOn: {
    backgroundColor: 'rgba(255,253,251,0.55)',
    borderRadius: 14,
    padding: 8,
  },
  dayLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    flexWrap: 'wrap',
    width: '100%',
    alignSelf: 'stretch',
  },
  dayLabel: { color: colors.muted, fontWeight: '700', fontFamily: font, flexShrink: 1 },
  daySky: { color: colors.teal, fontWeight: '700', fontFamily: font, fontSize: 12, flexShrink: 1 },
  emptyDay: { color: colors.muted, fontStyle: 'italic', marginBottom: 8, fontFamily: font },
  fabWrap: {
    position: 'absolute',
  },
  fab: {
    backgroundColor: colors.rose,
    borderRadius: 999,
  },
  fabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    height: 54,
    minWidth: 54,
  },
  fabInnerCompact: {
    paddingHorizontal: 16,
    height: 50,
  },
  fabText: { color: colors.white, fontWeight: '700', fontSize: 16, fontFamily: font },
});
