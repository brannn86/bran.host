import { $, still, hex, B, turn, shade, seg7, dots, tonebox, amp, clipper, life } from './common.js';
import { S, A, mix, settle, setPower, say } from './player.js';

const DRAW = { tonebox, amp, clipper, life };
let P = [], colour = false, shown = '', raf = 0, timer = 0;

const near = () => P.reduce((b, q) => Math.abs(q.freq - S.freq) < Math.abs(b.freq - S.freq) ? q : b);

function picture() {
  const x = new ImageData(240, 180), o = x.data, p = near(), sig = S.sig;
  if (colour) tv(o, p, sig);
  else for (let n = 0; n < 43200; n++) {
    const v = p.lum[n] * sig + Math.random() * (1 - sig), q = n * 4, k = v ** .8 - .045 > (B[((n / 240 | 0) & 3) * 4 + (n % 240 & 3)] + .5) / 16;
    o[q] = k ? 125 : 4; o[q + 1] = k ? 255 : 8; o[q + 2] = k ? 230 : 7; o[q + 3] = 255;
  }
  $('dpic').getContext('2d').putImageData(x, 0, 0);
}

// Colour picture on an analogue TV. As the signal drops, lines slip sideways and grey snow takes over.
function tv(o, { lum, rgb: [a, b, c] }, sig) {
  const bad = 1 - sig, t = still ? 0 : performance.now() / 1000, roll = t * 45 % 300 - 60;
  for (let y = 0; y < 180; y++) {
    const slip = Math.round(bad * (7 * Math.sin(y / 11 + t * 5) + (Math.random() - .5) * 8));
    const line = (.85 + Math.random() * .3) * (1 - .4 * Math.exp(-(((y - roll) / 22) ** 2))); // uneven lines, plus a soft dark bar rolling down
    let snow = Math.random();
    for (let w = 0; w < 240; w++) {
      const n = y * 240 + w, q = n * 4, v = lum[y * 240 + Math.min(239, Math.max(0, w + slip))];
      snow = snow * .3 + Math.random() * .7; // each grain smears a little to the right
      const g = Math.max(0, snow - .22) * 340 * line;
      for (let i = 0; i < 3; i++) o[q + i] = (v < .5 ? a[i] + (b[i] - a[i]) * v * 2 : b[i] + (c[i] - b[i]) * (v * 2 - 1)) * sig + g * bad;
      o[q + 3] = 255;
    }
  }
}
// The snow moves whenever the signal is weak. The dots step at half the speed, so they read as characters and not a blur.
let frame = 0;
setInterval(() => { if ($('deck') && S.sig < 1 && !still && !document.hidden && (colour || ++frame % 2)) picture(); }, 40);

function deck() {
  if (!$('deck')) return;
  const f = S.freq = +$('tune').value, p = near(), off = Math.abs(p.freq - f), on = off < .3, sig = S.sig = Math.max(0, 1 - off / 1.3), name = on ? p.title : 'No signal';
  S.on = on ? p : null;
  seg7($('freq'), f.toFixed(1), 5);
  $('scale').querySelectorAll('i').forEach((e, i) => { const d = Math.abs(i - Math.round((f - 87) * 4)); e.className = d ? d < 2 ? 'near' : '' : 'lit'; });
  $('scale').querySelectorAll('b').forEach((e, i) => e.className = on && P[i] === p ? 'lit' : '');
  [...$('signal').children].forEach((e, i) => e.className = sig > i / 5 ? 'lit' : '');
  if (name !== shown) { dots($('name'), shown = name, 13); for (const q of P) q.el.hidden = !on || q !== p; }
  $('lock').className = on ? 'lit' : ''; $('live').className = on && p.stream ? 'lit' : ''; $('snd').className = S.power ? 'lit' : '';
  $('tune').setAttribute('aria-valuetext', f.toFixed(1) + ', ' + name);
  $('ftune').value = f; turn($('ftune'), (f - 87) / 7); $('ftune').setAttribute('aria-valuetext', f.toFixed(1) + ', ' + name); // 7 MHz per sweep, so it spins like a real tuner
  picture();
  mix(); clearTimeout(timer); timer = setTimeout(settle, 250);
}

function volume() {
  turn($('dvol'), S.vol);
  $('volbar').firstChild.setAttribute('class', S.vol > 0 ? 'lit' : '');
  [...$('volbar').querySelectorAll('i')].forEach((e, i) => e.className = i < Math.round(S.vol * 20) ? 'lit' : '');
}

function power(v) { setPower(v); $('power').setAttribute('aria-pressed', v); deck(); levels(); }

function seek(s) {
  const l = s > 0 ? P.filter((p) => p.freq > S.freq + .05) : P.filter((p) => p.freq < S.freq - .05).reverse(), to = (l[0] || P[s > 0 ? 0 : P.length - 1]).freq;
  cancelAnimationFrame(raf);
  const go = () => {
    const v = +$('tune').value, r = to - v;
    $('tune').value = still || Math.abs(r) < .15 ? to : v + Math.sign(r) * Math.max(.1, Math.abs(r) * .12);
    deck();
    if (Math.abs(to - $('tune').value) > .04) raf = requestAnimationFrame(go);
  };
  go();
}

