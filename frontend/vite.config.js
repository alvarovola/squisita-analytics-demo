import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Rutas relativas para que funcione dentro de una subcarpeta, como en GitHub Pages
export default defineConfig({ base: './', plugins: [react()] })
