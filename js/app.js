/* =====================================================================
   App — shared UI helpers (toast, modal, confirm, speak, car) and the
   hash router: #home, #learn/:id (flashcards), #edit/:id (word set), #class/:id, #play/:id (race), #pepper, #missing, #slap,
   and #<game> for each game in js/tvgames.js.
   ===================================================================== */
window.UI = (function(){
  'use strict';
  let toastT = 0;
  function toast(msg){
    let t = document.getElementById('toast');
    if(!t){ t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.innerHTML = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800);
  }
  function modal(inner){
    const wrap = document.createElement('div'); wrap.className = 'modal';
    const sheet = document.createElement('div'); sheet.className = 'sheet'; sheet.innerHTML = inner;
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', sheet.querySelector('h2')?.textContent || '');
    sheet.opener = document.activeElement;
    wrap.appendChild(sheet); document.body.appendChild(wrap);
    wrap.addEventListener('click', e => { if(e.target === wrap) close(sheet); });
    sheet.querySelectorAll('[data-x]').forEach(b => b.onclick = () => close(sheet));
    document.addEventListener('keydown', function keys(e){
      if(!wrap.isConnected){ document.removeEventListener('keydown', keys); return; }
      if(wrap !== [...document.querySelectorAll('.modal')].pop()) return;       // only the window on top
      if(e.key === 'Escape'){ close(sheet); return; }
      if(e.key !== 'Tab') return;                                               // Tab stays inside it
      const all = [...sheet.querySelectorAll('button,a[href],input,select,textarea')].filter(x => !x.disabled && x.offsetParent);
      const end = e.shiftKey ? all[0] : all[all.length - 1];
      if(all.length && (document.activeElement === end || !sheet.contains(document.activeElement))){ e.preventDefault(); (e.shiftKey ? all[all.length - 1] : all[0]).focus(); }
    });
    return sheet;
  }
  function close(sheet){ const w = sheet && sheet.closest ? sheet.closest('.modal') : null; if(!w || !w.isConnected) return; w.remove(); if(sheet.opener?.isConnected) sheet.opener.focus({ preventScroll:true }); }
  function confirm(title, msg, onYes){
    const m = modal(`<div class="sheet-h"><h2>${title}</h2><button class="sheet-x" data-x aria-label="Đóng">×</button></div>
      <div class="sheet-b"><p style="margin:0;color:var(--ink-soft);font-weight:600">${msg}</p></div>
      <div class="sheet-f"><button class="btn ghost" data-x>Huỷ</button><button class="btn danger" data-yes>Xoá</button></div>`);
    m.querySelector('[data-yes]').onclick = () => { close(m); onYes && onYes(); };
  }
  // The first English voice on Windows is a flat old robot, so ask for the livelier ones first:
  // Edge's natural voices, then Google's in Chrome (both need the internet), then a woman's voice.
  let voice = null;
  const lively = v => (/^en[-_]US/i.test(v.lang) ? 2 : 0) + (/natural/i.test(v.name) ? 8 : /google/i.test(v.name) ? 6 : /samantha|zira|aria|jenny/i.test(v.name) ? 4 : 0) + (/\b(ana|ava|jenny|aria)\b/i.test(v.name) ? 1 : 0);
  function pickVoice(){ try{ voice = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang) && (v.localService || navigator.onLine)).sort((a,b) => lively(b)-lively(a))[0] || null; }catch(e){} }
  try{ pickVoice(); if('speechSynthesis' in window) speechSynthesis.onvoiceschanged = pickVoice; addEventListener('online', pickVoice); addEventListener('offline', pickVoice); }catch(e){}
  const canSpeak = word => { if(!voice) pickVoice(); return !!voice || !!(word && window.Voice?.has(word)); };      // is there an English voice, or a recording of this word?
  function speak(word){
    hush();
    const me = ++turn, end = () => { if(me===turn) hush(); }, text = String(word || '');
    window.Sound?.talk(true); quietTimer = setTimeout(end, 9000);        // some browsers never tell that they are done
    // the recording is louder and clearer than the browser's own voice, which takes over for other words
    if(window.Voice?.play(text, end, () => { if(me===turn) read(text, end); })) return;
    read(text, end);
  }
  // stop talking; the music comes back up
  let turn = 0, quietTimer = 0;
  function hush(){ turn++; clearTimeout(quietTimer); window.Voice?.stop(); try{ speechSynthesis.cancel(); }catch(e){} window.Sound?.talk(false); }
  function read(text, end){
    if(!('speechSynthesis' in window)){ end(); return; }
    try{ const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; if(voice) u.voice = voice; u.rate = .85; u.volume = 1; u.onend = u.onerror = () => { end(); try{ window.Sound && Sound.unlock(); }catch(e){} }; speechSynthesis.speak(u); }catch(e){ end(); }
  }
  function carSVG(col){
    const id = 'g' + col.replace(/[^a-z0-9]/gi, '');
    return `<svg viewBox="0 0 48 90" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity=".7"/></linearGradient></defs>`
      + `<rect x="3" y="20" width="6" height="16" rx="2" fill="#1a1a1a"/><rect x="39" y="20" width="6" height="16" rx="2" fill="#1a1a1a"/><rect x="3" y="54" width="6" height="16" rx="2" fill="#1a1a1a"/><rect x="39" y="54" width="6" height="16" rx="2" fill="#1a1a1a"/>`
      + `<path d="M24 4 C14 10 12 24 12 44 C12 66 14 80 24 86 C34 80 36 66 36 44 C36 24 34 10 24 4Z" fill="url(#${id})" stroke="rgba(0,0,0,.25)"/>`
      + `<ellipse cx="24" cy="40" rx="8" ry="11" fill="#0d1b2e" opacity=".85"/><rect x="16" y="6" width="16" height="7" rx="3" fill="#111"/><rect x="15" y="70" width="18" height="9" rx="3" fill="#111"/></svg>`;
  }
  const ICONS = {
    back:'<path d="M15 18l-6-6 6-6"/>',
    gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    replay:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    play:'<path d="M6 4l14 8-14 8z" fill="currentColor" stroke="none"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash:'<path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    sound:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/>',
    image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    flag:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V4s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22V4"/>',
    expand:'<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>'
  };
  function icon(name, size){ const s = size || 22; return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`; }
  return { toast, modal, close, confirm, speak, hush, canSpeak, carSVG, icon };
})();

/* ---------------- storage health ---------------- */
(function(){
  'use strict';
  // Warn if the browser won't keep data between visits — the two usual
  // reasons the teacher's settings/pictures vanish on restart.
  function banner(msg){
    const b = document.createElement('div'); b.className = 'warnbar';
    b.innerHTML = `<span>${msg}</span><button aria-label="Đóng">×</button>`;
    b.querySelector('button').onclick = () => b.remove();
    document.body.insertBefore(b, document.body.firstChild);
  }
  let ok = true;
  try{ const k = 'wd.probe'; localStorage.setItem(k, '1'); ok = localStorage.getItem(k) === '1'; localStorage.removeItem(k); }
  catch(e){ ok = false; }
  if(!ok){
    banner('⚠️ Trình duyệt đang chặn lưu trữ nên bộ từ, hình ảnh và cấu hình sẽ mất khi tải lại. Hãy tắt chế độ ẩn danh (riêng tư) và mở lại.');
  } else if(location.protocol === 'file:'){
    banner('⚠️ Bạn đang mở bằng tệp trên máy (file://). Cấu hình/ảnh có thể không được lưu và phần tự tìm ảnh bị chặn. Hãy mở bằng <b>đường link trên mạng</b> (Vercel) để lưu đầy đủ.');
  }
})();

/* ---------------- router ---------------- */
(function(){
  'use strict';
  const app = document.getElementById('app');
  let inGame = false;
  const gated = () => !!(window.Cloud && Cloud.enabled());

  function route(){
    const h = location.hash.replace(/^#/, '');
    window.Pepper?.leave(); window.Duel?.leave(); window.Learn?.leave(); window.Party?.leave();

    // login is required whenever the cloud is turned on
    if(gated()){
      if(!Cloud.booted()){ Editor.renderSplash(app); return; }
      if(!Cloud.loggedIn()){ if(inGame){ try{ Game.leave(); }catch(e){} inGame = false; } Editor.renderLogin(app); return; }
    } else if(!Store.sets().length){
      Store.seedDefault();                 // cloud off: keep the game usable locally
    }

    if(inGame && !h.startsWith('play/')){ try{ Game.leave(); }catch(e){} inGame = false; }
    window.scrollTo(0, 0);

    if(h === 'pepper' || h.startsWith('pepper/')){ Pepper.open(app, h.slice(7)); return; }
    if(h === 'missing' || h.startsWith('missing/')){ Missing.open(app, h.slice(8)); return; }
    if(h === 'slap' || h.startsWith('slap/')){ Slap.open(app, h.slice(5)); return; }
    if(h === 'board' || h.startsWith('board/')){ Board.open(app, h.slice(6)); return; }
    const [game, setId] = h.split('/');
    if(TvGames.has(game)){ TvGames.open(app, game, setId); return; }
    if(h.startsWith('class/')){ const [, id, from] = h.split('/'); Classes.renderEdit(app, id, Games.list.some(g => g.byName && g.id === from) ? from : ''); return; }
    if(h.startsWith('learn/')){ Learn.open(app, h.slice(6)); return; }
    if(h.startsWith('edit/')){ Editor.renderEdit(app, h.slice(5)); return; }
    if(h.startsWith('play/')){ inGame = true; Game.play(app, h.slice(5)); return; }
    Editor.renderHome(app);
  }

  addEventListener('hashchange', route);

  // With the cloud on, auth state drives the first render (and every change);
  // otherwise render straight away.
  if(gated()){ Cloud.onAuth(() => route()); Cloud.init(); }
  else route();
})();
