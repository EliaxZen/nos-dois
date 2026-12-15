import React from 'react';
import { Text, View } from 'react-native';
import { colors, space, themedStyles, type } from '../theme';
import { Chip, ChipRow } from './primitives';

/**
 * Single-select com chips da marca (cream/rose).
 * Evita o Picker nativo do @expo/ui, que no Android fica charcoal.
 */
export default function NativePicker({ label, selectedValue, onValueChange, options, hint }) {
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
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
    </View>
  );
}

const styles = themedStyles(() => ({
  wrap: { marginTop: space.lg },
  label: { ...type.label, color: colors.ink, marginBottom: space.xs },
  hint: { ...type.meta, marginBottom: space.sm },
  chips: { marginTop: space.xs },
}));
