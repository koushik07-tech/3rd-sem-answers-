/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        navy: '#0b1020',
        violet: {
          neon: '#7c5cff',
        },
        cyan: {
          neon: '#22d3ee',
        },
        lime: {
          neon: '#a3e635',
        },
      },
      borderRadius: {
        panel: '16px',
      },
      boxShadow: {
        glow: '0 0 28px rgba(124, 92, 255, 0.28)',
        'glow-cyan': '0 0 24px rgba(34, 211, 238, 0.24)',
      },
    },
  },
  plugins: [],
};
