import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, Plugin} from 'vite';

// Safety plugin to protect against Firebase JS SDK Firestore undefined 'includes' bug
function firebaseFirestoreSafetyPlugin(): Plugin {
  return {
    name: 'firebase-firestore-safety-patch',
    transform(code, id) {
      if (id.includes('@firebase') || id.includes('firestore')) {
        if (code.includes('i.includes("database")') || code.includes('i.includes(\'database\')')) {
          return {
            code: code
              .replaceAll('i.includes("database")', '(Boolean(i) && i.includes("database"))')
              .replaceAll("i.includes('database')", "(Boolean(i) && i.includes('database'))"),
            map: null,
          };
        }
      }
      return null;
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), firebaseFirestoreSafetyPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      target: 'es2020',
      chunkSizeWarningLimit: 700,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'vendor-react', test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
              { name: 'vendor-firebase', test: /[\\/]node_modules[\\/](firebase|@firebase)[\\/]/, priority: 25 },
              { name: 'vendor-icons', test: /[\\/]node_modules[\\/]lucide-react[\\/]/, priority: 20 },
              { name: 'catalog-data', test: /[\\/]src[\\/]data[\\/]/, priority: 15 },
            ],
          },
        },
      },
    },
    server: {
      // Disable HMR when DISABLE_HMR=true.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
