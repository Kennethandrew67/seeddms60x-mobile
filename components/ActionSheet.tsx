import { useEffect, useState } from "react";
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform,
  Pressable, StyleSheet, Text, TextInput, View,
} from "react-native";
import { theme } from "../lib/theme";
import { fetchUsers, fetchUnits, PickerUser, PickerUnit, LetterAction } from "../lib/api";

export type ActionKind = "APPROVE" | "REJECT" | "DISPOSE" | "COMPLETE" | "MARK_READ";

type Props = {
  visible: boolean;
  kind: ActionKind;
  onClose: () => void;
  onSubmit: (payload: { action: LetterAction; note: string; target_user_id?: number; target_unit_id?: number }) => Promise<void>;
};

const META: Record<ActionKind, { title: string; action: LetterAction; color: string; needsTarget: boolean; noteRequired: boolean; submitLabel: string }> = {
  APPROVE:    { title: "Approve Surat",          action: "APPROVE",         color: theme.color.success, needsTarget: false, noteRequired: false, submitLabel: "Approve" },
  REJECT:     { title: "Reject Surat",           action: "REJECT",          color: theme.color.danger,  needsTarget: false, noteRequired: true,  submitLabel: "Reject" },
  DISPOSE:    { title: "Disposisi ke User/Unit", action: "DISPOSE",         color: theme.color.primary, needsTarget: true,  noteRequired: false, submitLabel: "Disposisi" },
  COMPLETE:   { title: "Tandai Selesai",         action: "COMPLETE",        color: theme.color.success, needsTarget: false, noteRequired: false, submitLabel: "Selesai" },
  MARK_READ:  { title: "Konfirmasi Sudah Baca",  action: "MARK_READ",       color: theme.color.info,    needsTarget: false, noteRequired: false, submitLabel: "Mark Read" },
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

  useEffect(() => {
    if (!visible) {
      // Reset state on close
      setNote(""); setTarget(null); setPickerOpen(null); setBusy(false); setError(null); setSearch("");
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
    if (meta.needsTarget && !target) {
      setError("Pilih target user atau unit.");
      return;
    }
    setError(null); setBusy(true);
    try {
      await onSubmit({
        action: meta.action,
        note: note.trim(),
        target_user_id: target?.kind === "user" ? target.id : undefined,
        target_unit_id: target?.kind === "unit" ? target.id : undefined,
      });
    } catch (e: any) {
      setError(e?.message ?? "Action gagal.");
    } finally {
      setBusy(false);
    }
  }

  const filteredUsers = users.filter((u) =>
    !search || u.fullName.toLowerCase().includes(search.toLowerCase()) || u.login.toLowerCase().includes(search.toLowerCase())
  );
  const filteredUnits = units.filter((u) =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={pickerOpen ? () => setPickerOpen(null) : onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.sheetWrap} pointerEvents="box-none">
        <View style={styles.sheet}>
          {/* Header */}
          <View style={[styles.header, { backgroundColor: meta.color }]}>
            <Text style={styles.headerTitle}>{meta.title}</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={styles.headerClose}>✕</Text>
            </Pressable>
          </View>

          <View style={styles.body}>
            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Target picker (only DISPOSE needs it) */}
            {meta.needsTarget && (
              <View style={styles.field}>
                <Text style={styles.label}>Tujuan disposisi</Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Pressable onPress={() => setPickerOpen("user")} style={[styles.pickerBtn, { flex: 1 }]}>
                    <Text style={styles.pickerBtnText} numberOfLines={1}>
                      {target?.kind === "user" ? `👤 ${target.label}` : "Pilih User…"}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => setPickerOpen("unit")} style={[styles.pickerBtn, { flex: 1 }]}>
                    <Text style={styles.pickerBtnText} numberOfLines={1}>
                      {target?.kind === "unit" ? `🏢 ${target.label}` : "Pilih Unit…"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Note input */}
            <View style={styles.field}>
              <Text style={styles.label}>
                Catatan / Instruksi {meta.noteRequired && <Text style={{ color: theme.color.danger }}>*</Text>}
              </Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                multiline
                numberOfLines={4}
                placeholder={
                  meta.action === "APPROVE" ? "(opsional) Catatan persetujuan…" :
                  meta.action === "REJECT" ? "Alasan ditolak / revisi yang diminta…" :
                  meta.action === "DISPOSE" ? "Instruksi untuk penerima…" :
                  "(opsional) Catatan…"
                }
                placeholderTextColor="#9ca3af"
                style={styles.textarea}
                editable={!busy}
              />
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={busy}
              style={({ pressed }) => [styles.submitBtn, { backgroundColor: meta.color }, (pressed || busy) && { opacity: 0.85 }]}
            >
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>{meta.submitLabel}</Text>}
            </Pressable>
          </View>

          {/* User/Unit picker overlay */}
          {pickerOpen && (
            <View style={styles.pickerOverlay}>
              <View style={styles.pickerHead}>
                <Text style={styles.pickerTitle}>{pickerOpen === "user" ? "Pilih User" : "Pilih Unit"}</Text>
                <Pressable onPress={() => setPickerOpen(null)}><Text style={styles.headerClose}>✕</Text></Pressable>
              </View>
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Cari…"
                placeholderTextColor="#9ca3af"
                style={styles.searchInput}
              />
              <FlatList
                data={pickerOpen === "user" ? filteredUsers : filteredUnits}
                keyExtractor={(it: any) => String(it.id)}
                renderItem={({ item }: any) => (
                  <Pressable
                    style={styles.pickerItem}
                    onPress={() => {
                      setTarget({
                        kind: pickerOpen,
                        id: item.id,
                        label: pickerOpen === "user" ? item.fullName : item.name,
                      });
                      setPickerOpen(null);
                      setSearch("");
                    }}
                  >
                    <Text style={styles.pickerItemPrimary}>
                      {pickerOpen === "user" ? item.fullName : item.name}
                    </Text>
                    <Text style={styles.pickerItemSub}>
                      {pickerOpen === "user" ? `@${item.login}` : item.code}
                    </Text>
                  </Pressable>
                )}
                ListEmptyComponent={() => (
                  <Text style={{ padding: 20, textAlign: "center", color: theme.color.textMuted }}>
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
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.4)" },
  sheetWrap: { position: "absolute", left: 0, right: 0, bottom: 0, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20,
    maxHeight: "92%", overflow: "hidden",
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16 },
  headerTitle: { color: "#fff", fontSize: 16, fontWeight: "700" },
  headerClose: { color: "#fff", fontSize: 20, fontWeight: "600" },
  body: { padding: 18 },
  field: { marginBottom: 14 },
  label: { fontSize: 12, fontWeight: "600", color: "#374151", marginBottom: 8 },
  textarea: {
    borderWidth: 1, borderColor: "#d1d5db", borderRadius: 10, padding: 12,
    fontSize: 14, color: theme.color.text, minHeight: 96, textAlignVertical: "top",
  },
  pickerBtn: {
    backgroundColor: "#f9fafb", borderWidth: 1, borderColor: "#d1d5db",
    borderRadius: 10, paddingVertical: 12, paddingHorizontal: 12,
  },
  pickerBtnText: { fontSize: 13, color: theme.color.text },
  errorBox: { backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca", padding: 10, borderRadius: 8, marginBottom: 12 },
  errorText: { color: "#991b1b", fontSize: 13 },
  submitBtn: { paddingVertical: 14, borderRadius: 10, alignItems: "center", marginTop: 6 },
  submitText: { color: "#fff", fontSize: 15, fontWeight: "700", letterSpacing: 0.3 },

  pickerOverlay: {
    position: "absolute", top: 56, left: 0, right: 0, bottom: 0, backgroundColor: "#fff",
  },
  pickerHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14, borderBottomWidth: 1, borderColor: theme.color.border, backgroundColor: theme.color.primary },
  pickerTitle: { color: "#fff", fontSize: 15, fontWeight: "600" },
  searchInput: {
    borderBottomWidth: 1, borderColor: theme.color.border,
    paddingHorizontal: 16, paddingVertical: 12, fontSize: 14,
  },
  pickerItem: { padding: 14, borderBottomWidth: 1, borderColor: theme.color.borderSoft },
  pickerItemPrimary: { fontSize: 14, fontWeight: "600", color: theme.color.text },
  pickerItemSub: { fontSize: 11.5, color: theme.color.textMuted, marginTop: 2 },
});
