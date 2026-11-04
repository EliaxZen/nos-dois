const shims = {
  'react-native': new URL('./shims/react-native.mjs', import.meta.url).href,
  'expo-location': new URL('./shims/expo-location.mjs', import.meta.url).href,
  'expo-notifications': new URL('./shims/expo-notifications.mjs', import.meta.url).href,
  '@react-native-async-storage/async-storage': new URL('./shims/async-storage.mjs', import.meta.url).href,
};

export async function resolve(specifier, context, nextResolve) {
  if (shims[specifier]) {
    return { url: shims[specifier], shortCircuit: true };
  }
  if (specifier.startsWith('.') && !/\.[a-zA-Z0-9]+$/.test(specifier)) {
    return nextResolve(`${specifier}.js`, context);
  }
  return nextResolve(specifier, context);
}
