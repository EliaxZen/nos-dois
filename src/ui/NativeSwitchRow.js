import React from 'react';
import { Platform, StyleSheet, Switch as RnSwitch, Text, View } from 'react-native';
import { colors, space, type } from '../theme';

let ExpoHost = null;
let ExpoSwitch = null;
try {
  // Pode falhar no Expo Go se ExpoUI nativo não estiver disponível.
  const ui = require('@expo/ui');
  ExpoHost = ui.Host;
  ExpoSwitch = ui.Switch;
} catch (_error) {
  ExpoHost = null;
  ExpoSwitch = null;
}

/**
 * Toggle: @expo/ui Switch quando o módulo nativo existe; senão RN Switch.
 */
export default function NativeSwitchRow({ label, value, onValueChange, hint }) {
  const useExpo = Platform.OS !== 'web' && ExpoHost && ExpoSwitch;
  const control = useExpo ? (
    <ExpoHost matchContents style={styles.host}>
      <ExpoSwitch value={!!value} onValueChange={onValueChange} label="" />
    </ExpoHost>
  ) : (
    <RnSwitch
      value={!!value}
      onValueChange={onValueChange}
      trackColor={{ false: colors.border, true: colors.rose }}
      thumbColor={colors.white}
    />
  );

  return (
    <View style={styles.row} accessibilityRole="switch" accessibilityState={{ checked: !!value }}>
      <View style={styles.copy}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      {control}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    minHeight: 48,
    paddingVertical: space.sm,
  },
  copy: { flex: 1, minWidth: 0 },
  label: { ...type.label },
  hint: { ...type.meta, marginTop: 2 },
  host: { minWidth: 52, minHeight: 32, justifyContent: 'flex-end' },
});
