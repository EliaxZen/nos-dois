const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const applicationStub = path.resolve(__dirname, 'src/lib/stubs/expo-application.js');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'expo-application') {
    return { type: 'sourceFile', filePath: applicationStub };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
