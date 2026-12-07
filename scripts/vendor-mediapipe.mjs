import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const wasmSrc = join(root, 'node_modules/@mediapipe/tasks-vision/wasm');
const wasmDest = join(root, 'public/mediapipe/wasm');
const modelDestDir = join(root, 'public/mediapipe/models');
const modelDest = join(modelDestDir, 'hand_landmarker.task');
const modelUrl =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

mkdirSync(wasmDest, { recursive: true });
mkdirSync(modelDestDir, { recursive: true });

if (!existsSync(wasmSrc)) {
  console.error('Missing @mediapipe/tasks-vision wasm. Run npm install first.');
  process.exit(1);
}

cpSync(wasmSrc, wasmDest, { recursive: true });
console.log('Copied MediaPipe wasm -> public/mediapipe/wasm');

if (!existsSync(modelDest)) {
  console.log('Downloading hand_landmarker.task …');
  const res = await fetch(modelUrl);
  if (!res.ok) {
    console.error('Failed to download model', res.status, res.statusText);
    process.exit(1);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await import('node:fs/promises').then((fs) => fs.writeFile(modelDest, buf));
  console.log('Saved', modelDest, `(${buf.length} bytes)`);
} else {
  console.log('Model already present:', modelDest);
}
