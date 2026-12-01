import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { Appearance, Platform } from 'react-native';
import { ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import { BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../context/AppContext';
import ErrorBoundary from '../ui/ErrorBoundary';
import { colors, displayFont } from '../theme';
import { nosDoisNavigationTheme } from '../theme/navigation';
import SoftDialogHost from '../ui/SoftDialogHost';
import { installWebChrome } from '../ui/webChrome';
import { startApkUpdateChecks } from '../lib/apkUpdate';
import { startOtaUpdateChecks } from '../lib/otaUpdate';
import QuickActionsHost from '../lib/quickActions';
import '../lib/geofence'; // LE-14: define a tarefa de geofence no topo do app (exigência do TaskManager)

try {
  installWebChrome();
} catch (_error) {
  // fonte padrão
}

try {
  Appearance.setColorScheme('light');
} catch (_error) {
  // RN antigo / web
}

/** iOS: formSheet; Android: card com header (Back confiável no Expo Go). */
const eventFormOptions =
  Platform.OS === 'ios'
    ? {
        title: '',
        presentation: 'formSheet',
        sheetAllowedDetents: [0.92],
        sheetGrabberVisible: true,
        sheetCornerRadius: 24,
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'slide_from_bottom',
      }
    : {
        title: 'Combinar',
        presentation: 'card',
        headerShown: true,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'slide_from_right',
      };

/** AN-01: telas de "entrar" deslizam da direita (direção clara de ida/volta); o sistema respeita "remover animações". */
const drillIn = { animation: 'slide_from_right', animationDuration: 260 };

export const unstable_settings = {
  anchor: 'index',
};

/** Telas do casal só abrem pareadas; deep link sem par cai no index (Gate). */
function RootStack() {
  const { ready, who, coupleCode, nudgePartner } = useApp();
  // Durante o boot deixa passar: as telas esperam `ready` e o deep link não se perde.
  const paired = !ready || (!!who && !!coupleCode);

  return (
    <>
      <QuickActionsHost ready={ready} paired={!!who && !!coupleCode} nudgePartner={nudgePartner} />
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.ink,
          headerTitleStyle: { color: colors.ink, fontFamily: displayFont },
          contentStyle: { backgroundColor: colors.bg },
          animation: 'fade_from_bottom',
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen
          name="pair"
          options={{
            headerShown: false,
            animation: 'fade',
            animationDuration: 320,
          }}
        />
        <Stack.Screen name="info" options={{ title: 'Sobre', headerShown: true, ...drillIn }} />
        <Stack.Protected guard={paired}>
          <Stack.Screen name="home" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="event-form" options={eventFormOptions} />
          <Stack.Screen name="settings" options={{ title: 'Ajustes', headerShown: true, ...drillIn }} />
          <Stack.Screen name="together" options={{ title: 'Cantinho+', headerShown: true, ...drillIn }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    // sem preload, os ícones aparecem como quadrados vazios no primeiro paint (web)
    ...Ionicons.font,
  });
  useEffect(() => {
    try {
      Appearance.setColorScheme('light');
    } catch (_error) {
      // ignore
    }
    const stopApk = startApkUpdateChecks();
    const stopOta = startOtaUpdateChecks();
    return () => {
      stopApk();
      if (stopOta) stopOta();
    };
  }, []);

  // sem fonte = títulos caem no fallback; com erro, segue com a fonte do sistema
  if (!fontsLoaded && !fontError) return null;

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider value={nosDoisNavigationTheme}>
          <AppProvider>
            <ErrorBoundary>
              <RootStack />
            </ErrorBoundary>
            <SoftDialogHost />
            <StatusBar style="dark" backgroundColor={colors.bg} />
          </AppProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
