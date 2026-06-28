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
        // Terminal-dark palette (see app/globals.css for the source vars).
        // Channel-based tokens accept Tailwind's `/opacity` modifier.
        bg: "rgb(var(--bg-ch) / <alpha-value>)",
        surface: "rgb(var(--surface-ch) / <alpha-value>)",
        "surface-2": "rgb(var(--surface-2-ch) / <alpha-value>)",
        muted: "rgb(var(--muted-ch) / <alpha-value>)",
        fg: "rgb(var(--fg-ch) / <alpha-value>)",
        accent: "rgb(var(--accent-ch) / <alpha-value>)",
        cyan: "rgb(var(--cyan-ch) / <alpha-value>)",
        warn: "rgb(var(--warn-ch) / <alpha-value>)",
        danger: "rgb(var(--danger-ch) / <alpha-value>)",
        // Full-color tokens (no alpha modifier expected).
        border: "var(--border)",
        "border-strong": "var(--border-strong)",
        "accent-dim": "var(--accent-dim)",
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
      boxShadow: {
        glow: "0 0 0 1px var(--accent-dim), 0 0 24px -4px var(--accent-glow)",
        "glow-sm": "0 0 16px -6px var(--accent-glow)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0" },
        },
        "pulse-ring": {
          "0%": { boxShadow: "0 0 0 0 var(--accent-glow)" },
          "70%": { boxShadow: "0 0 0 8px transparent" },
          "100%": { boxShadow: "0 0 0 0 transparent" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.4s ease-out both",
        blink: "blink 1.1s step-end infinite",
        "pulse-ring": "pulse-ring 1.8s ease-out infinite",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
