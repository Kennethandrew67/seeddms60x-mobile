import type { ExpoConfig, ConfigContext } from "expo/config";

/**
 * Expo app config. Reads EO_API_BASE from the environment so the same
 * binary can talk to dev / staging / prod backends without rebuilds.
 *
 * Local dev: EO_API_BASE=http://192.168.1.10:8080 npx expo start
 * (use your LAN IP — `localhost` won't resolve from a physical phone).
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "E-Office Mandiri Taspen",
  slug: "seeddms60x-mobile",
  scheme: "eoffice",
  version: "0.1.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  splash: {
    image: "./assets/splash-icon.png",
    resizeMode: "contain",
    backgroundColor: "#003D7A",
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: "id.val.mantap.eoffice",
  },
  android: {
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#003D7A",
    },
    package: "id.val.mantap.eoffice",
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: "./assets/favicon.png",
  },
  plugins: ["expo-router", "expo-secure-store"],
  extra: {
    apiBase: process.env.EO_API_BASE ?? "https://eo.mantap.val.id",
  },
});
