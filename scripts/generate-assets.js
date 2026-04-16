/**
 * Generates all required Expo image assets (icon, splash, favicon)
 * using the sharp library (SVG → PNG conversion).
 *
 * Run with:  node scripts/generate-assets.js
 */

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const ASSETS = path.join(__dirname, '..', 'assets');
if (!fs.existsSync(ASSETS)) fs.mkdirSync(ASSETS, { recursive: true });

// ─── Colour palette (matches the app theme) ───────────────────────────────────
const BLUE     = '#1B4F72';
const DARK_BLUE= '#154360';
const ORANGE   = '#E67E22';
const DARK_ORG = '#CA6F1E';
const WHITE    = '#FFFFFF';
const LIGHT_BLU= '#AED6F1';

// ─── Icon SVG  (1024 × 1024) ─────────────────────────────────────────────────
const iconSvg = `
<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${BLUE}"/>
      <stop offset="100%" stop-color="${DARK_BLUE}"/>
    </linearGradient>
  </defs>

  <!-- Background with rounded corners -->
  <rect width="1024" height="1024" rx="200" fill="url(#bg)"/>

  <!-- ── Outer glow ring ── -->
  <circle cx="512" cy="480" r="340" fill="none" stroke="${ORANGE}" stroke-width="8" opacity="0.25"/>

  <!-- ── Chimney ── -->
  <rect x="634" y="228" width="64" height="148" rx="8" fill="${DARK_ORG}"/>

  <!-- ── Roof (orange triangle) ── -->
  <polygon points="512,170 180,490 844,490" fill="${ORANGE}"/>
  <!-- Roof highlight -->
  <polygon points="512,170 180,490 512,490" fill="${DARK_ORG}" opacity="0.25"/>

  <!-- ── House body ── -->
  <rect x="220" y="478" width="584" height="370" rx="10" fill="${WHITE}"/>

  <!-- ── Left window ── -->
  <rect x="258" y="520" width="148" height="124" rx="14" fill="${LIGHT_BLU}"/>
  <line x1="332" y1="520" x2="332" y2="644" stroke="${WHITE}" stroke-width="5"/>
  <line x1="258" y1="582" x2="406" y2="582" stroke="${WHITE}" stroke-width="5"/>

  <!-- ── Right window ── -->
  <rect x="618" y="520" width="148" height="124" rx="14" fill="${LIGHT_BLU}"/>
  <line x1="692" y1="520" x2="692" y2="644" stroke="${WHITE}" stroke-width="5"/>
  <line x1="618" y1="582" x2="766" y2="582" stroke="${WHITE}" stroke-width="5"/>

  <!-- ── Door (arched) ── -->
  <path d="M 432 848 L 432 690 Q 432 640 512 640 Q 592 640 592 690 L 592 848 Z"
        fill="${BLUE}"/>
  <!-- Door knob -->
  <circle cx="576" cy="755" r="10" fill="${ORANGE}"/>

  <!-- ── Door step ── -->
  <rect x="406" y="844" width="212" height="18" rx="6" fill="${ORANGE}"/>

  <!-- ── Brand text ── -->
  <text x="512" y="960"
        text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif"
        font-size="62"
        font-weight="bold"
        letter-spacing="3"
        fill="${WHITE}"
        opacity="0.92">UNCLE RAMI</text>

  <!-- ── Key dots beneath brand ── -->
  <circle cx="452" cy="988" r="5" fill="${ORANGE}" opacity="0.8"/>
  <circle cx="512" cy="988" r="5" fill="${ORANGE}" opacity="0.8"/>
  <circle cx="572" cy="988" r="5" fill="${ORANGE}" opacity="0.8"/>
</svg>`;

