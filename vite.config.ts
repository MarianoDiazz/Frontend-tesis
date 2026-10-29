import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Vite le pasa al backend todo lo que empiece con /api.
    // Así la app y la API salen por la misma dirección (sirve para compartir con un túnel).
    proxy: { '/api': 'http://localhost:4000' },
    // permito las direcciones de los túneles de Cloudflare
    allowedHosts: ['.trycloudflare.com'],
  },
})
