import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useApp } from '../context/AppContext';
import { formatLong, getWeekendISOs, todayISO, visibleItems } from '../lib/dates';
import { loadExtras, planTip } from '../lib/extras';
import { openEventForm, openInfo, openSettings } from '../lib/navigate';
import { colors, greeting, greetingAside, personName, radius, space, type } from '../theme';
import { Screen, useLayout } from '../ui/layout';
import { ExtrasSkeleton, FadeIn, ListEnter, PressableScale, Shimmer } from '../ui/motion';
import { CoupleAvatars, EmptyState, EventCard, Fab, SectionTitle, StatusPill } from '../ui/primitives';
import TodayExtras from '../ui/TodayExtras';
import WeekStrip from '../ui/WeekStrip';

const tapVerb = Platform.OS === 'web' ? 'Clique' : 'Toque';
const LATER_CAP = 3;

export default function HomeScreen() {
  const { who, events, coupleCode, synced, city, prefs } = useApp();
  const { compact, tiny, fabClear, bottomSafe, webPhone, isWeb } = useLayout();
  const router = useRouter();

  useEffect(() => {
    if (!isWeb || typeof document === 'undefined') return undefined;
    const prev = document.title;
    document.title = 'Nós Dois · Agenda';
    return () => {
      document.title = prev;
    };
  }, [isWeb]);

  useEffect(() => {
    if (!who) router.replace('/welcome');
    else if (!coupleCode) router.replace('/pair');
  }, [who, coupleCode, router]);

  const [selected, setSelected] = useState(todayISO());
  const weekend = getWeekendISOs(new Date(), prefs && prefs.weekendStart === 'friday');
  const items = useMemo(() => {
    try {
      return visibleItems(events);
    } catch (_error) {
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

  const skyLine = useMemo(() => {
    if (holiday) return `Feriado · ${holiday}`;
    if (!sky) return null;
    const bits = [
      `${sky.label} · ${(extras.forecast && extras.forecast.city) || city}`,
      sky.min != null ? `${sky.min}°/${sky.max}°` : null,
      tip || null,
    ].filter(Boolean);
    return bits.join(' · ');
  }, [sky, holiday, tip, extras.forecast, city]);

  const laterDates = Object.keys(
    later.reduce((acc, item) => {
      if (!acc[item.date]) acc[item.date] = [];
      acc[item.date].push(item);
      return acc;
    }, {})
  ).sort();
  const laterShown = laterDates.slice(0, LATER_CAP);
  const laterHidden = laterDates.length - laterShown.length;

  const aside = greetingAside();
  const softLine =
    (extras.quote && extras.quote.text && `“${extras.quote.text}”`) ||
    (extras.todayBr && extras.todayBr.line) ||
    aside ||
    null;

  if (!who || !coupleCode) return null;

  const agendaEmpty = items.length === 0;

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: agendaEmpty ? bottomSafe + 32 : fabClear }}
      >
        {/* 1) Hero — brand + greeting only */}
        <FadeIn>
          <LinearGradient
            colors={[colors.soft, colors.blush, colors.bg]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, compact && styles.heroCompact]}
          >
            <View style={styles.heroTop}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={styles.brand}
                  numberOfLines={1}
                  accessibilityRole="header"
                  {...(Platform.OS === 'web' ? { dataSet: { translate: 'no' } } : null)}
                >
                  Nós Dois
                </Text>
                <Text style={styles.greet} numberOfLines={1}>
                  {greeting()}, {personName(who)}
                </Text>
                {softLine ? (
                  <Text style={styles.quote} numberOfLines={2}>
                    {softLine}
                  </Text>
                ) : null}
              </View>
              <CoupleAvatars size={compact ? 40 : 46} />
            </View>
            <View style={[styles.heroRow, compact && styles.heroRowStack]}>
              <StatusPill synced={synced} code={coupleCode} />
              <View
                style={[styles.heroActions, compact && styles.heroActionsStart]}
                accessibilityRole="toolbar"
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Informações"
                  accessibilityHint="Abre o guia do Nós Dois"
                  hitSlop={8}
                  style={styles.iconBtn}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    openInfo();
                  }}
                >
                  <Ionicons
                    name="information-circle-outline"
                    size={20}
                    color={colors.teal}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Ajustes"
                  accessibilityHint="Abre código, lugar e lembretes"
                  hitSlop={8}
                  style={styles.iconBtn}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    openSettings();
                  }}
                >
                  <Ionicons
                    name="settings-outline"
                    size={20}
                    color={colors.lilac}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                  />
                </Pressable>
              </View>
            </View>
          </LinearGradient>
        </FadeIn>

        {/* 2) Week — day picker */}
        <SectionTitle title="Próximos dias" />
        <WeekStrip
          selected={selected}
          onSelect={setSelected}
          marks={marks}
          weather={(extras.forecast && extras.forecast.days) || {}}
        />

        {/* 3) Today — plans first, then one day-moment */}
        <FadeIn replayKey={selected}>
          <SectionTitle title={formatLong(selected)} count={selectedItems.length || undefined} />

          {!extrasReady && !sky && !holiday ? (
            <Shimmer height={56} radius={18} style={{ marginBottom: space.md }} />
          ) : null}

          {agendaEmpty ? (
            <EmptyState
              tone="agenda"
              icon="heart-outline"
              title="Ainda sem planos"
              text="Quando um combina, o outro vê em segundos. Sem pressa — só o de vocês."
              actionLabel="Combinar o primeiro plano"
              onAction={() => openEventForm()}
            />
          ) : selectedItems.length ? (
            <View accessibilityRole="list">
              {selectedItems.map((item, index) => (
                <ListEnter key={item.occurrenceKey} index={index}>
                  <EventCard item={item} onPress={() => openEventForm({ eventId: item.id })} />
                </ListEnter>
              ))}
            </View>
          ) : (
            <EmptyState
              icon="cafe-outline"
              title="Dia livre"
              text={`Nada neste dia. Um cafezinho — ou ${tapVerb.toLowerCase()} em Combinar.`}
              actionLabel="Combinar neste dia"
              onAction={() => openEventForm({ ideaDate: selected })}
            />
          )}

          {extrasReady ? (
            <TodayExtras
              extras={extras}
              selected={selected}
              isToday={selected === todayISO()}
              skyLine={skyLine}
              onUseIdea={(title) => openEventForm({ ideaTitle: title, ideaDate: selected })}
            />
          ) : (
            <ExtrasSkeleton />
          )}
        </FadeIn>

        {/* 4) Below fold — weekend only when there is agenda */}
        {!agendaEmpty ? (
          <>
            <SectionTitle title="Este fim de semana" count={weekendItems.length || undefined} />
            <View style={styles.weekend}>
              <Text style={styles.weekendLead}>
                {weekendItems.length
                  ? `${tapVerb} no dia para ver em cima`
                  : 'Ainda livre — combina um plano se quiser'}
              </Text>
              {weekend.map((iso) => {
                const dayItems = weekendItems.filter((item) => item.date === iso);
                const daySky = extras.forecast && extras.forecast.days ? extras.forecast.days[iso] : null;
                const isOpen = iso === selected;
                return (
                  <View key={iso} style={[styles.dayBlock, isOpen && styles.dayBlockOn]}>
                    <PressableScale
                      accessibilityLabel={formatLong(iso)}
                      accessibilityState={{ selected: isOpen }}
                      accessibilityHint="Seleciona este dia na agenda"
                      onPress={() => setSelected(iso)}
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
                          <EventCard item={item} onPress={() => openEventForm({ eventId: item.id })} />
                        </ListEnter>
                      ))
                    ) : isOpen ? (
                      <Text style={styles.emptyDay}>ainda livre neste dia</Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </>
        ) : null}

        {/* 5) Por vir — capped, same card language */}
        {!agendaEmpty && laterShown.length ? (
          <>
            <SectionTitle title="Por vir" count={later.length} />
            {laterShown.map((iso) => {
              const dayItems = later.filter((item) => item.date === iso);
              return (
                <View key={iso} style={styles.dayBlock}>
                  <Text style={styles.dayLabel}>{formatLong(iso)}</Text>
                  {dayItems.map((item, index) => (
                    <ListEnter key={item.occurrenceKey} index={index}>
                      <EventCard item={item} onPress={() => openEventForm({ eventId: item.id })} />
                    </ListEnter>
                  ))}
                </View>
              );
            })}
            {laterHidden > 0 ? (
              <Text style={styles.moreLater}>+ {laterHidden} dia{laterHidden > 1 ? 's' : ''} além</Text>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      {/* Sem FAB quando o empty já traz o CTA — evita 3 “Combinar” na mesma tela */}
      {!agendaEmpty ? (
        <View
          style={[
            styles.fabWrap,
            webPhone ? styles.fabWrapWeb : null,
            { right: webPhone ? 20 : tiny ? 10 : 14, bottom: bottomSafe + 10 },
          ]}
          pointerEvents="box-none"
        >
          <Fab
            compact={webPhone ? false : compact}
            onPress={() => {
              if (Platform.OS !== 'web') {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              }
              openEventForm();
            }}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.xl,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
    marginTop: space.sm,
  },
  heroCompact: { paddingVertical: space.lg, paddingHorizontal: space.md, borderRadius: radius.lg },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    overflow: 'visible',
    paddingRight: 2,
    paddingBottom: 4,
  },
  brand: { ...type.title, letterSpacing: -0.5 },
  greet: { ...type.meta, color: colors.roseDark, marginTop: 4, fontWeight: '600' },
  quote: { ...type.meta, marginTop: space.sm, color: colors.muted, flexShrink: 1 },
  heroRow: {
    marginTop: space.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
    flexWrap: 'wrap',
  },
  heroRowStack: { flexDirection: 'column', alignItems: 'flex-start' },
  heroActions: { flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end' },
  heroActionsStart: { justifyContent: 'flex-start' },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekend: {
    backgroundColor: colors.soft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: space.lg,
    paddingHorizontal: space.lg,
    marginBottom: space.sm,
  },
  weekendLead: { ...type.meta, color: colors.muted, fontWeight: '600', marginBottom: space.md },
  dayBlock: { marginBottom: space.sm },
  dayBlockOn: {
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    padding: space.sm,
  },
  dayLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
    marginBottom: space.sm,
    flexWrap: 'wrap',
    width: '100%',
    alignSelf: 'stretch',
  },
  dayLabel: { ...type.caption, color: colors.muted, fontWeight: '700', flexShrink: 1 },
  daySky: { ...type.caption, color: colors.teal, fontWeight: '700', flexShrink: 1 },
  emptyDay: { ...type.meta, fontStyle: 'italic', marginBottom: space.sm, color: colors.muted },
  moreLater: { ...type.meta, color: colors.muted, marginBottom: space.lg, fontWeight: '600' },
  fabWrap: { position: 'absolute', zIndex: 20 },
  fabWrapWeb: { elevation: 8 },
});
