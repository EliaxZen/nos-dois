import 'react-native-gesture-handler';
import React from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from '../context/AppContext';
import ErrorBoundary from '../ui/ErrorBoundary';
import { colors } from '../theme';
import { installWebChrome } from '../ui/webChrome';

try {
  installWebChrome();
} catch (_error) {
  // fonte padrão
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

export const unstable_settings = {
  anchor: 'index',
};

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          <ErrorBoundary>
            <Stack
              screenOptions={{
                headerShadowVisible: false,
                headerStyle: { backgroundColor: colors.bg },
                headerTintColor: colors.ink,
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
              <Stack.Screen name="home" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="event-form" options={eventFormOptions} />
              <Stack.Screen
                name="settings"
                options={{ title: 'Ajustes', headerShown: true, animation: 'fade' }}
              />
              <Stack.Screen
                name="info"
                options={{ title: 'Sobre', headerShown: true, animation: 'fade' }}
              />
            </Stack>
          </ErrorBoundary>
          <StatusBar style="dark" />
        </AppProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
