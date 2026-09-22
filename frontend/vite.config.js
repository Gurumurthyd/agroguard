import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Listen on all network addresses (both IPv4 and IPv6)
    port: 5173,
    strictPort: false,
    cors: true,
    hmr: {
      overlay: false, // Prevent intrusive error overlays from freezing UI interactions
    },
    watch: {
      usePolling: false, // High-performance native filesystem events
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
        timeout: 15000,
        configure: (proxy, _options) => {
          proxy.on('error', (err, req, res) => {
            if (res && !res.headersSent && typeof res.writeHead === 'function') {
              try {
                res.writeHead(504, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Gateway timeout', detail: err.message }));
              } catch (e) {}
            }
          });
        }
      },
      '/reports': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
      '/sample_images': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
