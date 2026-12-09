module.exports = {
  content: ['./src/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        bg: '#000000',
        surface: 'rgba(255,255,255,0.03)',
        surface2: 'rgba(255,255,255,0.06)',
        line: 'rgba(255,255,255,0.1)',
        text: '#ffffff',
        soft: 'rgba(255,255,255,0.7)',
        mute: 'rgba(255,255,255,0.5)',
        accent: '#007bff',
        ok: '#28a745',
        bad: '#dc3545'
      },
      borderRadius: { xl2: '14px' },
      fontFamily: { sans: ['Manrope', 'Inter', 'system-ui', 'sans-serif'], mono: ['JetBrains Mono', 'Consolas', 'monospace'] }
    }
  },
  plugins: []
};