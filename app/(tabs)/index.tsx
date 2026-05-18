import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { fetchInbox, LetterListItem } from "../../lib/api";
import { theme } from "../../lib/theme";

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "#9ca3af",
  INTAKE: theme.color.info,
  IN_REVIEW: theme.color.warning,
  APPROVED: theme.color.success,
  IN_PROGRESS: theme.color.primary,
  COMPLETED: theme.color.success,
  REJECTED: theme.color.danger,
  REVISION: theme.color.warning,
  ARCHIVED: theme.color.textMuted,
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

  return (
    <View style={styles.container}>
      {items === null ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.color.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => String(it.id)}
          contentContainerStyle={{ paddingVertical: 12 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}
              colors={[theme.color.primary]}
            />
          }
          ListEmptyComponent={() => (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{error ? "Gagal Memuat" : "Inbox Kosong"}</Text>
              <Text style={styles.emptyBody}>
                {error ?? "Belum ada surat di inbox kamu. Geser ke bawah untuk refresh."}
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/letter/${item.id}`)}
              style={({ pressed }) => [styles.card, pressed && { backgroundColor: "#f8fafc" }]}
            >
              <View style={styles.cardHead}>
                <Text style={styles.agenda}>{item.agenda_no}</Text>
                <View style={[styles.badge, { backgroundColor: STATUS_COLOR[item.status] || theme.color.textMuted }]}>
                  <Text style={styles.badgeText}>{item.status}</Text>
                </View>
              </View>
              <Text style={styles.subject} numberOfLines={2}>{item.subject}</Text>
              <View style={styles.cardChips}>
                <View style={[styles.miniChip, { backgroundColor: theme.color.primary50, borderColor: theme.color.primary }]}>
                  <Text style={[styles.miniChipText, { color: theme.color.primary }]}>Peran: {item.role}</Text>
                </View>
                {!!item.category && (
                  <View style={[styles.miniChip, { backgroundColor: "#f9fafb", borderColor: theme.color.border }]}>
                    <Text style={[styles.miniChipText, { color: theme.color.textMuted }]}>{item.category}</Text>
                  </View>
                )}
              </View>
              {!!item.instruction && (
                <Text style={styles.instr} numberOfLines={2}>📝 {item.instruction}</Text>
              )}
              <View style={styles.cardFoot}>
                <Text style={styles.meta}>dari {item.assigner_name || "—"}</Text>
                <Text style={styles.meta}>{item.correspondence_date}</Text>
              </View>
              {item.priority === "URGENT" && (
                <View style={styles.urgentStrip}><Text style={styles.urgentText}>URGENT</Text></View>
              )}
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: {
    backgroundColor: "#fff", marginHorizontal: 14, marginBottom: 10,
    padding: 14, borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.color.border,
    overflow: "hidden",
  },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  agenda: { fontSize: 11, color: theme.color.textMuted, fontWeight: "600", letterSpacing: 0.3 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: theme.radius.pill },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "700", letterSpacing: 0.4 },
  subject: { fontSize: 14, fontWeight: "600", color: theme.color.text, marginBottom: 8 },
  cardFoot: { flexDirection: "row", justifyContent: "space-between" },
  meta: { fontSize: 11.5, color: theme.color.textMuted, flex: 1 },
  urgentStrip: {
    position: "absolute", top: 0, right: 0, backgroundColor: theme.color.danger,
    paddingHorizontal: 7, paddingVertical: 2, borderBottomLeftRadius: theme.radius.sm,
  },
  urgentText: { color: "#fff", fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },
  cardChips: { flexDirection: "row", gap: 6, marginBottom: 6, flexWrap: "wrap" },
  miniChip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99, borderWidth: 1 },
  miniChipText: { fontSize: 10, fontWeight: "600" },
  instr: { fontSize: 12, color: theme.color.text, marginBottom: 6, lineHeight: 17 },
  empty: { padding: 32, alignItems: "center" },
  emptyTitle: { fontSize: 15, fontWeight: "600", color: theme.color.text, marginBottom: 6 },
  emptyBody: { fontSize: 13, color: theme.color.textMuted, textAlign: "center" },
});
