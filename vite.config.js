import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' lets the same build work on GitHub Pages (a sub-folder URL),
// on Netlify, and inside the Android app.
export default defineConfig({
  base: './',
  plugins: [react()],
})
