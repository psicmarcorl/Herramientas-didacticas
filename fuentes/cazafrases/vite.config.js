import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from 'node:path'

// base: './' permite publicar en GitHub Pages dentro de cualquier carpeta
// (aquí se publica en https://psicmarcorl.github.io/Herramientas-didacticas/cazafrases/).
export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
});
