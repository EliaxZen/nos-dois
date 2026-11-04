import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

function SoftBackdrop() {
  return (
    <View pointerEvents="none" style={styles.backdrop}>
      <View style={styles.blobRose} />
      <View style={styles.blobLilac} />
      <View style={styles.blobPeach} />
    </View>
  );
}

export function useLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const tiny = width < 360;
  const compact = width < 400;
  const short = height < 720;
  const wide = width >= 768;
  const bottomSafe = Math.max(insets.bottom, 8);
  return {
    width,
    height,
    tiny,
    compact,
    short,
    wide,
    insets,
    pad: tiny ? 12 : compact ? 14 : wide ? 24 : 20,
    maxWidth: wide ? 640 : 560,
    titleSize: tiny ? 24 : compact ? 28 : 32,
    gap: tiny ? 6 : compact ? 8 : 12,
    bottomSafe,
    scrollPad: bottomSafe + 36,
    fabClear: bottomSafe + 118,
  };
}

export function Screen({ children, scroll = false, style }) {
  const layout = useLayout();
  const frameW = Math.min(layout.width, layout.maxWidth);
  const frame = (
    <View
      style={[
        styles.frame,
        { width: frameW, maxWidth: frameW, paddingHorizontal: layout.pad },
        !scroll && { flex: 1 },
        style,
      ]}
    >
      {children}
    </View>
  );

  if (scroll) {
    return (
      <KeyboardAvoidingView style={styles.outer} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <SoftBackdrop />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={{ width: '100%' }}
          contentContainerStyle={[styles.scroll, { paddingBottom: layout.scrollPad, width: frameW }]}
        >
          {frame}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={styles.outer}>
      <SoftBackdrop />
      {frame}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
  },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
  },
  frame: {
    width: '100%',
    minWidth: 0,
    maxWidth: '100%',
    alignSelf: 'stretch',
    overflow: 'hidden',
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
    backgroundColor: 'rgba(212, 106, 134, 0.13)',
  },
  blobLilac: {
    position: 'absolute',
    top: 220,
    left: -110,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(154, 123, 184, 0.12)',
  },
  blobPeach: {
    position: 'absolute',
    bottom: 40,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(246, 226, 214, 0.7)',
  },
});
