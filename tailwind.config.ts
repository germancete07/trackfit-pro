import type { Config } from "tailwindcss";

/** Token semántico: cambia solo con .dark (ver app/globals.css) y admite opacidad. */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: token("canvas"),
        surface: { DEFAULT: token("surface"), 2: token("surface-2") },
        line: { DEFAULT: "var(--line)", strong: "var(--line-strong)" },
        ink: { DEFAULT: token("ink"), muted: token("ink-muted") },
        // fill = fondo de acción (texto blanco); DEFAULT = texto e íconos
        accent: { DEFAULT: token("accent"), fill: token("accent-fill"), "fill-hover": token("accent-fill-hover") },
        success: token("success"),
        warning: token("warning"),
        danger: token("danger"),
        brand: {
          50:  "#EEEDF9",
          100: "#CCCAF0",
          200: "#AAA7E7",
          300: "#8884DE",
          400: "#6661D5",
          500: "#534AB7",
          600: "#4239A3",
          700: "#322B8F",
          800: "#221D7B",
          900: "#120E67",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
