const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// tsconfig's "**/*.ts" include already covers nativewind-env.d.ts, so NativeWind must not rewrite tsconfig.json.
module.exports = withNativeWind(config, {
  input: './src/global.css',
  disableTypeScriptGeneration: true,
});
