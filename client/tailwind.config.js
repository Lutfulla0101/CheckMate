/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0B0F14',
        surface: '#111822',
        surfaceHover: '#16202E',
        emeraldAccent: '#10B981',
        goldAccent: '#F59E0B',
        dangerAccent: '#EF4444',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        emeraldGlow: '0 0 24px rgba(16, 185, 129, 0.18)',
        goldGlow: '0 0 24px rgba(245, 158, 11, 0.18)',
      },
    },
  },
  plugins: [],
};
