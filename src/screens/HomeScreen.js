import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, RefreshControl, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { hapticSuccess, hapticTap } from '../lib/haptics';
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
import { onThisDay } from '../lib/memories';
import { NEWS, newsMessage, takeUnseenNews } from '../lib/changelog';
import { softAlert, softConfirm, softDialog } from '../ui/softDialogBus';
import SwipeRow from '../ui/SwipeRow';
import { openEventForm, viewEvent } from '../lib/navigate';
import { colors, greetingAside, themedStyles } from '../theme';
import { WeatherLoader } from '../ui/CuteLoaders';
import { Screen, useLayout } from '../ui/layout';
import { FadeIn, ListEnter, PressableScale, useParallax } from '../ui/motion';
import { EmptyState, EventCard, Fab, SectionTitle } from '../ui/primitives';
import GlanceGroup from '../ui/home/GlanceGroup';
import HomeHero from '../ui/home/HomeHero';
import IdeaVote from '../ui/home/IdeaVote';
import LaterSection from '../ui/home/LaterSection';
import WeekendSection from '../ui/home/WeekendSection';
import TodayExtras from '../ui/TodayExtras';
import DayPicker from '../ui/DayPicker';
import { useScheme } from '../theme/scheme';
import { useSeason } from '../ui/useSeason';

const LATER_CAP = 3;

