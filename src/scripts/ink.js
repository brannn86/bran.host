import { ink, save } from './common.js';

const buttons = () => document.querySelectorAll('.ink');
const sync = () => buttons().forEach((b) => b.setAttribute('aria-checked', ink()));

document.addEventListener('astro:page-load', () => {
  sync();
  buttons().forEach((b) => b.onclick = () => {
    const c = ink() ? 'red' : 'purple';
    document.documentElement.dataset.ink = c;
    save('ink', c);
    sync();
    document.dispatchEvent(new Event('ink'));
  });
});
