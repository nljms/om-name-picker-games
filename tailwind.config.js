/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: { '2xl': '1400px' },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        brand: {
          DEFAULT: 'var(--brand)',
          hover: 'var(--brand-hover)',
          bright: 'var(--brand-bright)',
          soft: 'var(--brand-soft)',
          tint: 'var(--brand-tint)',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        sans: [
          'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont',
          'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif',
        ],
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'hat-shake': {
          '0%, 100%': { transform: 'translateX(0) rotate(0deg)' },
          '20%': { transform: 'translateX(-6px) rotate(-2deg)' },
          '40%': { transform: 'translateX(6px) rotate(2deg)' },
          '60%': { transform: 'translateX(-4px) rotate(-1deg)' },
          '80%': { transform: 'translateX(4px) rotate(1deg)' },
        },
        'wand-tap': {
          '0%': { transform: 'translate(-180px,-20px) rotate(-25deg)', opacity: '0' },
          '40%': { transform: 'translate(0px,0px) rotate(0deg)', opacity: '1' },
          '60%': { transform: 'translate(-12px,4px) rotate(8deg)' },
          '80%': { transform: 'translate(0px,0px) rotate(0deg)' },
          '100%': { transform: 'translate(-160px,-30px) rotate(-20deg)', opacity: '0' },
        },
        'sparkle': {
          '0%, 100%': { opacity: '0', transform: 'scale(0.6) rotate(0deg)' },
          '40%': { opacity: '1', transform: 'scale(1) rotate(180deg)' },
          '80%': { opacity: '0.4', transform: 'scale(0.8) rotate(360deg)' },
        },
        'reveal-pop': {
          '0%': { opacity: '0', transform: 'translate(-50%,-30%) scale(0.7)' },
          '60%': { opacity: '1', transform: 'translate(-50%,-50%) scale(1.06)' },
          '100%': { opacity: '1', transform: 'translate(-50%,-50%) scale(1)' },
        },
        'duck-bob': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-3px)' },
        },
        'hand-shake': {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '20%': { transform: 'translateY(-12px) rotate(-6deg)' },
          '50%': { transform: 'translateY(2px) rotate(4deg)' },
          '80%': { transform: 'translateY(-8px) rotate(-3deg)' },
        },
        'card-shake': {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-6px)' },
          '40%': { transform: 'translateX(5px)' },
          '60%': { transform: 'translateX(-4px)' },
          '80%': { transform: 'translateX(3px)' },
        },
        'confetti-fall': {
          '0%': { opacity: '1', transform: 'translate(0,0) rotate(0deg)' },
          '100%': { opacity: '0', transform: 'translate(var(--cx), var(--cy)) rotate(720deg)' },
        },
        'rays-spin': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        'crown-bob': {
          '0%, 100%': { transform: 'translate(-50%,0) rotate(-3deg)' },
          '50%': { transform: 'translate(-50%,-6px) rotate(3deg)' },
        },
        'cheer-pop-up': {
          '0%': { opacity: '0', transform: 'translateY(0) scale(0.7)' },
          '20%': { opacity: '1', transform: 'translateY(-12px) scale(1.1)' },
          '100%': { opacity: '0', transform: 'translateY(-44px) scale(0.9)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'hat-shake': 'hat-shake 0.5s ease-in-out infinite',
        'wand-tap': 'wand-tap 0.9s ease-in-out forwards',
        'sparkle': 'sparkle 1s ease-in-out',
        'reveal-pop': 'reveal-pop 0.4s cubic-bezier(.2,1.3,.3,1) forwards',
        'duck-bob': 'duck-bob 0.4s ease-in-out infinite',
        'hand-shake': 'hand-shake 0.28s ease-in-out infinite',
        'card-shake': 'card-shake 0.45s ease-in-out',
        'confetti-fall': 'confetti-fall var(--dur,2s) cubic-bezier(.2,.7,.5,1) var(--delay,0s) forwards',
        'rays-spin': 'rays-spin 8s linear infinite',
        'crown-bob': 'crown-bob 1.4s ease-in-out infinite',
        'cheer-pop-up': 'cheer-pop-up 0.8s ease-out forwards',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
