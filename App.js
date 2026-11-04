import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/context/AppContext';
import WelcomeScreen from './src/screens/WelcomeScreen';
import PairScreen from './src/screens/PairScreen';
import HomeScreen from './src/screens/HomeScreen';
import EventFormScreen from './src/screens/EventFormScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import InfoScreen from './src/screens/InfoScreen';
import { colors, font } from './src/theme';
import ErrorBoundary from './src/ui/ErrorBoundary';
import { HeartLoader } from './src/ui/motion';
import { CoupleAvatars } from './src/ui/primitives';

const Stack = createNativeStackNavigator();

function BootScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 }}>
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: -80, right: -60, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(212, 106, 134, 0.12)' }}
      />
      <View
        pointerEvents="none"
        style={{ position: 'absolute', bottom: 80, left: -80, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(154, 123, 184, 0.12)' }}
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

function Root() {
  const { ready, who, coupleCode } = useApp();
  const [minWait, setMinWait] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setMinWait(false), 900);
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!ready || minWait) {
    return <BootScreen />;
  }

  if (!who) return <WelcomeScreen />;
  if (!coupleCode) return <PairScreen />;

  return (
    <Stack.Navigator
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.ink,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'fade_from_bottom',
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="EventForm"
        component={EventFormScreen}
        options={{ title: '', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: '', animation: 'fade' }} />
      <Stack.Screen name="Info" component={InfoScreen} options={{ title: '', animation: 'fade' }} />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          <NavigationContainer>
            <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
              <ErrorBoundary>
                <Root />
              </ErrorBoundary>
            </SafeAreaView>
          </NavigationContainer>
        </AppProvider>
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
