/** @type {import('tailwindcss').Config} */
export default {
  content: {
    relative: true,
    files: ['../index.html', '../src/**/*.{js,ts,jsx,tsx}'],
  },
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Background principal
        bg: {
          primary: '#0F172A',
          panel: '#1E293B',
        },
        // Cards y superficies
        card: {
          DEFAULT: '#334155',
          elevated: '#1E293B',
        },
        // Texto
        fg: {
          primary: '#F8FAFC',
          secondary: '#94A3B8',
          muted: '#64748B',
        },
        // Colores principales
        primary: '#3B82F6',
        accent: '#8B5CF6',
        success: '#22C55E',
        warning: '#F59E0B',
        error: '#EF4444',
        // Bordes y separadores
        border: '#1E293B',
        input: '#334155',
        // Estados
        surface: {
          DEFAULT: '#0F172A',
          card: '#334155',
          panel: '#1E293B',
        },
      },
      borderRadius: {
        sm: '12px',
        md: '16px',
        lg: '18px',
        xl: '24px',
        '2xl': '32px',
        full: '9999px',
      },
      boxShadow: {
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
        xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
        'premium': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.05)',
        none: 'none',
      },
      transitionTimingFunction: {
        premium: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: 0 },
          to: { height: 'var(--radix-accordion-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-height)' },
          to: { height: 0 },
        },
        'caret-blink': {
          '0%,70%,100%': { opacity: '1' },
          '20%,50%': { opacity: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'caret-blink': 'caret-blink 1.2s ease-out infinite',
      },
    },
  },
  plugins: [],
}