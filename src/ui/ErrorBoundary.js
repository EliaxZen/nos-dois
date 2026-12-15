import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors, radius, space, themedStyles, type } from '../theme';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    // a agenda continua depois do retry; em dev, não engolir o erro calado
    if (typeof __DEV__ !== 'undefined' && __DEV__) console.warn('ErrorBoundary', error, info && info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={styles.wrap}>
        <Text style={styles.title} accessibilityRole="header">
          Algo travou
        </Text>
        <Text style={styles.text}>Seus planos continuam guardados. Tente abrir a tela de novo.</Text>
        <Pressable
          style={styles.btn}
          accessibilityRole="button"
          accessibilityLabel="Tentar de novo"
          onPress={() => this.setState({ failed: false })}
        >
          <Text style={styles.btnText}>Tentar de novo</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = themedStyles(() => ({
  wrap: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  title: { ...type.titleSm, textAlign: 'center' },
  text: { ...type.bodyMuted, marginTop: space.sm, textAlign: 'center', maxWidth: 320 },
  btn: {
    marginTop: space.xl,
    backgroundColor: colors.roseSolid,
    borderRadius: radius.md,
    paddingHorizontal: space.xl,
    minHeight: 52,
    justifyContent: 'center',
  },
  btnText: { ...type.button, color: colors.white },
}));
