/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    screens: {
      xs: '400px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        base: {
          950: '#0a0d14',
          900: '#0d1118',
          850: '#10141d',
          800: '#141925',
          700: '#1b2230',
          600: '#262f41',
          500: '#3a4459',
        },
        ink: {
          100: '#eef1f7',
          300: '#aab2c5',
          500: '#717b93',
        },
        brand: {
          400: '#8b93f8',
          500: '#6d6bf6',
          600: '#5a52e8',
        },
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255,255,255,0.04), 0 8px 24px -8px rgba(0,0,0,0.5)',
      },
    },
  },
  plugins: [],
}

