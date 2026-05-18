import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { WebView } from "react-native-webview";
import { SafeAreaView } from "react-native-safe-area-context";
import { fetchLetterDetail, LetterDetail, previewUrl, previewCookieHeader, performAction } from "../../lib/api";
import { loadSession } from "../../lib/auth";
import { theme } from "../../lib/theme";
import ActionSheet, { ActionKind } from "../../components/ActionSheet";

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "#9ca3af", INTAKE: theme.color.info, IN_REVIEW: theme.color.warning,
  APPROVED: theme.color.success, IN_PROGRESS: theme.color.primary,
  COMPLETED: theme.color.success, REJECTED: theme.color.danger,
  REVISION: theme.color.warning, ARCHIVED: theme.color.textMuted,
};

const ACTION_LABEL: Record<ActionKind, { icon: string; label: string; color: string }> = {
  APPROVE:   { icon: "✓", label: "Approve",   color: theme.color.success },
  REJECT:    { icon: "✕", label: "Reject",    color: theme.color.danger },
  DISPOSE:   { icon: "→", label: "Disposisi", color: theme.color.primary },
  COMPLETE:  { icon: "★", label: "Selesai",   color: theme.color.success },
  MARK_READ: { icon: "👁", label: "Sudah Baca", color: theme.color.info },
};

