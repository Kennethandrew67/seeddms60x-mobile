import { useCallback, useState } from "react";
import {
  ActivityIndicator, FlatList, Pressable, RefreshControl,
  ScrollView, StyleSheet, Text, View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { apiBase } from "../../lib/api";
import { loadSession } from "../../lib/auth";
import { theme } from "../../lib/theme";

type LetterListRow = {
  id: number;
  agenda_no: string;
  subject: string;
  status: string;
  priority: string;
  category_name: string;
  category_color: string;
  type_name: string;
  type_color: string;
  sender_name: string;
  creator_name: string;
  correspondence_date: string;
  is_creator: boolean;
  is_target: boolean;
};

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "#9ca3af", INTAKE: theme.color.info, IN_REVIEW: theme.color.warning,
  APPROVED: theme.color.success, IN_PROGRESS: theme.color.primary,
  COMPLETED: theme.color.success, REJECTED: theme.color.danger,
  REVISION: theme.color.warning, ARCHIVED: theme.color.textMuted,
};

const FILTERS = [
  { key: "ALL",        label: "Semua",       q: "" },
  { key: "DRAFT",      label: "Draft",       q: "&status=DRAFT" },
  { key: "IN_REVIEW",  label: "Review",      q: "&status=IN_REVIEW" },
  { key: "IN_PROGRESS",label: "Berjalan",    q: "&status=IN_PROGRESS" },
  { key: "COMPLETED",  label: "Selesai",     q: "&status=COMPLETED" },
  { key: "REJECTED",   label: "Ditolak",     q: "&status=REJECTED" },
];

export default function HistoryScreen() {
  const router = useRouter();
  const [items, setItems] = useState<LetterListRow[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (statusFilter: string) => {
    setError(null);
    try {
      const sess = await loadSession();
      const q = FILTERS.find((f) => f.key === statusFilter)?.q ?? "";
      const res = await fetch(`${apiBase}/out/out.LetterList.php?format=json${q}`, {
        headers: { Cookie: `mydms_session=${sess?.token ?? ""}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as LetterListRow[];
      setItems(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e?.message ?? "Gagal memuat.");
      setItems([]);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(filter); }, [filter, load]));

  return (
    <View style={styles.container}>
      {/* Filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipBar}>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {items === null ? (
        <View style={styles.center}><ActivityIndicator size="large" color={theme.color.primary} /></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => String(it.id)}
          contentContainerStyle={{ paddingVertical: 8 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => { setRefreshing(true); await load(filter); setRefreshing(false); }}
              colors={[theme.color.primary]}
            />
          }
          ListEmptyComponent={() => (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>{error ? "Gagal Memuat" : "Tidak Ada Surat"}</Text>
              <Text style={styles.emptyBody}>
                {error ?? `Belum ada surat dengan filter "${FILTERS.find((f) => f.key === filter)?.label}".`}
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
                <View style={[styles.miniChip, { backgroundColor: item.category_color }]}>
                  <Text style={styles.miniChipText}>{item.category_name}</Text>
                </View>
                {item.is_creator && (
                  <View style={[styles.miniChip, { backgroundColor: theme.color.primary }]}>
                    <Text style={styles.miniChipText}>Dibuat saya</Text>
                  </View>
                )}
                {item.is_target && (
                  <View style={[styles.miniChip, { backgroundColor: theme.color.accent }]}>
                    <Text style={[styles.miniChipText, { color: theme.color.primary }]}>Untuk saya</Text>
                  </View>
                )}
              </View>
              <View style={styles.cardFoot}>
                <Text style={styles.meta} numberOfLines={1}>{item.creator_name || item.sender_name}</Text>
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
  chipBar: { padding: 10, gap: 6, alignItems: "center" },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 7, marginRight: 6,
    borderRadius: theme.radius.pill, backgroundColor: "#fff",
    borderWidth: 1, borderColor: theme.color.border,
  },
  filterChipActive: { backgroundColor: theme.color.primary, borderColor: theme.color.primary },
  filterChipText: { color: theme.color.textMuted, fontSize: 12, fontWeight: "600" },
  filterChipTextActive: { color: "#fff" },
  card: {
    backgroundColor: "#fff", marginHorizontal: 12, marginBottom: 10,
    padding: 14, borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.color.border,
    overflow: "hidden",
  },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  agenda: { fontSize: 11, color: theme.color.textMuted, fontWeight: "600", letterSpacing: 0.3 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: theme.radius.pill },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "700", letterSpacing: 0.4 },
  subject: { fontSize: 14, fontWeight: "600", color: theme.color.text, marginBottom: 8 },
  cardChips: { flexDirection: "row", gap: 6, flexWrap: "wrap", marginBottom: 6 },
  miniChip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: theme.radius.pill },
  miniChipText: { color: "#fff", fontSize: 10, fontWeight: "700", letterSpacing: 0.3 },
  cardFoot: { flexDirection: "row", justifyContent: "space-between" },
  meta: { fontSize: 11.5, color: theme.color.textMuted, flex: 1 },
  urgentStrip: {
    position: "absolute", top: 0, right: 0, backgroundColor: theme.color.danger,
    paddingHorizontal: 7, paddingVertical: 2, borderBottomLeftRadius: theme.radius.sm,
  },
  urgentText: { color: "#fff", fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },
  empty: { padding: 32, alignItems: "center" },
  emptyTitle: { fontSize: 15, fontWeight: "600", color: theme.color.text, marginBottom: 6 },
  emptyBody: { fontSize: 13, color: theme.color.textMuted, textAlign: "center" },
});
