import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { fetchInbox, LetterListItem } from "../../lib/api";
import { theme } from "../../lib/theme";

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

export default function InboxScreen() {
  const router = useRouter();
  const [items, setItems] = useState<LetterListItem[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchInbox();
      setItems(data);
    } catch (e: any) {
      setError(e?.message ?? "Tidak bisa memuat inbox.");
      setItems([]);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const urgentCount = items?.filter((it) => it.priority === "URGENT").length ?? 0;
  const totalCount = items?.length ?? 0;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerEyebrow}>INBOX</Text>
          <Text style={styles.headerTitle}>Surat untuk Saya</Text>
        </View>
        <View style={styles.headerStat}>
          <Text style={styles.headerStatValue}>{totalCount}</Text>
          <Text style={styles.headerStatLabel}>total</Text>
        </View>
        {urgentCount > 0 && (
          <View style={[styles.headerStat, styles.headerStatUrgent]}>
            <Text style={[styles.headerStatValue, { color: theme.color.danger }]}>{urgentCount}</Text>
            <Text style={[styles.headerStatLabel, { color: theme.color.danger }]}>urgent</Text>
          </View>
        )}
      </View>

      {items === null ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.color.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => String(it.id)}
          contentContainerStyle={{ paddingVertical: 10, paddingBottom: 30 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}
              colors={[theme.color.primary]}
              tintColor={theme.color.primary}
            />
          }
          ListEmptyComponent={() => (
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>{error ? "⚠" : "📥"}</Text>
              <Text style={styles.emptyTitle}>{error ? "Gagal Memuat" : "Inbox Kosong"}</Text>
              <Text style={styles.emptyBody}>
                {error ?? "Belum ada surat di inbox kamu. Geser ke bawah untuk refresh."}
              </Text>
            </View>
          )}
          renderItem={({ item }) => {
            const sc = STATUS_COLOR[item.status] ?? { bg: "#f3f4f6", fg: theme.color.textMuted };
            const isUrgent = item.priority === "URGENT";
            return (
              <Pressable
                onPress={() => router.push(`/letter/${item.id}`)}
                style={({ pressed }) => [styles.card, isUrgent && styles.cardUrgent, pressed && { backgroundColor: theme.color.bgSubtle }]}
              >
                {isUrgent && <View style={styles.cardUrgentBar} />}
                <View style={styles.cardHead}>
                  <Text style={styles.agenda}>{item.agenda_no}</Text>
                  <View style={[styles.statusChip, { backgroundColor: sc.bg }]}>
                    <Text style={[styles.statusChipText, { color: sc.fg }]}>{item.status}</Text>
                  </View>
                </View>
                <Text style={styles.subject} numberOfLines={2}>{item.subject}</Text>
                <View style={styles.cardChips}>
                  <View style={[styles.roleChip, { backgroundColor: theme.color.primary50 }]}>
                    <Text style={styles.roleChipIcon}>👤</Text>
                    <Text style={[styles.roleChipText, { color: theme.color.primary }]}>{item.role}</Text>
                  </View>
                  {!!item.category && (
                    <View style={[styles.metaChip, { borderColor: item.category_color + "66", backgroundColor: item.category_color + "10" }]}>
                      <Text style={[styles.metaChipText, { color: item.category_color }]}>{item.category}</Text>
                    </View>
                  )}
                </View>
                {!!item.instruction && (
                  <View style={styles.instrBox}>
                    <Text style={styles.instrIcon}>📝</Text>
                    <Text style={styles.instrText} numberOfLines={2}>{item.instruction}</Text>
                  </View>
                )}
                <View style={styles.cardFoot}>
                  <Text style={styles.meta} numberOfLines={1}>dari <Text style={styles.metaStrong}>{item.assigner_name || "—"}</Text></Text>
                  <Text style={styles.meta}>{item.correspondence_date}</Text>
                </View>
                {isUrgent && (
                  <View style={styles.urgentBadge}>
                    <Text style={styles.urgentBadgeText}>⚡ URGENT</Text>
                  </View>
                )}
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: theme.color.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.color.border,
  },
  headerEyebrow: { fontSize: 10.5, fontWeight: "700", color: theme.color.textFaint, letterSpacing: 1, marginBottom: 2 },
  headerTitle: { fontSize: 19, fontWeight: "700", color: theme.color.textStrong, letterSpacing: -0.2 },
  headerStat: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: theme.color.primary50,
    borderRadius: theme.radius.md,
    alignItems: "center",
    minWidth: 60,
  },
  headerStatUrgent: { backgroundColor: theme.color.danger50 },
  headerStatValue: { fontSize: 16, fontWeight: "800", color: theme.color.primary, lineHeight: 18 },
  headerStatLabel: { fontSize: 9.5, fontWeight: "700", color: theme.color.primary, letterSpacing: 0.6, textTransform: "uppercase", marginTop: 1 },

  // Card
  card: {
    backgroundColor: theme.color.surface,
    marginHorizontal: 14,
    marginBottom: 10,
    padding: 14,
    paddingLeft: 16,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.color.border,
    overflow: "hidden",
    ...theme.shadow.sm,
  },
  cardUrgent: { borderColor: theme.color.danger100 },
  cardUrgentBar: { position: "absolute", top: 0, bottom: 0, left: 0, width: 4, backgroundColor: theme.color.danger },

  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  agenda: { fontSize: 10.5, color: theme.color.textMuted, fontWeight: "700", letterSpacing: 0.8 },
  statusChip: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: theme.radius.pill },
  statusChipText: { fontSize: 9.5, fontWeight: "800", letterSpacing: 0.5 },

  subject: { fontSize: 14.5, fontWeight: "700", color: theme.color.textStrong, lineHeight: 19, marginBottom: 8 },

  cardChips: { flexDirection: "row", gap: 6, marginBottom: 8, flexWrap: "wrap" },
  roleChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: theme.radius.pill },
  roleChipIcon: { fontSize: 10 },
  roleChipText: { fontSize: 10.5, fontWeight: "700", letterSpacing: 0.3 },
  metaChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: theme.radius.pill, borderWidth: 1 },
  metaChipText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.3 },

  instrBox: {
    flexDirection: "row",
    gap: 6,
    backgroundColor: theme.color.accent50,
    borderLeftWidth: 3,
    borderLeftColor: theme.color.accent,
    padding: 8,
    borderRadius: theme.radius.sm,
    marginBottom: 8,
  },
  instrIcon: { fontSize: 12 },
  instrText: { flex: 1, fontSize: 12, color: theme.color.accent700, lineHeight: 17, fontWeight: "500" },

  cardFoot: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  meta: { fontSize: 11, color: theme.color.textMuted },
  metaStrong: { fontWeight: "700", color: theme.color.textBody },

  urgentBadge: { position: "absolute", top: 8, right: 8, backgroundColor: theme.color.danger, paddingHorizontal: 7, paddingVertical: 2, borderRadius: theme.radius.sm },
  urgentBadgeText: { color: "#fff", fontSize: 8.5, fontWeight: "800", letterSpacing: 0.5 },

  empty: { padding: 40, alignItems: "center" },
  emptyIcon: { fontSize: 38, marginBottom: 10, opacity: 0.5 },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: theme.color.text, marginBottom: 6 },
  emptyBody: { fontSize: 13, color: theme.color.textMuted, textAlign: "center", lineHeight: 19 },
});
