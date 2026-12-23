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

  function barHTML(){
    return `<div class="bar"><a class="brand" href="#home">${raceLogo(44)}<span><b>Đua Xe Từ Vựng</b><span>Trò chơi từ vựng cho lớp học</span></span></a><span class="sp"></span></div>`;
  }

  /* ---------------- brand + illustrations (custom SVG, not emoji) ---------------- */
  function raceLogo(size){
    const s = size || 44;
    return `<span class="racelogo" style="width:${s}px;height:${s}px"><svg viewBox="0 0 48 48" width="${s}" height="${s}" aria-hidden="true">
      <rect x="1.5" y="1.5" width="45" height="45" rx="13" fill="url(#lg)"/>
      <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b7bff"/><stop offset="1" stop-color="#6C5CE7"/></linearGradient></defs>
      <path d="M11 30 C14 21 20 15 30 15 l6 0 -3 6 3 2 -4 5 -6 -2 c-5 1 -8 3 -11 6 z" fill="#fff"/>
      <circle cx="17" cy="33" r="4.2" fill="#1E2340"/><circle cx="17" cy="33" r="1.6" fill="#fff"/>
      <circle cx="31" cy="33" r="4.2" fill="#1E2340"/><circle cx="31" cy="33" r="1.6" fill="#fff"/>
      <rect x="6" y="20" width="7" height="2.4" rx="1.2" fill="#FACC15"/><rect x="5" y="25" width="5" height="2.4" rx="1.2" fill="#38BDF8"/>
    </svg></span>`;
  }
  function carGlyph(x, y, col){
    return `<g transform="translate(${x},${y})">
      <rect x="-26" y="-13" width="52" height="26" rx="12" fill="${col}"/>
      <rect x="-10" y="-11" width="22" height="13" rx="6" fill="rgba(255,255,255,.85)"/>
      <circle cx="-14" cy="14" r="6" fill="#1E2340"/><circle cx="16" cy="14" r="6" fill="#1E2340"/>
      <circle cx="26" cy="-2" r="3" fill="#FACC15"/></g>`;
  }
  function trackIllo(){
    return `<svg viewBox="0 0 320 150" width="100%" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <rect x="6" y="14" width="308" height="122" rx="20" fill="#2a2f55"/>
      <rect x="292" y="14" width="22" height="122" fill="url(#chk)"/>
      <defs><pattern id="chk" width="11" height="11" patternUnits="userSpaceOnUse"><rect width="11" height="11" fill="#fff"/><rect width="5.5" height="5.5" fill="#1E2340"/><rect x="5.5" y="5.5" width="5.5" height="5.5" fill="#1E2340"/></pattern></defs>
      <line x1="22" y1="75" x2="286" y2="75" stroke="rgba(255,255,255,.28)" stroke-width="3" stroke-dasharray="15 13"/>
      ${carGlyph(170, 46, '#38BDF8')}
      ${carGlyph(110, 104, '#FB7185')}
    </svg>`;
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
    root.innerHTML = `<div class="splash"><div class="splash-logo">${raceLogo(64)}</div><div class="spinner" aria-label="Đang tải"></div></div>`;
  }

  /* ---------------- login (full page, required) ---------------- */
  function renderLogin(root){
    root.innerHTML = `<div class="authpage">
      <div class="authpage-art" aria-hidden="true">
        <div class="brandmark">${raceLogo(56)}<div><b>Đua Xe Từ Vựng</b><span>Trò chơi từ vựng cho lớp học</span></div></div>
        <h1>Học từ vựng<br>bằng cuộc đua vui!</h1>
        <p>Chia lớp thành hai đội, nhìn hình đoán từ tiếng Anh, trả lời đúng để tăng tốc về đích. Đăng nhập để bộ từ của cô được lưu an toàn và dùng được ở mọi máy.</p>
        <div class="auth-illo">${trackIllo()}</div>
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
    const sets = Store.sets();
    const cnt = n => n + ' từ';
    const card = s => `<div class="setcard"><button class="cover" style="background:linear-gradient(150deg,${esc(s.color)},${shade(s.color)})" data-play="${s.id}"><span class="cover-emoji">${esc(s.emoji)}</span><span class="cover-badge">${cnt(s.words.length)}</span></button>
      <div class="body"><h3>${esc(s.name)}</h3>
      <div class="row"><button class="btn go sm" data-play="${s.id}">${UI.icon('play', 15)} Chơi</button><button class="btn ghost sm" data-edit="${s.id}">${UI.icon('edit', 15)} Sửa</button></div></div></div>`;
    const lastId = Store.cfg().lastSet;
    const firstId = (sets.find(s => s.id === lastId) || sets[0] || {}).id;
    root.innerHTML = `<div class="shell">
      ${barHTML()}
      <div class="hero">
        <div class="hero-txt">
          <span class="eyebrow">Trò chơi từ vựng cho lớp học</span>
          <h1>Chơi là nhớ!</h1>
          <p>Chia lớp thành hai đội, nhìn hình đoán từ tiếng Anh. Trả lời đúng thì xe tăng tốc — đội về đích trước sẽ thắng.</p>
          <div class="hero-cta">${firstId ? `<button class="btn go lg" data-playfirst="${firstId}">${UI.icon('play', 20)} Chơi ngay</button>` : ''}<button class="btn primary lg" data-new2>${UI.icon('plus', 18)} Tạo bộ từ</button></div>
        </div>
        <div class="hero-art">${trackIllo()}</div>
      </div>
      <a class="pep-link" href="#pepper">
        ${window.Pepper?.mascot || "🌶️"}
        <div><h2>Chuyền ớt</h2><span>Nhìn hình, nói từ rồi chuyền trước khi ớt nổ!</span></div>
        <b>Trái cây · 16 từ</b><span class="btn primary">Chơi ngay ${UI.icon('play', 17)}</span>
      </a>
      <div class="sec-h"><h2>Bộ từ của lớp</h2>
        <div class="sec-acts">
          ${authHTML()}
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
    $$('[data-play]', root).forEach(b => b.onclick = () => { location.hash = '#play/' + b.dataset.play; });
    $$('[data-edit]', root).forEach(b => b.onclick = () => { location.hash = '#edit/' + b.dataset.edit; });
    const newSet = () => { const s = Store.create('Bộ từ mới'); location.hash = '#edit/' + s.id; };
    $('[data-new]', root).onclick = newSet;
    const n2 = $('[data-new2]', root); if(n2) n2.onclick = newSet;
    const pf = $('[data-playfirst]', root); if(pf) pf.onclick = () => { location.hash = '#play/' + pf.dataset.playfirst; };

    bindAuth(root);

    $('[data-backup]', root).onclick = () => {
      const blob = new Blob([Store.exportAll()], { type:'application/json' });
      const d = new Date(), pad = n => String(n).padStart(2, '0');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `dua-xe-tu-vung-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}.json`;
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
        <div class="bar" style="margin-top:-12px"><button class="btn ghost sm" data-back>${UI.icon('back', 15)} Thư viện</button><span class="sp"></span><button class="btn green sm" data-play>${UI.icon('play', 15)} Chơi thử</button><button class="btn danger sm" data-del>${UI.icon('trash', 15)} Xoá bộ</button></div>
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
          <p class="hint">Mẹo: thêm từ xong, bấm vào <b>ô hình</b> bên trái mỗi từ để chọn hình ưng ý (tìm trên mạng hoặc chọn ảnh từ máy).</p>
        </div>
        <div class="wlist">${set.words.map(rowHTML).join('') || '<p class="pick-empty">Chưa có từ nào. Thêm từ đầu tiên ở trên nhé!</p>'}</div>
      </div>`;

      $('[data-back]', root).onclick = () => { location.hash = '#home'; };
      $('[data-play]', root).onclick = () => { if(!set.words.length){ UI.toast('Thêm vài từ trước đã nhé!'); return; } location.hash = '#play/' + set.id; };
      $('[data-del]', root).onclick = () => { UI.confirm(`Xoá bộ “${set.name}”?`, 'Xoá bộ từ này? Không thể hoàn tác.', () => { Store.remove(set.id); location.hash = '#home'; }); };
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
      [en, vi].forEach(inp => inp.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); add(); } }));

      bindRows(set, draw);
    };

    draw();
  }

  function rowHTML(w, i){
    const thumb = w.img && w.img.u ? `<img alt="" referrerpolicy="no-referrer" src="${esc(w.img.u)}">` : `${UI.icon('image', 22)}<small>Chọn hình</small>`;
    return `<div class="wrow ${w.img ? '' : 'missing'}" data-row="${w.id}">
      <button class="thumb" data-pic="${w.id}" title="Chọn hình">${thumb}</button>
      <div class="en"><input class="cell" data-cell="en" data-id="${w.id}" value="${esc(w.en)}" placeholder="từ tiếng Anh"></div>
      <div class="vicell"><input class="cell" data-cell="vi" data-id="${w.id}" value="${esc(w.vi)}" placeholder="nghĩa tiếng Việt"></div>
      <div class="acts">
        <button class="iconbtn" data-up="${w.id}" title="Lên" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button class="iconbtn" data-down="${w.id}" title="Xuống">↓</button>
        <button class="iconbtn" data-rm="${w.id}" title="Xoá">✕</button>
      </div></div>`;
  }

  function bindRows(set, draw){
    const root = document;
    $$('.wrow .cell', document).forEach(inp => inp.onchange = () => {
      const w = set.words.find(x => x.id === inp.dataset.id); if(!w) return;
      w[inp.dataset.cell] = inp.value.trim(); Store.save(set);
    });
    $$('[data-pic]').forEach(b => b.onclick = () => pickImage(set.words.find(x => x.id === b.dataset.pic), set, draw));
    $$('[data-rm]').forEach(b => b.onclick = () => { set.words = set.words.filter(x => x.id !== b.dataset.rm); Store.save(set); draw(); });
    $$('[data-up]').forEach(b => b.onclick = () => { const i = set.words.findIndex(x => x.id === b.dataset.up); if(i > 0){ [set.words[i-1], set.words[i]] = [set.words[i], set.words[i-1]]; Store.save(set); draw(); } });
    $$('[data-down]').forEach(b => b.onclick = () => { const i = set.words.findIndex(x => x.id === b.dataset.down); if(i >= 0 && i < set.words.length - 1){ [set.words[i+1], set.words[i]] = [set.words[i], set.words[i+1]]; Store.save(set); draw(); } });
  }

  /* ---------------- image picker modal ---------------- */
  function pickImage(w, set, draw){
    if(!w) return;
    const m = UI.modal(`<div class="sheet-h"><h2>Chọn hình cho “${esc(w.en)}”</h2><button class="sheet-x" data-x>×</button></div>
      <div class="sheet-b">
        <div class="pick-search"><input data-q value="${esc(Images.term(w.en))}" placeholder="Tìm hình theo từ khoá tiếng Anh"><button class="btn primary" data-search>${UI.icon('image', 16)} Tìm</button></div>
        <div class="pick-grid" data-grid><p class="pick-empty">Đang tìm hình…</p></div>
      </div>
      <div class="sheet-f">
        <button class="btn green" data-up>${UI.icon('image', 16)} Chọn ảnh từ máy</button>
        <button class="btn ghost" data-none>Dùng chữ (bỏ hình)</button>
        <button class="btn ghost" data-x>Đóng</button>
        <input type="file" accept="image/*" data-file hidden>
      </div>`);

    const grid = $('[data-grid]', m), q = $('[data-q]', m);
    const fileInput = $('[data-file]', m);
    $('[data-up]', m).onclick = () => fileInput.click();
    fileInput.onchange = async () => {
      const f = fileInput.files && fileInput.files[0]; if(!f) return;
      grid.innerHTML = '<p class="pick-empty">Đang xử lý ảnh…</p>';
      try{
        const img = await Images.fromFile(f);
        w.img = img; w._tried = true;
        if(!Store.save(set)){ UI.toast('Ảnh quá nặng để lưu — thử ảnh nhỏ hơn.'); return; }
        UI.close(m); draw();
      }catch(e){ UI.toast('Không đọc được ảnh này. Thử ảnh khác (JPG/PNG) nhé.'); }
      finally{ fileInput.value = ''; }
    };
    const run = async () => {
      grid.innerHTML = '<p class="pick-empty">Đang tìm hình…</p>';
      const list = await Images.search(q.value.trim());
      if(!list.length){ grid.innerHTML = '<p class="pick-empty">Không tìm thấy hình. Thử từ khoá khác (tiếng Anh) nhé.</p>'; return; }
      grid.innerHTML = list.map((im, i) => `<button data-i="${i}"><img alt="" referrerpolicy="no-referrer" loading="lazy" src="${esc(im.u)}"></button>`).join('');
      $$('button[data-i]', grid).forEach(b => b.onclick = () => { w.img = list[+b.dataset.i]; w._tried = true; const ok = Store.save(set); UI.close(m); draw(); if(!ok) UI.toast('⚠️ Không lưu được hình (bộ nhớ đầy/bị chặn). Đăng nhập để lưu trên mạng.'); });
    };
    $('[data-search]', m).onclick = run;
    q.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); run(); } });
    $('[data-none]', m).onclick = () => { w.img = null; w._tried = true; Store.save(set); UI.close(m); draw(); };
    run();
  }

  /* ---------------- emoji picker ---------------- */
  function pickEmoji(set, draw){
    const m = UI.modal(`<div class="sheet-h"><h2>Chọn biểu tượng</h2><button class="sheet-x" data-x>×</button></div>
      <div class="sheet-b"><div class="emoji-grid">${EMOJIS.map(e => `<button data-e="${e}">${e}</button>`).join('')}</div></div>`);
    $$('[data-e]', m).forEach(b => b.onclick = () => { set.emoji = b.dataset.e; Store.save(set); UI.close(m); draw(); });
  }

  return { renderHome, renderEdit, renderLogin, renderSplash };
})();