// Glow, 0 to 1: where this moment sits between the recent quietest and loudest, so every song pulses.
let lo = 0, hi = .02, heard = null;
const lv = { deck: 0, L: 0, R: 0 };
function glow(id, to) {
  lv[id] += (to - lv[id]) * (to > lv[id] ? .6 : .22); // quick to light, slower to fade
  $(id).style.setProperty('--lv', (still && S.power ? .3 : lv[id]).toFixed(2));
}

// Meters read the real sound. With sound off they idle low.
const bins = new Uint8Array(1024), wave = new Float32Array(2048);
function levels() {
  // Tape counter: only real audio has a position, the placeholder loops don't
  const s = S.power && A && !A.el.paused ? Math.floor(A.el.currentTime) : -1, c = s < 0 ? '--:--' : [s / 60 % 100, s % 60].map((v) => String(Math.floor(v)).padStart(2, 0)).join(':');
  if ($('time').dataset.t !== c) seg7($('time'), $('time').dataset.t = c, 5);
  const on = S.power && A, t = performance.now() / 900;
  if (on) A.an.getByteFrequencyData(bins);
  [...$('spec').children].forEach((e, i) => {
    let v = .14 + .07 * Math.sin(t + i * .5);
    if (on) { const hz = A.x.sampleRate / 2048, a = Math.floor(50 * 240 ** (i / 24) / hz), b = Math.max(a + 1, Math.ceil(50 * 240 ** ((i + 1) / 24) / hz)); v = Math.max(...bins.subarray(a, b)) / 255; }
    e.style.setProperty('--v', v.toFixed(2));
  });
  if (heard !== S.on) { heard = S.on; lo = 0; hi = .02; }
  hi = Math.max(.02, hi * .99);
  let loud = 0;
  for (const k of 'LR') {
    let n = 2, to = 0;
    if (on) {
      A[k.toLowerCase()].getFloatTimeDomainData(wave);
      const rms = Math.sqrt(wave.reduce((a, v) => a + v * v, 0) / 2048);
      n = Math.max(0, (20 * Math.log10(rms + 1e-6) + 42) / 2.4);
      hi = Math.max(hi, rms); lo = Math.min(rms, lo + (rms - lo) * .02);
      to = (rms - lo) / Math.max(hi - lo, hi * .4); // the floor keeps steady hiss from flickering
      loud = Math.max(loud, to);
    }
    glow(k, to);
    [...$(k).querySelectorAll('i')].forEach((e, i) => e.className = i < n ? 'lit' : '');
  }
  glow('deck', loud);
}
setInterval(() => { if ($('deck') && !document.hidden && !(still && !S.power)) levels(); }, 60);

document.addEventListener('astro:page-load', () => {
  if (!$('deck')) return;
  shown = '';
  P = [...$('desc').children].map((el) => { const p = JSON.parse(el.dataset.station); return { ...p, el, rgb: p.colours.map(hex), lum: shade(DRAW[p.drawing] || (() => {})) }; });
  for (const p of P) if (p.image) {
    const img = new Image();
    img.onload = () => { const s = Math.min(400 / img.width, 300 / img.height), w = img.width * s, h = img.height * s; p.lum = shade((c) => c.drawImage(img, 200 - w / 2, 150 - h / 2, w, h)); deck(); };
    img.src = p.image;
  }
  // 85 bars, one per 0.25 MHz, with MHz numbers below and project numbers above
  const at = (f) => `style="left:${(.5 + (f - 87) * 4) / .85}%"`;
  $('scale').innerHTML = '<i></i>'.repeat(85) + [88, 92, 96, 100, 104, 108].map((f) => `<span ${at(f)}>${f}</span>`).join('') + P.map((p, i) => `<b ${at(p.freq)}>${i + 1}</b>`).join('');
  $('spec').innerHTML = '<i></i>'.repeat(24);
  for (const k of 'LR') $(k).innerHTML = `<span>${k}</span>` + '<i></i>'.repeat(16);
  $('tune').value = S.freq; $('dvol').value = S.vol * 100;
  $('volbar').innerHTML = '<svg viewBox="0 0 24 24"><path d="M2 8.5h4.5L13 3v18l-6.5-5.5H2z"/><path d="M16 8.5q3 3.5 0 7M19 5.5q5.5 6.5 0 13" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>' + Array.from({ length: 20 }, (_, i) => `<i style="height:${20 + i * 80 / 19}%"></i>`).join(''); volume();
  $('col').setAttribute('aria-pressed', colour); $('power').setAttribute('aria-pressed', S.power);
  $('tune').oninput = () => { cancelAnimationFrame(raf); deck(); };
  $('ftune').oninput = () => { $('tune').value = $('ftune').value; $('tune').oninput(); };
  $('prev').onclick = () => seek(-1); $('next').onclick = () => seek(1);
  $('col').onclick = () => { colour = !colour; $('col').setAttribute('aria-pressed', colour); deck(); };
  $('power').onclick = () => power(!S.power); $('stop').onclick = () => power(false);
  $('dvol').oninput = () => { S.vol = $('dvol').value / 100; volume(); mix(); };
  say(S.now); levels(); deck();
});
document.addEventListener('astro:before-swap', () => cancelAnimationFrame(raf));
