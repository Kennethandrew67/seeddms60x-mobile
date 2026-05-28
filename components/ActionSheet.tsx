import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform,
  Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { theme } from "../lib/theme";
import { fetchUsers, fetchUnits, PickerUser, PickerUnit, LetterAction } from "../lib/api";
import { SignaturePad, SignaturePadHandle } from "./SignaturePad";

export type ActionKind = "APPROVE" | "REJECT" | "DISPOSE" | "FORWARD" | "COMPLETE" | "MARK_READ";

type SubmitPayload = {
  action: LetterAction;
  note: string;
  target_user_id?: number;
  target_unit_id?: number;
  signature_text?: string;
  signature_image_b64?: string;
};

type Props = {
  visible: boolean;
  kind: ActionKind;
  onClose: () => void;
  onSubmit: (payload: SubmitPayload) => Promise<void>;
};

type Meta = {
  title: string;
  subtitle: string;
  action: LetterAction;
  color: string;
  icon: string;
  needsUserTarget: boolean;
  needsUnitTarget: boolean;
  noteRequired: boolean;
  notePlaceholder: string;
  submitLabel: string;
  needsSignature: boolean;
};

const META: Record<ActionKind, Meta> = {
  APPROVE: {
    title: "Approve Surat",
    subtitle: "Setujui surat & teruskan ke alur berikutnya",
    action: "APPROVE",
    color: theme.color.success,
    icon: "✓",
    needsUserTarget: false,
    needsUnitTarget: false,
    noteRequired: false,
    notePlaceholder: "Catatan persetujuan (opsional)…",
    submitLabel: "Approve",
    needsSignature: true,
  },
  REJECT: {
    title: "Reject Surat",
    subtitle: "Tolak surat dengan alasan",
    action: "REJECT",
    color: theme.color.danger,
    icon: "✕",
    needsUserTarget: false,
    needsUnitTarget: false,
    noteRequired: true,
    notePlaceholder: "Alasan ditolak / revisi yang diminta…",
    submitLabel: "Reject",
    needsSignature: true,
  },
  DISPOSE: {
    title: "Disposisi",
    subtitle: "Tugaskan ke user atau unit lain",
    action: "DISPOSE",
    color: theme.color.primary,
    icon: "→",
    needsUserTarget: true,
    needsUnitTarget: true,
    noteRequired: false,
    notePlaceholder: "Instruksi/arahan untuk penerima…",
    submitLabel: "Disposisi",
    needsSignature: false,
  },
  FORWARD: {
    title: "Teruskan (Forward)",
    subtitle: "Kirim ke pejabat selevel untuk pertimbangan",
    action: "FORWARD",
    color: theme.color.info,
    icon: "↗",
    needsUserTarget: true,
    needsUnitTarget: false,
    noteRequired: false,
    notePlaceholder: "Catatan untuk yang menerima forward…",
    submitLabel: "Forward",
    needsSignature: false,
  },
  COMPLETE: {
    title: "Tandai Selesai",
    subtitle: "Mark surat sebagai sudah ditindaklanjuti",
    action: "COMPLETE",
    color: theme.color.success,
    icon: "★",
    needsUserTarget: false,
    needsUnitTarget: false,
    noteRequired: false,
    notePlaceholder: "Catatan penyelesaian (opsional)…",
    submitLabel: "Selesai",
    needsSignature: false,
  },
  MARK_READ: {
    title: "Konfirmasi Sudah Baca",
    subtitle: "Untuk surat informational (FYI)",
    action: "MARK_READ",
    color: theme.color.info,
    icon: "👁",
    needsUserTarget: false,
    needsUnitTarget: false,
    noteRequired: false,
    notePlaceholder: "(opsional) Catatan…",
    submitLabel: "Tandai Baca",
    needsSignature: false,
  },
};

