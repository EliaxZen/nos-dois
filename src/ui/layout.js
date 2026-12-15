import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { HeaderHeightContext } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, space, themedStyles } from '../theme';
import { useSeason } from './useSeason';

/** 0 em telas sem header — useHeaderHeight() explode fora do stack com header. */
function useSafeHeaderHeight() {
  const height = React.useContext(HeaderHeightContext);
  return typeof height === 'number' ? height : 0;
}

/** Manchas do fundo na cor da estação do casal (e do tema claro/escuro). */
function SoftBackdrop() {
  const season = useSeason();
  const [a, b, c] = season.blobs;
  return (
    <View pointerEvents="none" style={styles.backdrop}>
      <View style={[styles.blobRose, { backgroundColor: a }]} />
      <View style={[styles.blobLilac, { backgroundColor: b }]} />
      <View style={[styles.blobPeach, { backgroundColor: c }]} />
    </View>
  );
}

export function useLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === 'web';
  const tiny = width < 360;
  const compact = width < 400;
  const short = height < 720;
  const wide = width >= 768;
  /** Desktop web: coluna de telefone centrada — não estica em dashboard. */
  const webPhone = isWeb && width >= 720;
  const bottomSafe = Math.max(insets.bottom, isWeb ? 16 : 8);
  return {
    width,
    height,
    tiny,
    compact: webPhone ? false : compact,
    short,
    wide,
    isWeb,
    webPhone,
    insets,
    pad: webPhone ? 20 : tiny ? 12 : compact ? 14 : wide ? 24 : 20,
    maxWidth: webPhone ? 430 : wide ? 560 : 560,
    titleSize: tiny ? 26 : compact && !webPhone ? 28 : 32,
    gap: tiny ? 6 : compact && !webPhone ? 8 : 12,
    bottomSafe,
    scrollPad: bottomSafe + 56,
    fabClear: bottomSafe + 118,
  };
}

function useKeyboardPad() {
  const [pad, setPad] = useState(0);
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = (event) => {
      const h = event && event.endCoordinates ? event.endCoordinates.height : 0;
      // Folga extra pra o campo ficar acima da barra de sugestões do teclado
      setPad(Math.max(0, h * 0.08) + space.xl);
    };
    const onHide = () => setPad(0);
    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);
  return pad;
}

export function Screen({ children, scroll = false, style }) {
  const layout = useLayout();
  const frameW = Math.min(layout.width, layout.maxWidth);
  const shell = layout.webPhone;
  const headerHeight = useSafeHeaderHeight();
  const keyboardPad = useKeyboardPad();

  const frame = (
    <View
      style={[
        styles.frame,
        // largura do container (não da janela): no sheet do web o corpo é mais estreito que a tela
        { maxWidth: frameW, paddingHorizontal: layout.pad },
        shell && styles.phoneShell,
        !scroll && { flex: 1 },
        style,
      ]}
      accessibilityRole={layout.isWeb ? 'main' : undefined}
    >
      {children}
    </View>
  );

  const topPad = layout.isWeb ? 0 : layout.insets.top;
  /** Expo edge-to-edge no Android: sem behavior o teclado cobre os inputs. */
  const avoidProps = layout.isWeb
    ? {}
    : {
        behavior: 'padding',
        keyboardVerticalOffset: headerHeight || (Platform.OS === 'ios' ? topPad : 0),
      };

  if (scroll) {
    return (
      <KeyboardAvoidingView style={[styles.outer, shell && styles.outerWeb, { paddingTop: topPad }]} {...avoidProps}>
        <SoftBackdrop />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          showsVerticalScrollIndicator={layout.isWeb}
          contentInsetAdjustmentBehavior="automatic"
          style={{ width: '100%' }}
          contentContainerStyle={[
            styles.scroll,
            {
              paddingBottom: layout.scrollPad + keyboardPad,
              width: '100%',
              paddingVertical: shell ? space.lg : 0,
            },
          ]}
        >
          {frame}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.outer, shell && styles.outerWeb, { paddingTop: topPad, flex: 1 }]}
      {...avoidProps}
    >
      <SoftBackdrop />
      {frame}
    </KeyboardAvoidingView>
  );
}

const styles = themedStyles(() => ({
  outer: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
  },
  outerWeb: {
    ...(Platform.OS === 'web'
      ? {
          minHeight: '100vh',
          justifyContent: 'flex-start',
          paddingVertical: space.lg,
        }
      : null),
  },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
  },
  frame: {
    width: '100%',
    minWidth: 0,
    maxWidth: '100%',
    alignSelf: 'center',
    overflow: 'hidden',
  },
  phoneShell: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    ...(shadow.card || {}),
    overflow: 'hidden',
    paddingTop: space.sm,
    paddingBottom: space.sm,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  blobRose: {
    position: 'absolute',
    top: -90,
    right: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255, 107, 87, 0.16)',
  },
  blobLilac: {
    position: 'absolute',
    top: 220,
    left: -110,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(91, 124, 255, 0.12)',
  },
  blobPeach: {
    position: 'absolute',
    bottom: 40,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255, 200, 61, 0.28)',
  },
}));
