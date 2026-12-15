import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { hapticSelect } from '../../lib/haptics';
import { codeFingerprint, isStrongCode } from '../../lib/ids';
import { openInfo, openPlans, openSettings, openTogether } from '../../lib/navigate';
import { colors, greeting, personName, radius, shadow, space, themedStyles, type } from '../../theme';
import { QuoteLoader } from '../CuteLoaders';
import { FadeIn } from '../motion';
import { CoupleAvatars, StatusPill } from '../primitives';

function HeroIconButton({ icon, bg, label, hint, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      hitSlop={8}
      style={[styles.iconBtn, { backgroundColor: bg }]}
      onPress={() => {
        hapticSelect();
        onPress();
      }}
    >
      <Ionicons
        name={icon}
        size={20}
        color={colors.ink}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    </Pressable>
  );
}

export default function HomeHero({ who, compact, season, quotePending, softLine, coupleCode, presenceLabel }) {
  return (
    <FadeIn>
      <LinearGradient
        colors={season.hero || [colors.gold, colors.peach]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, compact && styles.heroCompact]}
      >
        <View style={styles.heroTop}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={styles.brand}
              numberOfLines={1}
              accessibilityRole="header"
              {...(Platform.OS === 'web' ? { dataSet: { translate: 'no' } } : null)}
            >
              Nós Dois
            </Text>
            <Text style={styles.greet} numberOfLines={1}>
              {greeting()}, {personName(who)}
            </Text>
            {quotePending ? (
              <View style={styles.quoteWait}>
                <QuoteLoader />
              </View>
            ) : softLine ? (
              <Text style={styles.quote} numberOfLines={2}>
                {softLine}
              </Text>
            ) : null}
          </View>
          <CoupleAvatars size={compact ? 40 : 46} />
        </View>
        <View style={[styles.heroRow, compact && styles.heroRowStack]}>
          <StatusPill
            code={isStrongCode(coupleCode) ? `…${codeFingerprint(coupleCode)}` : coupleCode}
            presenceLabel={presenceLabel}
          />
          <View style={[styles.heroActions, compact && styles.heroActionsStart]} accessibilityRole="toolbar">
            <HeroIconButton
              icon="information-circle-outline"
              bg={colors.okSoft}
              label="Informações"
              hint="Abre o guia do Nós Dois"
              onPress={openInfo}
            />
            <HeroIconButton
              icon="albums-outline"
              bg={colors.peach}
              label="Nossos planos"
              hint="Tudo o que vocês já combinaram"
              onPress={openPlans}
            />
            <HeroIconButton
              icon="sparkles-outline"
              bg={colors.blush}
              label="Cantinho mais"
              hint="Listas, datas e cápsulas"
              onPress={openTogether}
            />
            <HeroIconButton
              icon="settings-outline"
              bg={colors.lilacSoft}
              label="Ajustes"
              hint="Abre código, lugar e lembretes"
              onPress={openSettings}
            />
          </View>
        </View>
      </LinearGradient>
    </FadeIn>
  );
}

const styles = themedStyles(() => ({
  hero: {
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.line,
    ...shadow.raised,
    paddingVertical: space.xl,
    paddingHorizontal: space.xl,
    marginTop: space.sm,
    marginRight: 6,
  },
  heroCompact: { paddingVertical: space.lg, paddingHorizontal: space.lg, borderRadius: radius.lg },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    overflow: 'visible',
    paddingRight: 2,
    paddingBottom: space.xs,
  },
  brand: { ...type.display },
  greet: { ...type.label, color: colors.ink, marginTop: space.xs, fontWeight: '800' },
  quote: { ...type.meta, marginTop: space.sm, color: colors.ink, flexShrink: 1 },
  quoteWait: { marginTop: space.sm, marginRight: -space.sm },
  heroRow: {
    marginTop: space.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
    flexWrap: 'wrap',
  },
  heroRowStack: { flexDirection: 'column', alignItems: 'flex-start' },
  heroActions: { flexDirection: 'row', gap: space.sm, justifyContent: 'flex-end' },
  heroActionsStart: { justifyContent: 'flex-start' },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.line,
    ...shadow.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
