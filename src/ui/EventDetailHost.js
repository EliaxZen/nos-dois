import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { formatLong } from '../lib/dates';
import { hapticRigid, hapticSelect } from '../lib/haptics';
import { openEventForm } from '../lib/navigate';
import { shareIcs } from '../lib/icsShare';
import { repeatLabel } from '../lib/options';
import { colors, motion, people, personColor, radius, shadow, space, themedStyles, type } from '../theme';
import { registerEventDetail } from './detailBus';
import { MemoryPhoto } from './MemoriesTimeline';
import { Avatar, Button } from './primitives';
import { softAlert } from './softDialogBus';
import { useScheme } from '../theme/scheme';

const CLOSE_DRAG = 120;
const CLOSE_VELOCITY = 900;

function reminders(item) {
  return [
    item.notifyTwoDaysBefore && '2 dias antes',
    item.notifyDayBefore && 'na véspera',
    item.notifyOnDay && 'no dia',
    item.notifyAtTime && `às ${item.notifyHour || item.time || 'hora marcada'}`,
  ].filter(Boolean);
}

function Row({ icon, label, children }) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${label}: ${typeof children === 'string' ? children : ''}`}
    >
      <Ionicons name={icon} size={18} color={colors.muted} accessibilityElementsHidden />
      <View style={styles.rowBody}>
        <Text style={styles.rowLabel}>{label}</Text>
        {typeof children === 'string' ? <Text style={styles.rowText}>{children}</Text> : children}
      </View>
    </View>
  );
}

/**
 * Detalhe do plano em overlay: o card dá zoom até a folha (mola), o dedo arrasta a folha para fechar
 * (acompanha 1:1, solta pela velocidade) e fechar devolve o zoom ao card. Reduced motion = só fade.
 */
export default function EventDetailHost() {
  useScheme();
  const { events, bag, coupleCode } = useApp();
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const [payload, setPayload] = useState(null);
  const p = useSharedValue(0);
  const dragY = useSharedValue(0);
  const rx = useSharedValue(0);
  const ry = useSharedValue(0);
  const rw = useSharedValue(W);
  const rh = useSharedValue(120);
  const pastRef = useSharedValue(false);
  const closing = useSharedValue(false);

  const top = insets.top + 24;
  const sheetH = H - top;

  const clear = useCallback(() => {
    setPayload(null);
    closing.set(false);
  }, [closing]);

  const close = useCallback(() => {
    if (closing.get()) return;
    closing.set(true);
    dragY.set(withSpring(0, motion.spring.smooth));
    p.set(
      withSpring(0, motion.spring.smooth, (done) => {
        if (done) runOnJS(clear)();
      })
    );
  }, [p, dragY, clear, closing]);

  useEffect(
    () =>
      registerEventDetail(({ item, rect }) => {
        const r = rect || { x: 0, y: H * 0.4, w: W, h: 100 };
        rx.set(r.x);
        ry.set(r.y);
        rw.set(r.w);
        rh.set(r.h);
        dragY.set(0);
        p.set(0);
        closing.set(false);
        setPayload({ item });
        p.set(withSpring(1, motion.spring.snappy));
      }),
    [H, W, p, dragY, rx, ry, rw, rh, closing]
  );

  useEffect(() => {
    if (!payload) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [payload, close]);

  const live = payload ? events.find((e) => e.id === payload.item.id) : null;
  const gone = !!payload && !live;
  useEffect(() => {
    if (gone) close();
  }, [gone, close]);

  const pan = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .failOffsetX([-24, 24])
    .onUpdate((e) => {
      const y = e.translationY;
      // puxar para cima encontra resistência (borracha); para baixo segue o dedo
      dragY.set(y < 0 ? y / 6 : y);
      const past = y > CLOSE_DRAG;
      if (past !== pastRef.get()) {
        pastRef.set(past);
        runOnJS(hapticSelect)();
      }
    })
    .onEnd((e) => {
      pastRef.set(false);
      if (e.translationY > CLOSE_DRAG || e.velocityY > CLOSE_VELOCITY) {
        runOnJS(hapticRigid)();
        runOnJS(close)();
      } else {
        dragY.set(withSpring(0, { ...motion.spring.snappy, velocity: e.velocityY }));
      }
    });

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, p.get())) * 0.55 * (1 - Math.min(1, Math.max(0, dragY.get()) / (H * 0.6))),
  }));

  const sheetStyle = useAnimatedStyle(() => {
    const t = p.get();
    const drag = Math.max(0, dragY.get());
    const shrink = 1 - Math.min(0.12, (drag / H) * 0.3);
    if (reduce) {
      return { left: 0, top, width: W, height: sheetH, opacity: Math.min(1, t), borderRadius: 28 };
    }
    return {
      left: interpolate(t, [0, 1], [rx.get(), 0]),
      top: interpolate(t, [0, 1], [ry.get(), top]),
      width: interpolate(t, [0, 1], [rw.get(), W]),
      height: interpolate(t, [0, 1], [rh.get(), sheetH]),
      borderRadius: interpolate(t, [0, 1], [radius.md, 28]),
      transform: [{ translateY: dragY.get() }, { scale: shrink }],
    };
  });

  // o conteúdo só aparece quando a folha já passou da metade do caminho (evita texto espremido)
  const bodyStyle = useAnimatedStyle(() => ({
    opacity: reduce ? 1 : Math.max(0, Math.min(1, (p.get() - 0.45) * 2.2)),
    transform: [{ translateY: reduce ? 0 : (1 - Math.min(1, p.get())) * 14 }],
  }));

  if (!payload) return null;
  const base = live || payload.item;
  const item = { ...base, date: payload.item.date || base.date };
  const accent = personColor(item.forWho === 'ambos' ? 'ambos' : item.forWho);
  const whoLabel = item.forWho === 'ambos' ? 'Nós dois' : people[item.forWho]?.name || 'Nós dois';
  const remind = reminders(item);
  const photos = ((bag && bag.photos) || []).filter((ph) => ph && ph.eventId === item.id && !ph.deleted);
  const repeat = repeatLabel(item);

  return (
    <View style={styles.root} pointerEvents="box-none">
      <Animated.View style={[styles.scrim, scrimStyle]} pointerEvents="auto">
        <Pressable
          style={styles.fill}
          onPress={close}
          accessibilityLabel="Fechar detalhes"
          accessibilityRole="button"
        />
      </Animated.View>
      <Animated.View style={[styles.sheet, shadow.card, sheetStyle]} accessibilityViewIsModal>
        <View style={[styles.accent, { backgroundColor: accent }]} />
        <GestureDetector gesture={pan}>
          <View style={styles.head}>
            <View style={styles.grabber} />
            <Animated.View style={bodyStyle}>
              <Text style={styles.title} accessibilityRole="header">
                {item.title}
              </Text>
              <Text style={styles.when}>
                {[item.date ? formatLong(item.date) : '', item.time].filter(Boolean).join(' · ')}
              </Text>
            </Animated.View>
          </View>
        </GestureDetector>
        <Animated.View style={[styles.bodyWrap, bodyStyle]}>
          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <Row icon="people-outline" label="Quem">
              <View style={styles.who}>
                {item.forWho === 'ambos' ? (
                  <>
                    <Avatar personId="elias" size={26} />
                    <View style={{ marginLeft: -8 }}>
                      <Avatar personId="erica" size={26} />
                    </View>
                  </>
                ) : (
                  <Avatar personId={item.forWho} size={26} />
                )}
                <Text style={styles.rowText}>{whoLabel}</Text>
              </View>
            </Row>
            {item.place ? (
              <Row icon="location-outline" label="Lugar">
                {item.place}
              </Row>
            ) : null}
            {item.notes ? (
              <Row icon="document-text-outline" label="Anotações">
                {item.notes}
              </Row>
            ) : null}
            {item.comment ? (
              <Row icon="chatbubble-outline" label="Comentário">
                {item.comment}
              </Row>
            ) : null}
            {photos.length ? (
              <View style={styles.photoList} accessible={false}>
                {photos.map((ph) => (
                  <MemoryPhoto key={ph.id} code={coupleCode} photo={ph} onRemove={() => {}} big />
                ))}
              </View>
            ) : null}
            {item.photoLink ? (
              <Row icon="image-outline" label="Foto">
                {item.photoLink}
              </Row>
            ) : null}
            {remind.length ? (
              <Row icon="notifications-outline" label="Lembretes">
                {remind.join(' · ')}
              </Row>
            ) : null}
            {repeat ? (
              <Row icon="repeat-outline" label="Repete">
                {repeat}
              </Row>
            ) : null}
          </ScrollView>
          <View style={styles.actions}>
            <Button
              label="Editar"
              icon="create-outline"
              onPress={() => {
                hapticSelect();
                close();
                openEventForm({ eventId: item.id });
              }}
            />
            <View style={styles.secondary}>
              <Button
                variant="ghost"
                label="Duplicar"
                icon="copy-outline"
                style={styles.half}
                onPress={() => {
                  hapticSelect();
                  close();
                  openEventForm({ copyId: item.id });
                }}
              />
              <Button
                variant="ghost"
                label="Compartilhar"
                icon="share-outline"
                style={styles.half}
                onPress={async () => {
                  hapticSelect();
                  if (!(await shareIcs([{ ...item }], 'plano-nos-dois.ics'))) {
                    softAlert('Não compartilhou', 'Tenta de novo em alguns segundos.');
                  }
                }}
              />
            </View>
            <Button variant="ghost" label="Fechar" onPress={close} style={styles.closeBtn} />
          </View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = themedStyles(() => ({
  root: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 1000 },
  scrim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.ink },
  fill: { flex: 1 },
  sheet: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: colors.raised,
    borderWidth: 2,
    borderColor: colors.line,
  },
  accent: { height: 8 },
  head: { paddingHorizontal: space.lg, paddingBottom: space.sm },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    marginVertical: space.sm,
    backgroundColor: colors.muted,
    opacity: 0.4,
  },
  title: { ...type.title },
  when: { ...type.label, color: colors.teal, marginTop: space.xs },
  bodyWrap: { flex: 1 },
  body: { paddingHorizontal: space.lg, paddingBottom: space.md, gap: space.md },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  rowBody: { flex: 1 },
  rowLabel: { ...type.caption, color: colors.muted },
  rowText: { ...type.body, color: colors.ink },
  who: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 2 },
  photoList: { gap: space.sm },
  secondary: { flexDirection: 'row', gap: space.sm },
  half: { flex: 1 },
  actions: { padding: space.lg, gap: space.sm },
  closeBtn: { marginTop: 0 },
}));
