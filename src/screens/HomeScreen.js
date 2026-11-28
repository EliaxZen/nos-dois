import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { formatLong, getWeekendISOs, todayISO, visibleItems } from '../lib/dates';
import {
  clearExtrasCache,
  emptyExtras,
  extrasPendingAll,
  extrasPendingNone,
  loadExtrasProgressive,
  planTip,
} from '../lib/extras';
import { emptyIdeaForDate } from '../lib/emptyIdeas';
import { daysUntil, nextMilestone } from '../lib/coupleBag';
import { freeTogetherDays } from '../lib/freeSlots';
import { openEventForm, openInfo, openSettings, openTogether } from '../lib/navigate';
import { seasonAccent } from '../lib/seasonTheme';
import { colors, greeting, greetingAside, personName, radius, space, type } from '../theme';
import { QuoteLoader, WeatherLoader } from '../ui/CuteLoaders';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn, ListEnter, PressableScale } from '../ui/motion';
import { CoupleAvatars, EmptyState, EventCard, Fab, SectionTitle, StatusPill } from '../ui/primitives';
import TodayExtras from '../ui/TodayExtras';
import WeekStrip from '../ui/WeekStrip';

const tapVerb = Platform.OS === 'web' ? 'Clique' : 'Toque';
const LATER_CAP = 3;

