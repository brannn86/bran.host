// The sound behind the deck. It lives outside the page, so it keeps playing while you read Notes.
import { $, pluck } from './common.js';

export const S = { power: false, on: null, freq: 88.1, vol: .6, sig: 1, now: '' }; // on: the station tuned in, or null
export let A = null;
let cur = null, tries = 0, poll = 0;

export const say = (t) => { S.now = t; if ($('now')) $('now').textContent = t; };

function audio() {
  const x = new AudioContext(), el = new Audio(), hiss = x.createBufferSource(), hb = x.createBuffer(1, x.sampleRate * 2, x.sampleRate);
  const g = (v) => { const n = x.createGain(); n.gain.value = v; return n; }, an = () => { const n = x.createAnalyser(); n.fftSize = 2048; return n; };
  el.crossOrigin = 'anonymous';
  hb.getChannelData(0).forEach((_, i, d) => d[i] = Math.random() * 2 - 1); hiss.buffer = hb; hiss.loop = true;
  A = { x, el, sig: g(0), noise: g(0), out: g(0), pre: g(1), an: an(), l: an(), r: an(), loops: new Map() };
  const lp = x.createBiquadFilter(), sp = x.createChannelSplitter(2);
  lp.frequency.value = 3800; A.pre.channelCount = 2; A.pre.channelCountMode = 'explicit';
  x.createMediaElementSource(el).connect(A.sig); A.sig.connect(A.pre);
  hiss.connect(lp).connect(A.noise).connect(A.pre);
  A.pre.connect(A.an); A.pre.connect(sp); sp.connect(A.l, 0); sp.connect(A.r, 1);
  A.pre.connect(A.out).connect(x.destination); hiss.start();
  el.onplaying = () => { tries = 0; if (cur?.status) title(); else if (cur) say('Now playing: ' + (cur.songTitle || cur.title)); };
  el.onwaiting = () => say('Connecting');
  // A live stream can be joined mid-frame, which browsers treat as fatal. Reconnecting lands somewhere else.
  el.onerror = () => {
    const p = cur; if (!p) return;
    if (p.stream && tries++ < 8) setTimeout(() => { if (cur === p) { el.src = p.stream; el.play().catch(() => {}); } }, 350);
    else say("Can't reach the audio right now.");
  };
}

function station(p) {
  if (p?.id === cur?.id) return;
  cur = p; tries = 0; clearInterval(poll); say('');
  if (A.el.getAttribute('src')) { A.el.pause(); A.el.removeAttribute('src'); A.el.load(); }
  if (A.loop) { A.loop.stop(); A.loop = null; }
  if (!p) return;
  if (p.stream || p.song) {
    say('Connecting'); A.el.loop = !p.stream; A.el.src = p.stream || p.song; A.el.play().catch(() => {});
    if (p.status) poll = setInterval(title, 20000);
    return;
  }
  let b = A.loops.get(p.id);
  if (!b) { const w = pluck(A.x.sampleRate, p.loop, [0], .3, 5); b = A.x.createBuffer(1, w.length, A.x.sampleRate); b.copyToChannel(w, 0); A.loops.set(p.id, b); }
  A.loop = A.x.createBufferSource(); A.loop.buffer = b; A.loop.loop = true; A.loop.connect(A.sig); A.loop.start();
  say('Placeholder loop. A song goes here.');
}

async function title() {
  const p = cur; if (!p?.status) return;
  let t = '';
  try { const s = [].concat((await (await fetch(p.status)).json()).icestats.source).find((s) => s.listenurl.endsWith(new URL(p.stream).pathname)); t = s?.title; } catch {}
  if (p === cur) say(t ? 'Now playing: ' + t : 'On air');
}

export function mix() {
  if (!A) return;
  const to = (n, v) => n.gain.setTargetAtTime(v, A.x.currentTime, .04);
  to(A.sig, S.sig * S.sig); to(A.noise, (1 - S.sig) * .07); to(A.out, S.power ? S.vol ** 1.6 * 1.4 : 0);
}
export function settle() { if (A) station(S.power ? S.on : null); }
export function setPower(v) { S.power = v; if (v && !A) audio(); if (v) A.x.resume(); mix(); settle(); }
