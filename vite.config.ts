import { defineConfig } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import path from 'node:path';
import fs from 'node:fs';

export default defineConfig({
  // Relative base keeps Electron/Tauri/file-protocol packaging simple later.
  base: './',
  resolve: {
    alias: {
      '@core': path.resolve(__dirname, 'src/core'),
      '@render': path.resolve(__dirname, 'src/render'),
      '@input': path.resolve(__dirname, 'src/input'),
      '@ui': path.resolve(__dirname, 'src/ui'),
    },
  },
  server: {
    host: true,
    port: 5173,
    // iPhone Safari requires HTTPS to use camera. If local certs exist,
    // Vite will automatically enable HTTPS (see README for how to create certs).
    https:
      (() => {
        const keyPath = process.env.HTTPS_KEY ?? 'certs/localhost-key.pem';
        const certPath = process.env.HTTPS_CERT ?? 'certs/localhost.pem';
        const httpsRequired = process.env.HTTPS_REQUIRED === 'true';

        const hasKey = fs.existsSync(keyPath);
        const hasCert = fs.existsSync(certPath);
        if (httpsRequired && (!hasKey || !hasCert)) {
          throw new Error(
            `[dev:https] Missing TLS certs.\n- key: ${keyPath} (exists=${hasKey})\n- cert: ${certPath} (exists=${hasCert})\n\nmkcert로 certs/ 폴더를 생성한 뒤 다시 실행하세요.`,
          );
        }

        if (!hasKey || !hasCert) return undefined;
        return {
          key: fs.readFileSync(keyPath),
          cert: fs.readFileSync(certPath),
        };
      })(),
  },
  preview: {
    host: true,
    port: 4173,
  },
  plugins: [
    viteStaticCopy({
      targets: [
        {
          src: 'node_modules/@mediapipe/tasks-vision/wasm/*',
          dest: 'mediapipe/wasm',
        },
      ],
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: true,
    assetsInlineLimit: 0,
  },
});
