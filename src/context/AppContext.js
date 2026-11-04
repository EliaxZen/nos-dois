import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestAppPermissions } from '../lib/location';
import { requestNotificationPermission, syncNotifications } from '../lib/notifications';
import { createCoupleCode, normalizeCoupleCode } from '../lib/ids';
import { DEFAULT_PREFS, mergePrefs } from '../lib/options';
import { asArray, parseJson } from '../lib/safe';
import { cloudReady, copyCouple, ensureCouple, removeEvent, resyncCouple, saveEvent, subscribeCloudStatus, subscribeEvents } from '../lib/sync';

const PROFILE_KEY = 'nosdois:profile';
const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [who, setWho] = useState(null);
  const [coupleCode, setCoupleCode] = useState('');
  const [events, setEvents] = useState([]);
  const [saving, setSaving] = useState(false);
  const [synced, setSynced] = useState(cloudReady());
  const [city, setCity] = useState('São Paulo');
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const lastNotifySig = useRef('');

  const profilePayload = (nextWho, nextCode, nextCity, nextPrefs) => ({
    who: nextWho,
    coupleCode: nextCode,
    city: nextCity,
    prefs: nextPrefs,
  });

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(PROFILE_KEY)
      .then((raw) => {
        const parsed = parseJson(raw, {});
        if (!alive) return;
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
  }, [ready]);

  useEffect(() => {
    if (!coupleCode) return undefined;
    lastNotifySig.current = '';
    const unsub = subscribeEvents(coupleCode, (next) => {
      const list = Array.isArray(next) ? next : [];
      setEvents(list);
      const sig = list
        .map((item) =>
          item
            ? [item.id, item.updatedAt || 0, item.date, item.time, item.notifyOnDay, item.notifyDayBefore, item.notifyTwoDaysBefore, item.notifyAtTime, item.notifyHour, item.title].join(':')
            : ''
        )
        .sort()
        .join('|');
      if (sig === lastNotifySig.current) return;
      lastNotifySig.current = sig;
      syncNotifications(list).catch(() => {});
    });
    requestNotificationPermission().catch(() => {});
    const unsubStatus = subscribeCloudStatus(setSynced);
    return () => {
      if (unsub) unsub();
      if (unsubStatus) unsubStatus();
    };
  }, [coupleCode]);

  const persistProfile = async (nextWho, nextCode) => {
    setWho(nextWho);
    setCoupleCode(nextCode);
    try {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profilePayload(nextWho, nextCode, city, prefs)));
    } catch (error) {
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
      events: coupleCode ? events : [],
      saving,
      synced,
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
        const code = normalizeCoupleCode(rawCode);
        if (code.replace('-', '').length !== 6) {
          throw new Error('Código incompleto. São 6 caracteres, tipo ABC-DEF.');
        }
        await persistProfile(who, code);
        return code;
      },
      joinCouple: async (typedCode) => {
        const code = normalizeCoupleCode(typedCode);
        if (code.replace('-', '').length !== 6) {
          throw new Error('Código incompleto. São 6 caracteres, tipo ABC-DEF.');
        }
        await ensureCouple(code, who);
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
          throw new Error(
            'Não deu para guardar o plano. Confere a internet — o que já estava na agenda continua aí.'
          );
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
        } catch (error) {
          throw new Error('Não deu para apagar. Tenta de novo em alguns segundos.');
        }
      },
      leaveCouple: async () => {
        await persistProfile(who, '');
        setEvents([]);
      },
      resyncNow: async () => {
        if (!coupleCode) throw new Error('Sem código do casal.');
        const state = await resyncCouple(coupleCode);
        setEvents(asArray(state && state.events));
        return state;
      },
      resetCoupleCode: async () => {
        if (!coupleCode) throw new Error('Sem código do casal.');
        const nextCode = createCoupleCode();
        const state = await copyCouple(coupleCode, nextCode);
        setEvents(asArray(state && state.events));
        await persistProfile(who, nextCode);
        return nextCode;
      },
    }),
    [ready, who, coupleCode, events, saving, synced, city, prefs]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp fora do provider');
  return ctx;
}
