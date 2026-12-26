import { $, still, hex, B, turn, shade, seg, dots, tonebox, amp, clipper, life } from './common.js';
import { S, A, mix, settle, setPower, say } from './player.js';

const DRAW = { tonebox, amp, clipper, life };
let P = [], colour = false, shown = '', raf = 0, timer = 0;

const near = () => P.reduce((b, q) => Math.abs(q.freq - S.freq) < Math.abs(b.freq - S.freq) ? q : b);

function deck() {
  if (!$('deck')) return;
  const f = S.freq = +$('tune').value, p = near(), off = Math.abs(p.freq - f), on = off < .3, sig = S.sig = Math.max(0, 1 - off / 1.3), name = on ? p.title : 'No signal';
  S.on = on ? p : null;
  seg($('freq'), f.toFixed(1), 4);
  if (name !== shown) { dots($('name'), shown = name, 13); for (const q of P) q.el.hidden = !on || q !== p; }
  $('lock').className = on ? 'lit' : ''; $('live').className = on && p.stream ? 'lit' : ''; $('snd').className = S.power ? 'lit' : '';
  $('tune').setAttribute('aria-valuetext', f.toFixed(1) + ', ' + name);
  $('ftune').value = f; turn($('ftune'), (f - 87) / 7); $('ftune').setAttribute('aria-valuetext', f.toFixed(1) + ', ' + name); // 7 MHz per sweep, so it spins like a real tuner
  const x = new ImageData(240, 180), o = x.data, [a, b, c] = p.rgb;
  for (let n = 0; n < 43200; n++) {
    const v = p.lum[n] * sig + Math.random() * (1 - sig), q = n * 4;
    if (colour && on) for (let i = 0; i < 3; i++) o[q + i] = v < .5 ? a[i] + (b[i] - a[i]) * v * 2 : b[i] + (c[i] - b[i]) * (v * 2 - 1);
    else { const k = v ** .8 - .045 > (B[((n / 240 | 0) & 3) * 4 + (n % 240 & 3)] + .5) / 16; o[q] = k ? 125 : 4; o[q + 1] = k ? 255 : 8; o[q + 2] = k ? 230 : 7; }
    o[q + 3] = 255;
  }
  $('dpic').getContext('2d').putImageData(x, 0, 0);
  mix(); clearTimeout(timer); timer = setTimeout(settle, 250);
}

function volume() {
  turn($('dvol'), S.vol);
  $('volbar').firstChild.textContent = 'Vol ' + Math.round(S.vol * 100);
  [...$('volbar').querySelectorAll('i')].forEach((e, i) => e.className = i < Math.round(S.vol * 20) ? 'lit' : '');
}

function power(v) { setPower(v); $('power').setAttribute('aria-pressed', v); deck(); }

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

// Meters read the real sound. With sound off they idle low.
const bins = new Uint8Array(1024), wave = new Float32Array(2048);
function levels() {
  const on = S.power && A, t = performance.now() / 900;
  if (on) A.an.getByteFrequencyData(bins);
  [...$('spec').children].forEach((e, i) => {
    let v = .14 + .07 * Math.sin(t + i * .5);
    if (on) { const hz = A.x.sampleRate / 2048, a = Math.floor(50 * 240 ** (i / 24) / hz), b = Math.max(a + 1, Math.ceil(50 * 240 ** ((i + 1) / 24) / hz)); v = Math.max(...bins.subarray(a, b)) / 255; }
    e.style.setProperty('--h', Math.round(v * 100) + '%');
  });
  for (const k of 'LR') {
    let n = 2;
    if (on) { A[k.toLowerCase()].getFloatTimeDomainData(wave); n = Math.max(0, (20 * Math.log10(Math.sqrt(wave.reduce((a, v) => a + v * v, 0) / 2048) + 1e-6) + 42) / 2.4); }
    [...$(k).querySelectorAll('i')].forEach((e, i) => e.className = i < n ? 'lit' : '');
  }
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
  $('spec').innerHTML = '<i></i>'.repeat(24);
  for (const k of 'LR') $(k).innerHTML = `<span>${k}</span>` + '<i></i>'.repeat(16);
  $('tune').value = S.freq; $('dvol').value = S.vol * 100;
  $('volbar').innerHTML = '<span></span>' + Array.from({ length: 20 }, (_, i) => `<i style="height:${20 + i * 80 / 19}%"></i>`).join(''); volume();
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
