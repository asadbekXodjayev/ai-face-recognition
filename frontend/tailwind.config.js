/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
    },
    extend: {
      colors: {
        // biometric terminal palette
        void: "#080B14",
        panel: "rgba(13, 19, 33, 0.62)",
        cyan: {
          DEFAULT: "#00F5FF",
          glow: "rgba(0, 245, 255, 0.55)",
        },
        violet: {
          DEFAULT: "#BF5AF2",
          glow: "rgba(191, 90, 242, 0.5)",
        },
        signal: {
          ok: "#3DF58E",
          warn: "#FFC857",
          danger: "#FF5C7C",
        },
        border: "rgba(0, 245, 255, 0.14)",
        muted: "#5C6A82",
      },
      fontFamily: {
        mono: ['"Space Mono"', "ui-monospace", "monospace"],
        display: ['"Syne"', "ui-sans-serif", "system-ui"],
      },
      borderRadius: {
        lg: "1rem",
        md: "0.625rem",
      },
      boxShadow: {
        glow: "0 0 24px -4px rgba(0, 245, 255, 0.45)",
        "glow-violet": "0 0 24px -4px rgba(191, 90, 242, 0.45)",
        panel: "inset 0 1px 0 rgba(255,255,255,0.04), 0 24px 60px -30px rgba(0,0,0,0.9)",
      },
      keyframes: {
        scanline: {
          "0%": { transform: "translateY(-100%)", opacity: "0" },
          "10%": { opacity: "0.9" },
          "90%": { opacity: "0.9" },
          "100%": { transform: "translateY(100%)", opacity: "0" },
        },
        "pulse-ring": {
          "0%, 100%": { opacity: "0.65" },
          "50%": { opacity: "1" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        flicker: {
          "0%, 100%": { opacity: "1" },
          "92%": { opacity: "1" },
          "94%": { opacity: "0.4" },
          "96%": { opacity: "1" },
        },
      },
      animation: {
        scanline: "scanline 3.4s linear infinite",
        "pulse-ring": "pulse-ring 1.6s ease-in-out infinite",
        "fade-in": "fade-in 0.4s ease-out both",
        flicker: "flicker 6s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
