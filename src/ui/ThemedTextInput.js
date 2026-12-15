import React, { useState } from 'react';
import { TextInput } from 'react-native';
import { colors, getScheme, radius, space, themedStyles, type } from '../theme';

/**
 * TextInput cream/rose — não herda azul/escuro do modo noturno.
 * `variant="field"`: campo padrão do app (fundo soft, borda que acende no foco).
 * `variant="code"`: código do casal, grande e centralizado. `invalid`: borda de erro.
 * Sem variant: só cores — compatível com quem já passa o próprio `style`.
 */
export default function ThemedTextInput({ style, placeholderTextColor, variant, invalid, onFocus, onBlur, ...rest }) {
  const [focused, setFocused] = useState(false);
  const boxed = variant === 'field' || variant === 'code';
  return (
    <TextInput
      placeholderTextColor={placeholderTextColor || colors.muted}
      underlineColorAndroid="transparent"
      selectionColor={colors.rose}
      cursorColor={colors.roseDark}
      keyboardAppearance={getScheme()}
      onFocus={(event) => {
        setFocused(true);
        if (onFocus) onFocus(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        if (onBlur) onBlur(event);
      }}
      style={[
        { color: colors.ink },
        boxed && styles.field,
        variant === 'code' && styles.code,
        rest.multiline && boxed && styles.area,
        boxed && focused && styles.focused,
        invalid && styles.invalid,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = themedStyles(() => ({
  field: {
    ...type.body,
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.line,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    minHeight: 50,
  },
  code: {
    ...type.code,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: 4,
    textAlign: 'center',
    minHeight: 60,
    borderRadius: radius.md,
  },
  area: { minHeight: 96, textAlignVertical: 'top' },
  focused: { backgroundColor: colors.soft, boxShadow: '3px 3px 0px #FF6B57' },
  invalid: { borderColor: colors.danger },
}));
