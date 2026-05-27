/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  theme: {
    extend: {
      fontFamily: {
        sketch: ['"Caveat"', 'cursive', 'system-ui'],
        notebook: ['"Architects Daughter"', 'cursive'],
      },
    },
  },
  plugins: [],
}
