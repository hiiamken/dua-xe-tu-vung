/* =====================================================================
   Duel — the engine of the pair games: two pupils at the board, pictures
   on the table, first one right gets the point, first to N points wins.
   It runs the class picker, the draw, the rounds, the scores and the
   results; a game only describes what is its own (js/missing.js,
   js/slap.js, js/board.js). The teacher gives the points; nothing is saved.

   A round: look → (cover) → ask → reveal
   A game: { id, title, lang, cls, gist, how(v), counts, count, looks, look, lookLabel,
     skip, heads, wait, hint, extra:{label, items}, cover, music, listen,
     ask(word), card(w, v, i), after(cards, word, v), film (a cartoon instead of `how`),
     apart (no two pictures on the table that one word could fit) }
   v = { phase, word, secs, goal, extra }
   ===================================================================== */
window.Duel = (function(){
  'use strict';
  const esc = Lobby.esc;
  const mix = Words.mix;

  // one word per English spelling: two equal pictures would make no sense
  const distinct = words => { const seen = new Set(); return words.filter(w => { const k = Words.key(w); return !seen.has(k) && seen.add(k); }); };

  // The asked word comes from a pile, so every word gets its turn. A word this
  // pair has answered is not asked again, and is put on the table last of all.
  function dealer(words, apart){
    const draw = Words.deck(words), asked = new Set();
    const deal = n => {
      const alone = g => words.filter(w => w!==g && !Words.clash(g,w)).length >= n-1;
      let g = draw();
      for(let i=0; apart && !alone(g) && i<words.length; i++) g = draw();       // "fruit" next to an apple: ask another word
      const others = mix(words.filter(w => w!==g)), fits = w => apart && Words.clash(g,w);
      const rest = [...others.filter(w => !fits(w)), ...others.filter(fits)];
      asked.add(g);
      const cards = [g, ...rest.filter(w => !asked.has(w) && !fits(w)), ...rest.filter(w => asked.has(w) || fits(w))].slice(0,n).map(Words.show);
      return { word:cards[0], cards:mix(cards) };
    };
    deal.fresh = () => { draw.fresh(); asked.clear(); };
    return deal;
  }

  let dispose;
  function leave(){ if(dispose){ dispose(); dispose = null; } }

  function open(root, setId, game){
    leave();
    const lobby = Lobby.open(game.id), cfg = Store.cfg();
    const sets = Words.choices(3, distinct);
    const COUNTS = game.counts || [4,6,8], LOOKS = game.looks, GOALS = [1,2,3,5];
    let list = Math.max(0, sets.findIndex(s => setId && s.id===setId)), count = game.count ?? 1, look = game.look, goal = 2, times = 2, extra = 0, muted = false;
    let phase, listed, pairs, names, pair, score, results, table, left, until, timer, winner, box, deal, settled = 0;
    const find = q => root.querySelector(q);
    const words = () => sets[list].words;
    const many = () => Math.min(COUNTS[count], words().length);
    const called = n => esc(names?.[n] || 'Bạn số '+n);
    const brief = n => esc(names?.[n] || 'Bạn '+n);
    const sounds = () => !muted && cfg.sfx;
    const say = text => { if(!muted) UI.speak(text); };
    const tune = () => Sound.music(!muted && !!game.music && ['look','cover','ask'].includes(phase));
    const view = () => ({ phase, word:table?.word, secs:LOOKS[look], goal:GOALS[goal], extra });
    const hush = () => window.speechSynthesis?.cancel();
    const options = (items,value) => items.map((x,i)=>`<option value="${i}" ${i===value?'selected':''}>${esc(x)}</option>`).join('');
    const sum = () => { const n = lobby.total()*times; return `<strong>${lobby.total()} bạn, mỗi bạn ${times} lần: ${Math.ceil(n/2)} cặp</strong>${n%2?'<strong>Lẻ 1 lượt: một bạn được chơi thêm</strong>':''}`; };

    function render(body, wide){
      root.innerHTML = `<main class="pep mis ${game.cls||''} ${Pepper.moving()?'pep-motion':''} ${wide?'pep-wide':''}"><header class="pep-header">
        <button class="iconbtn" data-act="back" aria-label="Quay lại">${UI.icon('back')}</button><h1 lang="${game.lang||'vi'}">${game.title}</h1>
        ${wide ? `<strong class="pep-count">Cặp ${Math.min(pair+1,pairs.length)}/${pairs.length}</strong>` : ''}
        <button class="iconbtn" data-act="mute" aria-label="${muted?'Bật âm thanh':'Tắt âm thanh'}">${muted?'🔇':UI.icon('sound')}</button>
        ${document.fullscreenEnabled ? `<button class="iconbtn" data-act="full" aria-label="Toàn màn hình">${UI.icon('expand')}</button>` : ''}</header>${body}</main>`;
    }
    function quiet(){ clearTimeout(timer); Sound.stop(); hush(); }

    function setup(){
      phase = 'setup'; quiet(); FX.clear();
      render(`<section class="pep-setup">${lobby.panel(sum())}
        <div class="pep-config"><h2>Chơi thế nào?</h2>
          <p class="pep-gist">${game.gist}</p>
          <div class="pep-fields"><label>Bộ từ<select data-option="list">${options(sets.map(s=>s.name+' · '+s.words.length+' từ'),list)}</select></label>
            <label>Mỗi bạn chơi<select data-option="times">${options(['1 lần','2 lần','3 lần','4 lần'],times-1)}</select></label></div>
          <div class="pep-fields"><label>Số hình<select data-option="count">${options(COUNTS.map(n=>n+' hình'),count)}</select></label>
            <label>${game.lookLabel}<select data-option="look">${options(LOOKS.map(n=>n+' giây'),look)}</select></label></div>
          <div class="pep-fields"><label>Thắng khi được<select data-option="goal">${options(GOALS.map(n=>n+' điểm'),goal)}</select></label>
            <label>${game.extra.label}<select data-option="extra">${options(game.extra.items,extra)}</select></label></div>
          <button class="btn go lg block pep-go" data-act="start" ${lobby.total()<2?'disabled':''}>${UI.icon('play')} Bắt đầu chơi</button></div></section>`);
    }
    function draw(){
      if(phase==='setup'){ setup(); return; }
      if(phase==='how'){
        render(game.film ? Film.page() : Lobby.explain(game.how(view())));
        if(game.film) Film.start(find('.film'), { say, ok:() => sounds() && Sound.ok(), no:() => sounds() && Sound.no(), talk:!!extra, muted:() => muted, volume:Math.min(1, cfg.vol*1.5), moving:Pepper.moving() });
        return;
      }
      if(phase==='draw'){
        render(`<section class="pep-result pep-draw"><h2>${listed?'Cặp đấu theo danh sách':'Bốc thăm cặp đấu'}</h2>
          <ol class="pep-pairs">${pairs.map(([a,b],i)=>`<li style="--i:${Math.min(i,20)}"><b>${i+1}</b><span>${called(a)}</span><i>gặp</i><span>${called(b)}</span></li>`).join('')}</ol>
          <div class="pep-actions"><button class="btn" data-act="shuffle">${UI.icon('replay')} Ghép ngẫu nhiên</button>
            ${names && !listed ? '<button class="btn" data-act="listed">Ghép theo danh sách</button>' : ''}
            <button class="btn go lg" data-act="begin">Mời cặp 1 lên bảng <kbd>Space</kbd></button></div></section>`);
        return;
      }
      render(`<div class="pep-duo ${phase==='won'||phase==='end'?'end':'live'}"><div class="pep-main">${phase==='won'||phase==='end' ? verdict() : court()}</div>${sheet()}</div>`, true);
      // a picture that will not load becomes its Vietnamese meaning
      root.querySelectorAll('.pep-photo').forEach(img => { img.onerror = () => { img.parentElement.innerHTML = (w => Pepper.prompt({...w,img:null}, w.pic ? 'picture' : 'vi'))(shown()[img.closest('[data-i]').dataset.i]); }; });
      const row = find('.pep-sheet .now'), scroll = find('.pep-scroll');
      if(row) scroll.scrollTop = row.offsetTop - scroll.clientHeight/2;
      if(phase==='look') bar();
    }
    const shown = () => phase==='look' || phase==='cover' || phase==='paused' ? table.cards : table.after;

    function court(){
      const ask = phase==='ask', back = phase==='reveal';
      const side = i => `<div class="pep-player ${back&&winner===i?'won':''}" style="--team:${i?'#0d56a6':'#a8400a'}"><strong>${called(pairs[pair][i])}</strong>
        <div class="pep-hold">${Pepper.faces[i]}</div><b class="mis-score" aria-label="${score[i]} trên ${GOALS[goal]} điểm">${Array.from({length:GOALS[goal]},(_,k)=>`<i class="${k<score[i]?'on':''}">★</i>`).join('')}</b>
        <button class="btn go" data-act="point" data-side="${i}" ${ask?'':'disabled'}>Đúng <kbd>${i?'→':'←'}</kbd></button></div>`;
      const cards = phase==='paused' ? '' : shown().map((w,i) => {
        const c = game.card(w,view(),i);
        return `<div data-i="${i}" class="mis-card ${back&&w===table.word?'found':''} ${c.cls||''}">${c.html}</div>`;
      }).join('');
      // nothing can read the word aloud: show it, so the teacher can
      const silent = game.listen && (muted || !UI.canSpeak());
      const head = { look:game.heads.look, cover:game.heads.cover, paused:'Đã tạm dừng',
        ask:silent ? `<small>Cô đọc to từ này:</small><span lang="en">${esc(table.word.en)}</span>` : game.heads.ask,
        reveal:`<span lang="en">${esc(table.word.en)}</span><small>${esc(table.word.vi)}</small><button class="iconbtn" data-act="hear" aria-label="Nghe phát âm">${UI.icon('sound')}</button>` }[phase];
      const foot = {
        look:`<button class="btn" data-act="pause">Ⅱ Tạm dừng</button><button class="btn go lg" data-act="cover">${game.skip} <kbd>Space</kbd></button>`,
        cover:'', paused:`<button class="btn go lg" data-act="resume">Nhìn lại từ đầu <kbd>Space</kbd></button><button class="btn" data-act="again">${UI.icon('replay')} Chơi lại cặp này</button>`,
        ask:`${game.listen && !silent ? `<button class="btn go lg" data-act="hear">${UI.icon('sound')} Nghe lại <kbd>Space</kbd></button>` : ''}<button class="btn" data-act="nobody">Không ai đúng, xem đáp án <kbd>A</kbd></button>`,
        reveal:`<button class="btn" data-act="undo">Chấm lại</button><button class="btn go lg" data-act="next">${Math.max(...score)>=GOALS[goal]?'Xem kết quả':'Lượt tiếp theo'} <kbd>Space</kbd></button>` }[phase];
      const hint = { ask:typeof game.hint==='function' ? game.hint(view()) : game.hint, look:game.wait, reveal: winner<0 ? 'Chưa ai có điểm lượt này.' : `<b>${called(pairs[pair][winner])}</b> được 1 điểm!` }[phase] || '';
      return `<div class="pep-stage pep-duel mis-court">${side(0)}<div class="mis-table"><div class="mis-head ${phase}">${head}</div>
        <div class="mis-bar" ${phase==='look'?'':'hidden'}><i></i></div><div class="mis-grid n${table.cards.length}">${cards}</div></div>${side(1)}</div>
        <p class="pep-hint">${hint}</p><div class="pep-actions">${foot}</div>`;
    }
    function verdict(){
      const r = results[results.length-1], done = phase==='end';
      const who = (n,won,pts) => `<div class="${won?'won':'lost'}" style="--tint:${pairs[pair][0]===n?'#ff8f3f':'#38a9f2'}"><span class="pep-hold">${Pepper.faces[pairs[pair].indexOf(n)]}${won?'<b>🏆</b>':''}</span><em>${called(n)}</em><strong>${pts} điểm</strong></div>`;
      let line = '';
      if(done){
        const wins = {}; results.forEach(x => { wins[x.win] = (wins[x.win]||0)+1; });
        const most = Math.max(...Object.values(wins));
        line = `Đấu xong! Thắng nhiều nhất (${most} lần): <b>${Object.keys(wins).filter(n=>wins[n]===most).map(called).join(', ')}</b>`;
      } else line = `Mời lên bảng: <b>${pairs[pair+1].map(called).join(' và ')}</b>`;
      return `<section class="pep-result pep-verdict"><h2>${called(r.win)} thắng!</h2><div class="pep-names">${who(r.win,true,r.a)}${who(r.lose,false,r.b)}</div><p class="pep-next">${line}</p>
        <div class="pep-actions"><button class="btn" data-act="again">${UI.icon('replay')} Chơi lại cặp này</button>${done ? `<button class="btn primary lg" data-act="start">Ván mới</button><button class="btn ghost" data-act="setup">Đổi cài đặt</button>` :
          '<button class="btn primary lg" data-act="nextpair">Cặp tiếp theo <kbd>Space</kbd></button>'}</div></section>`;
    }
    function sheet(){
      return `<aside class="pep-sheet"><h2>Bảng kết quả</h2><div class="pep-scroll"><table><thead><tr><th>Cặp</th><th>Thắng</th><th>Thua</th></tr></thead><tbody>${pairs.map(([a,b],i) => {
        const r = results[i];
        return r ? `<tr><td>${i+1}</td><td class="win">🏆 ${brief(r.win)} (${r.a})</td><td>${brief(r.lose)} (${r.b})</td></tr>`
          : `<tr class="${i===results.length?'now':'wait'}"><td>${i+1}</td><td colspan="2">${brief(a)} gặp ${brief(b)}</td></tr>`;
      }).join('')}</tbody></table></div><small>Bảng này mất khi thoát trò chơi.</small></aside>`;
    }

    /* ---- one round ---- */
    function bar(){ const i = find('.mis-bar i'); if(i) i.style.transform = `scaleX(${Math.max(0,(until-performance.now())/(LOOKS[look]*1000))})`; }
    function tick(){
      if(phase!=='look') return;
      const ms = until-performance.now();
      if(ms<=0){ cover(); return; }
      bar();
      const sec = Math.ceil(ms/1000);
      if(sec!==left){ left = sec; if(sec<=3 && sounds()) Sound.tick(); }
      timer = setTimeout(tick, Math.min(80,ms));
    }
    function startLook(){
      phase = 'look'; left = 0; hush();
      until = performance.now()+LOOKS[look]*1000;
      tune(); draw(); tick();
    }
    function round(){
      table = deal(many()); winner = -1;
      table.after = game.after ? game.after(table.cards, table.word, view()) : table.cards;
      startLook();
    }
    function cover(){
      clearTimeout(timer);
      if(!game.cover){ ask(); return; }
      phase = 'cover'; draw();
      timer = setTimeout(ask, game.cover);
    }
    function ask(){
      phase = 'ask'; tune(); draw();
      const text = game.ask(table.word); say(text);
      if(game.listen) timer = setTimeout(() => say(text), 3200);      // once more, for those who missed it
    }
    function reveal(side){
      clearTimeout(timer); hush();
      winner = side; if(side>=0) score[side]++;
      phase = 'reveal'; settled = performance.now()+500; Sound.stop(); draw();
      if(sounds()){ if(side>=0) Sound.ok(); else Sound.no(); }
      if(side>=0){ const r = find('.won .pep-hold').getBoundingClientRect(); FX.burst(r.left+r.width/2, r.top+r.height/2, side?'#38a9f2':'#ff8f3f'); }
      say(table.word.en);
    }
    function finish(){
      const w = score[0]>score[1] ? 0 : 1;
      results.push({win:pairs[pair][w], lose:pairs[pair][1-w], a:score[w], b:score[1-w]});
      phase = results.length===pairs.length ? 'end' : 'won';
      settled = performance.now()+500; hush(); draw();
      if(sounds()) Sound.fanfare();
      if(phase==='end') FX.show();
    }
    function pause(){ if(phase!=='look' && phase!=='cover') return; quiet(); phase = 'paused'; draw(); }
    // The same pair from 0 : 0, when something went wrong.
    function replay(){ quiet(); FX.clear(); results.length = pair; score = [0,0]; deal.fresh(); round(); window.scrollTo(0,0); }
    function again(){
      const r = results[pair];
      if(!r){ replay(); return; }
      box = UI.modal(`<div class="sheet-h"><h2>Chơi lại cặp ${pair+1}?</h2><button class="sheet-x" data-x aria-label="Đóng">×</button></div>
        <div class="sheet-b"><p class="pep-quit">Kết quả cũ (${called(r.win)} thắng ${called(r.lose)}) sẽ được xoá.</p></div>
        <div class="sheet-f"><button class="btn ghost" data-x>Giữ kết quả</button><button class="btn primary" data-redo>Chơi lại</button></div>`);
      box.querySelector('[data-redo]').onclick = () => { UI.close(box); replay(); };
      box.querySelector('[data-redo]').focus();
    }
    function askQuit(){
      box = UI.modal(`<div class="sheet-h"><h2>Kết thúc trò chơi?</h2><button class="sheet-x" data-x aria-label="Đóng">×</button></div>
        <div class="sheet-b"><p class="pep-quit">Bảng kết quả sẽ không được giữ lại.</p></div>
        <div class="sheet-f"><button class="btn ghost" data-quit>Kết thúc</button>${phase==='won' ? '' : '<button class="btn" data-redo>Chơi lại cặp này</button>'}<button class="btn primary" data-x>Chơi tiếp</button></div>`);
      if(phase!=='won') box.querySelector('[data-redo]').onclick = () => { UI.close(box); replay(); };
      box.querySelector('[data-quit]').onclick = () => { UI.close(box); setup(); };
      box.querySelector('.sheet-f [data-x]').focus();
    }
    function act(a, side){
      if(a==='back'){
        if(phase==='setup') location.hash = '#home';
        else if(phase==='how' || phase==='draw' || phase==='end') setup();
        else { pause(); askQuit(); }
      } else if(a==='full'){
        (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(()=>UI.toast('Không thể mở toàn màn hình trên thiết bị này.'));
      } else if(a==='mute'){
        muted = !muted; if(muted) hush();
        if(phase==='how' && game.film){ const b = find('[data-act=mute]'); b.innerHTML = muted ? '🔇' : UI.icon('sound'); b.setAttribute('aria-label', muted?'Bật âm thanh':'Tắt âm thanh'); return; }      // drawing again would start the film again
        tune(); draw();
      } else if(a==='setup' && phase==='end') setup();
      else if(a==='start' && phase==='setup'){
        if(lobby.total()<2){ UI.toast('Cần ít nhất 2 em có mặt.'); return; }
        Sound.unlock(); Words.preload(words()); phase = 'how'; draw(); window.scrollTo(0,0);
      }
      else if((a==='go' && phase==='how') || (a==='start' && phase==='end' && performance.now()>=settled) || ((a==='shuffle' || a==='listed') && phase==='draw')){
        if(lobby.total()<2){ UI.toast('Cần ít nhất 2 em có mặt.'); return; }
        FX.clear(); Sound.unlock();
        names = lobby.names(); listed = a==='listed'; pairs = Lobby.pairUp(lobby.total(),times,listed); results = []; pair = 0; deal = dealer(words(), game.apart);
        Words.preload(words());
        phase = 'draw'; draw(); window.scrollTo(0,0);
      } else if(a==='begin' && phase==='draw'){ score = [0,0]; round(); window.scrollTo(0,0); }
      else if(a==='again' && ['paused','won','end'].includes(phase)) again();
      else if(a==='pause') pause();
      else if(a==='resume' && phase==='paused') startLook();
      else if(a==='cover' && phase==='look') cover();
      else if(a==='point' && phase==='ask') reveal(side);
      else if(a==='nobody' && phase==='ask') reveal(-1);
      else if(a==='undo' && phase==='reveal'){ if(winner>=0) score[winner]--; winner = -1; phase = 'ask'; hush(); FX.clear(); tune(); draw(); }
      else if(a==='hear' && (phase==='reveal' || (phase==='ask' && game.listen))){ clearTimeout(timer); say(table.word.en); }
      else if(a==='next' && phase==='reveal' && performance.now()>=settled){ if(Math.max(...score)>=GOALS[goal]) finish(); else round(); }
      else if(a==='nextpair' && phase==='won' && performance.now()>=settled){ pair++; score = [0,0]; deal.fresh(); round(); }
    }

    const events = new AbortController(), opts = {signal:events.signal};
    root.addEventListener('change', e => {
      const key = e.target.dataset.option, v = Number(e.target.value);
      if(!key) return;
      if(key==='size'){ e.target.value = lobby.setSize(v); recount(); return; }
      if(key==='list') list = v; if(key==='count') count = v; if(key==='look') look = v;
      if(key==='goal') goal = v; if(key==='extra') extra = v;
      if(key==='times'){ times = v+1; recount(); }
    }, opts);
    function recount(){ lobby.refresh(root,sum()); find('.pep-go').disabled = lobby.total()<2; }
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if(!b) return;
      if(e.detail) b.blur();                 // after a click, give the keys back to the game
      if(phase==='setup'){
        const did = lobby.press(b.dataset);
        if(did==='refresh') recount();
        if(did==='redraw'){ setup(); if(!e.detail) find(`.pep-tabs [data-id="${CSS.escape(b.dataset.id)}"]`).focus({preventScroll:true}); }
        if(did) return;
      }
      act(b.dataset.act, Number(b.dataset.side));
    }, opts);
    document.addEventListener('keydown', e => {
      if(e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea') || box?.isConnected) return;
      const k = e.key.toLowerCase();
      if(k===' ' && e.target.closest('button,a')) return;
      const a = k===' ' ? {setup:'start',how:'go',draw:'begin',look:'cover',ask:game.listen?'hear':'',paused:'resume',reveal:'next',won:'nextpair'}[phase] :
        k==='p' ? (phase==='paused'?'resume':'pause') : k==='a' ? 'nobody' : k==='arrowleft'||k==='arrowright' ? 'point' : '';
      if(!a && k!==' ') return;
      if(a==='point' && phase!=='ask') return;
      e.preventDefault();
      if(!e.repeat && a) act(a, k==='arrowright' ? 1 : 0);
    }, opts);
    document.addEventListener('visibilitychange', () => {
      if(document.hidden){ pause(); Sound.stop(); } else if(phase==='ask') tune();
    }, opts);
    dispose = () => { events.abort(); quiet(); FX.clear(); UI.close(box); };
    setup();
  }
  return { open, leave };
})();
