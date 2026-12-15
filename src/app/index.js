import React, { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { colors, space, themedStyles, type } from '../theme';
import { HeartLoader } from '../ui/motion';
import { CoupleAvatars } from '../ui/primitives';
import { useScheme } from '../theme/scheme';

function BootScreen() {
  return (
    <View style={styles.wrap}>
      <View pointerEvents="none" style={styles.blobRose} />
      <View pointerEvents="none" style={styles.blobLilac} />
      <CoupleAvatars size={56} />
      <View style={{ marginTop: space.xl }}>
        <HeartLoader size={18} />
      </View>
      <Text style={styles.title}>Abrindo a agenda de vocês</Text>
      <Text style={styles.text}>Só um segundo.</Text>
    </View>
  );
}

const styles = themedStyles(() => ({
  wrap: {
    flex: 1,
    backgroundColor: colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.xxl,
  },
  // manchas decorativas, mesmas do fundo das telas (ui/layout)
  blobRose: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255, 107, 87, 0.16)',
  },
  blobLilac: {
    position: 'absolute',
    bottom: 80,
    left: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(91, 124, 255, 0.12)',
  },
  title: { ...type.section, marginTop: space.lg, textAlign: 'center' },
  text: { ...type.bodyMuted, marginTop: space.xs, textAlign: 'center' },
}));

export default function Gate() {
  useScheme(); // re-pinta a tela quando o tema claro/escuro troca
  const { ready, who, coupleCode } = useApp();
  const [minWait, setMinWait] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setMinWait(false), 900);
    return () => clearTimeout(timer);
  }, []);

  if (!ready || minWait) return <BootScreen />;
  if (!who) return <Redirect href="/welcome" />;
  if (!coupleCode) return <Redirect href="/pair" />;
  return <Redirect href="/home" />;
}
