// Prepares brand assets and responsive photos from the untouched originals in images/.
// The originals are not kept in git (repo size); copy them back into images/ before running.
// Licence records stay in images/*/SOURCES.md.
// Run with: node scripts/optimize-images.mjs            (everything)
//           node scripts/optimize-images.mjs --brand    (logos, mark, icons and OG image only)
//           node scripts/optimize-images.mjs --icons    (favicon and app icons only)
// Outputs: Public/brand/* (logo, logo-white, mark, icons, OG image) and Public/images/site/* (WebP + JPG per width),
// plus src/data/siteImages.ts (the manifest <ResponsiveImage> reads).
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'images');
const BRAND_OUT = path.join(ROOT, 'Public', 'brand');
const PHOTO_OUT = path.join(ROOT, 'Public', 'images', 'site');
const MANIFEST_OUT = path.join(ROOT, 'src', 'data', 'siteImages.ts');

const STEP_WIDTHS = [640, 1024, 1600, 2400];
// Every card/tile photo is cropped to this exact square so rows line up at the same height.
// 340 px is the base size (the smallest card source when the cards were set up); larger squares follow.
const CARD_SIZE = 340;
// Larger square variants for retina screens, emitted only when the source is big enough.
const CARD_STEP_SIZES = [640, 1024, 1400];

fs.mkdirSync(BRAND_OUT, { recursive: true });
fs.mkdirSync(PHOTO_OUT, { recursive: true });

// ---------------------------------------------------------------------------------------------
// Logo: the supplied logo (images/Aurevant Global Logistics Logo.png, 2170x725) is a transparent RGBA
// PNG: black "AUREVANT" with red speed lines and swoosh, white "GLOBAL LOGISTICS GROUP" on a red banner,
// and a black and red globe with an aircraft at the top right. Only the near-invisible specks left
// around the artwork (alpha below ALPHA_MIN) are cleared, so it trims to its real edges.
// ---------------------------------------------------------------------------------------------
const LOGO_SRC = 'Aurevant Global Logistics Logo.png';
const MASTER_NAME = 'aurevant-global-logistics-group-logo';
const ALPHA_MIN = 16;

async function loadTransparentLogo(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < ALPHA_MIN) data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0;
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

// Crops to the artwork's bounding box (every pixel with alpha > 0).
async function trimTransparent(pngBuffer) {
  const { data, info } = await sharp(pngBuffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let minX = info.width, minY = info.height, maxX = -1, maxY = -1;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] === 0) continue;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return sharp(pngBuffer).extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 }).png().toBuffer();
}

// How strongly a pixel reads as the logo's red (0 = neutral grey/black/white).
const redness = (r, g, b) => r - Math.max(g, b);
const RED_FULL = 170; // from this redness a pixel is solid red and is left alone

