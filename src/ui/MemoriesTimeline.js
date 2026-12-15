import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { formatLong } from '../lib/dates';
import { addPhoto, fetchPhoto, flushPending, pendingPhotos, photosAvailable, removePhoto } from '../lib/photos';
import { colors, personColor, personName, radius, space, themedStyles, type } from '../theme';
import { Button } from './primitives';
import { softAlert, softConfirm } from './softDialogBus';

// expo-image é nativo: sem ele (APK antigo/web) a foto simplesmente não aparece
let ExpoImage = null;
try {
  ExpoImage = require('expo-image').Image;
} catch (_error) {
  ExpoImage = null;
}

const PAGE = 8;
const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

function monthLabel(ym) {
  const [y, m] = ym.split('-');
  return `${MONTHS[Number(m) - 1] || ym} de ${y}`;
}

/** Foto de uma memória: cache local primeiro, senão baixa da nuvem (tenta de novo a cada 15s até vir). */
export function MemoryPhoto({ code, photo, onRemove, big = false }) {
  const [uri, setUri] = useState(null);
  useEffect(() => {
    let alive = true;
    let timer;
    const load = async () => {
      const got = await fetchPhoto(code, photo);
      if (!alive) return;
      if (got) setUri(got);
      else timer = setTimeout(load, 15000);
    };
    load();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [code, photo]);
  if (!ExpoImage) return null;
  return (
    <Pressable
      onLongPress={onRemove}
      accessibilityRole="image"
      accessibilityLabel={`Foto de ${personName(photo.by)}. Segure para remover.`}
      style={[styles.photo, big && styles.photoBig]}
    >
      {uri ? <ExpoImage source={{ uri }} style={styles.photoImg} contentFit="cover" transition={150} /> : null}
    </Pressable>
  );
}

/** Linha do tempo dos planos que já passaram, agrupada por mês (mais novo primeiro). */
export default function MemoriesTimeline({ events, today, code, who, bag, updateBag }) {
  const [shown, setShown] = useState(PAGE);
  const [busy, setBusy] = useState(false);
  const canPhoto = !!(code && updateBag && ExpoImage && photosAvailable());
  const photos = (bag && bag.photos) || [];
  const [queued, setQueued] = useState([]);
  const bagRef = useRef(updateBag);
  // identidade instável: guarda em ref para não reiniciar o intervalo
  useEffect(() => {
    bagRef.current = updateBag;
  });

  // fotos que não subiram (sem rede) ficam na fila do aparelho: reenvia a cada 20s
  useEffect(() => {
    if (!canPhoto) return undefined;
    let alive = true;
    const tick = async () => {
      await flushPending(code, (m) => bagRef.current(m)).catch(() => {});
      const q = await pendingPhotos(code).catch(() => []);
      if (alive) setQueued((prev) => (prev.length === 0 && q.length === 0 ? prev : q));
    };
    tick();
    const timer = setInterval(tick, 20000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [canPhoto, code]);

  const add = async (eventId) => {
    setBusy(true);
    try {
      const res = await addPhoto(code, eventId, who, updateBag);
      if (res && res.pending) softAlert('Foto guardada', 'Sem conexão agora. Ela fica aqui e sobe sozinha quando der.');
      setQueued(await pendingPhotos(code));
    } catch (_error) {
      softAlert('Não deu pra anexar', 'Tenta de novo daqui a pouco.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (photo) => {
    const ok = await softConfirm('Tirar essa foto?', 'Some para os dois.', {
      confirmLabel: 'Tirar',
      destructive: true,
    });
    if (ok === 'confirm') await removePhoto(code, photo.id, updateBag).catch(() => {});
  };
  const past = useMemo(
    () =>
      (events || [])
        .filter((e) => e && e.date && String(e.date) <= today && !e.privateDraft && !e.deleted)
        .sort((a, b) => String(b.date).localeCompare(String(a.date))),
    [events, today]
  );

  if (!past.length) return <Text style={styles.meta}>Ainda sem planos passados. Os próximos viram memória.</Text>;

  return (
    <View>
      {past.slice(0, shown).map((item, i, arr) => {
        const ym = String(item.date).slice(0, 7);
        const header = i === 0 || String(arr[i - 1].date).slice(0, 7) !== ym ? monthLabel(ym) : null;
        const by = item.createdBy;
        return (
          <View key={item.id || `${item.date}-${item.title}`}>
            {header ? <Text style={styles.month}>{header}</Text> : null}
            <View
              style={styles.row}
              accessible
              accessibilityLabel={`${formatLong(item.date)}, ${item.title}${by ? `, por ${personName(by)}` : ''}`}
            >
              <View style={[styles.dot, { backgroundColor: personColor(by) }]} />
              <View style={styles.body}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.meta}>
                  {formatLong(item.date)}
                  {by ? ` · por ${personName(by)}` : ''}
                </Text>
                {canPhoto ? (
                  <View style={styles.photos}>
                    {[
                      ...photos.filter((p) => p && p.eventId === item.id && !p.deleted),
                      ...queued.filter((p) => p.eventId === item.id),
                    ]
                      .filter((p, k, all) => all.findIndex((q) => q.id === p.id) === k)
                      .map((p) => (
                        <MemoryPhoto key={p.id} code={code} photo={p} onRemove={() => remove(p)} />
                      ))}
                    <Button
                      label="Foto"
                      icon="image-outline"
                      variant="outline"
                      loading={busy}
                      onPress={() => add(item.id)}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          </View>
        );
      })}
      {past.length > shown ? (
        <Button
          style={styles.more}
          label={`Ver mais (${past.length - shown})`}
          variant="outline"
          onPress={() => setShown((n) => n + PAGE)}
        />
      ) : null}
    </View>
  );
}

const styles = themedStyles(() => ({
  month: { ...type.label, color: colors.ink, marginTop: space.md, textTransform: 'capitalize' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, marginTop: space.sm },
  dot: { width: 12, height: 12, borderRadius: radius.md, borderWidth: 2, borderColor: colors.ink, marginTop: 4 },
  body: { flex: 1 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm, marginTop: space.sm },
  photo: {
    width: 88,
    height: 88,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.ink,
    overflow: 'hidden',
  },
  photoBig: { width: '100%', height: 200 },
  photoImg: { width: '100%', height: '100%' },
  title: { ...type.body, color: colors.ink },
  meta: { ...type.meta, marginTop: 2 },
  more: { marginTop: space.md },
}));
