import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  cancelAnimation,
  Easing,
  LinearTransition,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors, motion, radius as radii, space, themedStyles } from '../theme';
import { webPressStyle } from './webChrome';
import { hapticRigid } from '../lib/haptics';

const EASE_OUT = Easing.bezier(...motion.easeOut);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Lê a sombra dura do estilo ('3px 3px 0px #141210') para o botão afundar nela. */
function hardShadowOf(style) {
  const flat = StyleSheet.flatten(style) || {};
  const raw = flat.boxShadow;
  if (typeof raw !== 'string') return null;
  const m = /^\s*(-?\d+(?:\.\d+)?)px\s+(-?\d+(?:\.\d+)?)px\s+0(?:px)?\s+(.+?)\s*$/.exec(raw);
  if (!m) return null;
  return { x: Number(m[1]), y: Number(m[2]), color: m[3] };
}

function runSafe(onPress, event) {
  if (!onPress) return;
  try {
    onPress(event);
  } catch (_error) {
    // clique não pode derrubar a tela
  }
}

/**
 * Press estilo iOS + neo-brutalista: ao encostar, o bloco afunda até a sombra dura com mola
 * (sem quique); ao soltar, volta com mola de borracha (passa um tiquinho e assenta).
 * Sem sombra no estilo, só encolhe. Reduced motion = afunda/volta seco.
 */
function PressableScaleNative({
  children,
  onPress,
  style,
  disabled,
  scaleTo = motion.pressScale,
  center = false,
  accessibilityRole = 'button',
  onPressIn,
  onPressOut,
  onLongPress,
  ...rest
}) {
  const reduce = useReducedMotion();
  // p: 0 = parado, 1 = afundado na sombra, negativo = levantado (long-press: a sombra cresce)
  const p = useSharedValue(0);
  const hard = hardShadowOf(style);
  const sx = hard ? hard.x : 0;
  const sy = hard ? hard.y : 0;
  const shadowColor = hard ? hard.color : null;
  const squish = 1 - scaleTo;

  const animatedStyle = useAnimatedStyle(() => {
    const v = p.get();
    const out = {
      transform: [{ translateX: sx * v }, { translateY: sy * v }, { scale: 1 - squish * v }],
    };
    if (shadowColor) {
      const k = Math.max(0, 1 - v);
      out.boxShadow = `${(sx * k).toFixed(2)}px ${(sy * k).toFixed(2)}px 0px ${shadowColor}`;
    }
    return out;
  }, [sx, sy, shadowColor, squish]);

  return (
    <AnimatedPressable
      {...rest}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled: !!disabled, ...(rest.accessibilityState || {}) }}
      disabled={disabled}
      style={[!center ? styles.stretchSelf : styles.pressCenter, style, animatedStyle]}
      onPress={(event) => runSafe(onPress, event)}
      onLongPress={
        onLongPress
          ? (event) => {
              hapticRigid();
              p.set(reduce ? 0 : withSpring(-0.7, motion.spring.lift));
              runSafe(onLongPress, event);
            }
          : undefined
      }
      onPressIn={(event) => {
        if (onPressIn) onPressIn(event);
        if (disabled) return;
        p.set(reduce ? 1 : withSpring(1, motion.spring.press));
      }}
      onPressOut={(event) => {
        if (onPressOut) onPressOut(event);
        p.set(reduce ? 0 : withSpring(0, motion.spring.release));
      }}
    >
      <View style={center ? styles.scaleCenter : styles.scaleStretch}>{children}</View>
    </AnimatedPressable>
  );
}

/** Web: mantém o press por CSS (hover levanta, press afunda) — molas de UI-thread não valem a pena lá. */
function PressableScaleWeb({
  children,
  onPress,
  style,
  disabled,
  scaleTo = motion.pressScale,
  center = false,
  accessibilityRole = 'button',
  ...rest
}) {
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Pressable
      {...rest}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled: !!disabled, ...(rest.accessibilityState || {}) }}
      disabled={disabled}
      dataSet={{ focusable: 'true', ...(rest.dataSet || {}) }}
      style={(state) => [
        !center ? styles.stretchSelf : null,
        center ? styles.pressCenter : null,
        typeof style === 'function' ? style(state) : style,
        webPressStyle(state, disabled),
        state.pressed && !disabled ? styles.sunk : null,
      ]}
      onPress={(event) => runSafe(onPress, event)}
      onPressIn={() => {
        if (disabled || reduce) return;
        scale.set(withTiming(scaleTo, { duration: motion.pressMs, easing: EASE_OUT }));
      }}
      onPressOut={() => {
        if (reduce) {
          scale.set(1);
          return;
        }
        scale.set(withSpring(1, motion.spring.release));
      }}
    >
      <Animated.View style={[animatedStyle, center ? styles.scaleCenter : styles.scaleStretch]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export const PressableScale = Platform.OS === 'web' ? PressableScaleWeb : PressableScaleNative;

/**
 * Entrada estilo iOS: aparece subindo uns pixels e crescendo de 98% → 100% com mola suave.
 * Worklet próprio (em vez de FadeInDown) para a distância ficar curta, como no sistema.
 */
function riseIn(delay = 0, distance = motion.enterDistance) {
  const cfg = motion.spring.smooth;
  const fadeMs = motion.enterMs;
  return () => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateY: distance }, { scale: 0.98 }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, { duration: fadeMs })),
        transform: [
          { translateY: withDelay(delay, withSpring(0, cfg)) },
          { scale: withDelay(delay, withSpring(1, cfg)) },
        ],
      },
    };
  };
}

