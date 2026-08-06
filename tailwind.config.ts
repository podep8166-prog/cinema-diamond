import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#09090B",
        surface: "#111114",
        card: "#18181B",
        primary: "#8B5CF6",
        "primary-hover": "#A855F7",
        text: "#F5F5F5",
        silver: "#A1A1AA",
        muted: "#71717A",
        danger: "#EF4444",
        success: "#22C55E",
      },
      borderColor: {
        DEFAULT: "rgba(255,255,255,.08)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
    },
  },
  plugins: [],
};
export default config;
