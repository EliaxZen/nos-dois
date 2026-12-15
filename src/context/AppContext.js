import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestAppPermissions } from '../lib/location';
import {
  firePartnerPing,
  fireRemindersNow,
  listenPlanActions,
  requestNotificationPermission,
  syncNotifications,
} from '../lib/notifications';
import { syncGeofences } from '../lib/geofence';
import { createCoupleCode, isStrongCode, normalizeCoupleCode } from '../lib/ids';
import { DEFAULT_PREFS, mergePrefs } from '../lib/options';
import { setHapticsEnabled } from '../lib/haptics';
import { presenceLine, shouldAnnouncePing } from '../lib/presence';
import { asArray, parseJson } from '../lib/safe';
import { personName } from '../theme/people';
import { emptyBag } from '../lib/coupleBag';
import { registerPushToken, sendPartnerPush } from '../lib/push';
import {
  carryCouple,
  cloudStatus,
  ensureCouple,
  isMoved,
  patchBag,
  removeEvent,
  resyncCouple,
  rotateCouple,
  saveEvent,
  savePushToken,
  sendPing,
  subscribeCloudStatus,
  subscribeEvents,
  touchPresence,
} from '../lib/sync';
import { pushWidgetSnapshot } from '../lib/widgetSnapshot';
const PROFILE_KEY = 'nosdois:profile';
const SEEN_PINGS_KEY = 'nosdois:seenPings';
const AppContext = createContext(null);

