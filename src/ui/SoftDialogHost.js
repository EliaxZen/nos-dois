import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow, space, type } from '../theme';
import { CoupleAvatars } from './primitives';
import { registerSoftDialog } from './softDialogBus';
import { FadeIn, PressableScale } from './motion';

let seq = 0;

export default function SoftDialogHost() {
  // Fila: um diálogo novo não pode sobrescrever (e deixar pendurada) a Promise do anterior.
  const [queue, setQueue] = useState([]);
  const pending = useRef(new Set());
  const closing = useRef(null);
  const payload = queue[0] || null;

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
    setQueue((list) => (list[0] === payload ? list.slice(1) : list));
    payload.resolve(id);
  };

  if (!payload) return null;

  const danger = payload.tone === 'danger';
  const iconName = danger ? 'heart-dislike-outline' : 'heart';

  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={() => close(null)}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => close(null)}
          accessibilityRole="button"
          accessibilityLabel="Fechar"
        />
        <View style={styles.cardWrap} accessibilityViewIsModal>
          <FadeIn replayKey={payload.key}>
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
                      onPress={() => close(btn.id)}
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
          </FadeIn>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.scrim,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
  cardWrap: { width: '100%', maxWidth: 400, alignSelf: 'center' },
  card: {
    backgroundColor: colors.card,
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
  eyebrow: { ...type.caption, color: colors.roseDark, textTransform: 'uppercase', marginBottom: space.xs },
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
  btnPrimary: { backgroundColor: colors.rose, boxShadow: '3px 3px 0px #141210' },
  btnDanger: { backgroundColor: colors.danger, boxShadow: '3px 3px 0px #141210' },
  btnGhost: { backgroundColor: 'transparent', borderColor: 'transparent' },
  btnText: { ...type.button, color: colors.ink, textAlign: 'center' },
  btnTextOn: { color: colors.white },
  btnTextGhost: { color: colors.muted },
});
