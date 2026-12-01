/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        salon: {
          burnt: '#B85D6F',      // Rosa queimado principal
          burntDark: '#964354',  // Rosa queimado profundo (hover)
          blush: '#F9E6EA',      // Rosa claro suave
          blushMid: '#F2CED6',   // Rosa claro médio
          lilac: '#C8AEE0',      // Lilás luminoso
          lilacSoft: '#EFE6F8',  // Lilás suave de fundo
          plum: '#2A1438',       // Roxo profundo
          plumDark: '#18101E',   // Tom escuro de contraste
          champagne: '#D8B98A',  // Dourado champagne
          champagneDark: '#B89358',
          beige: '#F7F2EC',      // Bege sofisticado
          beigeDark: '#EDE4D8',  // Bege acentuado
        },
      },
      boxShadow: {
        editorial: '0 20px 50px -15px rgba(42, 20, 56, 0.14)',
        champagne: '0 12px 32px -8px rgba(216, 185, 138, 0.35)',
        cardHover: '0 24px 48px -12px rgba(184, 93, 111, 0.22)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(22px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slowZoom: {
          '0%': { transform: 'scale(1)' },
          '100%': { transform: 'scale(1.07)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        slowZoom: 'slowZoom 14s ease-in-out infinite alternate',
      },
    },
  },
  plugins: [],
};
