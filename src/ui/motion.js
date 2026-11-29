import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  cancelAnimation,
  Easing,
  FadeInDown,
  LinearTransition,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, motion, radius as radii, space } from '../theme';
import { webPressStyle } from './webChrome';

const EASE_OUT = Easing.bezier(...motion.easeOut);

/**
 * Press com scale. O `style` (tamanho, fundo, borda) fica no Pressable.
 * O Animated.View só aplica transform — sem roubar layout dos filhos.
 */
export function PressableScale({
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
      {...(Platform.OS === 'web' ? { dataSet: { focusable: 'true', ...(rest.dataSet || {}) } } : null)}
      style={(state) => [
        !center ? { alignSelf: 'stretch' } : null,
        center ? styles.pressCenter : null,
        typeof style === 'function' ? style(state) : style,
        webPressStyle(state, disabled),
        state.pressed && !disabled ? styles.sunk : null,
      ]}
      onPress={(event) => {
        if (!onPress) return;
        try {
          onPress(event);
        } catch (_error) {
          // clique não pode derrubar a tela
        }
      }}
      onPressIn={() => {
        if (disabled || reduce) return;
        scale.set(withTiming(scaleTo, { duration: motion.pressMs, easing: EASE_OUT }));
      }}
      onPressOut={() => {
        if (reduce) {
          scale.set(1);
          return;
        }
        scale.set(withTiming(1, { duration: motion.pressMs, easing: EASE_OUT }));
      }}
    >
      <Animated.View style={[animatedStyle, center ? styles.scaleCenter : styles.scaleStretch]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export function FadeIn({ children, delay = 0, style, replayKey }) {
  const reduce = useReducedMotion();
  if (reduce) {
    return <View style={style}>{children}</View>;
  }
  return (
    <Animated.View
      key={replayKey == null ? undefined : String(replayKey)}
      entering={FadeInDown.duration(motion.enterMs).delay(delay).easing(EASE_OUT)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

export function ListEnter({ children, index = 0, style }) {
  const reduce = useReducedMotion();
  if (reduce) {
    return <View style={style}>{children}</View>;
  }
  return (
    <Animated.View
      entering={FadeInDown.duration(motion.enterMs)
        .delay(Math.min(index * motion.staggerMs, motion.staggerMaxMs))
        .easing(EASE_OUT)}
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
    <Animated.View entering={FadeInDown.duration(motion.enterMs).delay(delay).easing(EASE_OUT)} style={style}>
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

const styles = StyleSheet.create({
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
});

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
    <Animated.View layout={LinearTransition.duration(motion.enterMs).easing(EASE_OUT)} style={style}>
      {children}
    </Animated.View>
  );
}

/** AN-10: hero da Home sobe mais devagar que o scroll (parallax leve). Reduced motion = parado. */
export function useParallax(factor = 0.25, max = 40) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.set(e.contentOffset.y);
  });
  const style = useAnimatedStyle(() => {
    if (reduce) return { opacity: 1, transform: [{ translateY: 0 }] };
    const v = Math.max(0, y.get());
    // some antes de encostar na seção de baixo (sem sobrepor o título)
    return { opacity: Math.max(0, 1 - v / 180), transform: [{ translateY: Math.min(v * factor, max) }] };
  });
  return { onScroll, style };
}

/** AN-08: dia escolhido dá um "carimbo" (escala curta e volta). Reduced motion = estado final. */
export function StampOnSelect({ active, children }) {
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!active || reduce) return undefined;
    scale.set(
      withSequence(
        withTiming(motion.selectPulse, { duration: 90, easing: EASE_OUT }),
        withTiming(1, { duration: 140, easing: EASE_OUT })
      )
    );
    return () => cancelAnimation(scale);
  }, [active, reduce, scale]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  if (reduce) return children;
  return <Animated.View style={anim}>{children}</Animated.View>;
}
