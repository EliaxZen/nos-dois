import 'react-native-gesture-handler';
import { Platform } from 'react-native';
import { registerRootComponent } from 'expo';

import App from './App';

try {
  if (Platform.OS === 'web' && typeof document !== 'undefined' && document.head) {
    const old = document.getElementById('nosdois-font');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    const style = document.createElement('style');
    style.id = 'nosdois-font';
    style.textContent = [
      'html,body,#root{font-family:"Segoe UI",system-ui,sans-serif;background:#F8F1EA;}',
      'textarea,input,button{font-family:inherit;}',
    ].join('');
    document.head.appendChild(style);
  }
} catch (_error) {
  // fonte padrão do sistema já serve
}

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
