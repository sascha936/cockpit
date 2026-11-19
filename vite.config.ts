import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readdirSync, readFileSync } from 'node:fs';

/** Legt die Scriptable-Skripte zum Herunterladen unter /scriptable/ in den Build. */
function scriptableFiles() {
  return {
    name: 'scriptable-files',
    generateBundle(this: { emitFile: (f: { type: 'asset'; fileName: string; source: string }) => void }) {
      for (const f of readdirSync('scriptable').filter((x) => x.endsWith('.js'))) {
        // als .txt, damit Safari den Text anzeigt statt ihn auszuführen
        this.emitFile({ type: 'asset', fileName: `scriptable/${f.replace(/\.js$/, '.txt')}`, source: readFileSync(`scriptable/${f}`, 'utf8') });
      }
    },
  };
}

// Relativer Basis-Pfad: läuft unter https://NAME.github.io/REPO/ ohne Anpassung.
export default defineConfig({
  root: 'web',
  base: './',
  publicDir: 'public',
  build: { outDir: '../dist', emptyOutDir: true, target: 'es2020', sourcemap: false },
  server: { host: true },
  plugins: [
    react(),
    scriptableFiles(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Cockpit – Termine, Aufgaben, Aktien',
        short_name: 'Cockpit',
        description: 'Termine, offene Aufgaben und Aktien auf einen Blick. Alle Daten bleiben auf dem Gerät.',
        lang: 'de',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f2f2f7',
        theme_color: '#0a64d2',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'],
        globIgnores: ['scriptable/**'],
        navigateFallback: 'index.html',
        // Fremde Daten (Kurse, TradingView, Google) nie im Service Worker zwischenspeichern
        runtimeCaching: [],
      },
    }),
  ],
});
