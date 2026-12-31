import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/vadman-tech/',
  publicDir: '../../labs/system-design/content',
  plugins: [
    react(),
    {
      name: 'watch-system-design',
      configureServer(server) {
        // The workspace package lives outside Vite's apps/web root.
        server.watcher.add(server.config.root + '/../../labs/system-design/src')
      },
    },
  ],
})
