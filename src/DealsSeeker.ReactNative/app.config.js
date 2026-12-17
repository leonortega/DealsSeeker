module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    ['expo-font', { fonts: ['./assets/fonts/RobotoFlex.ttf'] }],
    'expo-image',
    ['expo-build-properties', {
      android: {
        // R8 broke WorkManager's reflective Room initialization at startup.
        // Re-enable after validating the keep rule on a release APK.
        enableMinifyInReleaseBuilds: false,
        extraProguardRules: '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
      },
    }],
    'expo-router',
    'expo-web-browser',
  ],
  android: {
    ...config.android,
    config: {
      ...config.android?.config,
      googleMaps: {
        apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
      },
    },
  },
});
