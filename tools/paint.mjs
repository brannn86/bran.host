// Paints the 666's case and writes public/art/666-red.webp and 666-purple.webp. Run: node tools/paint.mjs
import sharp from 'sharp';

const W = 1020, H = 1338, BONE = [226, 212, 180], BARE = [38, 35, 39], COATS = { red: [190, 24, 27], purple: [94, 38, 176] };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const hash = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 69069) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
const cloud = (x, y, s) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .28 + noise(x * 4.3, y * 4.3, s + 2) * .17;
// How far inside the rounded case a point is
const inside = (x, y) => { const r = 50, a = Math.abs(x - W / 2) - W / 2 + r, b = Math.abs(y - H / 2) - H / 2 + r; return r - Math.hypot(Math.max(a, 0), Math.max(b, 0)) - Math.min(Math.max(a, b), 0); };

for (const [name, coat] of Object.entries(COATS)) {
  const out = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = x + .5, py = y + .5, e = inside(px, py);
    if (e <= -1) continue;
    const big = cloud(x / 130, y / 130, 3), fine = cloud(x / 26, y / 26, 12);
    // Second coat: sprayed from the edges, heaviest at the bottom, speckled where it fades out
    let t = smooth(-70, 70, 38 + 300 * smooth(1096, 1338, y) * (.55 + .45 * Math.abs(x - 510) / 500) + 40 * smooth(196, 0, y) + (big - .5) * 230 - e);
    t = smooth(.3, .7, t + (hash(x >> 1, y >> 1, 5) - .5) * .75 * (1 - Math.abs(t * 2 - 1)) + (fine - .5) * .15);
    // Wear: down to bare plastic at the corners, the edges and around the footswitch
    const corner = smooth(150, 20, Math.min(Math.hypot(x, y), Math.hypot(x - W, y), Math.hypot(x, y - H), Math.hypot(x - W, y - H)));
    const wear = Math.max((fine - .46) * 70 + (big - .5) * 50 + corner * 34 + 7 - e, (fine - .55) * 110 + (big - .5) * 50 + 6 - Math.abs(Math.hypot(x - 508, y - 1049) - 128) * .8);
    const bare = smooth(-1.5, 1.5, wear); t *= 1 - smooth(5.5, 8.5, wear + 7);
    // Light from the top left: moulded edge, rough plastic showing through the paint
    const edge = smooth(34, 0, e), slope = (inside(px + 2, py + 2) - inside(px - 2, py - 2)) / 5.7;
    const rough = (noise((x + 2) / 5, (y + 2) / 5, 40) - noise(x / 5, y / 5, 40)) * .16 + (fine - .5) * .1;
    const light = 1.04 - .16 * (x / W + y / H) / 2 + edge * slope * (slope > 0 ? .2 : .55) + rough;
    const q = (y * W + x) * 4;
    for (let i = 0; i < 3; i++) out[q + i] = clamp(((BONE[i] * (1 - t) + coat[i] * t) * (1 - bare) + BARE[i] * bare) * light + edge * slope * 14, 0, 255);
    out[q + 3] = clamp(e + 1) * 255;
  }
  const { size } = await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 74 }).toFile(`public/art/666-${name}.webp`);
  console.log(name, Math.round(size / 1024) + ' KB');
}