function validCode(raw) {
  const code = normalizeCoupleCode(raw);
  // só o código forte entra; casal já pareado no curto segue funcionando (não passa por aqui)
  if (!isStrongCode(code)) {
    throw new Error('Esse código não vale. Cola o link de convite inteiro.');
  }
  return code;
}

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [who, setWho] = useState(null);
  const [coupleCode, setCoupleCode] = useState('');
  const [events, setEvents] = useState([]);
  const [saving, setSaving] = useState(false);
  const [syncStatus, setSyncStatus] = useState(cloudStatus());
  const [city, setCity] = useState('São Paulo');
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);

  useEffect(() => {
    setHapticsEnabled(prefs.haptics);
  }, [prefs.haptics]);
  // LE-02: botões "Adiar" / "Feito" dos avisos
  useEffect(() => listenPlanActions(), []);
  const [presence, setPresence] = useState({});
  const [bag, setBag] = useState(emptyBag());
  const lastNotifySig = useRef('');
  const seenPingsRef = useRef(new Set());
  const eventsRef = useRef(events);
  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  // LE-14: regiões do lembrete por lugar seguem os planos (e somem ao desligar). Plano privado do outro fica fora.
  const geoOn = !!prefs.geoReminders;
  const [geoTick, setGeoTick] = useState(0); // sobe ao voltar pro app: reescolhe as regiões do dia
  useEffect(() => {
    if (!ready) return;
    syncGeofences(
      events.filter((item) => item && (!item.privateDraft || item.createdBy === who)),
      geoOn && !!coupleCode
    ).catch(() => {});
  }, [ready, events, who, coupleCode, geoOn, geoTick]);

  const profilePayload = (nextWho, nextCode, nextCity, nextPrefs) => ({
    who: nextWho,
    coupleCode: nextCode,
    city: nextCity,
    prefs: nextPrefs,
  });

  useEffect(() => {
    let alive = true;
    // pings vistos carregam ANTES do coupleCode: senão o 1º sync reavisava o último toque a cada abertura
    Promise.all([AsyncStorage.getItem(PROFILE_KEY), AsyncStorage.getItem(SEEN_PINGS_KEY).catch(() => null)])
      .then(([raw, seenRaw]) => {
        const parsed = parseJson(raw, {});
        if (!alive) return;
        const seen = parseJson(seenRaw, []);
        if (Array.isArray(seen)) seenPingsRef.current = new Set([...seen.filter(Boolean), ...seenPingsRef.current]);
        if (parsed && typeof parsed === 'object') {
          if (parsed.who) setWho(parsed.who);
          if (parsed.coupleCode) setCoupleCode(parsed.coupleCode);
          if (parsed.city) setCity(parsed.city);
          setPrefs(mergePrefs(parsed.prefs));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profilePayload(who, coupleCode, city, prefs))).catch(() => {});
  }, [ready, who, coupleCode, city, prefs]);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    const source = prefs.placeSource;
    requestAppPermissions()
      .then((result) => {
        if (!alive || !result || !result.location) return;
        if (source === 'manual' || source === 'cep') return;
        const place = result.location;
        if (place.name) setCity(place.name);
        setPrefs((prev) =>
          mergePrefs({
            ...prev,
            lat: place.lat,
            lon: place.lon,
            uf: place.uf || prev.uf,
            placeSource: 'gps',
          })
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // roda só na primeira vez que o app fica pronto (pede permissões uma vez)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    // leaveCouple já zera presença; setState síncrono aqui só causava render em cascata
    if (!coupleCode) return undefined;
    lastNotifySig.current = '';
    const unsub = subscribeEvents(coupleCode, (next, state) => {
      const list = Array.isArray(next) ? next : [];
      setEvents(list);
      if (state && state.presence) setPresence(state.presence);
      if (state && state.bag) setBag({ ...emptyBag(), ...state.bag });
      const ping = state && state.ping;
      if (shouldAnnouncePing(ping, who, seenPingsRef.current)) {
        seenPingsRef.current.add(ping.id);
        const trimmed = [...seenPingsRef.current].slice(-40);
        seenPingsRef.current = new Set(trimmed);
        AsyncStorage.setItem(SEEN_PINGS_KEY, JSON.stringify(trimmed)).catch(() => {});
        firePartnerPing(personName(ping.from)).catch(() => {});
      }
      const sig = list
        .map((item) =>
          item
            ? [
                item.id,
                item.updatedAt || 0,
                item.date,
                item.time,
                item.notifyOnDay,
                item.notifyDayBefore,
                item.notifyTwoDaysBefore,
                item.notifyAtTime,
                item.notifyHour,
                item.leaveMin,
                item.title,
              ].join(':')
            : ''
        )
        .sort()
        .join('|');
      if (sig === lastNotifySig.current) return;
      lastNotifySig.current = sig;
      syncNotifications(list).catch(() => {});
    });
    requestNotificationPermission().catch(() => {});
    const unsubStatus = subscribeCloudStatus(setSyncStatus);
    return () => {
      if (unsub) unsub();
      if (unsubStatus) unsubStatus();
    };
  }, [coupleCode, who]);

  useEffect(() => {
    if (!coupleCode) return;
    pushWidgetSnapshot(
      events.filter((item) => !item || !item.privateDraft || item.createdBy === who),
      bag
    ).catch(() => {});
  }, [coupleCode, who, events, bag]);

  useEffect(() => {
    if (!coupleCode || !who) return undefined;
    let alive = true;
    const beat = () => {
      if (!alive || AppState.currentState !== 'active') return;
      touchPresence(coupleCode, who)
        .then((state) => {
          if (alive && state && state.presence) setPresence(state.presence);
        })
        .catch(() => {});
    };
    const refillReminders = () => {
      if (!alive || AppState.currentState !== 'active') return;
      // Reagenda a janela dos próximos lembretes (iOS ~64 pending).
      syncNotifications(eventsRef.current).catch(() => {});
      setGeoTick((n) => n + 1);
    };
    beat();
    refillReminders();
    registerPushToken()
      .then((token) => {
        if (!alive || !token) return null;
        return savePushToken(coupleCode, who, token);
      })
      .catch(() => {});
    const timer = setInterval(beat, 25000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        beat();
        refillReminders();
      }
    });
    return () => {
      alive = false;
      clearInterval(timer);
      if (sub) sub.remove();
    };
  }, [coupleCode, who]);

  const persistProfile = async (nextWho, nextCode) => {
    setWho(nextWho);
    setCoupleCode(nextCode);
    try {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profilePayload(nextWho, nextCode, city, prefs)));
    } catch {
      // perfil fica na memória mesmo se o storage falhar
    }
  };

  const patchPrefs = (partial) => {
    setPrefs((prev) => mergePrefs({ ...prev, ...partial }));
  };

  const value = useMemo(
    () => ({
      ready,
      who,
      coupleCode,
      events: coupleCode ? events.filter((item) => !item || !item.privateDraft || item.createdBy === who) : [],
      saving,
      // 'online' | 'sending' | 'offline' | 'error' | 'moved'
      syncStatus,
      synced: syncStatus === 'online' || syncStatus === 'sending',
      presence,
      presenceLabel: presenceLine(who, presence),
      bag,
      updateBag: async (mutator) => {
        if (!coupleCode) throw new Error('Sem espaço do casal.');
        const state = await patchBag(coupleCode, mutator);
        if (state && state.bag) setBag({ ...emptyBag(), ...state.bag });
        return state;
      },
      markEventSeen: async (eventId) => {
        if (!coupleCode || !who || !eventId) return;
        await patchBag(coupleCode, (prev) => {
          const reads = { ...(prev.eventReads || {}) };
          const row = { ...(reads[eventId] || {}) };
          row[who] = Date.now();
          reads[eventId] = row;
          return { ...prev, eventReads: reads };
        }).then((state) => {
          if (state && state.bag) setBag({ ...emptyBag(), ...state.bag });
        });
      },
      city,
      setCity,
      prefs,
      patchPrefs,
      chooseWho: async (personId) => persistProfile(personId, coupleCode),
      prepareCouple: async () => {
        const code = createCoupleCode();
        await ensureCouple(code, who);
        return code;
      },
      createCouple: async () => {
        const code = createCoupleCode();
        await ensureCouple(code, who);
        await persistProfile(who, code);
        return code;
      },
      commitCouple: async (rawCode) => {
        const code = validCode(rawCode);
        await persistProfile(who, code);
        return code;
      },
      joinCouple: async (typedCode) => {
        const code = validCode(typedCode);
        await ensureCouple(code, who);
        await persistProfile(who, code);
        return code;
      },
      /**
       * Link de convite. Sem par: entra. Já pareado: só troca se o código atual foi aposentado
       * (link estranho não sequestra o cantinho) — aí leva junto o que só existe aqui.
       */
      acceptInvite: async (typedCode) => {
        const code = validCode(typedCode);
        if (!coupleCode) {
          await ensureCouple(code, who);
          await persistProfile(who, code);
          return code;
        }
        if (code === coupleCode) return code;
        await resyncCouple(coupleCode).catch(() => {});
        if (!isMoved(coupleCode)) return 'busy';
        await carryCouple(coupleCode, code);
        await persistProfile(who, code);
        return code;
      },
      /** Código antigo aposentado pelo outro celular: entra no novo levando o que só existe aqui. */
      switchCouple: async (typedCode) => {
        const code = validCode(typedCode);
        if (coupleCode && coupleCode !== code) await carryCouple(coupleCode, code);
        else await ensureCouple(code, who);
        await persistProfile(who, code);
        return code;
      },
      upsertEvent: async (event) => {
        if (!coupleCode) {
          throw new Error('Este celular ainda não entrou no espaço do casal. Volta e cola o código.');
        }
        setSaving(true);
        try {
          await saveEvent(coupleCode, {
            ...event,
            createdBy: event.createdBy || who,
            updatedAt: Date.now(),
            createdAt: event.createdAt || Date.now(),
          });
        } catch (error) {
          const msg = (error && error.message) || '';
          if (/Sem código/i.test(msg)) {
            throw new Error('Este celular ainda não entrou no espaço do casal. Volta e cola o código.');
          }
          throw new Error('Não deu para guardar o plano. Confere a internet — o que já estava na agenda continua aí.');
        } finally {
          setSaving(false);
        }
      },
      deleteEvent: async (eventId) => {
        if (!coupleCode) {
          throw new Error('Sem espaço do casal neste celular.');
        }
        try {
          await removeEvent(coupleCode, eventId);
        } catch {
          throw new Error('Não deu para apagar. Tenta de novo em alguns segundos.');
        }
      },
      leaveCouple: async () => {
        await persistProfile(who, '');
        setEvents([]);
        setBag(emptyBag());
        setPresence({});
        // avisos agendados do espaço antigo não podem continuar tocando
        syncNotifications([]).catch(() => {});
      },
      resyncNow: async () => {
        if (!coupleCode) throw new Error('Sem código do casal.');
        const state = await resyncCouple(coupleCode);
        setEvents(asArray(state && state.events));
        if (state && state.presence) setPresence(state.presence);
        if (state && state.bag) setBag({ ...emptyBag(), ...state.bag });
        return state;
      },
      resetCoupleCode: async () => {
        if (!coupleCode) throw new Error('Sem código do casal.');
        const { code: nextCode, state, retired } = await rotateCouple(coupleCode);
        setEvents(asArray(state && state.events));
        await persistProfile(who, nextCode);
        return { code: nextCode, retired };
      },
      /** Remarca + toca avisos neste celular (não chega no outro aparelho). */
      testRemindersNow: async () => {
        if (!coupleCode) throw new Error('Sem código do casal.');
        await resyncCouple(coupleCode).catch(() => {});
        return fireRemindersNow(events);
      },
      /** Ping na nuvem + push remoto se o outro tiver token; senão avisa ao sincronizar. */
      nudgePartner: async () => {
        if (!coupleCode || !who) throw new Error('Sem espaço do casal.');
        const result = await sendPing(coupleCode, who);
        const pushed = result && result.otherToken ? await sendPartnerPush(result.otherToken, who) : false;
        return { ...(result || {}), pushed: !!pushed };
      },
    }),
    // persistProfile só usa setters estáveis; as deps abaixo cobrem o que ele lê
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, who, coupleCode, events, saving, syncStatus, presence, bag, city, prefs]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

/** Para componentes que também renderizam fora do provider (ex.: Avatar): null em vez de lançar. */
export function useOptionalApp() {
  return useContext(AppContext);
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp fora do provider');
  return ctx;
}
