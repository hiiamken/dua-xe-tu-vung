/* =====================================================================
   Games — the one list every menu is built from (home, login page and the
   "play this word set" picker). To add a game:
     1. write js/<game>.js and give it a route in js/app.js
     2. add an entry here
   A two-team game for the TV needs only a description in js/tvgames.js.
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

  const face = (x, y, r, inner, fill) => `<g transform="translate(${x},${y}) rotate(${r})"><rect x="-40" y="-52" width="80" height="104" rx="13" fill="${fill || '#fff'}" stroke="#0b5f43" stroke-width="5"/>${inner}</g>`;
  const cards = `<svg viewBox="0 0 320 150" aria-hidden="true">${face(66, 80, -8, '<path d="M-24 10q24 30 48 0Z" fill="#ff5d5d" stroke="#7a1230" stroke-width="4" stroke-linejoin="round"/><path d="M-9 17v3M2 21v3M12 16v3" stroke="#7a1230" stroke-width="4" stroke-linecap="round"/><circle cy="-18" r="15" fill="#ffc93d"/>')}${face(254, 80, 8, '<path d="M0-26l8 17 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2Z" fill="#6C5CE7" stroke="#3b319c" stroke-width="4" stroke-linejoin="round"/>')}${face(160, 72, 0, '<path d="M-14-14c0-20 29-20 29-1 0 13-15 13-15 27M0 27v1" fill="none" stroke="#a86b00" stroke-width="12" stroke-linecap="round"/>', '#ffe08a')}</svg>`;

  const slapArt = `<svg viewBox="0 0 320 150" aria-hidden="true"><g stroke="#7d1240" stroke-width="5" stroke-linejoin="round">
      <rect x="116" y="26" width="104" height="108" rx="16" fill="#fff" transform="rotate(-5 168 80)"/></g>
      <path d="M137 62c5 38 34 50 62 40-3-3-4-6-3-10-22 4-38-9-46-33Z" fill="#ffd23d" stroke="#7a4a00" stroke-width="4.500" stroke-linejoin="round"/>
      <g fill="none" stroke="#7d1240" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M30 64h14l20-17v56L44 86H30Z" fill="#fff"/><path d="M78 60q11 15 0 30M91 49q20 26 0 52"/></g>
      <g transform="translate(196 34) rotate(-14 50 56)"><path d="M30 62V22a7.500 7.500 0 0 1 15 0V13a7.500 7.500 0 0 1 15 0v9a7.500 7.500 0 0 1 15 0v12a7 7 0 0 1 14 0v36c0 24-13 37-33 37-16 0-25-7-33-20L9 65c-6-10 6-17 13-9Z" fill="#ffd0a1" stroke="#5a2410" stroke-width="5" stroke-linejoin="round"/><path d="M45 22v28M60 22v28M75 34v18" fill="none" stroke="#5a2410" stroke-width="5" stroke-linecap="round"/></g>
      <path d="M226 22l-5-14M250 16l3-14M274 24l11-10" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>`;

  const list = [
    { id:'race', cls:'race', title:'Car Race', text:'Choose the right word. The faster car wins!',
      art:() => track,
      play(setId){
        const sets = Store.library(), last = Store.cfg().lastSet;
        const set = sets.find(s => s.id === (setId || last)) || sets[0];
        location.hash = '#play/' + set.id;
      } },
    { id:'pepper', byName:true, cls:'pep-link', title:'Hot Pepper', text:'Say it and pass it. Don’t hold it when it pops!',
      art:() => Cast.get('monkey').face + Pepper.mascot + Cast.get('tiger').face,
      play(setId){ location.hash = '#pepper' + (setId ? '/' + setId : ''); } },
    { id:'board', byName:true, cls:'tvg', dark:'#17614a', light:'#7fdcb0', title:'Run and Slap', text:'Listen, run and slap the right number.',
      art:() => Board.art(),
      play(setId){ location.hash = '#board' + (setId ? '/' + setId : ''); } },
    ...TvGames.list,
    { id:'missing', byName:true, cls:'missing', title:'What is missing?', text:'Remember the pictures. Which one is gone?',
      art:() => cards,
      play(setId){ location.hash = '#missing' + (setId ? '/' + setId : ''); } },
    { id:'slap', byName:true, cls:'slap', title:'Slap the Word', text:'Listen and slap the right picture on the board.',
      art:() => slapArt,
      play(setId){ location.hash = '#slap' + (setId ? '/' + setId : ''); } }
  ];

  const tint = g => g.dark ? `style="--dark:${g.dark};--light:${g.light}"` : '';
  const tile = (g, extra) => `<span class="game-art" aria-hidden="true">${g.art()}</span><span class="game-txt"><h2>${g.title}</h2>${extra || ''}</span>`;
  const menu = (some) => `<div class="games">${(some || list).map(g => `<button class="game ${g.cls}" ${tint(g)} data-game="${g.id}">${tile(g, `<p>${g.text}</p><span class="btn go">${UI.icon('play', 18)} Play</span>`)}</button>`).join('')}</div>`;
  const showcase = () => `<div class="games show" aria-hidden="true">${list.slice(0, 4).map(g => `<div class="game ${g.cls}" ${tint(g)}>${tile(g)}</div>`).join('')}</div>`;
  function bind(root, setId, before){
    root.querySelectorAll('[data-game]').forEach(b => b.onclick = () => { if(before) before(); list.find(g => g.id === b.dataset.game).play(setId); });
  }
  // a word set or a class was chosen first: ask which game to play with it
  function pick(title, setId, fits){
    const name = document.createElement('i'); name.textContent = title;
    const m = UI.modal(`<div class="sheet-h"><h2>${name.innerHTML}</h2><button class="sheet-x" data-x aria-label="Close">×</button></div><div class="sheet-b pick-game">${menu(fits && list.filter(fits))}</div>`);
    bind(m, setId, () => UI.close(m));
    m.querySelector('[data-game]').focus();
  }
  return { list, menu, showcase, bind, pick };
})();
