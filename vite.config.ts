import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('@supabase')) return 'vendor-supabase';
            if (id.includes('lucide-react')) return 'vendor-icons';
            return 'vendor-react';
          }
          if (id.includes('/src/data/arabicGlossDict')) return 'data-dict';
          if (id.includes('/src/data/tauhid')) return 'data-tauhid';
          if (id.includes('/src/data/adzkar')) return 'data-adzkar';
          if (id.includes('/src/data/arbain')) return 'data-arbain';
          if (id.includes('/src/data/')) return 'data-mutun';
        },
      },
    },
  },
});
