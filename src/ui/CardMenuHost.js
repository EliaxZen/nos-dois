import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { hapticSelect, hapticSuccess } from '../lib/haptics';
import { shareIcs } from '../lib/icsShare';
import { openEventForm } from '../lib/navigate';
import { colors, motion, radius, shadow, space, themedStyles, type } from '../theme';
import { useScheme } from '../theme/scheme';
import { registerCardMenu } from './detailBus';
import { softAlert, softConfirm } from './softDialogBus';

const MENU_W = 236;
const ROW_H = 48;
const GAP = 8;

/**
 * Menu de segurar: abre junto do card (para baixo, ou para cima se faltar espaço), com mola saindo do
 * canto do card. Um contorno marca o card segurado e o resto escurece. Reduced motion = só fade.
 */
export default function CardMenuHost() {
  useScheme();
  const { deleteEvent } = useApp();
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const [payload, setPayload] = useState(null);
  const p = useSharedValue(0);

  const afterRef = useRef(null);
  const finish = useCallback(() => {
    const after = afterRef.current;
    afterRef.current = null;
    setPayload(null);
    if (typeof after === 'function') after();
  }, []);

  const dismiss = useCallback(
    (after) => {
      afterRef.current = typeof after === 'function' ? after : null;
      p.set(
        withTiming(0, { duration: reduce ? 90 : 140 }, (done) => {
          if (done) runOnJS(finish)();
        })
      );
    },
    [p, reduce, finish]
  );

  useEffect(
    () =>
      registerCardMenu((next) => {
        p.set(0);
        setPayload(next);
        p.set(reduce ? withTiming(1, { duration: 120 }) : withSpring(1, motion.spring.snappy));
      }),
    [p, reduce]
  );

  useEffect(() => {
    if (!payload) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => sub.remove();
  }, [payload, dismiss]);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: p.get() * 0.4 }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: p.get() }));

  if (!payload) return null;
  const { item, onDelete } = payload;
  const rect = payload.rect || { x: 16, y: H * 0.4, w: W - 32, h: 90 };
  const menuH = ROW_H * 4 + space.sm * 2;
  const below = rect.y + rect.h + GAP + menuH <= H - insets.bottom - 8;
  const top = below ? rect.y + rect.h + GAP : Math.max(insets.top + 8, rect.y - GAP - menuH);
  const left = Math.min(Math.max(16, rect.x + rect.w - MENU_W), W - MENU_W - 16);

  const remove = async () => {
    const choice = await softConfirm(
      'Apagar este plano?',
      'Os dois deixam de ver ele na agenda. Dá para criar de novo depois — sem drama.',
      { confirmLabel: 'Apagar plano', cancelLabel: 'Manter', destructive: true }
    );
    if (choice !== 'confirm') return;
    try {
      await deleteEvent(item.id);
      hapticSuccess();
    } catch (error) {
      softAlert('Não apagou', (error && error.message) || 'Tenta de novo em alguns segundos.');
    }
  };

  const actions = [
    { id: 'edit', icon: 'create-outline', label: 'Editar', run: () => openEventForm({ eventId: item.id }) },
    { id: 'copy', icon: 'copy-outline', label: 'Duplicar', run: () => openEventForm({ copyId: item.id }) },
    {
      id: 'share',
      icon: 'share-outline',
      label: 'Compartilhar',
      run: async () => {
        if (!(await shareIcs([{ ...item }], 'plano-nos-dois.ics'))) {
          softAlert('Não compartilhou', 'Tenta de novo em alguns segundos.');
        }
      },
    },
    {
      id: 'delete',
      icon: 'trash-outline',
      label: 'Apagar',
      danger: true,
      run: onDelete ? () => onDelete(item) : remove,
    },
  ];

  // a mola sai do canto do card mais perto do menu
  const originY = below ? 0 : menuH;
  const menuStyle = {
    position: 'absolute',
    top,
    left,
    width: MENU_W,
  };

  return (
    <View style={styles.root} pointerEvents="box-none">
      <Animated.View style={[styles.scrim, scrimStyle]}>
        <Pressable
          style={styles.fill}
          onPress={() => dismiss()}
          accessibilityRole="button"
          accessibilityLabel="Fechar menu"
        />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[styles.ring, { left: rect.x - 3, top: rect.y - 3, width: rect.w + 6, height: rect.h + 6 }, ringStyle]}
      />
      <MenuCard p={p} reduce={reduce} originY={originY} style={menuStyle} actions={actions} dismiss={dismiss} />
    </View>
  );
}

function MenuCard({ p, reduce, originY, style, actions, dismiss }) {
  const anim = useAnimatedStyle(() => {
    const t = p.get();
    return {
      opacity: Math.min(1, t * 1.6),
      transform: reduce ? [] : [{ translateY: (1 - t) * (originY ? 10 : -10) }, { scale: 0.88 + 0.12 * t }],
    };
  });
  return (
    <Animated.View
      style={[styles.menu, shadow.card, style, anim, { transformOrigin: `right ${originY ? 'bottom' : 'top'}` }]}
      accessibilityRole="menu"
    >
      {actions.map((action) => (
        <Pressable
          key={action.id}
          accessibilityRole="menuitem"
          accessibilityLabel={action.label}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          onPress={() => {
            hapticSelect();
            dismiss(action.run);
          }}
        >
          <Ionicons
            name={action.icon}
            size={20}
            color={action.danger ? colors.danger : colors.ink}
            accessibilityElementsHidden
          />
          <Text style={[styles.label, action.danger && styles.danger]}>{action.label}</Text>
        </Pressable>
      ))}
    </Animated.View>
  );
}

const styles = themedStyles(() => ({
  root: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 1100 },
  scrim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.ink },
  fill: { flex: 1 },
  ring: {
    position: 'absolute',
    borderRadius: radius.lg,
    borderWidth: 3,
    borderColor: colors.gold,
  },
  menu: {
    backgroundColor: colors.raised,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    paddingVertical: space.sm,
    overflow: 'hidden',
  },
  row: {
    minHeight: ROW_H,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
  },
  pressed: { backgroundColor: colors.pressed },
  label: { ...type.body, color: colors.ink, fontWeight: '600' },
  danger: { color: colors.danger },
}));
