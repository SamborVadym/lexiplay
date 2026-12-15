import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  // Production build is meant for https://samborvadym.github.io/lexiplay/
  base: command === 'build' ? '/lexiplay/' : '/',
  plugins: [react(), tailwindcss()],
}));
