import { Tabs } from "expo-router";
import { Text } from "react-native";
import { theme } from "../../lib/theme";

/**
 * Bottom tab bar — Inbox (pending work) / Riwayat (all letters)
 * / Buat (create) / Akun (profile).
 */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.color.primary,
        tabBarInactiveTintColor: theme.color.textMuted,
        tabBarStyle: { borderTopColor: theme.color.border, height: 64, paddingBottom: 8, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        headerStyle: { backgroundColor: theme.color.primary },
        headerTitleStyle: { color: "#fff" },
        headerTintColor: "#fff",
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inbox",
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📥</Text>,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "Riwayat",
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🗂️</Text>,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: "Buat",
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 26, color }}>＋</Text>,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Akun",
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>👤</Text>,
        }}
      />
    </Tabs>
  );
}