export default function ActionSheet({ visible, kind, onClose, onSubmit }: Props) {
  const meta = META[kind];
  const [note, setNote] = useState("");
  const [target, setTarget] = useState<{ kind: "user" | "unit"; id: number; label: string } | null>(null);
  const [pickerOpen, setPickerOpen] = useState<"user" | "unit" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [users, setUsers] = useState<PickerUser[]>([]);
  const [units, setUnits] = useState<PickerUnit[]>([]);
  const [search, setSearch] = useState("");
  const [signTyped, setSignTyped] = useState("");
  const [showSignature, setShowSignature] = useState(false);
  const sigRef = useRef<SignaturePadHandle | null>(null);

  useEffect(() => {
    if (!visible) {
      setNote(""); setTarget(null); setPickerOpen(null); setBusy(false);
      setError(null); setSearch(""); setSignTyped(""); setShowSignature(false);
    }
  }, [visible]);

  useEffect(() => {
    if (pickerOpen === "user" && users.length === 0) {
      fetchUsers().then(setUsers).catch(() => {});
    }
    if (pickerOpen === "unit" && units.length === 0) {
      fetchUnits().then(setUnits).catch(() => {});
    }
  }, [pickerOpen]);

  async function handleSubmit() {
    if (meta.noteRequired && note.trim().length < 3) {
      setError("Catatan wajib (minimal 3 huruf) untuk action ini.");
      return;
    }
    if ((meta.needsUserTarget || meta.needsUnitTarget) && !target) {
      setError(meta.needsUserTarget && meta.needsUnitTarget
        ? "Pilih target user atau unit."
        : meta.needsUserTarget ? "Pilih user target." : "Pilih unit target.");
      return;
    }

    let drawnSig = "";
    if (meta.needsSignature && showSignature && sigRef.current) {
      try { drawnSig = await sigRef.current.capture(); } catch { drawnSig = ""; }
    }

    setError(null); setBusy(true);
    try {
      await onSubmit({
        action: meta.action,
        note: note.trim(),
        target_user_id: target?.kind === "user" ? target.id : undefined,
        target_unit_id: target?.kind === "unit" ? target.id : undefined,
        signature_text: meta.needsSignature && signTyped.trim() ? signTyped.trim() : undefined,
        signature_image_b64: drawnSig || undefined,
      });
    } catch (e: any) {
      setError(e?.message ?? "Action gagal.");
    } finally {
      setBusy(false);
    }
  }

  const filteredUsers = useMemo(() => users.filter((u) =>
    !search || u.fullName.toLowerCase().includes(search.toLowerCase()) || u.login.toLowerCase().includes(search.toLowerCase())
  ), [users, search]);
  const filteredUnits = useMemo(() => units.filter((u) =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.code.toLowerCase().includes(search.toLowerCase())
  ), [units, search]);

  const targetButtons = meta.needsUserTarget || meta.needsUnitTarget;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={pickerOpen ? () => setPickerOpen(null) : onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.sheetWrap} pointerEvents="box-none">
        <View style={styles.sheet}>
          {/* Header */}
          <View style={[styles.header, { backgroundColor: meta.color }]}>
            <View style={styles.headerIcon}>
              <Text style={styles.headerIconText}>{meta.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>{meta.title}</Text>
              <Text style={styles.headerSubtitle}>{meta.subtitle}</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10} style={styles.headerCloseBtn}>
              <Text style={styles.headerClose}>✕</Text>
            </Pressable>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorIcon}>⚠</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Target picker */}
            {targetButtons && (
              <View style={styles.field}>
                <Text style={styles.label}>
                  Tujuan <Text style={styles.required}>*</Text>
                </Text>
                <View style={styles.pickerRow}>
                  {meta.needsUserTarget && (
                    <Pressable
                      onPress={() => setPickerOpen("user")}
                      style={({ pressed }) => [
                        styles.pickerBtn,
                        target?.kind === "user" && styles.pickerBtnActive,
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <Text style={styles.pickerBtnIcon}>👤</Text>
                      <Text style={[styles.pickerBtnText, target?.kind === "user" && styles.pickerBtnTextActive]} numberOfLines={1}>
                        {target?.kind === "user" ? target.label : "Pilih User…"}
                      </Text>
                    </Pressable>
                  )}
                  {meta.needsUnitTarget && (
                    <Pressable
                      onPress={() => setPickerOpen("unit")}
                      style={({ pressed }) => [
                        styles.pickerBtn,
                        target?.kind === "unit" && styles.pickerBtnActive,
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <Text style={styles.pickerBtnIcon}>🏢</Text>
                      <Text style={[styles.pickerBtnText, target?.kind === "unit" && styles.pickerBtnTextActive]} numberOfLines={1}>
                        {target?.kind === "unit" ? target.label : "Pilih Unit…"}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            )}

            {/* Note input */}
            <View style={styles.field}>
              <Text style={styles.label}>
                Catatan / Instruksi{" "}
                {meta.noteRequired ? <Text style={styles.required}>*</Text> : <Text style={styles.optional}>(opsional)</Text>}
              </Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                multiline
                numberOfLines={4}
                placeholder={meta.notePlaceholder}
                placeholderTextColor={theme.color.textFaint}
                style={styles.textarea}
                editable={!busy}
              />
            </View>

            {/* Signature for APPROVE/REJECT */}
            {meta.needsSignature && (
              <View style={styles.field}>
                <Pressable
                  onPress={() => setShowSignature((v) => !v)}
                  style={({ pressed }) => [styles.signToggle, pressed && { opacity: 0.85 }]}
                >
                  <Text style={styles.signToggleIcon}>{showSignature ? "▾" : "▸"}</Text>
                  <Text style={styles.signToggleText}>
                    {showSignature ? "Sembunyikan tanda tangan" : "Tambahkan tanda tangan digital"}
                  </Text>
                  <View style={styles.signBadge}>
                    <Text style={styles.signBadgeText}>OPSIONAL</Text>
                  </View>
                </Pressable>
                {showSignature && (
                  <View style={styles.signWrap}>
                    <SignaturePad
                      ref={sigRef}
                      typed={signTyped}
                      onTypedChange={setSignTyped}
                    />
                  </View>
                )}
              </View>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={busy}
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: meta.color },
                (pressed || busy) && { opacity: 0.85 },
              ]}
            >
              {busy ? <ActivityIndicator color="#fff" /> : (
                <>
                  <Text style={styles.submitIcon}>{meta.icon}</Text>
                  <Text style={styles.submitText}>{meta.submitLabel}</Text>
                </>
              )}
            </Pressable>
          </ScrollView>

          {/* User/Unit picker overlay */}
          {pickerOpen && (
            <View style={styles.pickerOverlay}>
              <View style={styles.pickerHead}>
                <Text style={styles.pickerTitle}>{pickerOpen === "user" ? "👤 Pilih User" : "🏢 Pilih Unit"}</Text>
                <Pressable onPress={() => setPickerOpen(null)} hitSlop={10}>
                  <Text style={styles.headerClose}>✕</Text>
                </Pressable>
              </View>
              <View style={styles.searchWrap}>
                <Text style={styles.searchIcon}>🔍</Text>
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder={pickerOpen === "user" ? "Cari nama atau login…" : "Cari nama atau code…"}
                  placeholderTextColor={theme.color.textFaint}
                  style={styles.searchInput}
                  autoFocus
                />
              </View>
              <FlatList
                data={pickerOpen === "user" ? filteredUsers : filteredUnits}
                keyExtractor={(it: any) => String(it.id)}
                renderItem={({ item }: any) => (
                  <Pressable
                    style={({ pressed }) => [styles.pickerItem, pressed && { backgroundColor: theme.color.primary50 }]}
                    onPress={() => {
                      setTarget({
                        kind: pickerOpen!,
                        id: item.id,
                        label: pickerOpen === "user" ? item.fullName : item.name,
                      });
                      setPickerOpen(null);
                      setSearch("");
                    }}
                  >
                    <View style={styles.pickerItemAvatar}>
                      <Text style={styles.pickerItemAvatarText}>
                        {pickerOpen === "user" ? "👤" : "🏢"}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pickerItemPrimary} numberOfLines={1}>
                        {pickerOpen === "user" ? item.fullName : item.name}
                      </Text>
                      <Text style={styles.pickerItemSub} numberOfLines={1}>
                        {pickerOpen === "user" ? `@${item.login}` : `${item.code}${item.type ? " · " + item.type : ""}`}
                      </Text>
                    </View>
                  </Pressable>
                )}
                ListEmptyComponent={() => (
                  <Text style={styles.emptyText}>
                    {users.length === 0 && units.length === 0 ? "Loading…" : "Tidak ada hasil."}
                  </Text>
                )}
              />
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.45)" },
  sheetWrap: { position: "absolute", left: 0, right: 0, bottom: 0, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: theme.color.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: "94%",
    overflow: "hidden",
    ...theme.shadow.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerIconText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  headerTitle: { color: "#fff", fontSize: 16, fontWeight: "700", letterSpacing: 0.2 },
  headerSubtitle: { color: "rgba(255,255,255,0.88)", fontSize: 11.5, fontWeight: "500", marginTop: 2 },
  headerCloseBtn: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  headerClose: { color: "#fff", fontSize: 22, fontWeight: "600" },

  body: { paddingHorizontal: 18, paddingTop: 18 },
  field: { marginBottom: 16 },
  label: { fontSize: 11.5, fontWeight: "700", color: theme.color.textBody, letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 8 },
  required: { color: theme.color.danger },
  optional: { color: theme.color.textFaint, fontWeight: "500", textTransform: "none", letterSpacing: 0 },

  textarea: {
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
    backgroundColor: theme.color.surfaceAlt,
    borderRadius: theme.radius.md,
    padding: 12,
    fontSize: 14,
    lineHeight: 20,
    color: theme.color.text,
    minHeight: 96,
    textAlignVertical: "top",
  },

  pickerRow: { flexDirection: "row", gap: 8 },
  pickerBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: theme.color.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.md,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  pickerBtnActive: {
    backgroundColor: theme.color.primary50,
    borderColor: theme.color.primary,
  },
  pickerBtnIcon: { fontSize: 14 },
  pickerBtnText: { flex: 1, fontSize: 13, color: theme.color.text, fontWeight: "500" },
  pickerBtnTextActive: { color: theme.color.primary, fontWeight: "700" },

  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: theme.color.danger50,
    borderWidth: 1,
    borderColor: theme.color.danger100,
    borderLeftWidth: 4,
    borderLeftColor: theme.color.danger,
    padding: 12,
    borderRadius: theme.radius.md,
    marginBottom: 14,
    gap: 8,
  },
  errorIcon: { color: theme.color.danger, fontSize: 16, fontWeight: "700" },
  errorText: { color: "#7f1d1d", fontSize: 13, fontWeight: "500", flex: 1, lineHeight: 18 },

  signToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: theme.color.accent50,
    borderWidth: 1,
    borderColor: theme.color.accent100,
    borderRadius: theme.radius.md,
  },
  signToggleIcon: { color: theme.color.accent700, fontSize: 11, fontWeight: "800" },
  signToggleText: { flex: 1, color: theme.color.accent700, fontSize: 12.5, fontWeight: "600" },
  signBadge: { backgroundColor: theme.color.accent, paddingHorizontal: 7, paddingVertical: 2, borderRadius: theme.radius.pill },
  signBadgeText: { color: "#fff", fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },
  signWrap: { marginTop: 12, padding: 14, backgroundColor: theme.color.bgSubtle, borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.color.borderSoft },

  submitBtn: {
    flexDirection: "row",
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 6,
    ...theme.shadow.md,
  },
  submitIcon: { color: "#fff", fontSize: 16, fontWeight: "800" },
  submitText: { color: "#fff", fontSize: 15, fontWeight: "700", letterSpacing: 0.4 },

  pickerOverlay: { position: "absolute", top: 64, left: 0, right: 0, bottom: 0, backgroundColor: theme.color.surface },
  pickerHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    backgroundColor: theme.color.primary,
  },
  pickerTitle: { color: "#fff", fontSize: 15, fontWeight: "700", letterSpacing: 0.2 },
  searchWrap: { flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderColor: theme.color.border, paddingHorizontal: 14, gap: 8, backgroundColor: theme.color.bgSubtle },
  searchIcon: { fontSize: 13, color: theme.color.textFaint },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: theme.color.text },

  pickerItem: { flexDirection: "row", alignItems: "center", padding: 12, gap: 12, borderBottomWidth: 1, borderColor: theme.color.borderSoft },
  pickerItemAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.color.primary50, alignItems: "center", justifyContent: "center" },
  pickerItemAvatarText: { fontSize: 16 },
  pickerItemPrimary: { fontSize: 14, fontWeight: "600", color: theme.color.text },
  pickerItemSub: { fontSize: 11.5, color: theme.color.textMuted, marginTop: 2 },
  emptyText: { padding: 24, textAlign: "center", color: theme.color.textMuted, fontSize: 13 },
});