/** Saída curta e sem drama: some encolhendo de leve (como uma linha apagada no iOS). */
function sinkOut() {
  const ms = motion.exitMs;
  return () => {
    'worklet';
    return {
      initialValues: { opacity: 1, transform: [{ scale: 1 }] },
      animations: {
        opacity: withTiming(0, { duration: ms }),
        transform: [{ scale: withTiming(0.96, { duration: ms }) }],
      },
    };
  };
}

/**
 * Número/texto curto que rola ao trocar (como o contentTransition(.numericText) do iOS):
 * o novo sobe de baixo, o velho sai por cima. Subindo o valor rola para cima; descendo, para baixo.
 */
export function RollingText({ value, style, ...rest }) {
  const reduce = useReducedMotion();
  // estado derivado (padrão do React): guarda o valor anterior e a direção do rolo
  const [roll, setRoll] = React.useState({ value, dir: 1 });
  if (roll.value !== value) {
    const a = Number(roll.value);
    const b = Number(value);
    setRoll({ value, dir: Number.isFinite(a) && Number.isFinite(b) && b < a ? -1 : 1 });
  }
  if (reduce) {
    return (
      <Animated.Text style={style} {...rest}>
        {value}
      </Animated.Text>
    );
  }
  const d = roll.dir * 10;
  const cfg = motion.spring.snappy;
  const ms = motion.exitMs;
  const entering = () => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateY: d }] },
      animations: { opacity: withTiming(1, { duration: ms }), transform: [{ translateY: withSpring(0, cfg) }] },
    };
  };
  const exiting = () => {
    'worklet';
    return {
      initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
      animations: {
        opacity: withTiming(0, { duration: ms }),
        transform: [{ translateY: withTiming(-d, { duration: ms }) }],
      },
    };
  };
  return (
    <Animated.Text key={String(value)} entering={entering} exiting={exiting} style={style} {...rest}>
      {value}
    </Animated.Text>
  );
}

/** Reacomodar vizinhos quando um item entra/sai: mola suave, sem quique. */
export const settleLayout = LinearTransition.springify()
  .duration(motion.spring.smooth.duration)
  .dampingRatio(motion.spring.smooth.dampingRatio);

export function FadeIn({ children, delay = 0, style, replayKey }) {
  const reduce = useReducedMotion();
  if (reduce) {
    return <View style={style}>{children}</View>;
  }
  return (
    <Animated.View key={replayKey == null ? undefined : String(replayKey)} entering={riseIn(delay)} style={style}>
      {children}
    </Animated.View>
  );
}

