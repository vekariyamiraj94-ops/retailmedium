import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

function escapeXml(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function buildSvgArtwork(spec) {
    const safeTitle = escapeXml(spec.title);
    const safeSubtitle = escapeXml(spec.subtitle);
    const safeEmoji = escapeXml(spec.emoji);
    
    return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="400" viewBox="0 0 520 400">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${spec.bgStart}" />
      <stop offset="100%" stop-color="${spec.bgEnd}" />
    </linearGradient>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#0f172a" flood-opacity="0.12" />
    </filter>
  </defs>
  <rect width="520" height="400" fill="url(#bg)" />
  <circle cx="445" cy="75" r="70" fill="${spec.accent}" opacity="0.14" />
  <circle cx="75" cy="340" r="85" fill="${spec.accent}" opacity="0.12" />
  <rect x="65" y="48" width="390" height="304" rx="28" fill="#ffffff" opacity="0.92" filter="url(#shadow)" />
  <circle cx="260" cy="158" r="72" fill="${spec.bgStart}" stroke="${spec.accent}" stroke-width="3" />
  <text x="260" y="182" font-size="78" text-anchor="middle" font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif">${safeEmoji}</text>
  <text x="260" y="274" font-size="25" font-weight="800" fill="#0f172a" text-anchor="middle" font-family="Plus Jakarta Sans, Segoe UI, Arial, sans-serif">${safeTitle}</text>
  <rect x="145" y="294" width="230" height="32" rx="16" fill="${spec.accent}" opacity="0.14" />
  <text x="260" y="315" font-size="14" font-weight="700" fill="${spec.accent}" text-anchor="middle" font-family="Plus Jakarta Sans, Segoe UI, Arial, sans-serif">${safeSubtitle}</text>
</svg>`;
}

export function ensureSeedImages(categorySpecs, productSpecs) {
    // Vercel serverless runtime has a read-only filesystem; static uploads live in client/public/uploads & server/uploads
    if (process.env.VERCEL) {
        return;
    }

    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const uploadsRoot = path.resolve(__dirname, '../../uploads');
    const catDir = path.join(uploadsRoot, 'categories');
    const prodDir = path.join(uploadsRoot, 'products');

    try {
        if (!fs.existsSync(catDir))
            fs.mkdirSync(catDir, { recursive: true });
        if (!fs.existsSync(prodDir))
            fs.mkdirSync(prodDir, { recursive: true });

        for (const spec of categorySpecs) {
            const target = path.join(catDir, spec.filename);
            if (!fs.existsSync(target)) {
                fs.writeFileSync(target, buildSvgArtwork(spec), 'utf-8');
            }
        }

        for (const spec of productSpecs) {
            const target = path.join(prodDir, spec.filename);
            if (!fs.existsSync(target)) {
                fs.writeFileSync(target, buildSvgArtwork(spec), 'utf-8');
            }
        }
    }
    catch (err) {
        console.warn('⚠️  [SeedImages] Skipping seed image write:', err?.message || err);
    }
}
