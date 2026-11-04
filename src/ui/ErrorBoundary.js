import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font } from '../theme';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    // a agenda continua depois do retry
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={styles.wrap}>
        <Text style={styles.title}>Algo travou</Text>
        <Text style={styles.text}>A agenda não some. É só tentar de novo.</Text>
        <Pressable style={styles.btn} onPress={() => this.setState({ failed: false })}>
          <Text style={styles.btnText}>Tentar de novo</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: { fontSize: 24, fontWeight: '700', color: colors.ink, fontFamily: font },
  text: { marginTop: 8, color: colors.muted, textAlign: 'center', fontFamily: font, lineHeight: 22 },
  btn: {
    marginTop: 18,
    backgroundColor: colors.rose,
    borderRadius: 14,
    paddingHorizontal: 18,
    minHeight: 48,
    justifyContent: 'center',
  },
  btnText: { color: colors.white, fontWeight: '700', fontFamily: font },
});
