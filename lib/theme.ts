/**
 * Mandiri Taspen brand tokens — mirrors the web app's enterprise design
 * system. Polished palette w/ nuanced shades, semantic tokens, shadow
 * presets, and spacing scale tuned for banking-grade mobile UX.
 */
export const theme = {
  color: {
    // Navy primary scale
    primary: "#003D7A",
    primary50: "#E8F0F8",
    primary100: "#C9DCEC",
    primary200: "#A8C2E0",
    primary700: "#002D5C",
    primary900: "#001F4D",

    // Gold accent (signature workflow)
    accent: "#FFAB00",
    accent50: "#FFF8E1",
    accent100: "#FFE9B3",
    accent600: "#E69500",
    accent700: "#BF7C00",

    // Surfaces
    bg: "#f6f8fb",
    bgSubtle: "#fafbfc",
    surface: "#ffffff",
    surfaceAlt: "#f9fafb",

    // Borders
    border: "#e5e7eb",
    borderSoft: "#eef2f7",
    borderStrong: "#d1d5db",

    // Text
    text: "#0f172a",
    textStrong: "#111827",
    textBody: "#374151",
    textMuted: "#6b7280",
    textFaint: "#9ca3af",

    // Semantic
    danger: "#dc2626",
    danger50: "#fef2f2",
    danger100: "#fecaca",
    warning: "#f59e0b",
    warning50: "#fffbeb",
    warning100: "#fde68a",
    warning700: "#b45309",
    success: "#10b981",
    success50: "#ecfdf5",
    success100: "#a7f3d0",
    success700: "#047857",
    info: "#0891b2",
    info50: "#ecfeff",
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    "2xl": 32,
  },
  radius: {
    xs: 4,
    sm: 6,
    md: 10,
    lg: 14,
    xl: 18,
    pill: 999,
  },
  shadow: {
    sm: { shadowColor: "#0f172a", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
    md: { shadowColor: "#0f172a", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3 },
    lg: { shadowColor: "#0f172a", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 6 },
  },
  font: {
    base: "System",
    mono: "Menlo",
    sizes: {
      xs: 10.5,
      sm: 11.5,
      base: 13,
      md: 14,
      lg: 16,
      xl: 18,
      "2xl": 22,
    },
    weight: {
      regular: "400" as const,
      medium: "500" as const,
      semibold: "600" as const,
      bold: "700" as const,
      heavy: "800" as const,
    },
  },
} as const;

export type Theme = typeof theme;
