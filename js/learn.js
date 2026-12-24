/* =====================================================================
   Learn — flashcards for one word set (#learn/:id): the word, a big
   picture, the meaning, and the English sound. Reads the set only; nothing
   is saved here, and no picture is searched for on its own.
   ===================================================================== */
window.Learn = (function(){
  'use strict';
  const STAY = 4500;                                       // how long a card stays when cards turn by themselves
  const on = { mix:false, voice:true, auto:false, hide:false };   // kept until the page is reloaded
  let dispose;
  function leave(){ if(dispose){ dispose(); dispose = null; } }

  function open(root, id){
    leave();
    const set = Store.get(id);
    if(!set){ location.hash = '#home'; return; }
    const esc = Lobby.esc, find = q => root.querySelector(q);
    const words = set.words.filter(w => String(w.en || '').trim());
    const top = `<header class="learn-top"><button class="iconbtn" data-act="back" aria-label="Về trang chủ">${UI.icon('back')}</button><h1>${esc(set.name)}</h1>
      <button class="btn ghost sm" data-act="edit">${UI.icon('edit', 16)} <span>Sửa từ và hình</span></button>`;
    if(!words.length){
      root.innerHTML = `<main class="learn">${top}</header><section class="learn-card learn-none"><h2>Bộ này chưa có từ nào</h2><button class="btn primary lg" data-act="edit">${UI.icon('plus', 18)} Thêm từ</button></section></main>`;
      root.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { location.hash = b.dataset.act === 'edit' ? '#edit/' + set.id : '#home'; });
      return;
    }
    let order = words.map((_, i) => i), at = 0, pic = 0, open = true, timer;
    const word = () => words[order[at]], last = () => at === words.length - 1;
    const hush = () => window.speechSynthesis?.cancel();
    const say = () => UI.speak(word().en);

    const switches = [['mix','Ngẫu nhiên'],['voice','Tự phát âm'],['auto','Tự chuyển thẻ'],['hide','Che chữ để đố']];
    root.innerHTML = `<main class="learn">${top}
        ${document.fullscreenEnabled ? `<button class="iconbtn" data-act="full" aria-label="Toàn màn hình">${UI.icon('expand')}</button>` : ''}
        <button class="btn go sm" data-act="play">${UI.icon('play', 16)} Chơi</button></header>
      <section class="learn-card">
        <div class="learn-word"><strong lang="en" data-en></strong><button class="iconbtn" data-act="hear" aria-label="Nghe phát âm">${UI.icon('sound', 26)}</button></div>
        <div class="learn-pic" data-pic></div>
        <div class="learn-vi" data-vi></div>
        <button class="btn primary lg learn-open" data-act="open" hidden>Xem từ <kbd>Space</kbd></button>
      </section>
      <div class="learn-bar" role="progressbar" aria-label="Đã xem" aria-valuemin="1" aria-valuemax="${words.length}"><i></i></div>
      <div class="learn-go"><button class="btn lg" data-act="prev">${UI.icon('back', 20)} Trước</button><b data-n></b><button class="btn primary lg" data-act="next"></button></div>
      <div class="learn-set">${switches.map(([k, t]) => `<button role="switch" data-on="${k}" aria-checked="${on[k]}"><i></i>${t}</button>`).join('')}</div>
      <nav class="learn-list" aria-label="Danh sách từ">${words.map((w, i) => `<button lang="en" data-word="${i}">${esc(w.en)}</button>`).join('')}</nav>
      <p class="learn-from" data-from></p></main>`;

    // the word's own pictures; the ready-made emoji only when there is none
    function picture(){
      const w = word(), list = Words.pics(w), box = find('[data-pic]');
      const plain = () => { box.innerHTML = w.pic ? Pepper.prompt(Object.assign({}, w, { img:null, vi:'' }), 'picture') : `<p>Từ này chưa có hình.</p><button class="btn" data-act="edit">${UI.icon('image', 18)} Chọn hình</button>`; };
      find('[data-from]').textContent = '';
      if(!list.length){ plain(); return; }
      const im = list[pic % list.length];
      box.innerHTML = `<img alt="${open ? 'Hình ' + esc(w.en) : 'Hình của từ cần đoán'}" referrerpolicy="no-referrer">${list.length > 1 ? `<button class="btn sm learn-other" data-act="other">${UI.icon('image', 16)} Hình khác</button>` : ''}`;
      const img = box.firstChild; let tries = 0;
      img.onerror = () => { if(++tries < list.length) img.src = list[(pic + tries) % list.length].u; else plain(); };
      img.src = im.u;
      const from = im.s || (/arasaac/.test(im.u) ? 'ARASAAC' : '');
      if(from && from !== 'Thiết bị') find('[data-from]').textContent = 'Hình: ' + from + (from === 'ARASAAC' ? ' (CC BY-NC-SA)' : '');
    }
    function show(){
      const w = word();
      find('.learn-card').classList.toggle('closed', !open);
      find('[data-en]').textContent = open ? w.en : '?';
      find('[data-vi]').textContent = open ? w.vi || '' : '';
      find('[data-act=hear]').hidden = !open; find('[data-act=open]').hidden = open;
      picture();
      find('[data-n]').textContent = `${at + 1} / ${words.length}`;
      find('.learn-bar').setAttribute('aria-valuenow', at + 1); find('.learn-bar i').style.width = (at + 1) / words.length * 100 + '%';
      find('[data-act=prev]').disabled = !at;
      find('[data-act=next]').innerHTML = last() ? `${UI.icon('replay', 20)} Học lại` : `Tiếp theo ${UI.icon('play', 18)}`;
      root.querySelectorAll('[data-word]').forEach(b => { const now = +b.dataset.word === order[at]; if(now) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    function wait(){
      clearTimeout(timer);
      if(on.auto) timer = setTimeout(() => {
        if(document.hidden || document.querySelector('.modal')) wait();
        else if(!open) reveal();
        else if(last()) flip('auto');                       // the end: stop, the teacher decides
        else go(at + 1);
      }, STAY);
    }
    function go(i){
      at = i; pic = 0; open = !on.hide; hush(); show();
      if(open && on.voice) say();
      Words.preload([words[order[at + 1]]].filter(Boolean));
      wait();
    }
    function reveal(){ open = true; show(); if(on.voice) say(); wait(); }
    function flip(k){
      on[k] = !on[k];
      find(`[data-on=${k}]`).setAttribute('aria-checked', on[k]);
      if(k === 'mix'){ order = words.map((_, i) => i); if(on.mix) order = Words.mix(order); go(0); }
      if(k === 'hide'){ open = !on.hide; hush(); show(); wait(); }
      if(k === 'voice' && !on.voice) hush();
      if(k === 'auto') wait();
    }
    function act(a){
      if(a === 'back') location.hash = '#home';
      else if(a === 'edit') location.hash = '#edit/' + set.id;
      else if(a === 'play') Games.pick(`Chơi trò nào với “${set.name}”?`, set.id);
      else if(a === 'full') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => UI.toast('Không thể mở toàn màn hình trên thiết bị này.'));
      else if(a === 'hear'){ say(); wait(); }
      else if(a === 'open') reveal();
      else if(a === 'other'){ pic++; picture(); wait(); }
      else if(a === 'prev'){ if(at) go(at - 1); }
      else if(a === 'next') go(last() ? 0 : at + 1);
    }
    const events = new AbortController(), opts = { signal:events.signal };
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if(!b) return;
      if(e.detail) b.blur();                               // after a click, Space and arrows belong to the cards
      if(b.dataset.on) flip(b.dataset.on);
      else if(b.dataset.word) go(order.indexOf(+b.dataset.word));
      else if(b.dataset.act) act(b.dataset.act);
    }, opts);
    document.addEventListener('keydown', e => {
      if(e.altKey || e.ctrlKey || e.metaKey || document.querySelector('.modal')) return;
      if(e.key === ' ' && e.target.closest('button')) return;
      const a = { ArrowLeft:'prev', ArrowRight:'next', ' ':open ? 'hear' : 'open' }[e.key];
      if(!a) return;
      e.preventDefault(); if(!e.repeat) act(a);
    }, opts);
    dispose = () => { events.abort(); clearTimeout(timer); hush(); };
    if(on.mix) order = Words.mix(order);
    go(0);
  }
  return { open, leave };
})();
