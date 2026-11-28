import React from 'react';
import { TextInput } from 'react-native';
import { colors } from '../theme';

/** TextInput cream/rose — não herda azul/escuro do modo noturno. */
export default function ThemedTextInput({ style, placeholderTextColor, ...rest }) {
  return (
    <TextInput
      placeholderTextColor={placeholderTextColor || colors.muted}
      underlineColorAndroid="transparent"
      selectionColor={colors.rose}
      cursorColor={colors.rose}
      style={[{ color: colors.ink }, style]}
      {...rest}
    />
  );
}