export default function HomeScreen() {
  useScheme(); // re-pinta a tela quando o tema claro/escuro troca
  const {
    who,
    events,
    coupleCode,
    presenceLabel,
    city,
    prefs,
    resyncNow,
    bag,
    updateBag,
    markEventSeen,
    deleteEvent,
    upsertEvent,
  } = useApp();
  const [undo, setUndo] = useState(null);
  useEffect(() => {
    if (!undo) return undefined;
    const timer = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(timer);
  }, [undo]);

  const editItem = useCallback(
    (item) => {
      markEventSeen(item.id).catch(() => {});
      openEventForm({ eventId: item.id });
    },
    [markEventSeen]
  );

  // toque no card: detalhe em zoom (editar fica no segurar e no botão do detalhe)
  const viewItem = useCallback(
    (item, rect) => {
      markEventSeen(item.id).catch(() => {});
      viewEvent(item, rect);
    },
    [markEventSeen]
  );

  // arrastar ou long-press → apagar: mesma confirmação do formulário
  const removeItem = useCallback(
    async (item) => {
      const choice = await softConfirm(
        'Apagar este plano?',
        'Os dois deixam de ver ele na agenda. Dá para criar de novo depois — sem drama.',
        { confirmLabel: 'Apagar plano', cancelLabel: 'Manter', destructive: true }
      );
      if (choice !== 'confirm') return;
      try {
        await deleteEvent(item.id);
        hapticSuccess();
        setUndo(item);
      } catch (error) {
        softAlert('Não apagou', (error && error.message) || 'Tenta de novo em alguns segundos.');
      }
    },
    [deleteEvent]
  );

  // AG-15: o id apagado fica como lápide, então o plano volta com id novo
  const undoRemove = useCallback(async () => {
    const item = undo;
    setUndo(null);
    if (!item) return;
    const rest = { ...item };
    ['id', 'fieldAt', 'fieldStamp'].forEach((key) => delete rest[key]);
    try {
      await upsertEvent(rest);
      hapticSuccess();
    } catch (error) {
      softAlert('Não voltou', (error && error.message) || 'Tenta de novo em alguns segundos.');
    }
  }, [undo, upsertEvent]);

  // long-press: o card levanta e abre um menu rápido
  const itemMenu = useCallback(
    async (item) => {
      const choice = await softDialog({
        title: item.title || 'Plano',
        message: [item.time, item.place].filter(Boolean).join(' · ') || undefined,
        buttons: [
          { id: 'edit', label: 'Editar', role: 'primary' },
          { id: 'delete', label: 'Apagar', role: 'destructive' },
          { id: 'cancel', label: 'Fechar', role: 'cancel' },
        ],
      });
      if (choice === 'edit') editItem(item);
      if (choice === 'delete') removeItem(item);
    },
    [editItem, removeItem]
  );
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
      hapticTap();
    }
    clearExtrasCache();
    setSelected(todayISO());
    try {
      await Promise.all([resyncNow().catch(() => {}), reloadExtras()]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, reloadExtras, resyncNow]);

  const sky = extras && extras.forecast && extras.forecast.days ? extras.forecast.days[selected] : null;
  const holiday = extras && extras.holidays ? extras.holidays[selected] : null;
  const tip = planTip(sky, selected);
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
    : (extras.quote && extras.quote.text && `“${extras.quote.text.replace(/^[\s"“”']+|[\s"“”':;,]+$/g, '')}”`) ||
      (extras.todayBr && extras.todayBr.line) ||
      aside ||
      null;
  const season = useSeason();
  const milestone = nextMilestone(bag && bag.milestones, todayISO());
  const until = milestone ? daysUntil(milestone.date, todayISO()) : null;
  const untilLabel =
    until === 0 ? 'É hoje' : until === 1 ? 'Falta 1 dia' : until > 0 ? `Faltam ${until} dias` : 'Data nossa';
  // items já expande repetições (semanal, fins de semana) — events cru marcava dia ocupado como livre.
  const freeDays = useMemo(() => freeTogetherDays(items, todayISO(), 7).slice(0, 3), [items]);
  const parallax = useParallax();

  // DI-01: novidades uma vez depois da atualização
  useEffect(() => {
    if (!who || !coupleCode) return undefined;
    const timer = setTimeout(() => {
      takeUnseenNews()
        .then((fresh) => {
          if (fresh) softDialog({ title: NEWS.title, message: newsMessage() });
        })
        .catch(() => {});
    }, 1200);
    return () => clearTimeout(timer);
  }, [who, coupleCode]);
  const memories = useMemo(() => onThisDay(events, bag && bag.milestones, todayISO()), [events, bag]);
  const weekGlance = items.filter((item) => item && item.date >= todayISO()).slice(0, 3);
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
  // Hoje sem planos: o empty state usa a ideia do dia (mesma da votação), não uma segunda ideia
  const todayIdea = selected === todayISO() && ideaTitle;
  const ideaInEmpty = !!todayIdea && !selectedItems.length;
  const shownIdea = ideaInEmpty
    ? { icon: 'bulb-outline', label: todayIdea.toLowerCase(), title: todayIdea }
    : emptyIdea;
  const voteRow =
    ideaTitle && selected === todayISO() ? (
      <IdeaVote who={who} ideaTitle={ideaTitle} ideaVote={ideaVote} selected={selected} onVote={voteIdea} />
    ) : null;

  return (
    <Screen>
      <Animated.ScrollView
        onScroll={parallax.onScroll}
        scrollEventThrottle={16}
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
        <Animated.View style={parallax.style}>
          <HomeHero
            who={who}
            compact={compact}
            season={season}
            quotePending={pending.quote}
            softLine={softLine}
            coupleCode={coupleCode}
            presenceLabel={presenceLabel}
          />
        </Animated.View>

        {/* 2) Week — day picker */}
        <SectionTitle title="Próximos dias" />
        {pending.forecast ? <WeatherLoader /> : null}
        <DayPicker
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
              icon={shownIdea.icon}
              title="Ainda sem planos"
              text={`Que tal ${shownIdea.label}? Quando um combina, o outro vê em segundos.`}
              actionLabel={`Combinar: ${shownIdea.title}`}
              onAction={() => openEventForm({ ideaTitle: shownIdea.title, ideaDate: selected })}
            />
          ) : selectedItems.length ? (
            <View accessibilityRole="list">
              {selectedItems.map((item, index) => (
                <ListEnter key={item.occurrenceKey} index={index}>
                  <SwipeRow onEdit={() => editItem(item)} onDelete={() => removeItem(item)}>
                    <EventCard
                      item={item}
                      onPress={(rect) => viewItem(item, rect)}
                      onLongPress={() => itemMenu(item)}
                    />
                  </SwipeRow>
                </ListEnter>
              ))}
            </View>
          ) : (
            <EmptyState
              icon={shownIdea.icon}
              title="Dia livre"
              text={`Nada neste dia. Que tal ${shownIdea.label}?`}
              actionLabel={`Combinar: ${shownIdea.title}`}
              onAction={() => openEventForm({ ideaTitle: shownIdea.title, ideaDate: selected })}
            />
          )}

          {ideaInEmpty ? voteRow : null}

          <TodayExtras
            hideIdea={ideaInEmpty}
            extras={extras}
            selected={selected}
            isToday={selected === todayISO()}
            skyLine={skyLine}
            pending={pending}
            onUseIdea={(title) => openEventForm({ ideaTitle: title, ideaDate: selected })}
          />
          {!ideaInEmpty ? voteRow : null}
        </FadeIn>

        {/* 4) Num olhar — contagem, semana e dias livres numa lista só */}
        <GlanceGroup
          milestone={milestone}
          untilLabel={untilLabel}
          weekGlance={weekGlance}
          freeDays={freeDays}
          markEventSeen={markEventSeen}
          memories={memories}
        />

        {/* 5) Below fold — weekend only when there is agenda */}
        {!agendaEmpty ? (
          <WeekendSection
            weekend={weekend}
            weekendItems={weekendItems}
            forecastDays={extras.forecast && extras.forecast.days}
            selected={selected}
            onSelect={setSelected}
            markEventSeen={markEventSeen}
          />
        ) : null}

        {/* 6) Por vir — capped, same card language */}
        {!agendaEmpty && laterShown.length ? (
          <LaterSection later={later} laterShown={laterShown} laterHidden={laterHidden} markEventSeen={markEventSeen} />
        ) : null}
      </Animated.ScrollView>

      {undo ? (
        <View style={[styles.undoBar, { bottom: bottomSafe + 74 }]} accessibilityLiveRegion="polite">
          <Text style={styles.undoText} numberOfLines={1}>
            Plano apagado
          </Text>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Desfazer exclusão"
            onPress={undoRemove}
            hitSlop={12}
          >
            <Text style={styles.undoAction}>Desfazer</Text>
          </PressableScale>
        </View>
      ) : null}

      {/* Sem FAB quando o empty já traz o CTA — evita 3 “Combinar” na mesma tela */}
      {!agendaEmpty ? (
        <View
          style={[styles.fabWrap, { right: webPhone ? 20 : tiny ? 10 : 14, bottom: bottomSafe + 10 }]}
          pointerEvents="box-none"
        >
          <Fab
            compact={webPhone ? false : compact}
            onPress={() => {
              if (Platform.OS !== 'web') {
                hapticTap();
              }
              openEventForm();
            }}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = themedStyles(() => ({
  fabWrap: { position: 'absolute', zIndex: 20 },
  undoBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 30,
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.ink,
  },
  undoText: { color: colors.inkOn, fontSize: 14, flex: 1 },
  undoAction: { color: colors.gold, fontSize: 14, fontWeight: '700', paddingVertical: 8, paddingLeft: 16 },
}));
