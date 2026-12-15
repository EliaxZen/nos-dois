import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors, hardShadow, motion, radius, shadow, space, themedStyles, type } from '../theme';
import { hapticTap, hapticWarning } from '../lib/haptics';
import { CoupleAvatars } from './primitives';
import { registerSoftDialog } from './softDialogBus';
import { PressableScale } from './motion';
import { useScheme } from '../theme/scheme';

const EASE_IN = Easing.bezier(...motion.easeIn);

let seq = 0;

export default function SoftDialogHost() {
  useScheme(); // re-pinta a tela quando o tema claro/escuro troca
  // Fila: um diálogo novo não pode sobrescrever (e deixar pendurada) a Promise do anterior.
  const [queue, setQueue] = useState([]);
  const pending = useRef(new Set());
  const closing = useRef(null);
  const payload = queue[0] || null;
  const [leaving, setLeaving] = useState(false);
  const reduce = useReducedMotion();
  // enter: 0 → 1 com mola (cartão cresce de 108% e assenta, como o alerta do iOS); out: 0 → 1 na saída
  const enter = useSharedValue(0);
  const out = useSharedValue(0);
  const key = payload ? payload.key : null;
  const isDanger = !!payload && payload.tone === 'danger';

  useEffect(() => {
    if (key == null) return;
    out.set(0);
    enter.set(0);
    enter.set(reduce ? 1 : withSpring(1, motion.spring.snappy));
    if (isDanger) hapticWarning();
  }, [key, isDanger, reduce, enter, out]);

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, enter.get() * 1.4)) * (1 - out.get()),
  }));
  const cardStyle = useAnimatedStyle(() => {
    const e = enter.get();
    const o = out.get();
    return {
      opacity: Math.min(1, Math.max(0, e * 1.6)) * (1 - o),
      transform: [{ scale: (1.08 - 0.08 * e) * (1 - 0.04 * o) }],
    };
  });

  useEffect(() => {
    const open = pending.current;
    const unregister = registerSoftDialog(
      ({ title, message, buttons, tone }) =>
        new Promise((resolve) => {
          const item = {
            key: (seq += 1),
            title,
            message,
            buttons: buttons && buttons.length ? buttons : [{ id: 'ok', label: 'Beleza', role: 'primary' }],
            tone: tone || 'default',
            resolve,
          };
          open.add(item);
          setQueue((list) => [...list, item]);
        })
    );
    return () => {
      unregister();
      open.forEach((item) => item.resolve(null));
      open.clear();
    };
  }, []);

  const close = (id) => {
    // toque duplo antes do re-render não pode fechar o próximo da fila
    if (!payload || closing.current === payload) return;
    closing.current = payload;
    pending.current.delete(payload);
    payload.resolve(id);
    const done = () => {
      setLeaving(false);
      setQueue((list) => (list[0] === payload ? list.slice(1) : list));
    };
    if (reduce) {
      done();
      return;
    }
    setLeaving(true);
    out.set(withTiming(1, { duration: motion.exitMs, easing: EASE_IN }));
    setTimeout(done, motion.exitMs);
  };

  if (!payload) return null;

  const danger = payload.tone === 'danger';
  const iconName = danger ? 'heart-dislike-outline' : 'heart';

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={() => close(null)}>
      <View style={styles.backdrop} pointerEvents={leaving ? 'none' : 'auto'}>
        <Animated.View style={[styles.scrim, scrimStyle]} pointerEvents="none" />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => close(null)}
          accessibilityRole="button"
          accessibilityLabel="Fechar"
        />
        <View style={styles.cardWrap} accessibilityViewIsModal>
          <Animated.View style={cardStyle}>
            <View style={[styles.card, shadow.raised]} accessibilityRole="alert">
              <View style={styles.top}>
                <CoupleAvatars size={40} />
                <View style={[styles.iconBadge, danger && styles.iconBadgeDanger]}>
                  <Ionicons name={iconName} size={16} color={danger ? colors.danger : colors.roseDark} />
                </View>
              </View>
              <Text style={styles.eyebrow}>Nós Dois</Text>
              <Text style={styles.title} accessibilityRole="header">
                {payload.title}
              </Text>
              {payload.message ? <Text style={styles.message}>{payload.message}</Text> : null}
              <View style={styles.actions}>
                {payload.buttons.map((btn) => {
                  const primary = btn.role === 'primary' || (!btn.role && payload.buttons.length === 1);
                  const destructive = btn.role === 'destructive';
                  const cancel = btn.role === 'cancel';
                  return (
                    <PressableScale
                      key={btn.id}
                      accessibilityRole="button"
                      accessibilityLabel={btn.label}
                      onPress={() => {
                        if (primary) hapticTap();
                        close(btn.id);
                      }}
                      style={[
                        styles.btn,
                        primary && styles.btnPrimary,
                        destructive && styles.btnDanger,
                        cancel && styles.btnGhost,
                      ]}
                    >
                      <Text
                        style={[
                          styles.btnText,
                          primary && styles.btnTextPop,
                          destructive && styles.btnTextOn,
                          cancel && styles.btnTextGhost,
                        ]}
                      >
                        {btn.label}
                      </Text>
                    </PressableScale>
                  );
                })}
              </View>
            </View>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
}

const styles = themedStyles(() => ({
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.scrim },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
  cardWrap: { width: '100%', maxWidth: 400, alignSelf: 'center' },
  card: {
    backgroundColor: colors.raised,
    borderRadius: radius.xl,
    padding: space.xl,
    borderWidth: 2,
    borderColor: colors.line,
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.lg },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeDanger: { backgroundColor: colors.alertSoft },
  eyebrow: { ...type.caption, color: colors.roseDark, marginBottom: space.xs },
  title: { ...type.titleSm, color: colors.ink },
  message: { ...type.bodyMuted, marginTop: space.sm },
  actions: { marginTop: space.xl, gap: space.sm },
  btn: {
    minHeight: 50,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    backgroundColor: colors.soft,
    borderWidth: 2,
    borderColor: colors.line,
  },
  btnPrimary: { backgroundColor: colors.rose, boxShadow: hardShadow(3) },
  btnDanger: { backgroundColor: colors.dangerSolid, boxShadow: hardShadow(3) },
  btnGhost: { backgroundColor: 'transparent', borderColor: 'transparent' },
  btnText: { ...type.button, color: colors.ink, textAlign: 'center' },
  btnTextOn: { color: colors.white },
  btnTextPop: { color: colors.onPop },
  btnTextGhost: { color: colors.muted },
}));