export default function HomeScreen() {
  const { who, events, coupleCode, synced, presenceLabel, city, prefs, resyncNow, bag, updateBag, markEventSeen } =
    useApp();
  const { compact, tiny, fabClear, bottomSafe, webPhone, isWeb } = useLayout();
  const extrasGen = useRef(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isWeb || typeof document === 'undefined') return undefined;
    const prev = document.title;
    document.title = 'Nós Dois · Agenda';
    return () => {
      document.title = prev;
    };
  }, [isWeb]);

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
  const [extras, setExtras] = useState(() => emptyExtras(city));
  const [pending, setPending] = useState(() => extrasPendingAll());

  // Só o lugar importa pro clima: mudar lembrete/fim de semana não recarrega tudo.
  const placeLat = prefs && prefs.lat;
  const placeLon = prefs && prefs.lon;
  const placeUf = prefs && prefs.uf;
  const placeKey = `${city}|${placeLat}|${placeLon}|${placeUf}`;
  const [extrasKey, setExtrasKey] = useState(placeKey);
  if (extrasKey !== placeKey) {
    // Trocou o lugar: zera durante o render (sem setState em efeito).
    setExtrasKey(placeKey);
    setExtras(emptyExtras(city));
    setPending(extrasPendingAll());
  }

  const startExtras = useCallback(() => {
    // Geração: um load antigo (refresh, troca de cidade) não sobrescreve o novo.
    extrasGen.current += 1;
    const gen = extrasGen.current;
    const alive = () => extrasGen.current === gen;
    return loadExtrasProgressive(city, { lat: placeLat, lon: placeLon, uf: placeUf }, (part, patch) => {
      if (!alive()) return;
      if (part === 'complete' && patch) {
        setExtras(patch);
        setPending(extrasPendingNone());
        return;
      }
      if (patch) {
        setExtras((prev) => ({ ...prev, ...patch }));
      }
      setPending((prev) => {
        if (part === 'forecast') return { ...prev, forecast: false };
        if (part === 'holidays') return { ...prev, holidays: false };
        if (part === 'quote') return { ...prev, quote: false };
        if (part === 'meta') return { ...prev, meta: false };
        if (part === 'alert') return { ...prev, alert: false };
        if (part === 'bridge') return { ...prev, bridge: false };
        if (part === 'idea') return { ...prev, idea: false };
        return prev;
      });
    }).catch(() => {
      if (alive()) setPending(extrasPendingNone());
    });
  }, [city, placeLat, placeLon, placeUf]);

  const reloadExtras = useCallback(() => {
    setExtras(emptyExtras(city));
    setPending(extrasPendingAll());
    return startExtras();
  }, [city, startExtras]);

  useEffect(() => {
    startExtras();
    return () => {
      extrasGen.current += 1;
    };
  }, [startExtras]);

  const onRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    clearExtrasCache();
    setSelected(todayISO());
    try {
      await Promise.all([
        resyncNow().catch(() => {}),
        reloadExtras(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, reloadExtras, resyncNow]);

  const sky = extras && extras.forecast && extras.forecast.days ? extras.forecast.days[selected] : null;
  const holiday = extras && extras.holidays ? extras.holidays[selected] : null;
  const tip = planTip(sky);
  const emptyIdea = emptyIdeaForDate(selected);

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
  const softLine = pending.quote
    ? null
    : (extras.quote && extras.quote.text && `“${extras.quote.text}”`) ||
      (extras.todayBr && extras.todayBr.line) ||
      aside ||
      null;
  const season = seasonAccent(bag && bag.seasonTheme);
  const milestone = nextMilestone(bag && bag.milestones, todayISO());
  const until = milestone ? daysUntil(milestone.date, todayISO()) : null;
  const untilLabel =
    until === 0 ? 'É hoje' : until === 1 ? 'Falta 1 dia' : until > 0 ? `Faltam ${until} dias` : 'Data nossa';
  // items já expande repetições (semanal, fins de semana) — events cru marcava dia ocupado como livre.
  const freeDays = useMemo(() => freeTogetherDays(items, todayISO(), 7).slice(0, 3), [items]);
  const weekGlance = items
    .filter((item) => item && item.date >= todayISO())
    .slice(0, 3);
  const ideaTitle = extras.dateIdea && extras.dateIdea.title;
  const ideaVote = ideaTitle && bag && bag.ideaVotes && bag.ideaVotes[ideaTitle];

  const voteIdea = (choice) =>
    updateBag((prev) => ({
      ...prev,
      ideaVotes: {
        ...(prev.ideaVotes || {}),
        [ideaTitle]: {
          ...((prev.ideaVotes && prev.ideaVotes[ideaTitle]) || {}),
          [who]: choice,
          [`${who}UpdatedAt`]: Date.now(),
        },
      },
    })).catch(() => {});

  if (!who || !coupleCode) return null;

  const agendaEmpty = items.length === 0;

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: agendaEmpty ? bottomSafe + 32 : fabClear }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.roseDark}
            colors={[colors.roseDark, colors.lilac]}
            progressBackgroundColor={colors.card}
            title="Atualizando o cantinho…"
            titleColor={colors.muted}
          />
        }
      >
        {/* 1) Hero — brand + greeting only */}
        <FadeIn>
          <LinearGradient
            colors={[season.wash || colors.soft, colors.blush, colors.bg]}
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
                {pending.quote ? (
                  <View style={styles.quoteWait}>
                    <QuoteLoader />
                  </View>
                ) : softLine ? (
                  <Text style={styles.quote} numberOfLines={2}>
                    {softLine}
                  </Text>
                ) : null}
              </View>
              <CoupleAvatars size={compact ? 40 : 46} />
            </View>
            <View style={[styles.heroRow, compact && styles.heroRowStack]}>
              <StatusPill synced={synced} code={coupleCode} presenceLabel={presenceLabel} />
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
                  accessibilityLabel="Cantinho mais"
                  accessibilityHint="Listas, datas e cápsulas"
                  hitSlop={8}
                  style={styles.iconBtn}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    openTogether();
                  }}
                >
                  <Ionicons
                    name="sparkles-outline"
                    size={20}
                    color={colors.roseDark}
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

        {milestone ? (
          <PressableScale
            onPress={openTogether}
            style={styles.glance}
            accessibilityLabel={`${untilLabel}: ${milestone.title}`}
            accessibilityHint="Abre o Cantinho+"
          >
            <Text style={styles.glanceTitle}>{untilLabel}</Text>
            <Text style={styles.glanceText} numberOfLines={1}>
              {milestone.title}
            </Text>
          </PressableScale>
        ) : null}

        {weekGlance.length ? (
          <View style={styles.glance}>
            <Text style={styles.glanceTitle}>Esta semana em 1 olhar</Text>
            {weekGlance.map((item) => (
              <Pressable
                key={item.occurrenceKey || item.id}
                onPress={() => {
                  if (item.id) markEventSeen(item.id).catch(() => {});
                  openEventForm({ eventId: item.id, ideaDate: item.date, ideaTitle: item.title });
                }}
                accessibilityRole="button"
                accessibilityLabel={`${formatLong(item.date)} · ${item.title}`}
              >
                <Text style={styles.glanceText} numberOfLines={1}>
                  {formatLong(item.date)} · {item.title}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {freeDays.length ? (
          <PressableScale
            onPress={openTogether}
            style={styles.glance}
            accessibilityLabel={`Estamos livres? ${freeDays.map((iso) => formatLong(iso)).join(', ')}`}
            accessibilityHint="Abre o Cantinho+"
          >
            <Text style={styles.glanceTitle}>Estamos livres?</Text>
            <Text style={styles.glanceText} numberOfLines={2}>
              {freeDays.map((iso) => formatLong(iso)).join(' · ')}
            </Text>
          </PressableScale>
        ) : null}

        {/* 2) Week — day picker */}
        <SectionTitle title="Próximos dias" />
        {pending.forecast ? <WeatherLoader /> : null}
        <WeekStrip
          selected={selected}
          onSelect={setSelected}
          marks={marks}
          weather={(extras.forecast && extras.forecast.days) || {}}
        />

        {/* 3) Today — plans first, then one day-moment */}
        <FadeIn replayKey={selected}>
          <SectionTitle title={formatLong(selected)} count={selectedItems.length || undefined} />

          {agendaEmpty ? (
            <EmptyState
              tone="agenda"
              icon={emptyIdea.icon}
              title="Ainda sem planos"
              text={`Que tal ${emptyIdea.label}? Quando um combina, o outro vê em segundos.`}
              actionLabel={`Combinar: ${emptyIdea.title}`}
              onAction={() => openEventForm({ ideaTitle: emptyIdea.title, ideaDate: selected })}
            />
          ) : selectedItems.length ? (
            <View accessibilityRole="list">
              {selectedItems.map((item, index) => (
                <ListEnter key={item.occurrenceKey} index={index}>
                  <EventCard item={item} onPress={() => { markEventSeen(item.id).catch(() => {}); openEventForm({ eventId: item.id }); }} />
                </ListEnter>
              ))}
            </View>
          ) : (
            <EmptyState
              icon={emptyIdea.icon}
              title="Dia livre"
              text={`Nada neste dia. Que tal ${emptyIdea.label}?`}
              actionLabel={`Combinar: ${emptyIdea.title}`}
              onAction={() => openEventForm({ ideaTitle: emptyIdea.title, ideaDate: selected })}
            />
          )}

          {ideaTitle && selected === todayISO() ? (
            <View style={styles.voteRow}>
              <Text style={styles.glanceTitle}>Curte a ideia?</Text>
              <View style={styles.heroActions}>
                {[
                  ['like', 'curtir'],
                  ['pass', 'passar'],
                ].map(([choice, label]) => {
                  const on = !!ideaVote && ideaVote[who] === choice;
                  return (
                    <PressableScale
                      key={choice}
                      style={[styles.voteBtn, on && styles.voteBtnOn]}
                      accessibilityLabel={`${label} a ideia ${ideaTitle}`}
                      accessibilityState={{ selected: on }}
                      onPress={() => voteIdea(choice)}
                    >
                      <Text style={[styles.voteText, on && styles.voteTextOn]}>{label}</Text>
                    </PressableScale>
                  );
                })}
              </View>
              {ideaVote && ideaVote.elias === 'like' && ideaVote.erica === 'like' ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityHint="Abre o formulário com a ideia"
                  onPress={() => openEventForm({ ideaTitle, ideaDate: selected })}
                >
                  <Text style={[styles.glanceText, styles.matchLink]}>Match! {tapVerb} aqui pra combinar.</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <TodayExtras
            extras={extras}
            selected={selected}
            isToday={selected === todayISO()}
            skyLine={skyLine}
            pending={pending}
            onUseIdea={(title) => openEventForm({ ideaTitle: title, ideaDate: selected })}
          />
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
                          <EventCard item={item} onPress={() => { markEventSeen(item.id).catch(() => {}); openEventForm({ eventId: item.id }); }} />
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
                      <EventCard item={item} onPress={() => { markEventSeen(item.id).catch(() => {}); openEventForm({ eventId: item.id }); }} />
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
  quoteWait: { marginTop: space.sm, marginRight: -8 },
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
  glance: {
    backgroundColor: colors.soft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    marginBottom: space.md,
    gap: 4,
  },
  glanceTitle: { ...type.caption, color: colors.roseDark, fontWeight: '700' },
  glanceText: { ...type.meta, color: colors.ink },
  voteRow: {
    backgroundColor: colors.blush,
    borderRadius: radius.md,
    padding: space.md,
    marginBottom: space.sm,
    gap: space.sm,
  },
  voteBtn: {
    backgroundColor: colors.card,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.roseLine,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
  },
  voteBtnOn: { backgroundColor: colors.roseDark, borderColor: colors.roseDark },
  voteText: { ...type.caption, color: colors.roseDark, fontWeight: '700' },
  voteTextOn: { color: colors.white },
  matchLink: { color: colors.roseDark, fontWeight: '700' },
});
