/* =====================================================================
   Party — the engine of the two-team games made for a TV on the wall:
   nobody touches the screen. The children look, listen, speak or act; the
   teacher sits at the computer. It runs the setup, the rules, the teams,
   whose turn it is, the scores, undo and the result. js/tvgames.js holds
   the games. Nothing is saved.

   A game: { id, title, lang?, gist, how(o), fields:[{key,label,items,value}],
     least, pictures?, music?, play(t) }
   play(t) returns { view(), act(name, value), key(k)?, stop?() }
     view() → { head, body, hint, foot, on? }  on: the team whose turn it is
     buttons in body and foot use data-do (and data-v)
     key(k): 'Space', 'Left', 'Right', 'Up', 'A'–'Z', '0'–'9' → [name, value] or null
   t: { o, words, draw, score, turn, who(i), team(i), call(), add(i,n), keep(),
        redraw(), end(result?), say(), sounds(), quiet(), later(fn,ms), find }
   ===================================================================== */
window.Party = (function(){
  'use strict';
  const esc = Lobby.esc;
  const TEAMS = ['Đội Cáo','Đội Gấu Trúc'], INK = ['#a8400a','#0d56a6'], TINT = ['#ff8f3f','#38a9f2'];
  const cap = (text, k) => `${text} <kbd>${k}</kbd>`;
  const button = (act, text, k, cls, v) => `<button class="btn ${cls||''}" data-do="${act}" ${v===undefined?'':`data-v="${v}"`}>${k ? cap(text,k) : text}</button>`;
  const answer = w => `<span lang="en">${esc(w.en)}</span><small>${esc(w.vi)}</small><button class="iconbtn" data-do="hear" aria-label="Nghe phát âm">${UI.icon('sound')}</button>`;
  const pictured = w => !!w.pic || Words.pics(w).length>0;
  const distinct = words => { const seen = new Set(); return words.filter(w => { const k = Words.key(w); return !seen.has(k) && seen.add(k); }); };

  let dispose;
  function leave(){ if(dispose){ dispose(); dispose = null; } }

  function open(root, setId, game){
    leave();
    const lobby = Lobby.open(game.id), cfg = Store.cfg(), least = game.least || 3;
    const sets = Words.choices(least, l => distinct(game.pictures ? l.filter(pictured) : l));
    let list = sets.findIndex(s => setId && s.id===setId), muted = false, phase = 'setup';
    const picked = setId ? Store.get(setId) : null;
    if(list<0){
      list = 0;
      if(picked) UI.toast(`“${esc(picked.name)}” chưa đủ ${least} từ${game.pictures?' có hình':''} cho trò này, nên đang chọn bộ khác.`);
    }
    const o = {}; game.fields.forEach(f => { o[f.key] = f.value; });
    let squads, names, play, score, turn, past, result, box, settled = 0, timers = new Set();
    const find = q => root.querySelector(q);
    const words = () => sets[list].words;
    const sounds = () => !muted && cfg.sfx;
    const hush = () => window.speechSynthesis?.cancel();
    const quiet = () => { timers.forEach(clearTimeout); timers.clear(); hush(); };
    const tune = () => Sound.music(!muted && !!game.music && phase==='play' && !!play?.view().lively);
    const options = (items,value) => items.map((x,i)=>`<option value="${i}" ${i===value?'selected':''}>${esc(x)}</option>`).join('');
    const sum = () => { const n = lobby.total(); return `<strong>🦊 ${Math.ceil(n/2)} bạn</strong><strong>🐼 ${Math.floor(n/2)} bạn</strong>`; };

    // what a game may use
    const t = {
      o, find, sounds,
      get words(){ return words(); }, get score(){ return score; }, get turn(){ return turn; }, get muted(){ return muted; },
      team:i => TEAMS[i],
      who:i => { const s = squads[i], n = s[turn%s.length]; return esc(names?.[n] || 'Bạn số '+n); },
      call(){ turn++; },
      add(i,n){ score[i] = Math.max(0, score[i]+n); if(n>0) cheer(i); },
      set(a,b){ score = [a,b]; },
      // undo: the game keeps everything it needs in one plain object
      keep(state){ past.push([structuredClone(state), score.slice(), turn]); if(past.length>40) past.shift(); },
      undo(){ const p = past.pop(); if(!p) return null; score = p[1]; turn = p[2]; quiet(); FX.clear(); return p[0]; },
      get undoable(){ return past.length>0; },
      say:text => { if(!muted) UI.speak(text); }, silent:() => muted || !UI.canSpeak(),
      quiet, redraw:() => { if(phase==='play') draw(); },
      later(fn,ms){ const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); },
      end(r){ quiet(); Sound.stop(); result = r || {}; phase = 'end'; settled = performance.now()+700; draw(); FX.show(); if(sounds()) Sound.fanfare(); }
    };
    function cheer(i){
      const r = find(`[data-side="${i}"] .pep-hold`)?.getBoundingClientRect();
      if(r) FX.burst(r.left+r.width/2, r.top+r.height/2, TINT[i]);
      if(sounds()) Sound.ok();
    }

    function render(body, wide){
      root.innerHTML = `<main class="pep mis tv ${Pepper.moving()?'pep-motion':''} ${wide?'pep-wide':''}"><header class="pep-header">
        <button class="iconbtn" data-act="back" aria-label="Quay lại">${UI.icon('back')}</button><h1>${game.title}</h1>
        <button class="iconbtn" data-act="mute" aria-label="${muted?'Bật âm thanh':'Tắt âm thanh'}">${muted?'🔇':UI.icon('sound')}</button>
        ${document.fullscreenEnabled ? `<button class="iconbtn" data-act="full" aria-label="Toàn màn hình">${UI.icon('expand')}</button>` : ''}</header>${body}</main>`;
    }
    function setup(){
      phase = 'setup'; play?.stop?.(); play = null; quiet(); Sound.stop(); FX.clear();
      const fields = game.fields.map(f => `<label>${f.label}<select data-option="${f.key}">${options(f.items,o[f.key])}</select></label>`);
      const rows = []; for(let i=0;i<fields.length;i+=2) rows.push(`<div class="pep-fields">${fields.slice(i,i+2).join('')}</div>`);
      render(`<section class="pep-setup">${lobby.panel(sum())}
        <div class="pep-config"><h2>Chơi thế nào?</h2><p class="pep-gist">${game.gist}</p>
          <div class="pep-fields"><label>Bộ từ<select data-option="list">${options(sets.map(s=>s.name+' · '+s.words.length+' từ'),list)}</select></label></div>${rows.join('')}
          <button class="btn go lg block pep-go" data-act="start" ${lobby.total()<2?'disabled':''}>${UI.icon('play')} Bắt đầu chơi</button></div></section>`);
    }
    function split(){
      const n = lobby.total(), all = Words.mix(Array.from({length:n},(_,i)=>i+1));
      names = lobby.names();
      squads = [all.filter((_,i)=>i%2===0), all.filter((_,i)=>i%2===1)];
      if(!names) squads = squads.map(s => s.sort((a,b)=>a-b));
      phase = 'squads'; draw(); window.scrollTo(0,0);
    }
    function begin(){
      FX.clear(); Sound.unlock(); Words.preload(words());
      score = [0,0]; turn = 0; past = []; phase = 'play';
      const pile = Words.deck(words());
      play = game.play(Object.assign(Object.create(t), { draw:() => Words.show(pile()) }));
      play.begin?.();
      draw(); window.scrollTo(0,0);
    }
    function draw(){
      if(phase==='setup'){ setup(); return; }
      if(phase==='how'){
        render(game.film ? Film.page() : Lobby.explain(game.how(o)));
        if(game.film) Film.start(find('.film'), { say:t.say, ok:() => sounds() && Sound.ok(), no:() => sounds() && Sound.no(), talk:!!o.say, muted:() => muted, volume:Math.min(1, cfg.vol*1.5), moving:Pepper.moving() });
        return;
      }
      if(phase==='squads'){
        render(`<section class="pep-result pep-draw"><h2>Chia hai đội</h2><div class="pep-squads">${squads.map((s,i)=>`<div style="--team:${INK[i]};--tint:${i?'#d3ecff':'#ffe0c4'}"><h3>${i?'🐼':'🦊'} ${TEAMS[i]}</h3><ol>${s.map(n=>`<li>${esc(names?.[n] || 'Bạn số '+n)}</li>`).join('')}</ol></div>`).join('')}</div>
          <div class="pep-actions"><button class="btn" data-act="shuffle">${UI.icon('replay')} Chia lại</button><button class="btn go lg" data-act="begin">Vào chơi <kbd>Space</kbd></button></div></section>`);
        return;
      }
      if(phase==='end'){
        const [a,b] = score, w = result.winner ?? (a===b ? -1 : a>b ? 0 : 1);
        const tile = i => `<div class="${w===i?'won':''}" style="--tint:${TINT[i]}"><span class="pep-hold">${Pepper.faces[i]}${w===i?'<b>🏆</b>':''}</span><em>${TEAMS[i]}</em><strong>${score[i]} ${result.unit || 'điểm'}</strong></div>`;
        render(`<section class="pep-result pep-verdict"><h2>${w<0 ? 'Hai đội hoà nhau!' : TEAMS[w]+' thắng!'}</h2><div class="pep-names">${tile(0)}${tile(1)}</div>
          <div class="pep-actions"><button class="btn primary lg" data-act="again">${UI.icon('replay')} Ván mới</button><button class="btn" data-act="shuffle">Chia đội lại</button><button class="btn ghost" data-act="setup">Đổi cài đặt</button></div></section>`);
        return;
      }
      const v = play.view();
      const side = i => `<div class="pep-player ${v.on===undefined||v.on===i?'':'rest'} ${v.won===i||v.won===2?'won':''}" data-side="${i}"><strong>${TEAMS[i]}</strong>
        <div class="pep-hold">${Pepper.faces[i]}</div><b class="tv-score" aria-label="${score[i]} điểm">${score[i]}</b><span class="tv-who">${v.on===undefined||v.on===i ? t.who(i) : ''}</span>${v.side ? v.side(i) : ''}</div>`;
      render(`<div class="pep-stage pep-duel mis-court">${side(0)}<div class="mis-table"><div class="mis-head ${v.cls||''}">${v.head}</div><div class="tv-body">${v.body}</div></div>${side(1)}</div>
        <p class="pep-hint">${v.hint||''}</p><div class="pep-actions">${v.foot||''}</div>`, true);
      // a picture that will not load becomes the word's meaning
      root.querySelectorAll('.tv-body .pep-photo').forEach(img => { img.onerror = () => { const w = words().find(x => x.id===img.closest('[data-w]')?.dataset.w); if(w) img.parentElement.innerHTML = Pepper.prompt({...w,img:null}, w.pic ? 'picture' : 'vi'); }; });
      play.after?.(); tune();
    }
    function askQuit(){
      play.pause?.();
      box = UI.modal(`<div class="sheet-h"><h2>Kết thúc trò chơi?</h2><button class="sheet-x" data-x aria-label="Đóng">×</button></div>
        <div class="sheet-b"><p class="pep-quit">Điểm của ván này sẽ không được giữ lại.</p></div>
        <div class="sheet-f"><button class="btn ghost" data-quit>Kết thúc</button><button class="btn" data-redo>Chơi lại từ đầu</button><button class="btn primary" data-x>Chơi tiếp</button></div>`);
      box.querySelector('[data-quit]').onclick = () => { UI.close(box); setup(); };
      box.querySelector('[data-redo]').onclick = () => { UI.close(box); quiet(); play.stop?.(); begin(); };
      box.querySelector('.sheet-f [data-x]').focus();
    }
    function act(a){
      if(a==='back'){ if(phase==='setup') location.hash = '#home'; else if(phase==='play') askQuit(); else setup(); }
      else if(a==='full') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(()=>UI.toast('Không thể mở toàn màn hình trên thiết bị này.'));
      else if(a==='mute'){ muted = !muted; if(muted) hush(); if(phase==='play') draw(); else { const b = find('[data-act=mute]'); b.innerHTML = muted ? '🔇' : UI.icon('sound'); b.setAttribute('aria-label', muted?'Bật âm thanh':'Tắt âm thanh'); } }
      else if(a==='start' && phase==='setup'){
        if(lobby.total()<2){ UI.toast('Cần ít nhất 2 em có mặt.'); return; }
        Sound.unlock(); Words.preload(words()); phase = 'how'; draw(); window.scrollTo(0,0);
      }
      else if(a==='setup' && phase==='end') setup();
      else if((a==='go' && phase==='how') || (a==='shuffle' && (phase==='squads' || phase==='end'))){ FX.clear(); hush(); split(); }
      else if((a==='begin' && phase==='squads') || (a==='again' && phase==='end' && performance.now()>=settled)) begin();
    }

    const events = new AbortController(), opts = {signal:events.signal};
    const recount = () => { lobby.refresh(root,sum()); find('.pep-go').disabled = lobby.total()<2; };
    root.addEventListener('change', e => {
      const key = e.target.dataset.option, v = Number(e.target.value);
      if(!key) return;
      if(key==='size'){ e.target.value = lobby.setSize(v); recount(); }
      else if(key==='list') list = v;
      else o[key] = v;
    }, opts);
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-act],[data-do]');
      if(!b) return;
      if(e.detail) b.blur();                 // after a click, give the keys back to the game
      if(b.dataset.do){ if(phase==='play') play.act(b.dataset.do, b.dataset.v); return; }
      if(phase==='setup'){
        const did = lobby.press(b.dataset);
        if(did==='refresh') recount();
        if(did==='redraw'){ setup(); if(!e.detail) find(`.pep-tabs [data-id="${CSS.escape(b.dataset.id)}"]`).focus({preventScroll:true}); }
        if(did) return;
      }
      act(b.dataset.act);
    }, opts);
    document.addEventListener('keydown', e => {
      if(e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea') || box?.isConnected) return;
      // by the key's place, so a Vietnamese typing tool cannot swallow a letter
      const m = /^(?:Key([A-Z])|(?:Digit|Numpad)(\d))$/.exec(e.code), k = m ? m[1]||m[2] : { ' ':'Space', ArrowLeft:'Left', ArrowRight:'Right', ArrowUp:'Up' }[e.key];
      if(!k) return;
      if(k==='Space' && e.target.closest('button,a')) return;
      if(phase==='play'){
        const hit = play.key?.(k);
        if(hit || k==='Space'){ e.preventDefault(); if(hit && !e.repeat) play.act(hit[0], hit[1]); }
      } else if(k==='Space'){ e.preventDefault(); if(!e.repeat) act({setup:'start',how:'go',squads:'begin',end:'again'}[phase]); }
    }, opts);
    document.addEventListener('visibilitychange', () => { if(document.hidden && phase==='play'){ play.pause?.(); Sound.stop(); } else if(phase==='play') tune(); }, opts);
    dispose = () => { events.abort(); play?.stop?.(); quiet(); Sound.stop(); FX.clear(); UI.close(box); };
    setup();
  }

  /* ---- rounds: everybody sees one question, the first right team (or both) scores ----
     g: { next() → s (a plain state with s.word), head(s), body(s, open), hint, both?,
          main(s) → [name, text] or null, act?(name, s), paint?(el, s, ms), done?(s) → head when open,
          speak?(s), lively? }
     paint() is called again and again with the time since the question came up. */
  const GOALS = [3,5,8,10], goal = { key:'goal', label:'Thắng khi được', items:GOALS.map(n=>n+' điểm'), value:1 };
  function rounds(t, g){
    let s, open = false, won = -1, from = 0, spent = 0, held = false, loop, settled = 0, first = true;
    const top = GOALS[t.o.goal];
    const ms = () => spent + (held || open ? 0 : performance.now()-from);
    const over = () => Math.max(...t.score)>=top && t.score[0]!==t.score[1];
    function paint(){ const el = t.find('.tv-body'); if(el && g.paint && !open) g.paint(el, s, ms()); }
    function run(){ clearTimeout(loop); if(open || held || !g.paint) return; paint(); loop = setTimeout(run, 50); }
    function hold(on){ if(on===held || open) return; if(on) spent = ms(); else from = performance.now(); held = on; }
    function next(){
      if(!first) t.call(); first = false;
      s = g.next(); open = false; won = -1; held = false; spent = 0; from = performance.now();
      t.quiet(); t.redraw(); g.speak?.(s); run();
    }
    function reveal(side){
      if(g.paint) spent = ms();
      clearTimeout(loop); t.quiet(); open = true; won = side; settled = performance.now()+500;
      t.redraw();
      if(side===2){ t.add(0,1); t.add(1,1); } else if(side>=0) t.add(side,1); else if(t.sounds()) Sound.no();
      t.redraw(); t.say(s.word.en);
    }
    const api = {
      begin(){ s = g.next(); first = false; from = performance.now(); setTimeout(() => { if(t.find('.tv-body')){ g.speak?.(s); run(); } }, 0); },
      view(){
        const m = open ? null : g.main?.(s, held);
        return { cls:open?'reveal':'ask', lively:!open && !held, won, head:open ? (g.done ? g.done(s) : answer(s.word)) : g.head(s), body:g.body(s, open),
          side:i => open ? '' : button('point','Đúng',i?'→':'←','go',i),
          hint:open ? (won<0 ? 'Chưa đội nào có điểm lượt này.' : won===2 ? 'Cả hai đội được 1 điểm!' : `<b>${t.team(won)}</b> được 1 điểm!`) : g.hint,
          foot:open ? button('undo','Chấm lại') + button('next', over() ? 'Xem kết quả' : 'Câu tiếp theo','Space','go lg')
            : (m ? button(m[0],m[1],'Space','go lg') : '') + (g.both ? button('point','Cả hai đúng','↑','',2) : '') + button('point','Không ai đúng, xem đáp án','A','',-1) };
      },
      after:paint,
      key:k => open ? (k==='Space' ? ['next'] : null)
        : k==='Left' ? ['point',0] : k==='Right' ? ['point',1] : k==='Up' && g.both ? ['point',2] : k==='A' ? ['point',-1] : k==='Space' && g.main?.(s, held) ? [g.main(s, held)[0]] : null,
      act(a, v){
        if(a==='point' && !open) reveal(+v);
        else if(a==='undo' && open){ if(won===2){ t.score[0]--; t.score[1]--; } else if(won>=0) t.score[won]--; won = -1; open = false; held = !!g.paint; t.quiet(); FX.clear(); t.redraw(); }
        else if(a==='next' && open && performance.now()>=settled){ if(over()) t.end(); else next(); }
        else if(a==='hear') t.say(open ? s.word.en : g.heard ? g.heard(s) : s.word.en);
        else if(a==='hold' && !open){ hold(!held); t.redraw(); run(); }
        else if(a==='replay' && !open){ held = false; spent = 0; from = performance.now(); t.redraw(); run(); }
        else if(!open) { if(g.act?.(a, s)) t.redraw(); }
      },
      pause(){ if(g.paint && !open && !held){ hold(true); clearTimeout(loop); t.redraw(); } },
      stop(){ clearTimeout(loop); }
    };
    return api;
  }

  return { open, leave, rounds, goal, button, answer, esc };
})();
