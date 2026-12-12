// hero.js
import { heroui } from "@heroui/react";

export default heroui({
  defaultTheme: "light",
  defaultExtendTheme: "light",
  themes: {
    light: {
      colors: {
        background: "#FFFFFF",
        foreground: "#0F172A",
        content1: "#FFFFFF",
        content2: "#F8FAFC",
        content3: "#F1F5F9",
        content4: "#E2E8F0",
        divider: "#E2E8F0",
        focus: "#1E293B",
        primary: {
          50: "#F8FAFC",
          100: "#F1F5F9",
          200: "#E2E8F0",
          300: "#CBD5E1",
          400: "#94A3B8",
          500: "#475569",
          600: "#1E293B",
          700: "#0F172A",
          800: "#0F172A",
          900: "#020617",
          DEFAULT: "#1E293B",
          foreground: "#FFFFFF",
        },
        secondary: {
          DEFAULT: "#F1F5F9",
          foreground: "#1E293B",
        },
        success: {
          DEFAULT: "#047857",
          foreground: "#FFFFFF",
        },
        warning: {
          DEFAULT: "#B45309",
          foreground: "#FFFFFF",
        },
        danger: {
          DEFAULT: "#DC2626",
          foreground: "#FFFFFF",
        },
      },
    },
  },
});
