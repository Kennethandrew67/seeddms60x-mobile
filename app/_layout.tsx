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

  useEffect(() => {
    (async () => {
      const sess = await loadSession();
      setAuthed(!!sess);
      setHydrated(true);
    })();
  }, []);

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