export default function LetterDetailScreen() {
  const { cid } = useLocalSearchParams<{ cid: string }>();
  const cidNum = Number(cid);
  const router = useRouter();
  const [item, setItem] = useState<LetterDetail | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<ActionKind | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchLetterDetail(cidNum);
      setItem(data);
    } catch (e: any) {
      setError(e?.message ?? "Tidak bisa memuat surat.");
    }
  }, [cidNum]);

  useEffect(() => {
    (async () => {
      const sess = await loadSession();
      setToken(sess?.token ?? null);
      await load();
    })();
  }, [load]);

  async function submitAction(payload: any) {
    try {
      await performAction({ cid: cidNum, ...payload });
      setSheet(null);
      Alert.alert("Berhasil", `Action ${payload.action} berhasil dieksekusi.`, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (e: any) {
      throw e;
    }
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: theme.color.bg }]}>
        <Text style={styles.errorTitle}>Gagal Memuat</Text>
        <Text style={styles.errorBody}>{error}</Text>
      </SafeAreaView>
    );
  }
  if (!item || !token) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.color.primary} />
      </View>
    );
  }

  const actionList: ActionKind[] = [];
  if (item.actions.approve)   actionList.push("APPROVE");
  if (item.actions.reject)    actionList.push("REJECT");
  if (item.actions.dispose)   actionList.push("DISPOSE");
  if (item.actions.complete)  actionList.push("COMPLETE");
  if (item.actions.mark_read) actionList.push("MARK_READ");

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Header card */}
        <View style={styles.headerCard}>
          <Text style={styles.agenda}>{item.agenda_no}</Text>
          <Text style={styles.subject}>{item.subject}</Text>
          <View style={styles.chipRow}>
            <View style={[styles.chip, { backgroundColor: STATUS_COLOR[item.status] || theme.color.textMuted }]}>
              <Text style={styles.chipText}>{item.status}</Text>
            </View>
            <View style={[styles.chip, { backgroundColor: item.category_color }]}>
              <Text style={styles.chipText}>{item.category}</Text>
            </View>
            <View style={[styles.chip, { backgroundColor: item.type_color }]}>
              <Text style={styles.chipText}>{item.type}</Text>
            </View>
            {item.priority === "URGENT" && (
              <View style={[styles.chip, { backgroundColor: theme.color.danger }]}>
                <Text style={styles.chipText}>URGENT</Text>
              </View>
            )}
          </View>
        </View>

        {/* Metadata grid */}
        <View style={styles.metaCard}>
          <MetaRow label="Pengirim"  value={item.sender_user_full || item.sender_name || "—"} />
          <MetaRow label="Unit"      value={item.sender_unit_name || "—"} />
          <MetaRow label="Tujuan"    value={item.target_user_full || item.target_unit_name || "—"} />
          <MetaRow label="Tanggal"   value={item.correspondence_date} />
          {item.my_role && <MetaRow label="Peran Anda" value={item.my_role} highlight />}
        </View>

        {/* Body excerpt */}
        {!!item.body_excerpt && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Ringkasan Isi</Text>
            <Text style={styles.bodyText}>{item.body_excerpt}</Text>
          </View>
        )}

        {/* Preview */}
        <View style={styles.previewCard}>
          <Text style={styles.sectionTitle}>Preview Dokumen</Text>
          {item.document_id ? (
            <View style={styles.previewFrameWrap}>
              <WebView
                source={{ uri: previewUrl(cidNum), headers: previewCookieHeader(token) }}
                startInLoadingState
                renderLoading={() => <View style={styles.center}><ActivityIndicator color={theme.color.primary} /></View>}
                originWhitelist={["*"]}
                style={styles.previewFrame}
                mixedContentMode="always"
              />
            </View>
          ) : (
            <Text style={styles.emptyText}>Belum ada dokumen terlampir.</Text>
          )}
        </View>

        {/* History */}
        <View style={styles.sectionCard}>
          <Pressable onPress={() => setShowHistory((v) => !v)} style={styles.collapseHead}>
            <Text style={styles.sectionTitle}>Riwayat Alur ({item.history.length})</Text>
            <Text style={styles.collapseChevron}>{showHistory ? "▾" : "▸"}</Text>
          </Pressable>
          {showHistory && (
            <View style={{ marginTop: 8 }}>
              {item.history.length === 0 && <Text style={styles.emptyText}>Belum ada riwayat.</Text>}
              {item.history.map((h) => (
                <View key={h.id} style={styles.historyRow}>
                  <View style={styles.historyDot} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.historyTitle}>{h.actor_name} · <Text style={{ color: theme.color.primary }}>{h.action}</Text></Text>
                    <Text style={styles.historyMeta}>
                      {h.from_status} → {h.to_status} · {new Date(h.created_at).toLocaleString("id-ID")}
                    </Text>
                    {!!h.note && <Text style={styles.historyNote}>“{h.note}”</Text>}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Sticky action bar */}
      {actionList.length > 0 && (
        <SafeAreaView edges={["bottom"]} style={styles.actionBarSafe}>
          <View style={styles.actionBar}>
            {actionList.map((a) => {
              const m = ACTION_LABEL[a];
              return (
                <Pressable
                  key={a}
                  onPress={() => setSheet(a)}
                  style={({ pressed }) => [styles.actionBtn, { backgroundColor: m.color }, pressed && { opacity: 0.88 }]}
                >
                  <Text style={styles.actionBtnIcon}>{m.icon}</Text>
                  <Text style={styles.actionBtnLabel}>{m.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      )}

      {/* Action sheet */}
      {sheet && (
        <ActionSheet
          visible
          kind={sheet}
          onClose={() => setSheet(null)}
          onSubmit={submitAction}
        />
      )}
    </View>
  );
}

function MetaRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={[styles.metaValue, highlight && { color: theme.color.primary, fontWeight: "700" }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  errorTitle: { fontSize: 16, fontWeight: "600", color: theme.color.danger, marginBottom: 6 },
  errorBody: { fontSize: 13, color: theme.color.textMuted, textAlign: "center", padding: 12 },

  headerCard: {
    backgroundColor: "#fff", padding: 16, borderBottomWidth: 1, borderBottomColor: theme.color.border,
  },
  agenda: { fontSize: 11, color: theme.color.textMuted, fontWeight: "600", letterSpacing: 0.3 },
  subject: { fontSize: 17, fontWeight: "700", color: theme.color.text, marginVertical: 6 },
  chipRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 4 },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: theme.radius.pill },
  chipText: { color: "#fff", fontSize: 9.5, fontWeight: "700", letterSpacing: 0.4 },

  metaCard: { backgroundColor: "#fff", margin: 12, borderRadius: theme.radius.md, padding: 14, borderWidth: 1, borderColor: theme.color.border },
  metaRow: { flexDirection: "row", paddingVertical: 4 },
  metaLabel: { width: 100, fontSize: 12, color: theme.color.textMuted },
  metaValue: { flex: 1, fontSize: 13, color: theme.color.text },

  sectionCard: { backgroundColor: "#fff", marginHorizontal: 12, marginBottom: 12, borderRadius: theme.radius.md, padding: 14, borderWidth: 1, borderColor: theme.color.border },
  sectionTitle: { fontSize: 13, fontWeight: "600", color: theme.color.text, marginBottom: 6 },
  bodyText: { fontSize: 13, color: theme.color.text, lineHeight: 20 },
  emptyText: { fontSize: 13, color: theme.color.textMuted, fontStyle: "italic" },

  previewCard: { backgroundColor: "#fff", marginHorizontal: 12, marginBottom: 12, borderRadius: theme.radius.md, padding: 14, borderWidth: 1, borderColor: theme.color.border, overflow: "hidden" },
  previewFrameWrap: { height: 380, borderRadius: 8, overflow: "hidden", backgroundColor: "#f1f5f9", marginTop: 6 },
  previewFrame: { flex: 1 },

  collapseHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  collapseChevron: { fontSize: 12, color: theme.color.textMuted },
  historyRow: { flexDirection: "row", paddingVertical: 8, alignItems: "flex-start", gap: 10 },
  historyDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.color.primary, marginTop: 6 },
  historyTitle: { fontSize: 13, fontWeight: "600", color: theme.color.text },
  historyMeta: { fontSize: 11, color: theme.color.textMuted, marginTop: 2 },
  historyNote: { fontSize: 12, color: theme.color.text, fontStyle: "italic", marginTop: 4, paddingLeft: 8, borderLeftWidth: 2, borderColor: theme.color.border },

  actionBarSafe: { backgroundColor: "#fff", borderTopWidth: 1, borderColor: theme.color.border },
  actionBar: { flexDirection: "row", padding: 10, gap: 8 },
  actionBtn: { flex: 1, paddingVertical: 12, borderRadius: theme.radius.md, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6 },
  actionBtnIcon: { color: "#fff", fontSize: 14, fontWeight: "800" },
  actionBtnLabel: { color: "#fff", fontSize: 13, fontWeight: "600" },
});
