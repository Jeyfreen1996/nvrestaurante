import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 2100,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'mapbox-vendor',
              test: /node_modules[\\/]mapbox-gl/,
              priority: 20,
            },
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|lucide-react)/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
});
