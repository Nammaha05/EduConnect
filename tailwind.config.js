/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        josefin: ['"Josefin Sans"', 'sans-serif'],
      },
      keyframes: {
        // Existing fade animation
        'fade-in-out': {
          '0%, 100%': { opacity: 0 },
          '10%, 90%': { opacity: 1 },
        },

        // 🌈 New gradient background animation
        'gradient-x': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },

        // Scroll animation for InfiniteMovingCards
        'scroll': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-100%)' },
        },
      },
      animation: {
        // Existing toast animation
        'fade-in-out': 'fade-in-out 2s ease-in-out',

        // 🌈 New gradient animation
        'gradient-x': 'gradient-x 8s ease infinite',

        // Scroll animation
        'scroll': 'scroll var(--animation-duration) var(--animation-direction) linear infinite',
      },
    },
  },
  plugins: [
    require('@tailwindcss/line-clamp'),
  ],
};
