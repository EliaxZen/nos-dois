import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { colors, space, type } from '../theme';
import { Chip, ChipRow } from './primitives';

let ExpoHost = null;
let ExpoPicker = null;
try {
  const ui = require('@expo/ui');
  ExpoHost = ui.Host;
  ExpoPicker = ui.Picker;
} catch (_error) {
  ExpoHost = null;
  ExpoPicker = null;
}

/**
 * Single-select: @expo/ui Picker quando disponível; senão chips da marca.
 */
export default function NativePicker({ label, selectedValue, onValueChange, options, hint }) {
  const useExpo = Platform.OS !== 'web' && ExpoHost && ExpoPicker;

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {useExpo ? (
        <ExpoHost matchContents style={styles.host}>
          <ExpoPicker selectedValue={selectedValue} onValueChange={onValueChange}>
            {options.map((item) => (
              <ExpoPicker.Item key={String(item.value)} label={item.label} value={item.value} />
            ))}
          </ExpoPicker>
        </ExpoHost>
      ) : (
        <ChipRow style={styles.chips}>
          {options.map((item) => (
            <Chip
              key={String(item.value)}
              label={item.label}
              active={selectedValue === item.value}
              onPress={() => onValueChange(item.value)}
              color={colors.teal}
            />
          ))}
        </ChipRow>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: space.sm },
  label: { ...type.caption, color: colors.muted, marginBottom: space.xs },
  hint: { ...type.meta, marginBottom: space.sm },
  host: { minHeight: 44, alignSelf: 'stretch' },
  chips: { marginTop: space.xs },
});
