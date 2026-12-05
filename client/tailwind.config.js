/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          pink: '#E94F83',
          pinkDeep: '#C9366C',
          lightPink: '#F9DCE7',
          paleBlush: '#FFF0F4',
          cream: '#FFF9F0',
          peach: '#FFE5D2',
          chocolate: '#38251F',
          charcoal: '#514743',
          taupe: '#7A6B66',
          border: '#F0E5E3',
          green: '#8CBF88',
          greenDark: '#1E4620',
          success: '#2F8A58',
          warning: '#B86E14',
          error: '#C93B42',
        },
      },
      fontFamily: {
        heading: ['Poppins', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 10px -2px rgba(56, 37, 31, 0.06)',
        elevated: '0 10px 30px -8px rgba(56, 37, 31, 0.14)',
      },
    },
  },
  plugins: [],
};
