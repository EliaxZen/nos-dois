import React, { useCallback, useEffect } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  Extrapolation,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { hapticRigid, hapticSelect } from '../lib/haptics';
import { colors, motion, radius, space, themedStyles, type } from '../theme';

const ACTION_W = 78;
// só uma linha aberta por vez, como no Mail
let closeOpenRow = null;

/**
 * Linha que arrasta para o lado (estilo Mail do iOS): revela "Editar" e "Apagar".
 * Passar do meio da largura e soltar = apagar direto (com o vibrar firme ao cruzar o ponto).
 * Web e "reduzir movimento": sem arraste, só o conteúdo (as ações continuam no long-press e no formulário).
 */
export default function SwipeRow({ children, onEdit, onDelete, style }) {
  const reduce = useReducedMotion();
  if (Platform.OS === 'web' || reduce || (!onEdit && !onDelete)) {
    return <View style={style}>{children}</View>;
  }
  return (
    <SwipeRowNative onEdit={onEdit} onDelete={onDelete} style={style}>
      {children}
    </SwipeRowNative>
  );
}

function SwipeRowNative({ children, onEdit, onDelete, style }) {
  const actions = [onEdit ? 'edit' : null, onDelete ? 'delete' : null].filter(Boolean);
  const openW = actions.length * ACTION_W + space.sm;
  const x = useSharedValue(0);
  const start = useSharedValue(0);
  const width = useSharedValue(360);
  const pastFull = useSharedValue(false);
  const [open, setOpenState] = React.useState(false);

  const close = useCallback(() => {
    x.set(withSpring(0, motion.spring.snappy));
    setOpenState(false);
  }, [x]);

  const markOpen = useCallback(() => {
    if (closeOpenRow && closeOpenRow !== close) closeOpenRow();
    closeOpenRow = close;
    setOpenState(true);
    hapticSelect();
  }, [close]);

  const fullSwipe = useCallback(() => {
    setOpenState(false);
    if (onDelete) onDelete();
    // volta enquanto o diálogo de confirmação aparece
    x.set(withSpring(0, motion.spring.smooth));
  }, [onDelete, x]);

  useEffect(
    () => () => {
      if (closeOpenRow === close) closeOpenRow = null;
    },
    [close]
  );

  const canFull = !!onDelete;
  const pan = Gesture.Pan()
    .activeOffsetX([-14, 14])
    .failOffsetY([-10, 10])
    .onBegin(() => {
      start.set(x.get());
    })
    .onUpdate((e) => {
      let next = start.get() + e.translationX;
      if (next > 0) next = next / 4; // borracha para a direita (não há ação lá)
      const limit = -openW;
      if (next < limit && !canFull) next = limit + (next - limit) / 4;
      x.set(next);
      const full = canFull && next < -width.get() * 0.55;
      if (full !== pastFull.get()) {
        pastFull.set(full);
        runOnJS(hapticRigid)();
      }
    })
    .onEnd((e) => {
      const v = e.velocityX;
      const cur = x.get();
      if (pastFull.get()) {
        pastFull.set(false);
        x.set(withTiming(-width.get(), { duration: motion.exitMs }));
        runOnJS(fullSwipe)();
        return;
      }
      if (cur < -openW / 2 || v < -600) {
        x.set(withSpring(-openW, { ...motion.spring.snappy, velocity: v }));
        runOnJS(markOpen)();
      } else {
        x.set(withSpring(0, { ...motion.spring.snappy, velocity: v }));
        runOnJS(close)();
      }
    });

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const trayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [-openW * 0.6, -8], [1, 0], Extrapolation.CLAMP),
  }));
  // cada botão cresce conforme aparece; no arraste longo o "Apagar" estica e cobre o "Editar"
  const editStyle = useAnimatedStyle(() => {
    const p = interpolate(x.get(), [-openW, -openW / 3], [1, 0.6], Extrapolation.CLAMP);
    return { transform: [{ scale: p }], opacity: pastFull.get() ? withTiming(0) : withTiming(1) };
  });
  const deleteStyle = useAnimatedStyle(() => {
    const p = interpolate(x.get(), [-openW, -openW / 3], [1, 0.6], Extrapolation.CLAMP);
    const grow = pastFull.get() ? Math.max(ACTION_W, -x.get() - space.sm) : ACTION_W;
    return { transform: [{ scale: p }], width: withSpring(grow, motion.spring.snappy) };
  });

  const run = (fn) => {
    close();
    if (fn) setTimeout(fn, 60);
  };

  return (
    <View
      style={[styles.wrap, style]}
      onLayout={(e) => {
        width.set(e.nativeEvent.layout.width);
      }}
    >
      <Animated.View style={[styles.tray, trayStyle]} pointerEvents={open ? 'auto' : 'none'}>
        {onEdit ? (
          <Animated.View style={editStyle}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Editar"
              onPress={() => run(onEdit)}
              style={[styles.action, styles.edit]}
            >
              <Ionicons name="create-outline" size={20} color={colors.inkOn} />
              <Text style={styles.actionText}>Editar</Text>
            </Pressable>
          </Animated.View>
        ) : null}
        {onDelete ? (
          <Animated.View style={[styles.deleteWrap, deleteStyle]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Apagar"
              onPress={() => run(onDelete)}
              style={[styles.action, styles.delete]}
            >
              <Ionicons name="trash-outline" size={20} color={colors.white} />
              <Text style={[styles.actionText, styles.deleteText]}>Apagar</Text>
            </Pressable>
          </Animated.View>
        ) : null}
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={rowStyle}>
          {children}
          {open ? (
            <Pressable
              style={styles.shield}
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Fechar ações"
            />
          ) : null}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = themedStyles(() => ({
  wrap: { position: 'relative' },
  tray: {
    position: 'absolute',
    top: 0,
    bottom: space.md,
    right: 0,
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'flex-end',
    gap: space.sm,
  },
  action: {
    flex: 1,
    width: '100%',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minWidth: ACTION_W,
  },
  deleteWrap: { alignItems: 'stretch' },
  edit: { backgroundColor: colors.ink },
  delete: { backgroundColor: colors.dangerSolid },
  actionText: { ...type.caption, color: colors.inkOn },
  deleteText: { color: colors.white },
  shield: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
}));
