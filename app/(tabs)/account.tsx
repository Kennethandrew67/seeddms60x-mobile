import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { loadSession, StoredUser } from "../../lib/auth";
import { logout, apiBase } from "../../lib/api";
import { theme } from "../../lib/theme";

export default function AccountScreen() {
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const sess = await loadSession();
      if (sess) setUser(sess.user);
    })();
  }, []);

  async function handleLogout() {
    Alert.alert("Logout", "Yakin mau keluar?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          setBusy(true);
          await logout();
          router.replace("/(auth)/login");
        },
      },
    ]);
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.color.primary} />
      </View>
    );
  }

  const initial = user.fullName.charAt(0).toUpperCase();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <Text style={styles.name}>{user.fullName}</Text>
        <Text style={styles.login}>@{user.login}</Text>
        {user.isAdmin && (
          <View style={styles.adminBadge}>
            <Text style={styles.adminBadgeText}>ADMIN</Text>
          </View>
        )}
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaLabel}>Connected to</Text>
        <Text style={styles.metaValue} numberOfLines={1}>{apiBase}</Text>
      </View>

      <Pressable
        onPress={handleLogout}
        disabled={busy}
        style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.85 }]}
      >
        <Text style={styles.logoutText}>{busy ? "Keluar..." : "Logout"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.bg, padding: 18 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: {
    backgroundColor: "#fff", borderRadius: theme.radius.lg, padding: 24,
    alignItems: "center", borderWidth: 1, borderColor: theme.color.border,
  },
  avatar: {
    width: 88, height: 88, borderRadius: 44, backgroundColor: theme.color.primary,
    alignItems: "center", justifyContent: "center", marginBottom: 14,
  },
  avatarText: { color: theme.color.accent, fontSize: 36, fontWeight: "800" },
  name: { fontSize: 18, fontWeight: "700", color: theme.color.text },
  login: { fontSize: 13, color: theme.color.textMuted, marginTop: 4 },
  adminBadge: {
    marginTop: 10, paddingHorizontal: 12, paddingVertical: 4,
    backgroundColor: theme.color.accent, borderRadius: theme.radius.pill,
  },
  adminBadgeText: { color: theme.color.primary, fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  metaRow: {
    marginTop: 18, padding: 14, backgroundColor: "#fff",
    borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.color.border,
  },
  metaLabel: { fontSize: 11, color: theme.color.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  metaValue: { fontSize: 13, color: theme.color.text, marginTop: 4, fontFamily: theme.font.mono },
  logoutBtn: {
    marginTop: 24, paddingVertical: 14, backgroundColor: "#fff",
    borderRadius: theme.radius.md, borderWidth: 1, borderColor: "#fecaca", alignItems: "center",
  },
  logoutText: { color: theme.color.danger, fontSize: 15, fontWeight: "600" },
});
