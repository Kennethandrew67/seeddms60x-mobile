import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { loadSession } from "../lib/auth";
import { theme } from "../lib/theme";

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const [hydrated, setHydrated] = useState(false);
  const [authed, setAuthed] = useState(false);

  /**
   * Re-read the session on every navigation segment change. Without this,
   * `authed` is stuck at the value from initial mount — so after login/2fa
   * persists a new session, the gate below sees stale `authed=false` and
   * bounces the user back to /login forever.
   */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const sess = await loadSession();
      if (cancelled) return;
      setAuthed(!!sess);
      setHydrated(true);
    })();
    return () => { cancelled = true; };
  }, [segments]);

  useEffect(() => {
    if (!hydrated) return;
    const inAuthGroup = segments[0] === "(auth)";
    if (!authed && !inAuthGroup) router.replace("/(auth)/login");
    if (authed && inAuthGroup) router.replace("/(tabs)");
  }, [hydrated, authed, segments, router]);

  if (!hydrated) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.color.bg }}>
        <ActivityIndicator size="large" color={theme.color.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="letter/[cid]" options={{ headerShown: true, title: "Detail Surat" }} />
    </Stack>
  );
}
