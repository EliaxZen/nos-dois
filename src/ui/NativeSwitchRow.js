import React from 'react';
import { Platform, Switch, Text, View } from 'react-native';
import { colors, space, themedStyles, type } from '../theme';

/**
 * Toggle sempre da marca (rose/cream).
 * Não usa @expo/ui Switch — no Android ele herda Material azul + modo noturno.
 */
export default function NativeSwitchRow({ label, value, onValueChange, hint }) {
  const on = !!value;
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <Switch
        value={on}
        onValueChange={onValueChange}
        accessibilityLabel={label}
        accessibilityHint={hint || undefined}
        trackColor={{ false: colors.roseLine, true: colors.rose }}
        thumbColor={on ? colors.white : Platform.OS === 'android' ? colors.soft : colors.card}
        ios_backgroundColor={colors.roseLine}
        // react-native-web ignora thumbColor quando ligado e pinta o polegar de teal Material
        {...(Platform.OS === 'web' ? { activeThumbColor: colors.white } : null)}
      />
    </View>
  );
}

const styles = themedStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    minHeight: 48,
    paddingVertical: space.sm,
  },
  copy: { flex: 1, minWidth: 0 },
  label: { ...type.label, color: colors.ink },
  hint: { ...type.meta, marginTop: 2, color: colors.muted },
}));
