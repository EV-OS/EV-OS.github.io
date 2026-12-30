/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#03060E',
        paddock: '#060D1F',
        cobalt: {
          DEFAULT: '#1442D8',
          deep: '#0A1E6B',
          bright: '#2B66FF',
          ice: '#8AB4FF',
        },
        chrome: {
          light: '#F1F5F9',
          mid: '#94A3B8',
          dark: '#334155',
        },
        gold: {
          unair: '#EAB308',
        },
      },
      fontFamily: {
        display: ['"Syne"', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
