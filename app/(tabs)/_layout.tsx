import { Tabs } from "expo-router";
import { theme } from "../../lib/theme";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.color.primary,
        tabBarInactiveTintColor: theme.color.textMuted,
        tabBarStyle: { borderTopColor: theme.color.border },
        headerStyle: { backgroundColor: theme.color.primary },
        headerTitleStyle: { color: "#fff" },
        headerTintColor: "#fff",
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Inbox" }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: "Akun" }}
      />
    </Tabs>
  );
}
