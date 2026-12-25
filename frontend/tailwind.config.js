/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "surface": "#FFFFFF",
        "surface-subtle": "#F8FAF6",
        "surface-card": "#F4F6F0",
        "surface-leaf": "#F0F5EC",
        "brand-dark": "#2A441B",
        "brand-darker": "#1F3314",
        "brand-forest": "#324913",
        "brand-leaf": "#558B2F",
        "brand-leaf-light": "#709E38",
        "brand-teal": "#061A29",
        "brand-teal-dark": "#031A31",
        "border-neutral": "#E2E8DF",
        "border-subtle": "#E5EAE2",
        "on-surface": "#131F0D",
        "on-surface-variant": "#43483E",
        "muted-text": "#5F6959",
      },
      fontFamily: {
        display: ["'Plus Jakarta Sans'", "sans-serif"],
        brand: ["'Cinzel'", "Georgia", "serif"],
        body: ["Inter", "sans-serif"],
        sans: ["Inter", "sans-serif"],
      },
      boxShadow: {
        subtle: "0 2px 10px rgba(42, 68, 27, 0.04)",
        card: "0 4px 20px -2px rgba(42, 68, 27, 0.06)",
        hover: "0 12px 28px -4px rgba(42, 68, 27, 0.12)",
      },
    },
  },
  plugins: [],
};
