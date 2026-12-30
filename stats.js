// Anonymous play counter: sends only the event name and phone/PC. The game works the same if it cannot be reached.
(() => {
  if (location.hostname !== 'lexiatalk.github.io') return;
  const d = matchMedia('(hover:hover) and (pointer:fine)').matches ? 'p' : 'm', sent = {};
  const hit = e => {
    if (sent[e]) return; sent[e] = 1;
    try { fetch('https://lexiatastudio.com/wp-json/galguhawa/v1/hit', {method: 'POST', mode: 'no-cors', credentials: 'omit', keepalive: true, body: new URLSearchParams({e, d})}).catch(() => {}); } catch (x) {}
  };
  hit('open');
  addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('#go,#cont,#two,#three,#four,#five'); if (b) hit('start'); }, true);
  // the game notes each finished chapter in galguhawa_c
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (k === 'galguhawa_c' && /^[1-5]$/.test(v)) hit('c' + v); return set.apply(this, arguments); };
})();
