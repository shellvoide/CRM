import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Flat neutral palette (see app/globals.css for the source vars).
        bg: "rgb(var(--bg-ch) / <alpha-value>)",
        surface: "rgb(var(--surface-ch) / <alpha-value>)",
        "surface-2": "rgb(var(--surface-2-ch) / <alpha-value>)",
        "surface-3": "rgb(var(--surface-3-ch) / <alpha-value>)",
        muted: "rgb(var(--muted-ch) / <alpha-value>)",
        fg: "rgb(var(--fg-ch) / <alpha-value>)",
        accent: "rgb(var(--accent-ch) / <alpha-value>)",
        danger: "rgb(var(--danger-ch) / <alpha-value>)",
      },
      fontFamily: {
        mono: [
          "var(--font-mono)",
          "ui-monospace",
          "JetBrains Mono",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
        sans: [
          "var(--font-sans)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.3s ease-out both",
        blink: "blink 1.1s step-end infinite",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