// Reversed logo for dark surfaces: black becomes white and red stays red. Blends between the two
// (anti-aliased edges) become the matching blend of white and red, so no dark fringe is left.
async function toWhiteVersion(pngBuffer) {
  const { data, info } = await sharp(pngBuffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const t = Math.max(0, Math.min(1, redness(data[i], data[i + 1], data[i + 2]) / RED_FULL));
    for (let c = 0; c < 3; c++) data[i + c] = Math.round(255 * (1 - t) + data[i + c] * t);
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

// Icon mark: the globe at the top right of the logo with its orbit trail and aircraft. GLOBE is the
// globe's outer edge and OCEAN the inside of its red ring, both measured on the 2170x725 original.
// In the logo the "T" covers the globe's lower left; there the plain ocean and ring are drawn in, so
// the icon shows a whole globe. Outside the globe only the trail (left) and the aircraft (right) stay.
const GLOBE = { cx: 1831, cy: 257, rx: 255.5, ry: 239.5, tilt: -17.2 };
const GLOBE_BOX = { left: 1579, top: 15, width: 505, height: 484 }; // the tilted ellipse's bounds
const OCEAN = { cx: 1827, cy: 250, rx: 234, ry: 213 };
const RIM = 6; // px of black outline around the red ring
const MARK = { left: 1480, top: 0, width: 690, height: 510 };
const inEllipse = (e, x, y, inset = 0) => {
  const a = (e.tilt ?? 0) * Math.PI / 180, dx = x - e.cx, dy = y - e.cy;
  return Math.hypot((dx * Math.cos(a) + dy * Math.sin(a)) / (e.rx - inset), (dy * Math.cos(a) - dx * Math.sin(a)) / (e.ry - inset)) <= 1;
};
const coveredByT = (x, y) => y >= 335 && (y < 394 ? x < 1800 - Math.max(0, y - 348) * 0.45 : x < 1776 - (y - 394) * 0.28);

async function cropMark(pngBuffer) {
  const { data, info } = await sharp(pngBuffer).extract(MARK).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 4;
    const sx = MARK.left + x, sy = MARK.top + y;
    if (coveredByT(sx, sy)) {
      // 4x4 samples per pixel for smooth edges.
      let inside = 0, red = 0;
      for (let k = 0; k < 16; k++) {
        const px = sx + ((k % 4) + 0.5) / 4 - 0.5, py = sy + (Math.floor(k / 4) + 0.5) / 4 - 0.5;
        if (!inEllipse(GLOBE, px, py)) continue;
        inside++;
        if (inEllipse(GLOBE, px, py, RIM) && !inEllipse(OCEAN, px, py)) red++;
      }
      data[i] = inside ? Math.round(255 * red / inside) : 0;
      data[i + 1] = data[i + 2] = 0;
      data[i + 3] = Math.round(255 * inside / 16);
    } else if (!inEllipse(GLOBE, sx, sy, -3) && !(sx < 1640 && sy < 335) && !(sx > 2035 && sy < 225)) {
      data[i + 3] = 0;
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function buildSquareMark(transparent) {
  const mark = await trimTransparent(await cropMark(transparent));
  const markMeta = await sharp(mark).metadata();
  const side = Math.max(markMeta.width, markMeta.height);
  return sharp(mark)
    .extend({
      top: Math.floor((side - markMeta.height) / 2), bottom: Math.ceil((side - markMeta.height) / 2),
      left: Math.floor((side - markMeta.width) / 2), right: Math.ceil((side - markMeta.width) / 2),
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png().toBuffer();
}

// Tab-size mark: the globe alone. The full mark is wider than tall, so at 16/32 px it would leave the
// globe only a few pixels tall; the globe fills the square and still reads as a globe.
async function buildGlobeMark(transparent) {
  const box = { ...GLOBE_BOX, left: GLOBE_BOX.left - MARK.left, top: GLOBE_BOX.top - MARK.top };
  const { data, info } = await sharp(await cropMark(transparent)).extract(box).raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (!inEllipse(GLOBE, x + GLOBE_BOX.left, y + GLOBE_BOX.top)) data[(y * info.width + x) * 4 + 3] = 0;
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

// Browser, home-screen and PWA icons, all rendered straight from the square mark (or, for the tab
// icons, the globe mark) at their exact size (never resized from another icon). `inset` is the share
// of the canvas the mark may fill.
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };
const ICONS = [
  // Tab icons sit on a white rounded tile so the red mark stays visible on dark browser tabs.
  { file: 'favicon-16.png', size: 16, inset: 1, bg: '#ffffff', tile: true, globe: true },  // browser tab (standard DPI)
  { file: 'favicon-32.png', size: 32, inset: 0.94, bg: '#ffffff', tile: true, globe: true }, // browser tab (retina), taskbar
  { file: 'icon-192.png', size: 192, inset: 0.92, bg: CLEAR },        // Android home screen, manifest
  { file: 'favicon.png', size: 512, inset: 0.92, bg: CLEAR },         // manifest, install splash
  { file: 'icon-maskable-512.png', size: 512, inset: 0.64, bg: '#ffffff' }, // Android adaptive: fits the 80% safe circle
  { file: 'apple-touch-icon.png', size: 180, inset: 0.76, bg: '#ffffff' },  // iOS fills transparency with black, so white
];

async function buildIcons(squareMark, globeMark) {
  for (const { file, size, inset, bg, tile, globe } of ICONS) {
    const inner = Math.round(size * inset);
    const edge = size - inner;
    let icon = sharp(globe ? globeMark : squareMark)
      .resize(inner, inner, { fit: 'contain', background: CLEAR, kernel: 'lanczos3' })
      .extend({ top: Math.floor(edge / 2), bottom: Math.ceil(edge / 2), left: Math.floor(edge / 2), right: Math.ceil(edge / 2), background: CLEAR });
    if (tile) {
      const r = Math.round(size * 0.22);
      const card = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" fill="${bg}"/></svg>`);
      icon = sharp(card).composite([{ input: await icon.png().toBuffer() }]);
    } else if (bg !== CLEAR) {
      icon = sharp(await icon.png().toBuffer()).flatten({ background: bg });
    }
    // Full-colour PNG for the tiny sizes: palette quantising visibly bands 16/32 px edges.
    const png = size <= 32 ? { compressionLevel: 9 } : { palette: true, quality: 95, effort: 10, compressionLevel: 9 };
    await icon.png(png).toFile(path.join(BRAND_OUT, file));
  }
}

const LOGO_PNG = { palette: true, quality: 90, effort: 10, compressionLevel: 9 };
const OG_BACKGROUND = '#181818'; // --ngf-ink-950, the dark hero/footer surface
const OG_LOGO_WIDTH = 900;
const LOGO_WEB_HEIGHT = 104; // 2x the header's tallest size

async function buildBrand() {
  const transparent = await loadTransparentLogo(path.join(SRC, LOGO_SRC));
  const trimmed = await trimTransparent(transparent);
  await sharp(trimmed).png(LOGO_PNG).toFile(path.join(BRAND_OUT, 'logo.png'));

  const white = await toWhiteVersion(trimmed);
  await sharp(white).png(LOGO_PNG).toFile(path.join(BRAND_OUT, 'logo-white.png'));

  // Small WebP copies for the site header and footer (brand.ts LOGO_WEB_WIDTH/HEIGHT).
  for (const [buf, file] of [[trimmed, 'logo-web.webp'], [white, 'logo-white-web.webp']]) {
    await sharp(buf).resize({ height: LOGO_WEB_HEIGHT, kernel: 'lanczos3' }).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(BRAND_OUT, file));
  }

  // Full-resolution, lossless transparent masters (not served): for print, partners and social
  // profiles. The served PNGs above are palette-compressed for the web.
  await sharp(trimmed).png({ compressionLevel: 9 }).toFile(path.join(SRC, `${MASTER_NAME}-transparent.png`));
  await sharp(white).png({ compressionLevel: 9 }).toFile(path.join(SRC, `${MASTER_NAME}-white-transparent.png`));

  const squareMark = await buildSquareMark(transparent);
  await sharp(squareMark).png(LOGO_PNG).toFile(path.join(BRAND_OUT, 'mark.png'));
  await buildIcons(squareMark, await buildGlobeMark(transparent));

  // OG image 1200x630: reversed logo centred on the brand Ink. Never upscaled.
  const { width: logoW } = await sharp(white).metadata();
  const ogLogo = await sharp(white).resize({ width: Math.min(OG_LOGO_WIDTH, logoW), kernel: 'lanczos3' }).png().toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 4, background: OG_BACKGROUND } })
    .composite([{ input: ogLogo, gravity: 'centre' }])
    .flatten({ background: OG_BACKGROUND })
    .jpeg({ quality: 88, mozjpeg: true }).toFile(path.join(BRAND_OUT, 'og-image.jpg'));
}

// ---------------------------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------------------------
// kind 'card' = fixed CARD_SIZE square (plus 640 when the source allows it).
// kind 'hero' = keeps the given aspect ratio, widths from STEP_WIDTHS up to the source width (or `maxWidth`);
// `widths` limits a hero to the step widths its page actually uses.
// free-stock/* are full-resolution Pexels originals (see images/free-stock/SOURCES.md); each hero
// slot has its own photo. Outputs stay capped at STEP_WIDTHS / CARD_STEP_SIZES.
const PHOTOS = [
  { name: 'hero-home', src: 'free-stock/hero-home.jpg', kind: 'hero', aspect: 16 / 9 },
  // Phones only (below 768px): 1290 px covers a 430 px-wide screen at 3x, so larger portrait files are never needed.
  { name: 'hero-home-mobile', src: 'free-stock/hero-home-mobile.jpg', kind: 'hero', aspect: 9 / 16, maxWidth: 1290 },
  { name: 'track-hero', src: 'free-stock/track-hero.jpg', kind: 'hero', aspect: 2 / 1 },
  { name: 'locations-hero', src: 'free-stock/locations-hero.jpg', kind: 'hero', aspect: 2 / 1 },
  // Wide strip behind the Home callback banner.
  { name: 'callback-banner', src: 'free-stock/callback-banner.jpg', kind: 'hero', aspect: 3 / 1 },
  { name: 'services-hero', src: 'free-stock/services-hero.jpg', kind: 'hero', aspect: 12 / 5 },
  { name: 'about-hero', src: 'free-stock/about-hero.jpg', kind: 'hero', aspect: 12 / 5 },
  // About has its own photos so nothing on that page repeats another page's image.
  { name: 'about-compliance', src: 'free-stock/about-compliance.jpg', kind: 'hero', aspect: 3 / 1 },
  // CSS background heroes (ShipPage.css, PublicQuoteResultPage.css) reference the 1024 and 1600 widths.
  // Rippled sea compresses poorly; it sits under a dark overlay, so lower quality keeps 1600w under 250 KB.
  { name: 'ship-hero', src: 'free-stock/ship-hero.jpg', kind: 'hero', aspect: 16 / 9, quality: { webp: 66, jpeg: 70 }, maxWidth: 1600, widths: [1024, 1600] },
  { name: 'quote-result-hero', src: 'free-stock/quote-result-hero.jpg', kind: 'hero', aspect: 16 / 9, maxWidth: 1600, widths: [1024, 1600] },
  { name: 'service-priority-express', src: 'free-stock/service-priority-express.jpg', kind: 'card' },
  { name: 'service-freight-linehaul', src: 'free-stock/service-freight-linehaul.jpg', kind: 'card' },
  { name: 'service-vehicle-transport', src: 'free-cc0/service-vehicle-transport.webp', kind: 'card' },
  { name: 'service-secure-vault', src: 'free-cc0/service-secure-vault.webp', kind: 'card' },
  { name: 'industry-healthcare', src: 'free-stock/industry-healthcare.jpg', kind: 'card' },
  { name: 'industry-technology', src: 'free-cc0/industry-technology.webp', kind: 'card' },
  { name: 'industry-automotive', src: 'free-stock/industry-automotive.jpg', kind: 'card' },
  { name: 'industry-ecommerce', src: 'free-stock/industry-ecommerce.jpg', kind: 'card' },
  { name: 'track-result-vehicle', src: 'free-stock/track-result-vehicle.jpg', kind: 'card' },
  { name: 'about-operations', src: 'free-pexels/about-operations.jpg', kind: 'card' },
  { name: 'about-story', src: 'free-stock/about-story.jpg', kind: 'card' },
  // Shown as a 72 px thumbnail: crop tight on the face.
  { name: 'about-team', src: 'free-pexels/about-team.jpg', kind: 'card', crop: { left: 950, top: 80, width: 900, height: 900 } },
];

// `position` picks which part of the source a cover crop keeps (sharp: 'centre', 'top', 'bottom', ...).
// `quality` overrides the encoder quality for photos that would otherwise exceed the size budget.
async function writeVariants(pipelineFactory, name, width, height, position = 'centre', quality = { webp: 78, jpeg: 80 }) {
  const base = path.join(PHOTO_OUT, `${name}-${width}`);
  await pipelineFactory().resize(width, height, { fit: 'cover', position }).webp({ quality: quality.webp }).toFile(`${base}.webp`);
  await pipelineFactory().resize(width, height, { fit: 'cover', position }).flatten({ background: '#ffffff' })
    .jpeg({ quality: quality.jpeg, mozjpeg: true, progressive: true }).toFile(`${base}.jpg`);
}

async function buildPhotos() {
  const manifest = {};
  for (const p of PHOTOS) {
    const srcPath = path.join(SRC, p.src);
    const factory = () => (p.crop ? sharp(srcPath).extract(p.crop) : sharp(srcPath));
    const meta = await factory().metadata();
    const srcW = p.crop ? p.crop.width : meta.width;
    const srcH = p.crop ? p.crop.height : meta.height;
    const variants = [];

    if (p.kind === 'card') {
      const maxSquare = Math.min(srcW, srcH);
      // Never upscale: a source smaller than CARD_SIZE is output at its own size. Every card is
      // still a 1:1 square, so CSS renders them all at the same height.
      const base = Math.min(CARD_SIZE, maxSquare);
      const sizes = [base, ...CARD_STEP_SIZES.filter(s => s <= maxSquare)];
      for (const s of sizes) {
        await writeVariants(factory, p.name, s, s);
        variants.push(s);
      }
      manifest[p.name] = { width: base, height: base, widths: variants };
    } else {
      // Largest crop of the requested aspect that fits the source, served at no more than the
      // largest step width (UHD originals are source files only), then the step widths below it.
      const cropW = Math.min(srcW, Math.floor(srcH * p.aspect));
      const maxW = Math.min(cropW, p.maxWidth ?? STEP_WIDTHS[STEP_WIDTHS.length - 1]);
      const widths = (p.widths ?? STEP_WIDTHS).filter(w => w <= maxW);
      if (!widths.includes(maxW) && (widths.length === 0 || maxW - widths[widths.length - 1] > 200)) widths.push(maxW);
      for (const w of widths) {
        await writeVariants(factory, p.name, w, Math.round(w / p.aspect), p.position, p.quality);
        variants.push(w);
      }
      manifest[p.name] = { width: maxW, height: Math.round(maxW / p.aspect), widths: variants };
    }
  }
  return manifest;
}

function writeManifest(manifest) {
  const body = Object.entries(manifest)
    .map(([k, v]) => `  '${k}': { width: ${v.width}, height: ${v.height}, widths: [${v.widths.join(', ')}] },`)
    .join('\n');
  const ts = `// Generated by scripts/optimize-images.mjs. Do not edit by hand; re-run the script instead.
// Each entry lists the widths available as /images/site/<name>-<width>.webp and .jpg.
export interface SiteImageInfo {
  width: number;
  height: number;
  widths: number[];
}

export const SITE_IMAGES = {
${body}
} satisfies Record<string, SiteImageInfo>;

export type SiteImageName = keyof typeof SITE_IMAGES;
`;
  fs.writeFileSync(MANIFEST_OUT, ts);
}

// --icons rebuilds only the icon set, leaving the logos, OG image and photos untouched.
if (process.argv.includes('--icons')) {
  const transparent = await loadTransparentLogo(path.join(SRC, LOGO_SRC));
  await buildIcons(await buildSquareMark(transparent), await buildGlobeMark(transparent));
  console.log('Icons done.');
} else if (process.argv.includes('--brand')) {
  // --brand rebuilds logos, mark, icons and the OG image, leaving the photos untouched.
  await buildBrand();
  console.log('Brand done.');
} else {
  await buildBrand();
  const manifest = await buildPhotos();
  writeManifest(manifest);
  console.log('Done.');
}
