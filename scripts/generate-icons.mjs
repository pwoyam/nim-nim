import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const src = resolve(root, 'public/icon-source.svg');
const out = resolve(root, 'public/icons');

await mkdir(out, { recursive: true });

const targets = [
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
  { name: 'icon-maskable-512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180, flatten: '#E7D9BD' },
  { name: 'favicon-32.png', size: 32 },
];

for (const t of targets) {
  let img = sharp(src).resize(t.size, t.size);
  if (t.flatten) img = img.flatten({ background: t.flatten });
  await img.png({ compressionLevel: 9 }).toFile(resolve(out, t.name));
  console.log(`✓ ${t.name} (${t.size}x${t.size})`);
}
console.log('✅ Icons generated');
