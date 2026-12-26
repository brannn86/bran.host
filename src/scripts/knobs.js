// Every knob: scroll over it, or drag it up/right. The hidden range input keeps the value and the keyboard control.
function turnBy(el, steps) {
  const s = +el.step || 1, was = el.value;
  // el.at keeps the part of a step that el.value rounds away, so slow drags still add up.
  const from = Math.abs(el.at - was) <= s / 2 + 1e-6 ? el.at : +was;
  el.at = Math.min(+el.max, Math.max(+el.min, from + steps * s));
  el.value = el.at;
  if (el.value !== was) el.dispatchEvent(new Event('input'));
}

document.addEventListener('astro:page-load', () => {
  for (const k of document.querySelectorAll('.k')) {
    const face = k.querySelector('i'), el = k.querySelector('input'), px = Math.max(2, 150 / ((el.max - el.min) / (+el.step || 1)));
    let last = null;
    face.addEventListener('wheel', (e) => {
      if (e.ctrlKey || !e.deltaY) return; // ctrl + wheel is browser zoom
      e.preventDefault();
      // A mouse wheel sends big jumps, one per click. A trackpad sends many small ones.
      const d = e.deltaMode ? Math.sign(e.deltaY) : Math.max(-1, Math.min(1, e.deltaY / 50));
      turnBy(el, -d * (el.dataset.wheel || 5));
    }, { passive: false });
    face.onpointerdown = (e) => { if (e.button) return; e.preventDefault(); face.setPointerCapture(e.pointerId); last = e; };
    face.onpointermove = (e) => { if (!last) return; turnBy(el, (e.clientX - last.clientX + last.clientY - e.clientY) / px); last = e; };
    face.onpointerup = face.onpointercancel = () => last = null;
  }
});
