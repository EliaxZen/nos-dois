import { Platform } from 'react-native';

// Handler do widget (Android). Falha silenciosa em web/Expo Go/APK sem o módulo.
if (Platform.OS === 'android') {
  try {
    const { registerWidgetTaskHandler } = require('react-native-android-widget');
    registerWidgetTaskHandler(require('./src/widget/taskHandler').widgetTaskHandler);
  } catch (_error) {
    // sem módulo nativo
  }
}

require('expo-router/entry');
