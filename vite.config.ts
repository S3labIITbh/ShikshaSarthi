import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL || ''),
  },
  server: {
    host: "::",
    port: 6091,
    proxy: {
      '/sync': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/students': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/teachers': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/classes': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/schooladmin': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        bypass: (request) => request.method === 'GET' && request.headers.accept?.includes('text/html')
          ? '/index.html'
          : undefined,
      },
      '/quizzes': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/questions': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/vqg': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/exam-results': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