// ─── Splash SVG  (1080 × 1920 – fits all portrait phones) ────────────────────
const splashSvg = `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="splashBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${BLUE}"/>
      <stop offset="100%" stop-color="${DARK_BLUE}"/>
    </linearGradient>
  </defs>

  <!-- Full-screen background -->
  <rect width="1080" height="1920" fill="url(#splashBg)"/>

  <!-- Decorative circles -->
  <circle cx="540" cy="820" r="500" fill="${WHITE}" opacity="0.04"/>
  <circle cx="540" cy="820" r="400" fill="${WHITE}" opacity="0.04"/>

  <!-- ── Chimney ── -->
  <rect x="664" y="424" width="60" height="138" rx="8" fill="${DARK_ORG}"/>

  <!-- ── Roof ── -->
  <polygon points="540,280 230,610 850,610" fill="${ORANGE}"/>
  <polygon points="540,280 230,610 540,610" fill="${DARK_ORG}" opacity="0.2"/>

  <!-- ── House body ── -->
  <rect x="268" y="600" width="544" height="340" rx="10" fill="${WHITE}"/>

  <!-- ── Left window ── -->
  <rect x="300" y="636" width="136" height="114" rx="12" fill="${LIGHT_BLU}"/>
  <line x1="368" y1="636" x2="368" y2="750" stroke="${WHITE}" stroke-width="4"/>
  <line x1="300" y1="693" x2="436" y2="693" stroke="${WHITE}" stroke-width="4"/>

  <!-- ── Right window ── -->
  <rect x="640" y="636" width="136" height="114" rx="12" fill="${LIGHT_BLU}"/>
  <line x1="708" y1="636" x2="708" y2="750" stroke="${WHITE}" stroke-width="4"/>
  <line x1="640" y1="693" x2="776" y2="693" stroke="${WHITE}" stroke-width="4"/>

  <!-- ── Door ── -->
  <path d="M 466 940 L 466 800 Q 466 758 540 758 Q 614 758 614 800 L 614 940 Z"
        fill="${BLUE}"/>
  <circle cx="600" cy="870" r="9" fill="${ORANGE}"/>
  <rect x="440" y="936" width="200" height="14" rx="5" fill="${ORANGE}"/>

  <!-- ── Title ── -->
  <text x="540" y="1080"
        text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif"
        font-size="72"
        font-weight="bold"
        letter-spacing="2"
        fill="${WHITE}">UNCLE RAMI'S</text>
  <text x="540" y="1164"
        text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif"
        font-size="72"
        font-weight="bold"
        letter-spacing="2"
        fill="${ORANGE}">PROPERTIES</text>

  <!-- ── Divider ── -->
  <rect x="440" y="1196" width="200" height="4" rx="2" fill="${ORANGE}" opacity="0.8"/>

  <!-- ── Subtitle ── -->
  <text x="540" y="1254"
        text-anchor="middle"
        font-family="Arial, Helvetica, sans-serif"
        font-size="36"
        fill="${LIGHT_BLU}"
        opacity="0.85">Rental Management System</text>
</svg>`;

// ─── Favicon SVG  (64 × 64) ───────────────────────────────────────────────────
const faviconSvg = `
<svg width="64" height="64" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <rect width="64" height="64" rx="12" fill="${BLUE}"/>
  <polygon points="32,8 6,30 58,30" fill="${ORANGE}"/>
  <rect x="10" y="29" width="44" height="28" fill="${WHITE}"/>
  <rect x="26" y="40" width="12" height="17" rx="6" fill="${BLUE}"/>
</svg>`;

// ─── Generate assets ──────────────────────────────────────────────────────────
async function generate() {
  console.log('Generating app assets...\n');

  const tasks = [
    {
      name: 'icon.png (1024×1024)',
      svg: iconSvg,
      file: path.join(ASSETS, 'icon.png'),
      width: 1024, height: 1024,
    },
    {
      name: 'adaptive-icon.png (1024×1024)',
      svg: iconSvg,
      file: path.join(ASSETS, 'adaptive-icon.png'),
      width: 1024, height: 1024,
    },
    {
      name: 'splash.png (1080×1920)',
      svg: splashSvg,
      file: path.join(ASSETS, 'splash.png'),
      width: 1080, height: 1920,
    },
    {
      name: 'favicon.png (64×64)',
      svg: faviconSvg,
      file: path.join(ASSETS, 'favicon.png'),
      width: 64, height: 64,
    },
  ];

  for (const t of tasks) {
    try {
      await sharp(Buffer.from(t.svg))
        .resize(t.width, t.height)
        .png()
        .toFile(t.file);
      console.log(`  ✓  ${t.name}`);
    } catch (err) {
      console.error(`  ✗  ${t.name}: ${err.message}`);
    }
  }

  console.log('\nAll assets saved to /assets/');
}

generate().catch(console.error);
