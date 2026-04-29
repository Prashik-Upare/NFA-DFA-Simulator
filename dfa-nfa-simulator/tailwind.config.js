/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Space Grotesk', 'system-ui', 'sans-serif'],
        body: ['DM Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: {
          50: '#f0f0f4',
          100: '#e0e0e8',
          200: '#c1c1d1',
          300: '#9090aa',
          400: '#606080',
          500: '#404060',
          600: '#303050',
          700: '#20203a',
          800: '#141428',
          900: '#0a0a18',
          950: '#05050f',
        },
        neon: {
          cyan: '#00ffdd',
          purple: '#bf00ff',
          pink: '#ff00aa',
          amber: '#ffaa00',
          green: '#00ff88',
        },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px #00ffdd, 0 0 10px #00ffdd' },
          '100%': { boxShadow: '0 0 20px #00ffdd, 0 0 40px #00ffdd, 0 0 80px #00ffdd' },
        }
      }
    },
  },
  plugins: [],
}
