/* =====================================================================
   Editor — the library (list of word sets) and the set editor where the
   teacher adds words and picks a picture for each. Picture suggestions
   come from Images.search(); a best guess is auto-filled on add and can
   be swapped with one tap.
   ===================================================================== */
window.Editor = (function(){
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const EMOJIS = ['📚','🛋️','🐘','🍎','🌈','🎒','🚗','⚽','🎵','🌻','🐶','🦋','🍕','👕','🏠','🚀','🎨','🧸','🌍','⭐','🦖','🍔','🧁','🎪','🏖️','🌙','🔢','🅰️','🧩','🎃'];
  // a darker shade of a hex colour, for card cover gradients
  function shade(hex){
    const h = String(hex || '#6C5CE7').replace('#', '');
    if(h.length < 6) return hex;
    const f = i => Math.max(0, Math.round(parseInt(h.slice(i, i + 2), 16) * 0.72)).toString(16).padStart(2, '0');
    return '#' + f(0) + f(2) + f(4);
  }

  function barHTML(extra){
    return `<div class="bar"><a class="brand" href="#home">${brandLogo(44)}<span><b>${BRAND}</b><span>${TAGLINE}</span></span></a><span class="sp"></span>${extra || ''}</div>`;
  }

  /* ---------------- brand (custom SVG, not emoji) ---------------- */
  const BRAND = 'Game Tiếng Anh', TAGLINE = 'Trò chơi tiếng Anh cho lớp học';
  // a game controller whose buttons are letters
  function brandLogo(size){
    const s = size || 44;
    return `<span class="racelogo" style="width:${s}px;height:${s}px"><svg viewBox="0 0 48 48" width="${s}" height="${s}" aria-hidden="true">
      <rect x="1.5" y="1.5" width="45" height="45" rx="13" fill="#6C5CE7"/>
      <path d="M15 13h18c6 0 9 5 10 12 1 6 0 11-4 11-3 0-5-4-8-7H17c-3 3-5 7-8 7-4 0-5-5-4-11 1-7 4-12 10-12Z" fill="#fff"/>
      <path d="M15.5 17.5v8M11.5 21.5h8" stroke="#6C5CE7" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="28.5" cy="23" r="4.6" fill="#FB7185"/><circle cx="36.5" cy="19.5" r="4.6" fill="#FACC15"/>
      <path d="m26.7 25.3 1.800-5 1.8 5m-3-1.5h2.4" stroke="#fff" stroke-width="1.3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M35.2 17.2v4.6h1.600a1.2 1.2 0 0 0 0-2.4h-1.6 1.400a1.1 1.1 0 0 0 0-2.200Z" stroke="#1E2340" stroke-width="1.2" fill="none" stroke-linejoin="round"/>
    </svg></span>`;
  }

  /* ---------------- login (optional, js/cloud.js) ---------------- */
  const cloudOn = () => !!(window.Cloud && Cloud.enabled());
  function authHTML(){
    if(!cloudOn()) return '';
    const u = Cloud.username();
    return u
      ? `<span class="who" title="Đã đăng nhập">👤 <b>${esc(u)}</b></span><button class="btn ghost sm" data-logout>${UI.icon('logout', 15)} Đăng xuất</button>`
      : `<button class="btn primary sm" data-login>${UI.icon('image', 15)} Đăng nhập</button>`;
  }
  function bindAuth(root){
    const lo = $('[data-login]', root); if(lo) lo.onclick = openLogin;
    const lx = $('[data-logout]', root); if(lx) lx.onclick = () => { Cloud.signOut().then(() => UI.toast('Đã đăng xuất.')); };
  }
  function openLogin(){
    const m = UI.modal(`<div class="sheet-h"><h2>Đăng nhập</h2><button class="sheet-x" data-x>×</button></div>
      <div class="sheet-b">
        <p style="margin:0 0 14px;color:var(--ink-soft);font-weight:600">Đăng nhập để bộ từ và cấu hình được lưu trên mạng, dùng chung mọi máy. Chưa có tài khoản thì bấm <b>Tạo tài khoản</b>.</p>
        <label class="fld"><span>Tên đăng nhập</span><input data-u autocomplete="username" placeholder="vd: thuthaomuoi" maxlength="30"></label>
        <label class="fld"><span>Mật khẩu</span><input data-p type="password" autocomplete="current-password" placeholder="ít nhất 6 ký tự"></label>
        <p class="auth-msg" data-msg></p>
      </div>
      <div class="sheet-f"><button class="btn ghost" data-signup>Tạo tài khoản</button><button class="btn primary" data-signin>Đăng nhập</button></div>`);
    const uEl = $('[data-u]', m), pEl = $('[data-p]', m), msg = $('[data-msg]', m);
    const btns = $$('[data-signin],[data-signup]', m);
    const run = fn => async () => {
      const u = uEl.value.trim(), p = pEl.value;
      if(!u || !p){ msg.textContent = 'Nhập tên đăng nhập và mật khẩu nhé.'; return; }
      msg.textContent = 'Đang xử lý…'; btns.forEach(b => b.disabled = true);
      try{ const name = await fn(u, p); UI.close(m); UI.toast('Xin chào, ' + name + '!'); }
      catch(e){ msg.textContent = e.message || 'Có lỗi, thử lại nhé.'; btns.forEach(b => b.disabled = false); }
    };
    $('[data-signin]', m).onclick = run(Cloud.signIn);
    $('[data-signup]', m).onclick = run(Cloud.signUp);
    pEl.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); $('[data-signin]', m).click(); } });
    setTimeout(() => uEl.focus(), 50);
  }

  /* ---------------- splash while the session is checked ---------------- */
  function renderSplash(root){
    root.innerHTML = `<div class="splash"><div class="splash-logo">${brandLogo(64)}</div><div class="spinner" aria-label="Đang tải"></div></div>`;
  }

  /* ---------------- login (full page, required) ---------------- */
  function renderLogin(root){
    root.innerHTML = `<div class="authpage">
      <div class="authpage-art" aria-hidden="true">
        <div class="brandmark">${brandLogo(56)}<div><b>${BRAND}</b><span>${TAGLINE}</span></div></div>
        <h1>Cả lớp cùng chơi,<br>cùng nói tiếng Anh!</h1>
        <p>Chọn trò chơi, chọn lớp, rồi chiếu lên màn hình. Bộ từ và danh sách lớp được lưu theo tài khoản, dùng được ở mọi máy.</p>
        ${Games.showcase()}
      </div>
      <div class="authpage-form">
        <div class="authcard">
          <h2 data-title>Đăng nhập</h2>
          <p class="authcard-sub" data-sub>Nhập tên đăng nhập và mật khẩu của cô.</p>
          <label class="fld"><span>Tên đăng nhập</span><input data-u autocomplete="username" placeholder="vd: thuthaomuoi" maxlength="30"></label>
          <label class="fld"><span>Mật khẩu</span><input data-p type="password" autocomplete="current-password" placeholder="ít nhất 6 ký tự"></label>
          <p class="auth-msg" data-msg></p>
          <button class="btn primary lg block" data-go>Đăng nhập</button>
          <p class="auth-switch">Chưa có tài khoản? <button class="linkbtn" data-toggle>Tạo tài khoản mới</button></p>
        </div>
      </div>
    </div>`;
    let mode = 'in';
    const uEl = $('[data-u]', root), pEl = $('[data-p]', root), msg = $('[data-msg]', root), go = $('[data-go]', root);
    const setMode = m => {
      mode = m;
      $('[data-title]', root).textContent = m === 'in' ? 'Đăng nhập' : 'Tạo tài khoản';
      $('[data-sub]', root).textContent = m === 'in' ? 'Nhập tên đăng nhập và mật khẩu của cô.' : 'Chọn một tên đăng nhập và mật khẩu (từ 6 ký tự) để bắt đầu.';
      go.textContent = m === 'in' ? 'Đăng nhập' : 'Tạo tài khoản';
      pEl.autocomplete = m === 'in' ? 'current-password' : 'new-password';
      $('[data-toggle]', root).textContent = m === 'in' ? 'Tạo tài khoản mới' : 'Đã có tài khoản? Đăng nhập';
      $('.auth-switch', root).firstChild.textContent = m === 'in' ? 'Chưa có tài khoản? ' : 'Quay lại ';
      msg.textContent = '';
    };
    $('[data-toggle]', root).onclick = () => setMode(mode === 'in' ? 'up' : 'in');
    const submit = async () => {
      const u = uEl.value.trim(), p = pEl.value;
      if(!u || !p){ msg.textContent = 'Nhập tên đăng nhập và mật khẩu nhé.'; return; }
      msg.textContent = 'Đang xử lý…'; go.disabled = true;
      try{ await (mode === 'in' ? Cloud.signIn(u, p) : Cloud.signUp(u, p)); /* onAuth re-renders */ }
      catch(e){ msg.textContent = e.message || 'Có lỗi, thử lại nhé.'; go.disabled = false; }
    };
    go.onclick = submit;
    [uEl, pEl].forEach(el => el.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); submit(); } }));
    setTimeout(() => uEl.focus(), 60);
  }

  /* ---------------- library ---------------- */
  function renderHome(root){
    const sets = Store.library();
    const cnt = n => n + ' từ';
    const card = s => `<div class="setcard"><button class="cover" style="background:linear-gradient(150deg,${esc(s.color)},${shade(s.color)})" data-learn="${s.id}" aria-label="Học từ: ${esc(s.name)}"><span class="cover-emoji">${esc(s.emoji)}</span><span class="cover-badge">${cnt(s.words.length)}</span></button>
      <div class="body"><h3>${esc(s.name)}</h3>
      <div class="row"><button class="btn primary sm" data-learn="${s.id}">Học từ</button><button class="btn go sm" data-play="${s.id}">${UI.icon('play', 15)} Chơi</button><button class="btn ghost sm only" data-edit="${s.id}" title="Sửa bộ từ" aria-label="Sửa ${esc(s.name)}">${UI.icon('edit', 17)}</button></div></div></div>`;
    root.innerHTML = `<div class="shell">
      ${barHTML(`<div class="sec-acts">${authHTML()}</div>`)}
      <h1 class="home-h">Hôm nay chơi gì?</h1>
      ${Games.menu()}
      ${Classes.section()}
      <div class="sec-h"><h2>Bộ từ</h2>
        <div class="sec-acts">
          <button class="btn ghost sm" data-backup title="Lưu bộ từ ra một tệp để khỏi mất">${UI.icon('image', 15)} Sao lưu</button>
          <button class="btn ghost sm" data-restore title="Nạp lại bộ từ từ tệp đã lưu">${UI.icon('replay', 15)} Khôi phục</button>
          <input type="file" accept="application/json,.json" data-restore-file hidden>
        </div>
      </div>
      <div class="grid">
        ${sets.map(card).join('')}
        <button class="setcard new" data-new><span class="plus">＋</span><b>Tạo bộ từ mới</b><span style="font-size:13px;margin-top:4px">Thêm từ và hình ảnh</span></button>
      </div>
    </div>`;
    $$('[data-play]', root).forEach(b => b.onclick = () => { const s = Store.get(b.dataset.play); Games.pick(`Chơi trò nào với “${s.name}”?`, s.id); });
    $$('[data-learn]', root).forEach(b => b.onclick = () => { location.hash = '#learn/' + b.dataset.learn; });
    $$('[data-edit]', root).forEach(b => b.onclick = () => { location.hash = '#edit/' + b.dataset.edit; });
    const newSet = () => { const s = Store.create('Bộ từ mới'); location.hash = '#edit/' + s.id; };
    $('[data-new]', root).onclick = newSet;
    Games.bind($('.games', root));

    bindAuth(root);

    $('[data-backup]', root).onclick = () => {
      const blob = new Blob([Store.exportAll()], { type:'application/json' });
      const d = new Date(), pad = n => String(n).padStart(2, '0');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `game-tieng-anh-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      UI.toast('Đã tải tệp sao lưu về máy.');
    };
    const rf = $('[data-restore-file]', root);
    $('[data-restore]', root).onclick = () => rf.click();
    rf.onchange = () => {
      const f = rf.files && rf.files[0]; if(!f) return;
      const fr = new FileReader();
      fr.onload = () => {
        const go = mode => { try{ const n = Store.importAll(fr.result, mode); UI.toast(`Đã khôi phục ${n} bộ từ.`); renderHome(root); }catch(e){ UI.toast(e.message || 'Không khôi phục được.'); } };
        const m = UI.modal(`<div class="sheet-h"><h2>Khôi phục bộ từ</h2><button class="sheet-x" data-x>×</button></div>
          <div class="sheet-b"><p style="margin:0;color:var(--ink-soft);font-weight:600">Bạn muốn nạp bộ từ từ tệp này như thế nào?</p></div>
          <div class="sheet-f"><button class="btn ghost" data-x>Huỷ</button><button class="btn ghost" data-merge>Gộp thêm vào</button><button class="btn danger" data-replace>Thay thế toàn bộ</button></div>`);
        $('[data-merge]', m).onclick = () => { UI.close(m); go('merge'); };
        $('[data-replace]', m).onclick = () => { UI.close(m); go('replace'); };
      };
      fr.onerror = () => UI.toast('Không đọc được tệp.');
      fr.readAsText(f); rf.value = '';
    };
  }

  /* ---------------- set editor ---------------- */
  function renderEdit(root, id){
    let set = Store.get(id);
    if(!set){ location.hash = '#home'; return; }

    const draw = () => {
      root.innerHTML = `<div class="shell">
        ${barHTML()}
        <div class="bar" style="margin-top:-12px"><button class="btn ghost sm" data-back>${UI.icon('back', 15)} Trang chủ</button><span class="sp"></span><button class="btn green sm" data-play>${UI.icon('play', 15)} Chơi thử</button>${id !== 'fruit' ? `<button class="btn danger sm" data-del>${UI.icon('trash', 15)} Xoá bộ</button>` : Store.sets().some(s => s.id === id) ? `<button class="btn ghost sm" data-del>${UI.icon('replay', 15)} Về bộ gốc</button>` : ''}</div>
        <div class="edit-head">
          <button class="emoji-pick" data-emoji title="Đổi biểu tượng">${esc(set.emoji)}</button>
          <input class="name" data-name value="${esc(set.name)}" maxlength="40" placeholder="Tên bộ từ">
          <span class="count">${set.words.length} từ</span>
        </div>
        <div class="addbar">
          <div class="fields">
            <input data-en placeholder="Từ tiếng Anh (vd: apple)" autocomplete="off">
            <input data-vi placeholder="Nghĩa tiếng Việt (vd: quả táo)" autocomplete="off">
            <button class="btn primary" data-add>＋ Thêm từ</button>
          </div>
          <p class="hint">Có sẵn danh sách trong Excel, Word hay Zalo? Chép rồi dán vào ô tiếng Anh, mỗi dòng một từ, ví dụ “apple - quả táo”. Sau đó bấm <b>ô hình</b> bên trái mỗi từ để chọn hình (tìm trên mạng hoặc lấy ảnh từ máy). Mỗi từ chọn được <b>nhiều hình</b>, trò chơi sẽ đổi hình cho đỡ chán.</p>
        </div>
        <div class="wlist">${set.words.map(rowHTML).join('') || '<p class="pick-empty">Chưa có từ nào. Thêm từ đầu tiên ở trên nhé!</p>'}</div>
      </div>`;

      $('[data-back]', root).onclick = () => { location.hash = '#home'; };
      $('[data-play]', root).onclick = () => { if(!set.words.length){ UI.toast('Thêm vài từ trước đã nhé!'); return; } Games.pick(`Chơi trò nào với “${set.name}”?`, set.id); };
      const del = $('[data-del]', root);
      if(del) del.onclick = () => { if(id === 'fruit') UI.confirm('Về bộ gốc?', 'Các từ và hình bạn đã sửa trong bộ này sẽ mất.', () => { Store.remove(id); set = Store.get(id); draw(); }); else UI.confirm(`Xoá bộ “${set.name}”?`, 'Xoá bộ từ này? Không thể hoàn tác.', () => { Store.remove(set.id); location.hash = '#home'; }); };
      $('[data-emoji]', root).onclick = () => pickEmoji(set, draw);
      const nm = $('[data-name]', root); nm.onchange = () => { set.name = nm.value.trim() || 'Bộ từ mới'; Store.save(set); };

      const en = $('[data-en]', root), vi = $('[data-vi]', root);
      const add = () => {
        const e = en.value.trim(), v = vi.value.trim();
        if(!e){ en.focus(); return; }
        const w = Store.newWord(e, v); set.words.push(w); Store.save(set);
        en.value = vi.value = ''; en.focus(); draw();
        // no auto-picture: the teacher taps the image box to choose one herself
      };
      $('[data-add]', root).onclick = add;
      // a list pasted from Excel, Word or Zalo: "apple - quả táo" on every line
      en.onpaste = e => {
        const lines = (e.clipboardData || window.clipboardData).getData('text').split(/\r?\n/).map(l => l.replace(/^\s*\d+\s*[.)]\s*/, '').trim()).filter(Boolean);
        if(lines.length < 2) return;
        e.preventDefault();
        const have = new Set(set.words.map(Words.key));
        let n = 0;
        lines.forEach(l => {
          const m = l.match(/^(.+?)(?:\s*\t\s*|\s+[-–—]\s+|\s*[:=]\s*)(.+)$/);
          const w = Store.newWord((m ? m[1] : l).slice(0, 60), (m ? m[2] : '').slice(0, 80));
          if(have.has(Words.key(w))) return;
          have.add(Words.key(w)); set.words.push(w); n++;
        });
        const ok = Store.save(set); draw();
        UI.toast(!ok ? 'Không lưu được vì bộ nhớ đầy.' : n < lines.length ? `Đã thêm ${n} từ, bỏ qua ${lines.length - n} từ đã có.` : `Đã thêm ${n} từ.`);
      };
      [en, vi].forEach(inp => inp.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); add(); } }));

      bindRows(set, draw);
    };

    draw();
  }

  const noPhoto = w => w.pic ? `<span class="pic-emoji">${esc(w.pic)}</span>` : `${UI.icon('image', 22)}<small>Chọn hình</small>`;
  function rowHTML(w, i){
    const pics = Words.pics(w);
    const n = pics.length + (w.pic ? 1 : 0), badge = n > 1 ? `<i class="pic-n">${n} hình</i>` : '';
    const thumb = pics.length ? `<img alt="" referrerpolicy="no-referrer" src="${esc(pics[0].u)}">${badge}` : noPhoto(w) + badge;
    return `<div class="wrow ${n ? '' : 'missing'}" data-row="${w.id}">
      <button class="thumb" data-pic="${w.id}" title="Chọn hình">${thumb}</button>
      <div class="en"><input class="cell" data-cell="en" data-id="${w.id}" value="${esc(w.en)}" placeholder="từ tiếng Anh"></div>
      <div class="vicell"><input class="cell" data-cell="vi" data-id="${w.id}" value="${esc(w.vi)}" placeholder="nghĩa tiếng Việt"></div>
      <div class="acts">
        <button class="iconbtn" data-up="${w.id}" title="Lên" aria-label="Đưa ${esc(w.en)} lên" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button class="iconbtn" data-down="${w.id}" title="Xuống" aria-label="Đưa ${esc(w.en)} xuống">↓</button>
        <button class="iconbtn" data-rm="${w.id}" title="Xoá" aria-label="Xoá ${esc(w.en)}">✕</button>
      </div></div>`;
  }

  function bindRows(set, draw){
    const root = document;
    $$('.wrow .cell', document).forEach(inp => inp.onchange = () => {
      const w = set.words.find(x => x.id === inp.dataset.id); if(!w) return;
      w[inp.dataset.cell] = inp.value.trim(); Store.save(set);
    });
    // a picture that will not load: the word's next one, then its emoji, then the empty box
    $$('.wrow .thumb img').forEach(img => {
      const w = set.words.find(x => x.id === img.parentElement.dataset.pic), list = Words.pics(w);
      let i = 0;
      img.onerror = () => { if(++i < list.length) img.src = list[i].u; else img.outerHTML = noPhoto(w); };
      if(img.complete && !img.naturalWidth) img.onerror();
    });
    $$('[data-pic]').forEach(b => b.onclick = () => pickImage(set.words.find(x => x.id === b.dataset.pic), set, draw));
    $$('[data-rm]').forEach(b => b.onclick = () => { set.words = set.words.filter(x => x.id !== b.dataset.rm); Store.save(set); draw(); });
    $$('[data-up]').forEach(b => b.onclick = () => { const i = set.words.findIndex(x => x.id === b.dataset.up); if(i > 0){ [set.words[i-1], set.words[i]] = [set.words[i], set.words[i-1]]; Store.save(set); draw(); } });
    $$('[data-down]').forEach(b => b.onclick = () => { const i = set.words.findIndex(x => x.id === b.dataset.down); if(i >= 0 && i < set.words.length - 1){ [set.words[i+1], set.words[i]] = [set.words[i], set.words[i+1]]; Store.save(set); draw(); } });
  }

  /* ---------------- image picker modal ---------------- */
  function pickImage(w, set, draw){
    if(!w) return;
    const m = UI.modal(`<div class="sheet-h"><h2>Chọn hình cho “${esc(w.en)}”</h2><button class="sheet-x" data-x aria-label="Đóng">×</button></div>
      <div class="sheet-b">
        <div class="pick-mine" data-mine></div>
        <div class="pick-search"><input data-q value="${esc(Images.term(w.en))}" placeholder="Tìm hình theo từ khoá tiếng Anh"><button class="btn" data-search>${UI.icon('image', 16)} Tìm</button></div>
        <h3 class="pick-h">Gợi ý</h3>
        <div class="pick-grid" data-grid></div>
        <p class="pick-note" data-note aria-live="polite"></p>
      </div>
      <div class="sheet-f">
        <button class="btn ghost" data-up>${UI.icon('image', 16)} Lấy ảnh từ máy</button>
        <button class="btn primary" data-x>Xong</button>
        <input type="file" accept="image/*" data-file multiple hidden>
      </div>`);

    const grid = $('[data-grid]', m), q = $('[data-q]', m), mine = $('[data-mine]', m), note = $('[data-note]', m), fileInput = $('[data-file]', m);
    let found = [], asked = 0;
    const has = im => Words.pics(w).some(p => p.u === im.u);

    // every tap is saved at once; "Xong" only closes the window
    function put(list){
      const before = Words.pics(w);
      Words.setPics(w, list);
      const ok = Store.save(set);
      if(!ok){ Words.setPics(w, before); UI.toast('Không lưu được hình vì bộ nhớ đầy. Bỏ bớt ảnh lấy từ máy rồi thử lại nhé.'); }
      show(); draw();
      return ok;
    }
    function add(im){
      const list = Words.pics(w);
      if(list.length >= Words.MAX){ UI.toast(`Mỗi từ có tối đa ${Words.MAX} hình. Bỏ bớt một hình trước nhé.`); return false; }
      return put(list.concat(im));
    }
    function show(){
      const list = Words.pics(w), n = list.length + (w.pic ? 1 : 0);
      mine.innerHTML = n ? `<p><b>Đã chọn ${n} hình.</b> Chạm vào hình để bỏ.</p><div>${w.pic ? `<button data-emoji-off aria-label="Bỏ hình có sẵn"><span class="pic-emoji">${esc(w.pic)}</span><i>×</i></button>` : ''}${list.map((p, i) => `<button data-off="${i}" aria-label="Bỏ hình ${i + 1}"><img alt="" referrerpolicy="no-referrer" src="${esc(p.u)}"><i>×</i></button>`).join('')}</div>`
        : `<p>Chạm vào các hình bạn thích, tối đa ${Words.MAX} hình. Không chọn hình nào thì trò chơi hiện nghĩa tiếng Việt.</p>`;
      const eo = $('[data-emoji-off]', mine);
      if(eo) eo.onclick = () => { const pic = w.pic; delete w.pic; if(!put(Words.pics(w))){ w.pic = pic; show(); draw(); } };
      $$('[data-off]', mine).forEach(b => b.onclick = () => put(Words.pics(w).filter((_, i) => i !== +b.dataset.off)));
      $$('button[data-i]', grid).forEach(b => b.setAttribute('aria-pressed', has(found[+b.dataset.i])));
    }

    $('[data-up]', m).onclick = () => fileInput.click();
    fileInput.onchange = async () => {
      for(const f of [...fileInput.files]){
        let im; try{ im = await Images.fromFile(f); }catch(e){ UI.toast('Không đọc được ảnh này. Thử ảnh khác (JPG/PNG) nhé.'); continue; }
        if(!add(im)) break;
      }
      fileInput.value = '';
    };
    const FEW = 4, more = 'Thử từ khoá tiếng Anh khác, hoặc bấm <b>Lấy ảnh từ máy</b>.';
    // what is left after broken pictures are taken away
    function count(){
      const n = $$('button[data-i]', grid).length;
      if(!n) grid.innerHTML = '<p class="pick-empty">Không tìm thấy hình đúng với từ này.</p>';
      const from = [...new Set(found.map(o => o.s))].join(', ');
      note.innerHTML = (n < FEW ? more + ' ' : '') + (n ? `Nguồn hình: ${esc(from)}.` : '');
    }
    const run = async () => {
      const mark = ++asked;                                 // only the latest search may fill the grid
      found = []; note.textContent = ''; grid.innerHTML = '<p class="pick-empty">Đang tìm hình…</p>';
      let list = [];
      try{ list = await Images.search(q.value.trim(), { word:w.en, meaning:w.vi, setId:set.id }); }catch(e){}
      if(mark !== asked || !m.isConnected) return;
      found = list;
      grid.innerHTML = list.map((im, i) => `<button data-i="${i}" aria-label="Hình ${i + 1}, ${esc(im.s)}"><img alt="" referrerpolicy="no-referrer" src="${esc(im.u)}"></button>`).join('');
      $$('button[data-i]', grid).forEach(b => {
        const im = list[+b.dataset.i];
        b.onclick = () => { if(has(im)) put(Words.pics(w).filter(p => p.u !== im.u)); else add(im); };
        const img = $('img', b), gone = () => { if(b.isConnected){ b.remove(); count(); } };
        img.onerror = gone; if(img.complete && !img.naturalWidth) gone();
      });
      count(); show();
    };
    $('[data-search]', m).onclick = run;
    q.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); run(); } });
    show(); run();
  }

  /* ---------------- emoji picker ---------------- */
  function pickEmoji(set, draw){
    const m = UI.modal(`<div class="sheet-h"><h2>Chọn biểu tượng</h2><button class="sheet-x" data-x>×</button></div>
      <div class="sheet-b"><div class="emoji-grid">${EMOJIS.map(e => `<button data-e="${e}">${e}</button>`).join('')}</div></div>`);
    $$('[data-e]', m).forEach(b => b.onclick = () => { set.emoji = b.dataset.e; Store.save(set); UI.close(m); draw(); });
  }

  return { renderHome, renderEdit, renderLogin, renderSplash };
})();