/** Item de lista: entra em cascata, sai encolhendo e os vizinhos deslizam para o lugar. */
export function ListEnter({ children, index = 0, style }) {
  const reduce = useReducedMotion();
  if (reduce) {
    return <View style={style}>{children}</View>;
  }
  return (
    <Animated.View
      entering={riseIn(Math.min(index * motion.staggerMs, motion.staggerMaxMs))}
      exiting={sinkOut()}
      layout={settleLayout}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

export function Shimmer({ height = 64, width = '100%', radius = radii.md, style }) {
  const reduce = useReducedMotion();
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    if (reduce) {
      opacity.set(0.55);
      return undefined;
    }
    opacity.set(
      withRepeat(
        withSequence(
          withTiming(0.85, { duration: 700, easing: EASE_OUT }),
          withTiming(0.4, { duration: 700, easing: EASE_OUT })
        ),
        -1,
        false
      )
    );
    return () => cancelAnimation(opacity);
  }, [opacity, reduce]);

  const anim = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      style={[
        {
          height,
          width,
          borderRadius: radius,
          backgroundColor: colors.mist,
        },
        anim,
        style,
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

export function ExtrasSkeleton() {
  return (
    <View style={{ gap: space.sm, marginBottom: space.md }}>
      <Shimmer height={20} width="72%" radius={radii.sm} />
      <Shimmer height={72} radius={radii.lg} style={{ backgroundColor: colors.blush }} />
    </View>
  );
}

export function FloatBreath({ children, style, distance = 5, duration = 2400 }) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);

  useEffect(() => {
    if (reduce) {
      y.set(0);
      return undefined;
    }
    y.set(
      withRepeat(
        withSequence(
          withTiming(-distance, { duration: duration / 2, easing: EASE_OUT }),
          withTiming(0, { duration: duration / 2, easing: EASE_OUT })
        ),
        -1,
        false
      )
    );
    return () => cancelAnimation(y);
  }, [distance, duration, reduce, y]);

  const anim = useAnimatedStyle(() => ({
    transform: [{ translateY: y.get() }],
  }));

  if (reduce) return <View style={style}>{children}</View>;
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

export function PulseDot({ color = colors.teal, size = 8 }) {
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);

  useEffect(() => {
    if (reduce) {
      scale.set(1);
      return undefined;
    }
    scale.set(
      withRepeat(
        withSequence(
          withTiming(1.35, { duration: 700, easing: EASE_OUT }),
          withTiming(1, { duration: 700, easing: EASE_OUT })
        ),
        -1,
        false
      )
    );
    return () => cancelAnimation(scale);
  }, [reduce, scale]);

  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        anim,
      ]}
    />
  );
}

function BouncyHeart({ delay, size, color }) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  const opacity = useSharedValue(0.75);

  useEffect(() => {
    if (reduce) {
      y.set(0);
      opacity.set(1);
      return undefined;
    }
    const start = setTimeout(() => {
      y.set(
        withRepeat(
          withSequence(
            withTiming(-6, { duration: 420, easing: EASE_OUT }),
            withTiming(0, { duration: 420, easing: EASE_OUT })
          ),
          -1,
          false
        )
      );
      opacity.set(
        withRepeat(
          withSequence(
            withTiming(1, { duration: 420, easing: EASE_OUT }),
            withTiming(0.7, { duration: 420, easing: EASE_OUT })
          ),
          -1,
          false
        )
      );
    }, delay);
    return () => {
      clearTimeout(start);
      cancelAnimation(y);
      cancelAnimation(opacity);
    };
  }, [delay, opacity, reduce, y]);

  const anim = useAnimatedStyle(() => ({
    transform: [{ translateY: y.get() }],
    opacity: opacity.get(),
  }));

  return (
    <Animated.View style={anim}>
      <Ionicons name="heart" size={size} color={color} />
    </Animated.View>
  );
}

export function HeartLoader({ size = 14, color = colors.rose, mono = false }) {
  const palette = mono && color ? [color, color, color] : [colors.lilac, colors.rose, colors.gold];
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando"
      accessibilityState={{ busy: true }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Math.max(4, Math.round(size * 0.35)),
      }}
    >
      {palette.map((tone, index) => (
        <BouncyHeart key={`${tone}-${index}`} delay={index * 120} size={size} color={tone} />
      ))}
    </View>
  );
}

export function SettleIn({ children, delay = 0, style }) {
  const reduce = useReducedMotion();
  if (reduce) {
    return <View style={style}>{children}</View>;
  }
  return (
    <Animated.View entering={riseIn(delay)} style={style}>
      {children}
    </Animated.View>
  );
}

export function ScreenExit({ children, active }) {
  const reduce = useReducedMotion();
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (reduce) {
      opacity.set(active ? 0.92 : 1);
      scale.set(1);
      return;
    }
    if (active) {
      opacity.set(withTiming(0.55, { duration: motion.pressMs * 2, easing: EASE_OUT }));
      scale.set(withTiming(0.98, { duration: motion.pressMs * 2, easing: EASE_OUT }));
    } else {
      opacity.set(1);
      scale.set(1);
    }
  }, [active, opacity, reduce, scale]);

  const anim = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
    flex: 1,
  }));

  return <Animated.View style={anim}>{children}</Animated.View>;
}

const styles = themedStyles(() => ({
  confettiLayer: { position: 'absolute', top: 0, left: 0, right: 0, height: 0, alignItems: 'center', zIndex: 10 },
  confetti: { position: 'absolute', top: 0, borderWidth: 1.5, borderColor: colors.line },
  // neo-brutalista: ao tocar, o bloco desce até a sombra dura (que some)
  sunk: { transform: [{ translateX: 3 }, { translateY: 3 }], boxShadow: 'none' },
  pressCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scaleCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scaleStretch: {
    alignSelf: 'stretch',
  },
  stretchSelf: { alignSelf: 'stretch' },
}));

