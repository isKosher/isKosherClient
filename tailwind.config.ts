import type { Config } from "tailwindcss";

/**
 * isKosher design tokens.
 *
 * Palette "Midnight & Gilt": warm ivory neutrals, midnight navy (primary),
 * antique gold (accent), charcoal ink,
 * plus the three kashrut food categories (meat / dairy / parve) and certificate
 * status colors. All raw values live as CSS variables in `src/app/globals.css`.
 */
const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" },
      screens: { "2xl": "1320px" },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "Segoe UI", "Arial", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "Georgia", "serif"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          hover: "hsl(var(--primary-hover))",
          tint: "hsl(var(--primary-tint))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",

        /* Brand neutrals */
        paper: "hsl(var(--paper))",
        surface: "hsl(var(--surface))",
        sunken: "hsl(var(--sunken))",
        line: {
          DEFAULT: "hsl(var(--line))",
          strong: "hsl(var(--line-strong))",
        },
        ink: {
          DEFAULT: "hsl(var(--ink))",
          2: "hsl(var(--ink-2))",
          3: "hsl(var(--ink-3))",
        },
        gold: {
          DEFAULT: "hsl(var(--gold))",
          ink: "hsl(var(--gold-ink))",
          tint: "hsl(var(--gold-tint))",
          light: "hsl(var(--gold-light))",
        },

        /* Kashrut food categories */
        meat: { DEFAULT: "hsl(var(--meat))", tint: "hsl(var(--meat-tint))" },
        dairy: { DEFAULT: "hsl(var(--dairy))", tint: "hsl(var(--dairy-tint))" },
        parve: { DEFAULT: "hsl(var(--parve))", tint: "hsl(var(--parve-tint))" },

        /* Certificate status */
        valid: { DEFAULT: "hsl(var(--valid))", tint: "hsl(var(--valid-tint))" },
        expired: { DEFAULT: "hsl(var(--expired))", tint: "hsl(var(--expired-tint))" },

        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
      },
      borderRadius: {
        xl: "calc(var(--radius) + 4px)",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        hairline: "0 0 0 1px hsl(var(--line))",
        lift: "0 1px 2px hsl(222 38% 12% / 0.04), 0 4px 16px -4px hsl(222 38% 12% / 0.08)",
        float: "0 2px 4px hsl(222 38% 12% / 0.04), 0 12px 32px -8px hsl(222 38% 12% / 0.18)",
      },
      transitionTimingFunction: {
        "out-soft": "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0px" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0px" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { transform: "translateX(-100%)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        fadeInUp: "fadeInUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
