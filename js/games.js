/* =====================================================================
   Games — the one list every menu is built from (home, login page and the
   "play this word set" picker). To add a game:
     1. write js/<game>.js and give it a route in js/app.js
     2. add an entry here
   art():       the picture on its tile (inline SVG)
   play(setId): open the game, with that word set when one is given
   ===================================================================== */
window.Games = (function(){
  'use strict';
  const car = (x, y, col) => `<g transform="translate(${x},${y})">
      <rect x="-26" y="-13" width="52" height="26" rx="12" fill="${col}"/>
      <rect x="-10" y="-11" width="22" height="13" rx="6" fill="rgba(255,255,255,.85)"/>
      <circle cx="-14" cy="14" r="6" fill="#1E2340"/><circle cx="16" cy="14" r="6" fill="#1E2340"/>
      <circle cx="26" cy="-2" r="3" fill="#FACC15"/></g>`;
  const flag = Array.from({ length:22 }, (_, i) => `<rect x="${292 + (i % 2) * 11}" y="${14 + (i >> 1) * 11.1}" width="11" height="11.1" fill="${(i + (i >> 1)) % 2 ? '#fff' : '#1E2340'}"/>`).join('');
  const track = `<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="6" y="14" width="308" height="122" rx="14" fill="#2a2f55"/>${flag}
      <line x1="22" y1="75" x2="286" y2="75" stroke="rgba(255,255,255,.28)" stroke-width="3" stroke-dasharray="15 13"/>${car(170, 46, '#38BDF8')}${car(110, 104, '#FB7185')}</svg>`;

  const list = [
    { id:'race', cls:'race', title:'Đua xe', text:'Hai đội chọn từ đúng để xe về đích trước.',
      art:() => track,
      play(setId){
        const sets = Store.sets(), last = Store.cfg().lastSet;
        const set = sets.find(s => s.id === (setId || last)) || sets[0];
        if(set) location.hash = '#play/' + set.id; else UI.toast('Tạo một bộ từ trước đã nhé!');
      } },
    { id:'pepper', cls:'pep-link', title:'Chuyền ớt', text:'Nói đúng thì chuyền. Ai giữ ớt lúc nổ là thua!',
      art:() => Pepper.faces[0] + Pepper.mascot + Pepper.faces[1],
      play(setId){ location.hash = '#pepper' + (setId ? '/' + setId : ''); } }
  ];

  const tile = (g, extra) => `<span class="game-art" aria-hidden="true">${g.art()}</span><span class="game-txt"><h2>${g.title}</h2>${extra || ''}</span>`;
  const menu = () => `<div class="games">${list.map(g => `<button class="game ${g.cls}" data-game="${g.id}">${tile(g, `<p>${g.text}</p><span class="btn go">${UI.icon('play', 18)} Chơi</span>`)}</button>`).join('')}</div>`;
  const showcase = () => `<div class="games show" aria-hidden="true">${list.slice(0, 4).map(g => `<div class="game ${g.cls}">${tile(g)}</div>`).join('')}</div>`;
  function bind(root, setId, before){
    root.querySelectorAll('[data-game]').forEach(b => b.onclick = () => { if(before) before(); list.find(g => g.id === b.dataset.game).play(setId); });
  }
  // a word set was chosen first: ask which game to play with it
  function pick(set){
    const name = document.createElement('i'); name.textContent = set.name;
    const m = UI.modal(`<div class="sheet-h"><h2>Chơi trò nào với “${name.innerHTML}”?</h2><button class="sheet-x" data-x aria-label="Đóng">×</button></div><div class="sheet-b pick-game">${menu()}</div>`);
    bind(m, set.id, () => UI.close(m));
    m.querySelector('[data-game]').focus();
  }
  return { list, menu, showcase, bind, pick };
})();
