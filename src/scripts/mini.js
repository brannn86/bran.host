// The small player on Notes, shown only while the deck is still playing.
import { $ } from './common.js';
import { S, setPower, say } from './player.js';

document.addEventListener('astro:page-load', () => {
  if (!$('mini')) return;
  $('mini').hidden = !(S.power && S.on);
  if (S.power && !S.on) setPower(false); // tuned to nothing: don't carry hiss into a blog post
  say(S.now);
  $('stop').onclick = () => { setPower(false); $('mini').hidden = true; };
});
