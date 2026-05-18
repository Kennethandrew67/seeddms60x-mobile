import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import { apiBase, previewCookieHeader } from "../../lib/api";
import { loadSession } from "../../lib/auth";
import { theme } from "../../lib/theme";

/**
 * "Buat" tab — open the existing web LetterCreate page inside a WebView,
 * authenticated via the mobile session cookie. Server-side create flow is
 * heavy (multi-step form, file uploads, template picker, target picker,
 * approver chain) — reusing the web UI inside a webview is faster to ship
 * than re-implementing every form field in native. The webview shares the
 * same session, so after the user submits the draft, opening Inbox/Riwayat
 * shows the new letter immediately.
 *
 * Future: replace this with a native multi-step form. For now: WebView.
 */
export default function CreateScreen() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);

  // Reload token on every focus so we pick up a re-login without app restart
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        const sess = await loadSession();
        if (!cancelled) setToken(sess?.token ?? null);
      })();
      return () => { cancelled = true; };
    }, [])
  );

  if (!token) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.color.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>
          Buat surat baru menggunakan editor web. Setelah submit, surat akan muncul di tab Inbox / Riwayat.
        </Text>
        <Pressable onPress={() => router.replace("/(tabs)")} style={styles.bannerBtn}>
          <Text style={styles.bannerBtnText}>← Inbox</Text>
        </Pressable>
      </View>

      <WebView
        source={{
          uri: `${apiBase}/out/out.LetterCreate.php`,
          headers: previewCookieHeader(token),
        }}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.color.primary} />
          </View>
        )}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        mixedContentMode="always"
        style={{ flex: 1, backgroundColor: theme.color.bg }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  banner: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: theme.color.primary50, padding: 10,
    borderBottomWidth: 1, borderColor: theme.color.border,
  },
  bannerText: { flex: 1, fontSize: 12, color: theme.color.primary, lineHeight: 16 },
  bannerBtn: { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: theme.color.primary, borderRadius: theme.radius.sm },
  bannerBtnText: { color: "#fff", fontSize: 12, fontWeight: "600" },
});
