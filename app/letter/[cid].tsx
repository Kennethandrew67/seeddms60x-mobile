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

const STATUS_COLOR: Record<string, { bg: string; fg: string }> = {
  DRAFT:       { bg: "#f3f4f6", fg: "#6b7280" },
  INTAKE:      { bg: "#ecfeff", fg: "#0891b2" },
  IN_REVIEW:   { bg: theme.color.warning50, fg: theme.color.warning700 },
  APPROVED:    { bg: theme.color.success50, fg: theme.color.success700 },
  IN_PROGRESS: { bg: theme.color.primary50, fg: theme.color.primary },
  COMPLETED:   { bg: theme.color.success50, fg: theme.color.success700 },
  REJECTED:    { bg: theme.color.danger50, fg: theme.color.danger },
  REVISION:    { bg: theme.color.warning50, fg: theme.color.warning700 },
  ARCHIVED:    { bg: "#f3f4f6", fg: theme.color.textMuted },
};

const ACTION_LABEL: Record<ActionKind, { icon: string; label: string; color: string }> = {
  APPROVE:   { icon: "✓", label: "Approve",   color: theme.color.success },
  REJECT:    { icon: "✕", label: "Reject",    color: theme.color.danger },
  DISPOSE:   { icon: "→", label: "Disposisi", color: theme.color.primary },
  FORWARD:   { icon: "↗", label: "Forward",   color: theme.color.info },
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
        <Text style={styles.errorIcon}>⚠</Text>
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
  if (item.actions.forward)   actionList.push("FORWARD");
  if (item.actions.complete)  actionList.push("COMPLETE");
  if (item.actions.mark_read) actionList.push("MARK_READ");

  const statusStyle = STATUS_COLOR[item.status] ?? { bg: "#f3f4f6", fg: theme.color.textMuted };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {/* Hero card */}
        <View style={styles.heroCard}>
          <View style={styles.agendaRow}>
            <Text style={styles.agenda}>{item.agenda_no}</Text>
            {item.priority === "URGENT" && (
              <View style={styles.urgentChip}>
                <Text style={styles.urgentChipText}>⚡ URGENT</Text>
              </View>
            )}
          </View>
          <Text style={styles.subject}>{item.subject}</Text>
          <View style={styles.chipRow}>
            <View style={[styles.chip, { backgroundColor: statusStyle.bg }]}>
              <Text style={[styles.chipText, { color: statusStyle.fg }]}>{item.status}</Text>
            </View>
            {!!item.category && (
              <View style={[styles.chip, { backgroundColor: item.category_color + "1A", borderWidth: 1, borderColor: item.category_color + "55" }]}>
                <Text style={[styles.chipText, { color: item.category_color }]}>{item.category}</Text>
              </View>
            )}
            {!!item.type && (
              <View style={[styles.chip, { backgroundColor: item.type_color + "1A", borderWidth: 1, borderColor: item.type_color + "55" }]}>
                <Text style={[styles.chipText, { color: item.type_color }]}>{item.type}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Role highlight */}
        {!!item.my_role && (
          <View style={styles.roleBanner}>
            <Text style={styles.roleBannerIcon}>👤</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.roleBannerLabel}>Peran Anda</Text>
              <Text style={styles.roleBannerValue}>{item.my_role}</Text>
            </View>
          </View>
        )}

        {/* Metadata card */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardHeadIcon}>📋</Text>
            <Text style={styles.cardHeadText}>Detail Surat</Text>
          </View>
          <View style={styles.cardBody}>
            <MetaRow label="Pengirim"  value={item.sender_user_full || item.sender_name || "—"} />
            <MetaRow label="Unit"      value={item.sender_unit_name || "—"} />
            <MetaRow label="Tujuan"    value={item.target_user_full || item.target_unit_name || "—"} />
            <MetaRow label="Tanggal"   value={item.correspondence_date} />
            {!!item.reference_no && <MetaRow label="No. Referensi" value={item.reference_no} />}
          </View>
        </View>

        {/* Body excerpt — ringkasan isi */}
        {!!item.body_excerpt && (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardHeadIcon}>📝</Text>
              <Text style={styles.cardHeadText}>Ringkasan Isi</Text>
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.bodyText}>{item.body_excerpt}</Text>
            </View>
          </View>
        )}

        {/* Preview dokumen */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardHeadIcon}>📄</Text>
            <Text style={styles.cardHeadText}>Preview Dokumen</Text>
          </View>
          <View style={styles.cardBody}>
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
        </View>

        {/* History */}
        <View style={styles.card}>
          <Pressable onPress={() => setShowHistory((v) => !v)} style={[styles.cardHead, styles.cardHeadClickable]}>
            <Text style={styles.cardHeadIcon}>🕘</Text>
            <Text style={styles.cardHeadText}>Riwayat Alur</Text>
            <View style={styles.historyBadge}>
              <Text style={styles.historyBadgeText}>{item.history.length}</Text>
            </View>
            <Text style={styles.collapseChevron}>{showHistory ? "▾" : "▸"}</Text>
          </Pressable>
          {showHistory && (
            <View style={[styles.cardBody, { paddingTop: 4 }]}>
              {item.history.length === 0 && <Text style={styles.emptyText}>Belum ada riwayat.</Text>}
              {item.history.map((h, i) => (
                <View key={h.id} style={styles.historyRow}>
                  <View style={styles.historyDotCol}>
                    <View style={styles.historyDot} />
                    {i < item.history.length - 1 && <View style={styles.historyLine} />}
                  </View>
                  <View style={{ flex: 1, paddingBottom: 12 }}>
                    <Text style={styles.historyTitle}>
                      {h.actor_name} <Text style={{ color: theme.color.primary, fontWeight: "700" }}>· {h.action}</Text>
                    </Text>
                    <Text style={styles.historyMeta}>
                      {h.from_status} → {h.to_status} · {new Date(h.created_at).toLocaleString("id-ID")}
                    </Text>
                    {!!h.note && (
                      <View style={styles.historyNoteBox}>
                        <Text style={styles.historyNote}>“{h.note}”</Text>
                      </View>
                    )}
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
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.actionBar}
          >
            {actionList.map((a) => {
              const m = ACTION_LABEL[a];
              return (
                <Pressable
                  key={a}
                  onPress={() => setSheet(a)}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    { backgroundColor: m.color },
                    pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
                  ]}
                >
                  <Text style={styles.actionBtnIcon}>{m.icon}</Text>
                  <Text style={styles.actionBtnLabel}>{m.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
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

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue} numberOfLines={3}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  errorIcon: { fontSize: 36, marginBottom: 10 },
  errorTitle: { fontSize: 16, fontWeight: "700", color: theme.color.danger, marginBottom: 6 },
  errorBody: { fontSize: 13, color: theme.color.textMuted, textAlign: "center", paddingHorizontal: 24 },

  // Hero
  heroCard: {
    backgroundColor: theme.color.surface,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.color.border,
  },
  agendaRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  agenda: { fontSize: 11, color: theme.color.textMuted, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  urgentChip: { backgroundColor: theme.color.danger, paddingHorizontal: 8, paddingVertical: 3, borderRadius: theme.radius.sm },
  urgentChipText: { color: "#fff", fontSize: 9.5, fontWeight: "800", letterSpacing: 0.5 },
  subject: { fontSize: 18, fontWeight: "700", color: theme.color.textStrong, lineHeight: 24, marginBottom: 12 },
  chipRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  chip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: theme.radius.pill },
  chipText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },

  // Role banner
  roleBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    margin: 14,
    marginBottom: 0,
    padding: 12,
    backgroundColor: theme.color.primary50,
    borderRadius: theme.radius.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.color.primary,
  },
  roleBannerIcon: { fontSize: 20 },
  roleBannerLabel: { fontSize: 10.5, fontWeight: "700", color: theme.color.primary, letterSpacing: 0.5, textTransform: "uppercase" },
  roleBannerValue: { fontSize: 14, fontWeight: "700", color: theme.color.primary700, marginTop: 2 },

  // Card
  card: {
    backgroundColor: theme.color.surface,
    marginHorizontal: 14,
    marginTop: 14,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.color.border,
    overflow: "hidden",
    ...theme.shadow.sm,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: theme.color.bgSubtle,
    borderBottomWidth: 1,
    borderBottomColor: theme.color.borderSoft,
  },
  cardHeadClickable: { paddingVertical: 14 },
  cardHeadIcon: { fontSize: 14 },
  cardHeadText: { flex: 1, fontSize: 12, fontWeight: "700", color: theme.color.textBody, letterSpacing: 0.6, textTransform: "uppercase" },
  cardBody: { padding: 14 },

  metaRow: { flexDirection: "row", paddingVertical: 6 },
  metaLabel: { width: 100, fontSize: 11.5, color: theme.color.textMuted, fontWeight: "500" },
  metaValue: { flex: 1, fontSize: 13.5, color: theme.color.textStrong, fontWeight: "500", lineHeight: 18 },
  bodyText: { fontSize: 13.5, color: theme.color.textBody, lineHeight: 21 },
  emptyText: { fontSize: 13, color: theme.color.textMuted, fontStyle: "italic", textAlign: "center", paddingVertical: 12 },

  previewFrameWrap: { height: 420, borderRadius: theme.radius.md, overflow: "hidden", backgroundColor: theme.color.surfaceAlt, borderWidth: 1, borderColor: theme.color.borderSoft },
  previewFrame: { flex: 1 },

  historyBadge: { backgroundColor: theme.color.primary100, paddingHorizontal: 8, paddingVertical: 2, borderRadius: theme.radius.pill },
  historyBadgeText: { fontSize: 11, fontWeight: "700", color: theme.color.primary },
  collapseChevron: { fontSize: 12, color: theme.color.textMuted, fontWeight: "700" },

  historyRow: { flexDirection: "row", gap: 12 },
  historyDotCol: { alignItems: "center", width: 16, paddingTop: 4 },
  historyDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.color.primary, borderWidth: 2, borderColor: theme.color.primary100 },
  historyLine: { flex: 1, width: 2, backgroundColor: theme.color.borderSoft, marginTop: 4 },
  historyTitle: { fontSize: 13.5, fontWeight: "600", color: theme.color.textStrong },
  historyMeta: { fontSize: 11.5, color: theme.color.textMuted, marginTop: 2 },
  historyNoteBox: { marginTop: 6, padding: 8, paddingLeft: 12, backgroundColor: theme.color.bgSubtle, borderLeftWidth: 3, borderLeftColor: theme.color.borderStrong, borderRadius: 4 },
  historyNote: { fontSize: 12.5, color: theme.color.textBody, fontStyle: "italic", lineHeight: 18 },

  // Action bar
  actionBarSafe: { backgroundColor: theme.color.surface, borderTopWidth: 1, borderColor: theme.color.border, ...theme.shadow.md },
  actionBar: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: theme.radius.md,
    minWidth: 110,
  },
  actionBtnIcon: { color: "#fff", fontSize: 15, fontWeight: "800" },
  actionBtnLabel: { color: "#fff", fontSize: 13, fontWeight: "700", letterSpacing: 0.3 },
});
