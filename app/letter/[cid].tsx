import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View, ScrollView } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { WebView } from "react-native-webview";
import { fetchLetterDetail, LetterDetail, previewUrl, previewCookieHeader } from "../../lib/api";
import { loadSession } from "../../lib/auth";
import { theme } from "../../lib/theme";

export default function LetterDetailScreen() {
  const { cid } = useLocalSearchParams<{ cid: string }>();
  const cidNum = Number(cid);
  const [item, setItem] = useState<LetterDetail | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const sess = await loadSession();
      setToken(sess?.token ?? null);
      try {
        const data = await fetchLetterDetail(cidNum);
        setItem(data);
      } catch (e: any) {
        setError(e?.message ?? "Tidak bisa memuat surat.");
      }
    })();
  }, [cidNum]);

  if (error) {
    return (
      <ScrollView contentContainerStyle={styles.errorBox}>
        <Text style={styles.errorTitle}>Gagal Memuat</Text>
        <Text style={styles.errorBody}>{error}</Text>
      </ScrollView>
    );
  }

  if (!item || !token) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.color.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Metadata header card */}
      <View style={styles.metaCard}>
        <Text style={styles.agenda}>{item.agenda_no}</Text>
        <Text style={styles.subject}>{item.subject}</Text>
        <View style={styles.metaRow}>
          <View style={[styles.chip, { backgroundColor: theme.color.primary50, borderColor: theme.color.primary }]}>
            <Text style={[styles.chipText, { color: theme.color.primary }]}>{item.status}</Text>
          </View>
          {item.priority === "URGENT" && (
            <View style={[styles.chip, { backgroundColor: "#fef2f2", borderColor: theme.color.danger }]}>
              <Text style={[styles.chipText, { color: theme.color.danger }]}>URGENT</Text>
            </View>
          )}
          <Text style={styles.dateText}>{item.correspondence_date}</Text>
        </View>
      </View>

      {/* Preview iframe via WebView */}
      <View style={styles.previewFrame}>
        {item.document_id ? (
          <WebView
            source={{
              uri: previewUrl(cidNum),
              headers: previewCookieHeader(token),
            }}
            startInLoadingState
            renderLoading={() => (
              <View style={styles.center}>
                <ActivityIndicator color={theme.color.primary} />
              </View>
            )}
            originWhitelist={["*"]}
            javaScriptEnabled
            mixedContentMode="always"
          />
        ) : (
          <View style={styles.center}>
            <Text style={styles.emptyText}>Belum ada dokumen utama.</Text>
            <Text style={styles.bodyExcerpt}>{item.body_excerpt}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  metaCard: {
    backgroundColor: "#fff", padding: 14, borderBottomWidth: 1, borderBottomColor: theme.color.border,
  },
  agenda: { fontSize: 11, color: theme.color.textMuted, fontWeight: "600", letterSpacing: 0.3 },
  subject: { fontSize: 15, fontWeight: "700", color: theme.color.text, marginVertical: 6 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: theme.radius.pill, borderWidth: 1 },
  chipText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.4 },
  dateText: { fontSize: 11, color: theme.color.textMuted, marginLeft: "auto" },
  previewFrame: { flex: 1, backgroundColor: "#f1f5f9" },
  emptyText: { fontSize: 14, color: theme.color.textMuted, marginBottom: 10 },
  bodyExcerpt: { fontSize: 13, color: theme.color.text, lineHeight: 19, textAlign: "center", paddingHorizontal: 12 },
  errorBox: { padding: 24, alignItems: "center" },
  errorTitle: { fontSize: 16, fontWeight: "600", color: theme.color.danger, marginBottom: 6 },
  errorBody: { fontSize: 13, color: theme.color.textMuted, textAlign: "center" },
});
