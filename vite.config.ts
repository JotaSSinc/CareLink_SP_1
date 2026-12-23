import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const rootDir = import.meta.dirname;
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          // Copy standalone executive docs HTML & visual assets (never raw .md or context JSON
          // so server env var documentation stays out of dist/ bundle scans).
          const docsSrcDir = path.resolve(rootDir, 'docs');
          const docsDistDir = path.resolve(distDir, 'docs');
          if (fs.existsSync(distDir) && fs.existsSync(docsSrcDir)) {
            fs.mkdirSync(docsDistDir, {recursive: true});
            for (const fileName of [
              'apresentacao-ceo.html',
              'apresentacao-cmf-studio.html',
              'index.html',
              '.nojekyll',
            ]) {
              const srcFile = path.resolve(docsSrcDir, fileName);
              if (fs.existsSync(srcFile)) {
                fs.copyFileSync(srcFile, path.resolve(docsDistDir, fileName));
              }
            }
            const docsAssetsSrc = path.resolve(docsSrcDir, 'assets');
            const docsAssetsDist = path.resolve(docsDistDir, 'assets');
            if (fs.existsSync(docsAssetsSrc)) {
              fs.cpSync(docsAssetsSrc, docsAssetsDist, {recursive: true, force: true});
            }
          }
        },
      },
    ],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 20,
              },
              {
                name: 'vendor-icons',
                test: /node_modules[\\/]lucide-react[\\/]/,
                priority: 10,
              },
            ],
          },
        },
      },
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true as const,
    },
  };
});
