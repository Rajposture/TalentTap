import path from 'node:path';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    tailwindcss(),
    react(),
    babel({
      presets: [reactCompilerPreset()],
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    target: 'es2023',
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router)/,
              priority: 20,
            },
            {
              name: 'motion-ui',
              test: /node_modules[\\/](motion|radix-ui|lucide-react|cmdk|sonner)/,
              priority: 15,
            },
            {
              name: 'tanstack-data',
              test: /node_modules[\\/](@tanstack|zustand|zod|react-hook-form|@hookform)/,
              priority: 12,
            },
            {
              name: 'charts-dnd',
              test: /node_modules[\\/](recharts|@dnd-kit|papaparse)/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
});
