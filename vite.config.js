import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        about: resolve(__dirname, 'about.html'),
        community: resolve(__dirname, 'community.html'),
        game: resolve(__dirname, 'game.html'),
        videos: resolve(__dirname, 'videos.html')
      }
    }
  }
});
