import { GestureHandlerRootView } from 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { Appearance, Platform } from 'react-native';
import { ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import { BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp, useOptionalApp } from '../context/AppContext';
import ErrorBoundary from '../ui/ErrorBoundary';
import { colors, displayFont, setSeasonTone } from '../theme';
import { resolveSeasonKey } from '../lib/seasonTheme';
import { nosDoisNavigationTheme } from '../theme/navigation';
import { loadThemeMode, useScheme } from '../theme/scheme';
import CardMenuHost from '../ui/CardMenuHost';
import EventDetailHost from '../ui/EventDetailHost';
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

/** iOS: formSheet; Android: card com header (Back confiável no Expo Go). Cores no tema ativo. */
const eventFormOptions = () =>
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
        // sobe de baixo como uma folha (Combinar é uma tarefa, não um "entrar")
        animation: 'slide_from_bottom',
        gestureEnabled: true,
      };

/**
 * AN-01: telas de "entrar" no estilo do iPhone. iOS: push nativo (a tela de trás recua com parallax)
 * e voltar arrastando de qualquer ponto da tela. Android: a mesma transição do iOS ('ios_from_right').
 * O sistema respeita "remover animações".
 */
const drillIn =
  Platform.OS === 'ios'
    ? { animation: 'default', gestureEnabled: true, fullScreenGestureEnabled: true }
    : { animation: 'ios_from_right', gestureEnabled: true };

export const unstable_settings = {
  anchor: 'index',
};

/** Telas do casal só abrem pareadas; deep link sem par cai no index (Gate). */
function RootStack() {
  const { ready, who, coupleCode, nudgePartner } = useApp();
  useScheme(); // cabeçalhos e fundo das telas trocam junto com o tema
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
          <Stack.Screen name="event-form" options={eventFormOptions()} />
          <Stack.Screen name="settings" options={{ title: 'Ajustes', headerShown: true, ...drillIn }} />
          <Stack.Screen name="plans" options={{ title: 'Nossos planos', headerShown: true, ...drillIn }} />
          <Stack.Screen name="together" options={{ title: 'Cantinho+', headerShown: true, ...drillIn }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

/** Papel por estação: a estação do casal (ou a do mês) tinge o fundo e os cards em todas as telas. */
function SeasonToneSync() {
  const scheme = useScheme();
  const app = useOptionalApp();
  const bag = app && app.bag;
  const key = resolveSeasonKey(bag && bag.seasonTheme, new Date(), bag && bag.milestones);
  useEffect(() => {
    setSeasonTone(key);
    SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});
  }, [key, scheme]);
  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    // sem preload, os ícones aparecem como quadrados vazios no primeiro paint (web)
    ...Ionicons.font,
  });
  const scheme = useScheme();
  // VT-01: lê o modo claro/escuro salvo antes do primeiro paint (sem piscar o tema errado)
  const [themeReady, setThemeReady] = useState(false);
  // fundo da janela nativa (aparece atrás das transições e do teclado) acompanha o tema
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});
  }, [scheme]);
  useEffect(() => {
    let alive = true;
    loadThemeMode().finally(() => {
      if (alive) setThemeReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);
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
  if ((!fontsLoaded && !fontError) || !themeReady) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ErrorBoundary>
        <SafeAreaProvider>
          <ThemeProvider value={nosDoisNavigationTheme(scheme)}>
            <AppProvider>
              <ErrorBoundary>
                <RootStack />
              </ErrorBoundary>
              <EventDetailHost />
              <CardMenuHost />
              <SeasonToneSync />
              <SoftDialogHost />
              <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} backgroundColor={colors.bg} />
            </AppProvider>
          </ThemeProvider>
        </SafeAreaProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}
