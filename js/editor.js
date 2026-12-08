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

  function barHTML(){
    return `<div class="bar"><a class="brand" href="#home"><span class="logo">🏎️</span><span><b>Đua Xe Từ Vựng</b><span>Trò chơi từ vựng cho lớp học</span></span></a><span class="sp"></span></div>`;
  }

  /* ---------------- login (optional, js/cloud.js) ---------------- */
  const cloudOn = () => !!(window.Cloud && Cloud.enabled());
  function authHTML(){
    if(!cloudOn()) return '';
    const u = Cloud.username();
    return u
      ? `<span class="who" title="Đã đăng nhập">👤 <b>${esc(u)}</b></span><button class="btn ghost sm" data-logout>Đăng xuất</button>`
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
        <label class="fld"><span>Tên đăng nhập</span><input data-u autocomplete="username" placeholder="vd: cothao" maxlength="30"></label>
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

  /* ---------------- library ---------------- */
  function renderHome(root){
    const sets = Store.sets();
    const card = s => `<div class="setcard"><button class="cover" style="background:${esc(s.color)}" data-play="${s.id}">${esc(s.emoji)}</button>
      <div class="body"><h3>${esc(s.name)}</h3><p>${s.words.length} từ</p>
      <div class="row"><button class="btn go sm" data-play="${s.id}">${UI.icon('play', 15)} Chơi</button><button class="btn ghost sm" data-edit="${s.id}">${UI.icon('edit', 15)} Sửa</button></div></div></div>`;
    root.innerHTML = `<div class="shell">
      ${barHTML()}
      <div class="hero"><div><h1>Chơi là nhớ! 🎉</h1><p>Chia lớp thành hai đội, nhìn hình đoán từ tiếng Anh. Trả lời đúng thì xe tăng tốc — đội về đích trước sẽ thắng. Chọn một bộ từ bên dưới để bắt đầu.</p></div><div class="art">🏁🏎️💨</div></div>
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
    $('[data-new]', root).onclick = () => { const s = Store.create('Bộ từ mới'); location.hash = '#edit/' + s.id; };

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
          <p class="hint">Mẹo: thêm từ xong, hình ảnh sẽ được tự gợi ý. Bấm vào hình để chọn hình khác.</p>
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
        autoImage(w, set); // fill a picture in the background
      };
      $('[data-add]', root).onclick = add;
      [en, vi].forEach(inp => inp.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); add(); } }));

      bindRows(set, draw);
      // kick off picture lookups for any words still without one
      set.words.filter(w => !w.img && !w._tried).forEach(w => autoImage(w, set, true));
    };

    draw();
  }

  function rowHTML(w, i){
    const thumb = w.img && w.img.u ? `<img alt="" referrerpolicy="no-referrer" src="${esc(w.img.u)}">` : (w._loading ? '⏳' : UI.icon('image', 24));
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

  // update one row's thumbnail without a full redraw
  function refreshThumb(w){
    const row = document.querySelector(`[data-row="${w.id}"]`); if(!row) return;
    const t = row.querySelector('.thumb');
    if(w.img && w.img.u){ t.innerHTML = `<img alt="" referrerpolicy="no-referrer" src="${esc(w.img.u)}">`; row.classList.remove('missing'); }
    else { t.innerHTML = UI.icon('image', 24); row.classList.add('missing'); }
  }

  async function autoImage(w, set, quiet){
    if(w.img || w._tried) return; w._tried = true; w._loading = true; if(!quiet) refreshThumb(w);
    let best = null; try{ best = await Images.best(w.en); }catch(e){}
    w._loading = false;
    if(best && !w.img){ w.img = best; Store.save(set); }
    refreshThumb(w);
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

  return { renderHome, renderEdit };
})();
