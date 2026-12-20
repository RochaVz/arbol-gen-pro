/** @type {import('tailwindcss').Config} */
  darkMode: 'class',
  theme: {
      primary: '#2563EB',
      primaryLight: '#60A5FA',
      foreground: '#0F172A',
      borderRadius: {
      boxShadow: {
      transitionTimingFunction: {
      keyframes: {
      animation: {
    },
  },
};
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'caret-blink': 'caret-blink 1.2s ease-out infinite',
      },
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
        premium: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
        xl: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.05)',
        none: 'none',
      },
        sm: '12px',
        md: '16px',
        lg: '16px',
        xl: '24px',
        full: '9999px',
      },
      secondary: '#64748B',
      muted: '#94A3B8',
      successLight: '#DCFCE7',
      warningLight: '#FFFBEB',
      errorLight: '#FECACA',
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
      background: '#F8FAFC',
      card: '#FFFFFF',
    extend: {
      colors: {
export default {
  content: {
    relative: true,
    files: ['../index.html', '../src/**/*.{js,ts,jsx,tsx}'],
  },
