import React, { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { colors, font } from '../theme';
import { HeartLoader } from '../ui/motion';
import { CoupleAvatars } from '../ui/primitives';

function BootScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -80,
          right: -60,
          width: 220,
          height: 220,
          borderRadius: 110,
          backgroundColor: 'rgba(212, 106, 134, 0.12)',
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: 80,
          left: -80,
          width: 240,
          height: 240,
          borderRadius: 120,
          backgroundColor: 'rgba(154, 123, 184, 0.12)',
        }}
      />
      <CoupleAvatars size={56} />
      <View style={{ marginTop: 22 }}>
        <HeartLoader size={18} />
      </View>
      <Text style={{ marginTop: 16, color: colors.ink, fontFamily: font, fontWeight: '700', fontSize: 16 }}>
        abrindo o cantinho de vocês
      </Text>
      <Text style={{ marginTop: 6, color: colors.muted, fontFamily: font, textAlign: 'center', lineHeight: 20 }}>
        um segundo, o sofá ainda está quentinho
      </Text>
    </View>
  );
}

export default function Gate() {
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
