import type { Config } from 'tailwindcss'

export default {
  content: [
    './client/index.html',
    './client/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0a0a0a',
        surface: '#141414',
        'surface-2': '#1e1e1e',
        'surface-3': '#282828',
        accent: '#ef4444',
        'accent-hover': '#dc2626',
        border: '#2a2a2a',
        muted: '#6b7280',
        subtle: '#374151',
      },
    },
  },
  plugins: [],
} satisfies Config
