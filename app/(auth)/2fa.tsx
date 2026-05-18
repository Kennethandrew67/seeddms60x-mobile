import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform,
  Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { verifyTotp } from "../../lib/api";
import { theme } from "../../lib/theme";

export default function TwoFactorScreen() {
  const router = useRouter();
  const { jwt } = useLocalSearchParams<{ jwt: string }>();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 200);
  }, []);

  async function submit() {
    if (!jwt) {
      setError("Token 2FA hilang — kembali ke login.");
      return;
    }
    if (code.replace(/\D/g, "").length !== 6) {
      setError("Masukkan tepat 6 digit OTP.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await verifyTotp(jwt, code);
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e?.message ?? "Verifikasi gagal.");
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  function onChange(v: string) {
    const digits = v.replace(/\D/g, "").slice(0, 6);
    setCode(digits);
    if (digits.length === 6) {
      Keyboard.dismiss();
      // Auto-submit when 6 digits entered
      setTimeout(submit, 60);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brandBox}>
            <View style={styles.shield}>
              <Text style={styles.shieldText}>🛡</Text>
            </View>
            <Text style={styles.title}>Verifikasi Two-Factor</Text>
            <Text style={styles.subtitle}>
              Masukkan kode 6-digit dari aplikasi authenticator (Google Authenticator, Authy, dll).
            </Text>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Kode 6-digit</Text>
            <TextInput
              ref={inputRef}
              value={code}
              onChangeText={onChange}
              keyboardType="number-pad"
              inputMode="numeric"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={6}
              placeholder="000000"
              placeholderTextColor="#cbd5e1"
              style={styles.otpInput}
              editable={!busy}
              autoFocus
            />
          </View>

          <Pressable
            onPress={submit}
            disabled={busy || code.length !== 6}
            style={({ pressed }) => [
              styles.btn,
              (busy || code.length !== 6) && { opacity: 0.5 },
              pressed && { opacity: 0.85 },
            ]}
          >
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Verifikasi</Text>}
          </Pressable>

          <Pressable onPress={() => router.replace("/(auth)/login")} style={styles.back}>
            <Text style={styles.backText}>← Kembali ke login</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.color.bg },
  scroll: { flexGrow: 1, padding: theme.spacing.lg, justifyContent: "center" },
  brandBox: { alignItems: "center", marginBottom: 24 },
  shield: {
    width: 70, height: 70, borderRadius: 18,
    backgroundColor: theme.color.primary, alignItems: "center", justifyContent: "center",
    marginBottom: 14,
    shadowColor: theme.color.primary, shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  shieldText: { fontSize: 30 },
  title: { fontSize: 18, fontWeight: "700", color: theme.color.text, marginBottom: 6 },
  subtitle: { fontSize: 13, color: theme.color.textMuted, textAlign: "center", maxWidth: 320, lineHeight: 19 },
  errorBox: {
    backgroundColor: "#fef2f2", borderColor: "#fecaca", borderWidth: 1,
    padding: 12, borderRadius: theme.radius.md, marginBottom: 14,
  },
  errorText: { color: "#991b1b", fontSize: 13 },
  field: { marginBottom: 16 },
  label: { fontSize: 12, fontWeight: "600", color: "#374151", marginBottom: 8, textAlign: "center" },
  otpInput: {
    borderWidth: 1, borderColor: "#d1d5db", borderRadius: theme.radius.lg,
    backgroundColor: "#fff", paddingVertical: 18,
    fontSize: 28, fontWeight: "600", letterSpacing: 8,
    textAlign: "center", color: theme.color.text,
    fontFamily: theme.font.mono,
  },
  btn: {
    backgroundColor: theme.color.primary, borderRadius: theme.radius.md,
    paddingVertical: 14, alignItems: "center",
  },
  btnText: { color: "#fff", fontSize: 15, fontWeight: "600", letterSpacing: 0.3 },
  back: { alignSelf: "center", marginTop: 22, padding: 8 },
  backText: { color: theme.color.textMuted, fontSize: 13 },
});
