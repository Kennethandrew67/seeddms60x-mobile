import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { login } from "../../lib/api";
import { theme } from "../../lib/theme";

export default function LoginScreen() {
  const router = useRouter();
  const [loginName, setLoginName] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setError(null);
    if (!loginName.trim() || !password) {
      setError("Username dan password wajib diisi.");
      return;
    }
    setBusy(true);
    try {
      const result = await login(loginName.trim(), password);
      if (result.kind === "needs2fa") {
        router.replace({ pathname: "/(auth)/2fa", params: { jwt: result.jwt } });
      } else {
        router.replace("/(tabs)");
      }
    } catch (e: any) {
      setError(e?.message ?? "Login gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brandBox}>
            <View style={styles.logoChip}>
              <Text style={styles.logoChipText}>M</Text>
            </View>
            <Text style={styles.brandTitle}>E-Office Mandiri Taspen</Text>
            <Text style={styles.brandSub}>Masuk untuk melanjutkan</Text>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Username</Text>
            <TextInput
              value={loginName}
              onChangeText={setLoginName}
              autoCapitalize="none"
              autoComplete="username"
              autoCorrect={false}
              placeholder="mis. eko.nugroho"
              placeholderTextColor="#9ca3af"
              style={styles.input}
              editable={!busy}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <View style={{ position: "relative" }}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPwd}
                autoCapitalize="none"
                autoComplete="password"
                placeholder="••••••••"
                placeholderTextColor="#9ca3af"
                style={[styles.input, { paddingRight: 64 }]}
                editable={!busy}
                onSubmitEditing={handleSubmit}
              />
              <Pressable onPress={() => setShowPwd((v) => !v)} style={styles.pwdToggle} disabled={busy}>
                <Text style={styles.pwdToggleText}>{showPwd ? "Sembunyi" : "Tampil"}</Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={handleSubmit}
            disabled={busy}
            style={({ pressed }) => [styles.submitBtn, (pressed || busy) && { opacity: 0.85 }]}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>Masuk</Text>
            )}
          </Pressable>

          <Text style={styles.footer}>
            v0.1 — terhubung ke {require("../../lib/api").apiBase}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.color.bg },
  scroll: { flexGrow: 1, padding: theme.spacing.lg, justifyContent: "center" },
  brandBox: { alignItems: "center", marginBottom: 28 },
  logoChip: {
    width: 64, height: 64, borderRadius: 16, backgroundColor: theme.color.accent,
    alignItems: "center", justifyContent: "center", marginBottom: 14,
  },
  logoChipText: { color: theme.color.primary, fontSize: 32, fontWeight: "800" },
  brandTitle: { fontSize: 18, fontWeight: "700", color: theme.color.text },
  brandSub: { fontSize: 13, color: theme.color.textMuted, marginTop: 2 },
  errorBox: {
    backgroundColor: "#fef2f2", borderColor: "#fecaca", borderWidth: 1,
    padding: 12, borderRadius: theme.radius.md, marginBottom: 14,
  },
  errorText: { color: "#991b1b", fontSize: 13 },
  field: { marginBottom: 14 },
  label: { fontSize: 12, fontWeight: "600", color: "#374151", marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: "#d1d5db", borderRadius: theme.radius.md,
    backgroundColor: "#fff", paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: theme.color.text,
  },
  pwdToggle: {
    position: "absolute", right: 8, top: 8, paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 6,
  },
  pwdToggleText: { color: theme.color.primary, fontSize: 12, fontWeight: "600" },
  submitBtn: {
    backgroundColor: theme.color.primary, borderRadius: theme.radius.md,
    paddingVertical: 14, alignItems: "center", marginTop: 6,
    shadowColor: theme.color.primary, shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  submitText: { color: "#fff", fontSize: 15, fontWeight: "600", letterSpacing: 0.3 },
  footer: { textAlign: "center", color: theme.color.textMuted, fontSize: 11, marginTop: 24 },
});