const CONFETTI_COLORS = [colors.rose, colors.lilac, colors.gold, colors.teal];
const playedCelebrations = new Set();

function ConfettiPiece({ i, total }) {
  const p = useSharedValue(0);
  const spread = (i / Math.max(1, total - 1) - 0.5) * 2;
  const star = i % 3 === 0;
  useEffect(() => {
    p.set(withDelay(i * 18, withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) })));
    return () => cancelAnimation(p);
  }, [i, p]);
  const anim = useAnimatedStyle(() => {
    const t = p.get();
    return {
      opacity: t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25,
      transform: [
        { translateX: spread * 120 * t },
        { translateY: -30 * Math.sin(Math.PI * t) + 150 * t * t },
        { rotate: `${(spread > 0 ? 1 : -1) * 280 * t}deg` },
      ],
    };
  });
  const size = star ? 12 : 9;
  return (
    <Animated.View
      style={[
        styles.confetti,
        {
          width: size,
          height: size,
          backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          borderRadius: star ? 2 : 0,
          transform: star ? [{ rotate: '45deg' }] : undefined,
        },
        anim,
      ]}
    />
  );
}

/**
 * AN-02: confete de formas retas (quadrados/losangos com borda tinta) uma vez por `replayKey`.
 * Reduced motion = nada (o texto do marco já comunica). Não bloqueia toque.
 */
export function Celebrate({ when, replayKey, pieces = 16 }) {
  const reduce = useReducedMotion();
  const [play, setPlay] = React.useState(false);
  useEffect(() => {
    if (!when || reduce || !replayKey || playedCelebrations.has(replayKey)) return undefined;
    playedCelebrations.add(replayKey);
    const start = setTimeout(() => setPlay(true), 0);
    const stop = setTimeout(() => setPlay(false), 1500);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, [when, reduce, replayKey]);
  if (!play) return null;
  return (
    <View style={styles.confettiLayer} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      {Array.from({ length: pieces }, (_, i) => (
        <ConfettiPiece key={i} i={i} total={pieces} />
      ))}
    </View>
  );
}

/** AN-07: o bloco cresce/encolhe suave quando o conteúdo troca (semana ⇄ mês). Reduced motion = troca seca. */
export function MorphView({ children, style }) {
  const reduce = useReducedMotion();
  if (reduce) return <View style={style}>{children}</View>;
  return (
    <Animated.View layout={settleLayout} style={style}>
      {children}
    </Animated.View>
  );
}

/**
 * AN-10: hero da Home sobe mais devagar que o scroll (parallax leve) e, ao puxar para baixo
 * além do topo (borracha do iOS), estica a partir da borda de cima. Reduced motion = parado.
 */
export function useParallax(factor = 0.25, max = 40) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.set(e.contentOffset.y);
  });
  const style = useAnimatedStyle(() => {
    if (reduce) return { opacity: 1, transform: [{ translateY: 0 }] };
    const raw = y.get();
    if (raw < 0) {
      // overscroll: cresce preso no topo, como a capa de um álbum no Music
      const pull = Math.min(-raw, 160);
      return {
        opacity: 1,
        transformOrigin: 'top',
        transform: [{ translateY: 0 }, { scale: 1 + pull / 600 }],
      };
    }
    const v = raw;
    // some antes de encostar na seção de baixo (sem sobrepor o título) e recua um tiquinho
    return {
      opacity: Math.max(0, 1 - v / 180),
      transformOrigin: 'top',
      transform: [{ translateY: Math.min(v * factor, max) }, { scale: 1 - Math.min(v, 180) / 3600 }],
    };
  });
  return { onScroll, style };
}

/** AN-08: dia escolhido dá um "carimbo" (escala curta e volta). Reduced motion = estado final. */
export function StampOnSelect({ active, children }) {
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const mounted = React.useRef(false);
  useEffect(() => {
    // só carimba quando vira o escolhido (não ao abrir a tela)
    if (!mounted.current) {
      mounted.current = true;
      return undefined;
    }
    if (!active || reduce) return undefined;
    scale.set(
      withSequence(
        withTiming(motion.selectPulse, { duration: 110, easing: EASE_OUT }),
        withSpring(1, motion.spring.bouncy)
      )
    );
    return () => cancelAnimation(scale);
  }, [active, reduce, scale]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  if (reduce) return children;
  return <Animated.View style={anim}>{children}</Animated.View>;
}
