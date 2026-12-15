// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
  // global ignores: must be an object with only `ignores`, or it only scopes the rules below
  {
    ignores: [
      'dist/**',
      '.tmp-*/**',
      '.agents/**',
      '.impeccable/**',
      'scripts/_tmp-*',
      'android/**',
      'ios/**',
      '.expo/**',
      'node_modules/**',
      'coverage/**',
      '.claude/**',
      'phone-test/**',
    ],
  },
  {
    rules: {
      'prettier/prettier': 'warn',
      'react/react-in-jsx-scope': 'off',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
    },
  },
]);
