const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// tsconfig's "**/*.ts" include already covers nativewind-env.d.ts, so NativeWind must not rewrite tsconfig.json.
module.exports = withNativeWind(config, {
  input: './src/global.css',
  // NativeWind defaults to a 14 dp rem; 16 keeps `min-h-12` at 48 dp and `text-base` at 16 sp.
  inlineRem: 16,
  disableTypeScriptGeneration: true,
});
