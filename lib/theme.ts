/**
 * Mandiri Taspen brand tokens — mirrors the web app's Round 5 brand
 * palette so the mobile app feels like one product with the web shell.
 */
export const theme = {
  color: {
    primary: "#003D7A",
    primary900: "#001F4D",
    primary50: "#E8F0F8",
    accent: "#FFAB00",
    accent600: "#E69500",
    bg: "#f6f8fb",
    surface: "#ffffff",
    border: "#e5e7eb",
    borderSoft: "#eef2f7",
    text: "#0f172a",
    textMuted: "#6b7280",
    danger: "#dc2626",
    warning: "#f59e0b",
    success: "#10b981",
    info: "#0891b2",
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 14,
    lg: 20,
    xl: 28,
  },
  radius: {
    sm: 6,
    md: 10,
    lg: 14,
    pill: 999,
  },
  font: {
    base: "System",
    mono: "Menlo",
  },
} as const;

export type Theme = typeof theme;
