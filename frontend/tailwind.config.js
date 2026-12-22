/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F7F4EE',
        surface: '#FFFDF9',
        subtle: '#EAE5DA',
        rail: '#EFEBE2',
        ink: '#0B1F3A',
        'ink-secondary': '#283E5C',
        'ink-muted': '#506580',
        line: '#CFC9BC',
        accent: '#157A74',
        pop: '#FFD23F',
        lavender: '#8B7EC8',
      },
      fontFamily: {
        display: ['Unbounded', 'sans-serif'],
        sans: ['Hanken Grotesk', 'system-ui', 'sans-serif'],
        mono: ['Martian Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'brutal-sm': '3px 3px 0 #0B1F3A',
        'brutal-md': '5px 5px 0 #0B1F3A',
        'brutal-xl': '8px 8px 0 #0B1F3A',
        'brutal-accent': '8px 8px 0 #157A74',
      },
    },
  },
  plugins: [],
};
