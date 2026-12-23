// Generates favicon, Apple touch icon and Open Graph image from the original logo.
// The logo is only resized and padded (never redrawn). Run: node scripts/generate-icons.mjs
import sharp from 'sharp';

const LOGO = 'imagenes/logo-completo.png';
const BG = '#0A1626';
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

async function square(size, background, padding, out) {
  const inner = Math.round(size * (1 - padding * 2));
  const logo = await sharp(LOGO)
    .resize(inner, inner, { fit: 'contain', background: TRANSPARENT })
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: logo, gravity: 'center' }])
    .png()
    .toFile(out);
}

async function openGraph(out) {
  const logo = await sharp(LOGO)
    .resize(560, 520, { fit: 'contain', background: TRANSPARENT })
    .toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 4, background: BG } })
    .composite([{ input: logo, gravity: 'center' }])
    .png()
    .toFile(out);
}

await square(512, TRANSPARENT, 0, 'src/app/icon.png');
// iOS renders transparency as black, so the touch icon gets the page background.
await square(180, BG, 0.06, 'src/app/apple-icon.png');
await square(192, BG, 0.06, 'public/icon-192.png');
await square(512, BG, 0.06, 'public/icon-512.png');
await openGraph('src/app/opengraph-image.png');
console.log('Icons generated.');
