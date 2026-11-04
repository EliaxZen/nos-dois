import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

const native = Platform.OS !== 'web';

export function PressableScale({ children, onPress, style, disabled, scaleTo = 0.97, center = false }) {
  const scale = useRef(new Animated.Value(1)).current;

  const to = (value) => {
    try {
      Animated.spring(scale, {
        toValue: value,
        useNativeDriver: native,
        speed: 22,
        bounciness: 10,
      }).start();
    } catch (error) {
      // sem animação nativa o botão ainda clica
    }
  };

  return (
    <Pressable
      onPress={() => {
        if (!onPress) return;
        try {
          onPress();
        } catch (error) {
          // clique não pode derrubar a tela
        }
      }}
      onPressIn={() => {
        if (!disabled) to(scaleTo);
      }}
      onPressOut={() => to(1)}
      disabled={disabled}
      style={style}
    >
      <Animated.View
        style={{
          transform: [{ scale }],
          ...(center ? { alignItems: 'center', justifyContent: 'center' } : { alignSelf: 'stretch' }),
        }}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

export function FadeIn({ children, delay = 0, style, replayKey }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    let finished = false;
    try {
      opacity.setValue(0);
      y.setValue(10);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 420, delay, useNativeDriver: native }),
        Animated.timing(y, { toValue: 0, duration: 420, delay, useNativeDriver: native }),
      ]).start(() => {
        finished = true;
      });
    } catch (error) {
      opacity.setValue(1);
      y.setValue(0);
      finished = true;
    }
    const timer = setTimeout(() => {
      if (!finished) {
        opacity.setValue(1);
        y.setValue(0);
      }
    }, 800 + delay);
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [delay, opacity, replayKey, y]);

  return <Animated.View style={[style, { opacity, transform: [{ translateY: y }] }]}>{children}</Animated.View>;
}

export function PulseDot({ color, size = 8 }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let loop;
    try {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 0.35, duration: 1100, useNativeDriver: native }),
          Animated.timing(pulse, { toValue: 1, duration: 1100, useNativeDriver: native }),
        ])
      );
      loop.start();
    } catch (error) {
      pulse.setValue(1);
    }
    return () => {
      if (loop) loop.stop();
    };
  }, [pulse]);

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity: pulse,
      }}
    />
  );
}

function BouncyHeart({ delay, size, color }) {
  const y = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0.7)).current;

  useEffect(() => {
    let loop;
    try {
      loop = Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(y, {
              toValue: -7,
              duration: 420,
              easing: Easing.out(Easing.quad),
              useNativeDriver: native,
            }),
            Animated.timing(opacity, { toValue: 1, duration: 420, useNativeDriver: native }),
          ]),
          Animated.parallel([
            Animated.timing(y, {
              toValue: 0,
              duration: 420,
              easing: Easing.in(Easing.quad),
              useNativeDriver: native,
            }),
            Animated.timing(opacity, { toValue: 0.7, duration: 420, useNativeDriver: native }),
          ]),
        ])
      );
      loop.start();
    } catch (error) {
      y.setValue(0);
      opacity.setValue(1);
    }
    return () => {
      if (loop) loop.stop();
    };
  }, [delay, opacity, y]);

  return (
    <Animated.View style={{ transform: [{ translateY: y }], opacity }}>
      <Ionicons name="heart" size={size} color={color} />
    </Animated.View>
  );
}

export function HeartLoader({ size = 14, color, mono = false }) {
  const palette = mono && color ? [color, color, color] : [colors.lilac, colors.rose, colors.gold];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Math.max(4, Math.round(size * 0.35)) }}>
      {palette.map((tone, index) => (
        <BouncyHeart key={`${tone}-${index}`} delay={index * 120} size={size} color={tone} />
      ))}
    </View>
  );
}

export function Shimmer({ height = 16, width = '100%', radius = 14, style }) {
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    let loop;
    try {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0.9, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
          Animated.timing(opacity, { toValue: 0.35, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        ])
      );
      loop.start();
    } catch (error) {
      opacity.setValue(0.5);
    }
    return () => {
      if (loop) loop.stop();
    };
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          height,
          width,
          borderRadius: radius,
          backgroundColor: colors.blush,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function ExtrasSkeleton() {
  return (
    <View style={{ gap: 8, marginBottom: 12 }}>
      <Shimmer height={54} radius={18} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Shimmer height={26} width={118} radius={999} />
        <Shimmer height={26} width={96} radius={999} style={{ backgroundColor: colors.lilacSoft }} />
        <Shimmer height={26} width={84} radius={999} style={{ backgroundColor: colors.peach }} />
      </View>
      <Shimmer height={92} radius={22} style={{ backgroundColor: colors.lilacSoft }} />
    </View>
  );
}

export function FloatBreath({ children, style, distance = 5, duration = 2400 }) {
  const y = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let loop;
    try {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(y, {
            toValue: -distance,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: native,
          }),
          Animated.timing(y, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: native,
          }),
        ])
      );
      loop.start();
    } catch (error) {
      y.setValue(0);
    }
    return () => {
      if (loop) loop.stop();
    };
  }, [distance, duration, y]);

  return <Animated.View style={[style, { transform: [{ translateY: y }] }]}>{children}</Animated.View>;
}
