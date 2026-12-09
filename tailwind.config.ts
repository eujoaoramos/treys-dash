import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0b0b0d",
        panel: "#141417",
        border: "#232327",
        accent: "#7f77dd",
        muted: "#8a8a8f",
        // Tema escuro do portal do cliente (estilo "Opal"). Os valores ficam em
        // variáveis CSS (globals.css → .portal-theme) pra trocar a identidade
        // visual num lugar só quando chegarem as cores da agência.
        p: {
          bg: "rgb(var(--p-bg) / <alpha-value>)",
          surface: "rgb(var(--p-surface) / var(--p-surface-a))",
          surface2: "rgb(var(--p-surface) / var(--p-surface2-a))",
          line: "rgb(var(--p-line) / var(--p-line-a))",
          "line-strong": "rgb(var(--p-line) / var(--p-line-strong-a))",
          fg: "rgb(var(--p-fg) / <alpha-value>)",
          fg2: "rgb(var(--p-fg2) / <alpha-value>)",
          muted: "rgb(var(--p-muted) / <alpha-value>)",
          subtle: "rgb(var(--p-subtle) / <alpha-value>)",
          accent: "rgb(var(--p-accent) / <alpha-value>)",
          "accent-fg": "rgb(var(--p-accent-fg) / <alpha-value>)",
          "accent-soft": "rgb(var(--p-accent) / 0.16)",
        },
      },
      borderRadius: {
        card: "12px",
      },
    },
  },
  plugins: [],
};

export default config;
