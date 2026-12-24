/* =====================================================================
   Game — the two-team vocabulary race.
   Turn mode (default): one big question card, coloured to the team whose
   turn it is. A child just taps an answer — the turn hands over on its own,
   no extra button. Three choices (A B C). Correct → the car speeds up and
   confetti pops. After every team's turns, the winner screen fires the
   fanfare and fireworks. Ties break on total time.
   ===================================================================== */
window.Game = (function(){
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = ms => { const s = Math.round(ms / 1000); return String((s / 60) | 0).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const K = ['A', 'B', 'C'];
  const DELAY = 1000; // feedback pause before the turn hands over

  let ROOT = null, G = null;

  /* ---------------- entry: start the game (no auto pictures) ---------------- */
  function play(root, setId){
    ROOT = root;
    const set = Store.get(setId);
    if(!set){ location.hash = '#home'; return; }
    const words = set.words.filter(w => w.en && w.vi);
    if(words.length < 3){ UI.toast('Bộ từ cần ít nhất 3 từ để chơi.'); location.hash = '#edit/' + set.id; return; }
    Store.setCfg({ lastSet:set.id });
    Sound.unlock();
    buildGame(set, words);
  }

  function buildGame(set, words){
    const c = Store.cfg();
    const turns = c.turns > 0 ? c.turns : words.length;
    const makeQ = x => {
      const distract = shuffle(words.filter(y => y.id !== x.id && y.en.toLowerCase() !== x.en.toLowerCase())).slice(0, 2);
      const opts = shuffle(distract.concat(x));
      const img = Words.show(x).img;                    // a word with several pictures: a different one each time
      return { x, img:img && img.u ? img : null, options:opts, ci:opts.indexOf(x) };
    };
    const deck = (pool, n) => { const draw = Words.deck(pool); return Array.from({ length:n }, draw); };
    // Both teams get the same words, but red never has to answer the one blue
    // has just answered, nor blue the one red has just answered.
    const other = (pool, blue) => {
      let best, least = Infinity;
      for(let k = 0; k < 300 && least; k++){
        const out = []; let bag = [], bad = 0;
        blue.forEach((b, i) => {
          if(!bag.length) bag = shuffle(pool);
          const near = [b, blue[i + 1], out[i - 1]].filter(Boolean).map(Words.key);
          let j = bag.findIndex(w => !near.includes(Words.key(w)));
          if(j < 0){ j = 0; bad++; }
          out.push(bag.splice(j, 1)[0]);
        });
        if(bad < least){ best = out; least = bad; }
      }
      return best;
    };
    let blueQ, redQ;
    if(c.dist === 'diff' && words.length >= 6){
      const sh = shuffle(words), a = sh.filter((_, i) => i % 2 === 0), b = sh.filter((_, i) => i % 2 === 1);
      blueQ = deck(a, turns); redQ = deck(b, turns);
    } else { blueQ = deck(words, turns); redQ = other(words, blueQ); }
    Words.preload(words);
    blueQ = blueQ.map(makeQ); redQ = redQ.map(makeQ);

    G = { set, cfg:c, turns, blue:{ q:blueQ, i:0, score:0, time:0, answered:false }, red:{ q:redQ, i:0, score:0, time:0, answered:false },
      active:'blue', phase:'start', tStart:0, tick:0 };
    renderBoard();
  }

  const name = t => t === 'blue' ? G.cfg.blue : G.cfg.red;
  const otherT = t => t === 'blue' ? 'red' : 'blue';

  /* ---------------- board shell (scorebar stays; only the stage re-renders) ---------------- */
  function renderBoard(){
    const c = G.cfg;
    const pills = [`${G.turns} lượt/đội`, c.theme === 'tug' ? 'Kéo co' : 'Đua xe', c.dist === 'diff' ? 'Hai đội khác từ' : 'Hai đội cùng từ', c.mode === 'sim' ? 'Cùng lúc' : 'Lần lượt', c.useTime ? 'Tính giờ' : ''].filter(Boolean).map(p => `<span class="pill">${p}</span>`).join('');
    const tcard = t => `<div class="tcard ${t[0]}" data-tc="${t}"><div class="nm">${esc(name(t))}</div><div class="pt" data-pt="${t}">0</div><div class="tm">⏱ <span data-tm="${t}">00:00</span></div></div>`;
    const mini = c.theme === 'tug'
      ? `<div class="racemini tug"><div class="rope"></div><div class="knot" data-knot>🚩</div></div>`
      : `<div class="racemini"><div class="rfinish"></div><div class="rlane b"><div class="rcar" data-car="blue">${UI.carSVG('#4aa3ff')}</div></div><div class="rlane r"><div class="rcar" data-car="red">${UI.carSVG('#ff6b6b')}</div></div></div>`;
    ROOT.innerHTML = `<div class="gwrap">
      <div class="gtop">
        <button class="btn ghost" data-home aria-label="Thoát">${UI.icon('back')}<span class="lbl">Thoát</span></button>
        <h1>${esc(G.set.name)}</h1>
        <button class="btn ghost" data-full aria-label="Toàn màn hình">${UI.icon('expand')}<span class="lbl">Toàn màn hình</span></button>
        <button class="btn ghost" data-cfg aria-label="Cấu hình">${UI.icon('gear')}<span class="lbl">Cấu hình</span></button>
      </div>
      <div class="arena">
        <div class="scorebar">${tcard('blue')}${mini}${tcard('red')}</div>
        <div class="stage-wrap" data-stage></div>
      </div>
      <div class="gfoot">${pills}<button class="btn ghost sm" data-replay aria-label="Chơi lại">${UI.icon('replay', 16)}<span>Chơi lại</span></button></div>
    </div>`;
    $('[data-home]', ROOT).onclick = () => { leave(); location.hash = '#home'; };
    $('[data-replay]', ROOT).onclick = () => { leave(); play(ROOT, G.set.id); };
    $('[data-cfg]', ROOT).onclick = openConfig;
    $('[data-full]', ROOT).onclick = toggleFull;
    updateTrack(); updateScores(); renderStage();
  }

  function leave(){ stopTick(); if(G) G.phase = 'left'; Sound.stop(); FX.clear(); $$('.winner').forEach(w => w.remove()); }
  function toggleFull(){
    try{
      if(!document.fullscreenElement){ (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen).call(document.documentElement); }
      else{ (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
    }catch(e){ UI.toast('Trình duyệt không cho bật toàn màn hình.'); }
  }

  function updateScores(){
    ['blue', 'red'].forEach(t => {
      const el = $(`[data-pt="${t}"]`); if(el) el.textContent = G[t].score;
      const tc = $(`[data-tc="${t}"]`); if(tc) tc.classList.toggle('active', G.phase === 'answering' && (G.cfg.mode === 'sim' || G.active === t));
    });
  }
  function updateTime(){
    ['blue', 'red'].forEach(t => {
      const run = G.phase === 'answering' && (G.cfg.mode === 'sim' || G.active === t) && !G[t].answered ? Date.now() - G.tStart : 0;
      const el = $(`[data-tm="${t}"]`); if(el) el.textContent = fmt(G[t].time + run);
    });
  }
  function updateTrack(){
    const c = G.cfg, pb = G.blue.score / Math.max(1, G.turns), pr = G.red.score / Math.max(1, G.turns);
    if(c.theme === 'tug'){ const k = $('[data-knot]'); if(k) k.style.left = clamp(50 + (pb - pr) * 42, 8, 92) + '%'; }
    else { const set = (t, p) => { const el = $(`[data-car="${t}"]`); if(el) el.style.left = (2 + clamp(p, 0, 1) * 82) + '%'; }; set('blue', pb); set('red', pr); }
  }
  function startTick(){ stopTick(); G.tStart = Date.now(); G.tick = setInterval(updateTime, 200); updateTime(); }
  function stopTick(){ if(G && G.tick){ clearInterval(G.tick); G.tick = 0; } }

  /* ---------------- the stage (question area) ---------------- */
  function mediaHTML(q){
    return q.img
      ? `<div class="q-media"><img alt="" referrerpolicy="no-referrer" decoding="async" src="${esc(q.img.u)}"></div>`
      : q.x.pic ? `<div class="q-media art">${Pepper.prompt(Object.assign({}, q.x, { img:null }), 'picture')}</div>`
      : `<div class="q-media vi"><small>Nghĩa tiếng Việt</small><b>${esc(q.x.vi)}</b></div>`;
  }
  function optsHTML(q, active){
    return `<div class="opts">${q.options.map((o, i) => `<button class="opt-btn o${i}" data-opt="${i}" ${active ? '' : 'disabled'}><span class="k">${K[i]}</span><span class="w">${esc(o.en)}</span></button>`).join('')}</div>`;
  }
  function banner(t){ return `<div class="turn-banner ${t[0]}">Lượt của <b>${esc(name(t))}</b></div>`; }

  // shown before the race starts, for the teacher to explain
  function howTo(){
    const tug = G.cfg.theme === 'tug', car = `<span class="how-car">${UI.carSVG('#4aa3ff')}</span>`;
    return Lobby.steps([
      ['<em>🍎</em>', G.cfg.mode === 'sim' ? 'Hai đội cùng chơi, mỗi đội <b>nhìn hình</b> của mình.' : 'Hai đội thay phiên nhau. Đến lượt thì <b>nhìn hình</b>.'],
      ['<span class="how-opts"><s>banana</s><s class="on">apple ✓</s><s>pear</s></span>', 'Chọn <b>từ tiếng Anh đúng</b>.'],
      tug ? ['<i>💪</i><i>🚩</i>', 'Đúng thì <b>kéo cờ về phía mình</b>. Đội nào kéo được nhiều hơn là thắng!']
        : [car + '<i>🏁</i>', 'Đúng thì <b>xe chạy tới</b>. Đội nào chạy xa hơn là thắng!']
    ]);
  }

  function renderStage(){
    const wrap = $('[data-stage]'); if(!wrap) return;
    if(G.phase === 'start'){
      wrap.innerHTML = `<div class="stage start"><div class="startbox how"><h2>Cách chơi</h2>${howTo()}<button class="btn go lg" data-start>${UI.icon('play', 20)} Bắt đầu</button></div></div>`;
      $('[data-start]', wrap).onclick = begin;
      return;
    }
    if(G.cfg.mode === 'sim'){ renderSim(wrap); return; }
    // turn mode: one big card for the active team
    const t = G.active, s = G[t], q = s.q[s.i];
    wrap.innerHTML = `<div class="stage ${t[0]} enter">${banner(t)}<div class="q-area">${mediaHTML(q)}${optsHTML(q, !s.answered)}</div></div>`;
    bindOpts($('.stage', wrap), t);
  }

  function renderSim(wrap){
    const half = t => { const s = G[t], q = s.q[s.i], active = !s.answered && s.i < G.turns;
      if(s.i >= G.turns) return `<div class="stage ${t[0]} half done"><div class="emptybox">🏁<b>${esc(name(t))} đã xong</b></div></div>`;
      return `<div class="stage ${t[0]} half" data-half="${t}">${banner(t)}<div class="q-col">${mediaHTML(q)}${optsHTML(q, active)}</div></div>`; };
    wrap.innerHTML = `<div class="stage-pair">${half('blue')}${half('red')}</div>`;
    ['blue', 'red'].forEach(t => { const el = $(`[data-half="${t}"]`, wrap); if(el && !G[t].answered) bindOpts(el, t); });
  }

  function bindOpts(stageEl, t){ $$('.opt-btn', stageEl).forEach(b => { if(!b.disabled) b.onclick = () => answer(t, +b.dataset.opt, stageEl); }); }

  /* ---------------- turn control ---------------- */
  function begin(){ Sound.unlock(); Sound.music(true); G.phase = 'answering'; G.active = 'blue'; beginTurn(); }
  function beginTurn(){
    if(G.cfg.mode === 'sim'){ G.blue.answered = false; G.red.answered = false; }
    else { G[G.active].answered = false; }
    startTick(); renderStage(); updateScores();
  }

  function answer(t, idx, stageEl){
    const g = G, s = G[t]; if(s.answered || G.phase !== 'answering') return;
    const live = () => G === g && g.phase === 'answering'; // she may leave during the feedback pause
    s.time += Date.now() - G.tStart; s.answered = true;
    const q = s.q[s.i], correct = idx === q.ci;
    $$('.opt-btn', stageEl).forEach((b, i) => { b.disabled = true; if(i === q.ci) b.classList.add('right'); else if(i === idx) b.classList.add('wrong'); else b.classList.add('dim'); });
    if(correct){ s.score++; Sound.ok(); burst(t); } else Sound.no();
    UI.speak(q.x.en);
    updateScores(); updateTime(); updateTrack();
    if(G.cfg.mode === 'turn') setTimeout(() => { if(!live()) return; s.i++; updateTrack(); afterTurn(t); }, DELAY);
    else if(G.blue.answered && G.red.answered) setTimeout(() => { if(!live()) return; G.blue.i++; G.red.i++; updateTrack(); afterRound(); }, DELAY);
  }

  function burst(t){
    const lane = $(G.cfg.theme === 'tug' ? '[data-knot]' : `[data-car="${t}"]`);
    if(lane){ const r = lane.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, t === 'blue' ? '#4aa3ff' : '#ff6b6b'); }
  }

  const finished = () => G.blue.i >= G.turns && G.red.i >= G.turns;
  function afterTurn(prev){
    if(finished()){ endGame(); return; }
    let nxt = otherT(prev); if(G[nxt].i >= G.turns) nxt = prev;
    G.active = nxt; beginTurn();
  }
  function afterRound(){ if(finished()){ endGame(); return; } beginTurn(); }

  /* ---------------- winner ---------------- */
  function endGame(){
    G.phase = 'done'; stopTick(); Sound.stop(); updateScores(); updateTrack();
    const wrap = $('[data-stage]'); if(wrap) wrap.innerHTML = `<div class="stage"><div class="emptybox">🎉<b>Hết giờ chơi!</b></div></div>`;
    const b = G.blue, r = G.red, c = G.cfg;
    let winner;
    if(b.score !== r.score) winner = b.score > r.score ? 'blue' : 'red';
    else if(c.useTime && b.time !== r.time) winner = b.time < r.time ? 'blue' : 'red';
    else winner = 'tie';
    Sound.fanfare(); FX.show();
    const sub = winner === 'tie' ? (c.useTime ? 'Hai đội bằng điểm và bằng cả thời gian!' : 'Hai đội hoà điểm!') : (b.score === r.score ? 'Thắng nhờ nhanh hơn ⏱' : 'Về đích trước! 🎉');
    const col = t => `<div class="c ${t[0]} ${winner !== 'tie' && winner !== t ? 'lose' : ''}"><div class="nm">${esc(name(t))}</div><div class="pt">${G[t].score}</div><small>⏱ ${fmt(G[t].time)}</small></div>`;
    const ov = document.createElement('div'); ov.className = 'winner';
    ov.innerHTML = `<div class="card"><div class="trophy">${winner === 'tie' ? '🤝' : '🏆'}</div>
      <h2>${winner === 'tie' ? 'Hoà rồi!' : esc(name(winner)) + ' thắng!'}</h2>
      <p class="sub">${sub}</p>
      <div class="fin">${col('blue')}${col('red')}</div>
      <div class="win-btns"><button class="btn go lg" data-again>${UI.icon('replay', 20)} Chơi lại</button><button class="btn ghost" data-new>Đổi bộ từ</button></div></div>`;
    document.body.appendChild(ov);
    $('[data-again]', ov).onclick = () => { ov.remove(); FX.clear(); play(ROOT, G.set.id); };
    $('[data-new]', ov).onclick = () => { ov.remove(); leave(); location.hash = '#home'; };
  }

  /* ---------------- config ---------------- */
  function openConfig(){
    const c = Store.cfg();
    const seg = (n, val, opts) => `<div class="seg" data-seg="${n}">${opts.map(([v, l]) => `<button data-v="${v}" aria-pressed="${val === v}" class="${val === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const sw = (n, on, label) => `<button class="sw ${on ? 'on' : ''}" data-sw="${n}" role="switch" aria-checked="${on}" aria-label="${label}"></button>`;
    const m = UI.modal(`<div class="sheet-h"><h2>Cấu hình</h2><button class="sheet-x" data-x aria-label="Đóng">×</button></div>
      <div class="sheet-b">
        <div class="opt"><div class="rh"><div><h4>Số lượt mỗi đội</h4><p>Để trống thì chơi hết các từ trong bộ.</p></div><input class="num" data-turns type="number" min="0" max="99" value="${c.turns || ''}" placeholder="hết" aria-label="Số lượt mỗi đội"></div></div>
        <div class="opt"><div class="rh"><div><h4>Kiểu chơi</h4><p>Thay phiên nhau, hoặc hai đội trả lời cùng lúc.</p></div>${seg('mode', c.mode, [['turn', 'Lần lượt'], ['sim', 'Cùng lúc']])}</div></div>
        <div class="opt"><div class="rh"><div><h4>Từ của hai đội</h4><p>Khác nhau: mỗi đội được chia một nửa số từ.</p></div>${seg('dist', c.dist, [['same', 'Giống nhau'], ['diff', 'Khác nhau']])}</div></div>
        <div class="opt"><div class="rh"><div><h4>Chủ đề</h4><p>Chỉ đổi hình, không đổi luật.</p></div>${seg('theme', c.theme, [['race', 'Đua xe'], ['tug', 'Kéo co']])}</div></div>
        <div class="opt"><div class="rh"><div><h4>Tính giờ</h4><p>Bằng điểm thì đội nhanh hơn thắng.</p></div>${sw('useTime', c.useTime, 'Tính giờ')}</div></div>
        <div class="opt"><div class="rh"><div><h4>Nhạc nền</h4><p>Nhạc phát trong lúc chơi.</p></div>${sw('music', c.music, 'Nhạc nền')}</div></div>
        <div class="opt"><div class="rh"><div><h4>Tiếng hiệu ứng</h4><p>Đúng, sai, chiến thắng.</p></div>${sw('sfx', c.sfx, 'Tiếng hiệu ứng')}</div></div>
        <div class="opt"><div class="rh"><div><h4>Âm lượng</h4><p>Dùng chung nhạc và hiệu ứng.</p></div><input class="range" data-vol type="range" min="0" max="100" value="${Math.round(c.vol * 100)}" aria-label="Âm lượng"></div></div>
      </div>
      <div class="sheet-f"><button class="btn ghost" data-x>Đóng</button><button class="btn primary" data-apply>Áp dụng &amp; chơi lại</button></div>`);
    const draft = {};
    $$('[data-seg]', m).forEach(g => g.onclick = e => { const b = e.target.closest('button[data-v]'); if(!b) return; $$('button', g).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); draft[g.dataset.seg] = b.dataset.v; });
    $$('[data-sw]', m).forEach(b => b.onclick = () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); draft[b.dataset.sw] = on; });
    $('[data-vol]', m).oninput = e => { draft.vol = e.target.value / 100; Sound.setVol(draft.vol); };
    $('[data-apply]', m).onclick = () => {
      const t = parseInt($('[data-turns]', m).value, 10); draft.turns = isNaN(t) || t < 0 ? 0 : Math.min(t, 99);
      Store.setCfg(draft); UI.close(m); leave(); play(ROOT, G.set.id);
    };
  }

  /* keyboard A/B/C or 1-3 */
  document.addEventListener('keydown', e => {
    if(!G || G.phase !== 'answering') return;
    const map = { a:0, b:1, c:2, '1':0, '2':1, '3':2 };
    const k = e.key.toLowerCase(); if(!(k in map)) return;
    const t = G.cfg.mode === 'turn' ? G.active : (!G.blue.answered ? 'blue' : (!G.red.answered ? 'red' : null));
    if(!t) return; const stageEl = G.cfg.mode === 'turn' ? $('.stage') : $(`[data-half="${t}"]`); if(!stageEl) return;
    const btn = $$('.opt-btn', stageEl)[map[k]]; if(btn && !btn.disabled){ e.preventDefault(); btn.click(); }
  });
  document.addEventListener('visibilitychange', () => { if(document.hidden) Sound.stop(); else if(G && G.phase === 'answering') Sound.music(true); });

  return { play, leave };
})();
