import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { hapticSelect } from '../../lib/haptics';
import { milestoneToday, SEASON_KEYS, seasonAccent, seasonChipLabel, seasonForDate } from '../../lib/seasonTheme';
import { colors, radius, shadow, space, themedStyles, type } from '../../theme';
import { PressableScale } from '../motion';

/** Seletor do tema da estação: cada opção mostra a cor que vai pintar o app (prévia), não só o nome. */
export default function SeasonPicker({ bag, updateBag }) {
  const chosen = (bag && bag.seasonTheme) || 'auto';
  const milestones = bag && bag.milestones;
  const today = new Date();
  const special = milestoneToday(milestones, today);
  const autoKey = special ? 'anniversary' : seasonForDate(today);

  const pick = (key) => {
    if (key === chosen) return;
    hapticSelect();
    updateBag((prev) => ({ ...prev, seasonTheme: key, seasonUpdatedAt: Date.now() }));
  };

  return (
    <View style={styles.grid}>
      {SEASON_KEYS.map((key) => {
        const tones = seasonAccent(key === 'auto' ? autoKey : key, today, milestones);
        const active = chosen === key;
        const label = seasonChipLabel(key);
        const sub = key === 'auto' ? `agora: ${seasonChipLabel(autoKey)}` : null;
        return (
          <View key={key} style={styles.cell}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={key === 'auto' ? `Automático, agora ${seasonChipLabel(autoKey)}` : label}
              accessibilityState={{ selected: active }}
              onPress={() => pick(key)}
              style={[styles.tile, active && styles.tileOn]}
            >
              <LinearGradient colors={tones.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.swatch}>
                {active ? (
                  <View style={styles.check}>
                    <Ionicons name="checkmark" size={14} color={colors.inkOn} accessibilityElementsHidden />
                  </View>
                ) : null}
                {key === 'auto' ? (
                  <Ionicons name="sync-outline" size={16} color={colors.ink} style={styles.autoIcon} />
                ) : null}
              </LinearGradient>
              <Text style={[styles.label, active && styles.labelOn]} numberOfLines={1}>
                {label}
              </Text>
              {sub ? (
                <Text style={styles.sub} numberOfLines={1}>
                  {sub}
                </Text>
              ) : null}
            </PressableScale>
          </View>
        );
      })}
    </View>
  );
}

const styles = themedStyles(() => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs, marginTop: space.sm },
  cell: { width: '33.333%', padding: space.xs },
  tile: {
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.card,
    padding: space.xs,
    paddingBottom: space.sm,
    minHeight: 92,
  },
  tileOn: { ...shadow.card, borderWidth: 3 },
  swatch: {
    height: 44,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    padding: 4,
  },
  check: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoIcon: { position: 'absolute', left: 6, bottom: 4 },
  label: { ...type.chip, marginTop: space.xs, textAlign: 'center' },
  labelOn: { fontWeight: '800' },
  sub: { ...type.caption, fontWeight: '600', letterSpacing: 0, textAlign: 'center' },
}));
