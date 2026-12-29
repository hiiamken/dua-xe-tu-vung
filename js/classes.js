/* =====================================================================
   Classes — the teacher's class lists, kept outside the games.
   Home shows them, #class/:id edits one (#class/new starts one). A game
   only reads them: Store.classes().
   ===================================================================== */
window.Classes = (function(){
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const MAX = 60, LEN = 24;

  // "1. An", "2) Bình", an Excel column, "An, Bình, Chi" or ready-made pairs
  // "An - Bình" → clean names, in the order given
  const split = text => String(text || '').split(/[\r\n,;]+|\s+[-–—]\s+/)
    .map(x => x.trim().replace(/^\d+\s*[.)\t:-]?\s*/, '').replace(/\s+/g, ' ').slice(0, LEN).trim()).filter(Boolean);

  function section(){
    return `<div class="sec-h"><h2>Classes</h2></div>
      <div class="classrow">
        ${Store.classes().map(c => `<a class="classcard" href="#class/${esc(c.id)}"><b>${esc(c.name)}</b><span>${c.pupils.length} ${c.pupils.length === 1 ? 'pupil' : 'pupils'}</span><i>${UI.icon('edit', 16)} Edit list</i></a>`).join('')}
        <a class="classcard new" href="#class/new"><b>＋ Add a class</b><span>Type the names once and use them every time</span></a>
      </div>`;
  }

  function renderEdit(root, id, from){
    const found = Store.classes().find(c => c.id === id);
    if(!found && id !== 'new'){ location.hash = '#home'; return; }
    const klass = found || { id:Store.uid(), name:'', pupils:[] };
    let saved = !!found;
    const $ = s => root.querySelector(s);

    // A new class exists only once something has been typed.
    const save = () => {
      const ok = Store.saveClass(Object.assign({}, klass, { name:klass.name || 'Lớp mới' }));
      if(!saved){ saved = true; if(from) Lobby.useClass(klass.id); history.replaceState(null, '', '#class/' + klass.id + (from ? '/' + from : '')); }
      if(!ok) UI.toast('⚠️ Không lưu được danh sách (bộ nhớ đầy hoặc bị chặn).');
      $('[data-del]').hidden = false;
    };

    root.innerHTML = `<div class="shell class-edit">
      <div class="bar"><button class="btn ghost" data-back>${UI.icon('back', 17)} ${from ? 'Về trò chơi' : 'Trang chủ'}</button><span class="sp"></span>
        <button class="btn danger sm" data-del ${saved ? '' : 'hidden'}>${UI.icon('trash', 15)} Xoá lớp</button></div>
      <div class="edit-head"><input class="name" data-name value="${esc(klass.name)}" maxlength="${LEN}" placeholder="Tên lớp, ví dụ: Lớp A" aria-label="Tên lớp" autocomplete="off"><span class="count" data-count></span></div>
      <div class="addbar"><div class="class-add"><input data-new placeholder="Tên một em, rồi nhấn Enter" aria-label="Tên học sinh mới" autocomplete="off" spellcheck="false" enterkeyhint="done"><button class="btn primary" data-add>${UI.icon('plus', 17)} Thêm</button></div>
        <p class="hint">Có sẵn danh sách trong Excel, Word hay Zalo? Chép rồi dán vào ô này, mỗi dòng một tên hoặc một cặp “An - Bình”.</p></div>
      <p class="class-dupe" data-dupe role="status"></p>
      <ol class="pupils" data-list></ol>
      <div class="class-done"><button class="btn go lg" data-done>${from ? 'Xong, về trò chơi' : `${UI.icon('play', 19)} Chơi với lớp này`}</button></div>
    </div>`;

    const count = () => {
      $('[data-count]').textContent = klass.pupils.length + ' em';
      const seen = {}; klass.pupils.forEach(p => { const k = p.name.toLowerCase(); seen[k] = (seen[k] || 0) + 1; });
      const same = klass.pupils.filter((p, i) => seen[p.name.toLowerCase()] > 1 && klass.pupils.findIndex(q => q.name.toLowerCase() === p.name.toLowerCase()) === i).map(p => p.name);
      $('[data-dupe]').textContent = same.length ? `Trùng tên: ${same.join(', ')}. Thêm họ hoặc tên đệm để dễ gọi.` : '';
      $('[data-done]').hidden = !klass.pupils.length;
    };
    const list = () => {
      $('[data-list]').innerHTML = klass.pupils.map((p, i) => `<li><b>${i + 1}</b><input data-pupil="${esc(p.id)}" value="${esc(p.name)}" maxlength="${LEN}" aria-label="Tên em số ${i + 1}" autocomplete="off" spellcheck="false"><button class="iconbtn" data-rm="${esc(p.id)}" aria-label="Bớt ${esc(p.name)}">✕</button></li>`).join('')
        || '<li class="none">Chưa có em nào. Thêm tên đầu tiên ở ô trên.</li>';
      count();
    };
    const add = text => {
      const names = split(text), room = MAX - klass.pupils.length;
      if(!names.length) return;
      names.slice(0, room).forEach(name => klass.pupils.push({ id:Store.uid(), name }));
      if(names.length > room) UI.toast(`Mỗi lớp tối đa ${MAX} em.`);
      save(); list();
    };

    const name = $('[data-name]'), fresh = $('[data-new]');
    name.oninput = () => { klass.name = name.value.trim(); if(saved || klass.name) save(); };
    name.onkeydown = e => { if(e.key === 'Enter' && !e.isComposing){ e.preventDefault(); fresh.focus(); } };
    const submit = () => { add(fresh.value); fresh.value = ''; fresh.focus(); };
    $('[data-add]').onclick = submit;
    fresh.onkeydown = e => { if(e.key === 'Enter' && !e.isComposing){ e.preventDefault(); submit(); } };
    fresh.onpaste = e => {
      const text = e.clipboardData ? e.clipboardData.getData('text') : '';
      if(split(text).length < 2) return;                 // one name: let it land in the box
      e.preventDefault(); add(text);
    };
    const rows = $('[data-list]');
    const pupil = el => klass.pupils.find(p => p.id === el.dataset.pupil);
    rows.oninput = e => { const p = pupil(e.target), v = e.target.value.trim(); if(p && v){ p.name = v; save(); count(); } };
    rows.addEventListener('focusout', e => { const p = pupil(e.target); if(p) e.target.value = p.name; });   // an emptied box gets its name back; ✕ removes
    rows.onkeydown = e => { if(e.key === 'Enter' && !e.isComposing && e.target.dataset.pupil){ e.preventDefault(); const n = e.target.closest('li').nextElementSibling; (n ? n.querySelector('input') : fresh).focus(); } };
    rows.onclick = e => { const b = e.target.closest('[data-rm]'); if(!b) return; klass.pupils = klass.pupils.filter(p => p.id !== b.dataset.rm); save(); list(); };
    $('[data-back]').onclick = () => { location.hash = from ? '#' + from : '#home'; };
    $('[data-done]').onclick = () => {
      Lobby.useClass(klass.id);
      if(from) location.hash = '#' + from; else Games.pick(`${klass.name || 'Lớp mới'} chơi trò nào?`, '', g => g.byName);
    };
    $('[data-del]').onclick = () => UI.confirm(`Xoá ${esc(klass.name || 'lớp này')}?`, 'Danh sách tên các em trong lớp sẽ mất. Không thể hoàn tác.', () => { Store.removeClass(klass.id); location.hash = from ? '#' + from : '#home'; });
    list();
    (klass.name ? fresh : name).focus({ preventScroll:true });
  }

  return { section, renderEdit };
})();
