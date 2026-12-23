/* Chuyền ớt — local, spoken vocabulary practice. No writes to the teacher's sets. */
window.Pepper = (function(){
  'use strict';
  const mascot = `<svg class="pep-mascot" viewBox="0 0 160 150" aria-hidden="true">
    <g stroke="#642536" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M75 41C108 20 148 45 140 83Q132 132 48 137C15 137 7 110 21 112Q76 111 65 81Q55 56 75 41Z" fill="#ff493f"/>
      <path d="M18 116Q74 130 118 95Q133 81 137 62C150 119 58 147 27 128Z" fill="#d82442" stroke="none"/>
      <path d="M99 35Q95 9 115 7Q124 7 121 18Q106 19 111 35Q134 37 137 55L118 49Q114 61 96 62L92 48Q80 52 66 44Q81 29 99 35Z" fill="#65c958" stroke="#196348"/>
      <path d="M77 62Q74 68 76 74" stroke="#ffb5a2" stroke-width="7"/>
      <path d="M88 79v4m33-13v4" stroke="#351f37" stroke-width="7"/>
      <path d="M98 85q9 11 17-4" fill="none" stroke="#351f37"/>
      <path d="M82 93l6-1m36-8 5-2" stroke="#ffaaa1" stroke-width="6"/>
      <path d="M40 43L27 32m18-6-4-12M32 59l-15-2" stroke="#ffa623" stroke-width="7"/>
    </g></svg>`;

  const fruit = [
    ['fruit','trái cây','🍎🍌🍇'], ['apple','quả táo','🍎'],
    ['pineapple','quả dứa','🍍'], ['banana','quả chuối','🍌'],
    ['coconut','quả dừa','🥥'], ['grape','quả nho','🍇'],
    ['kiwi','quả kiwi','🥝'], ['mango','quả xoài','🥭'],
    ['orange','quả cam','🍊'], ['pear','quả lê','🍐'],
    ['watermelon','dưa hấu','🍉'], ['lime','chanh xanh','🍋'],
    ['lemon','chanh vàng','🍋'], ['lemonade','nước chanh pha đường','🍋'],
    ['orange juice','nước cam','🍊'], ['thing','đồ vật','🎒⚽🧸']
  ].map(([en,vi,pic]) => ({en,vi,pic}));
  const labels = [['🐯','Hổ','#ac4609','#ffedd3'],['🐳','Cá voi','#175bb3','#dff2ff'],['🐸','Ếch','#107559','#dff9e8']];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[c]));

  // Each shuffle covers every card once. Avoid a repeat at the boundary.
  function deck(words){
    let pile = [], last;
    return function draw(){
      if(!pile.length){
        pile = words.slice();
        for(let i=pile.length-1;i>0;i--){
          const j = Math.floor(Math.random()*(i+1));
          [pile[i],pile[j]] = [pile[j],pile[i]];
        }
        const end = pile.length-1;
        if(end && last === pile[end]) [pile[0],pile[end]] = [pile[end],pile[0]];
      }
      last = pile.pop();
      return last;
    };
  }

  function match(words, count, size){
    const draw = deck(words);
    const teams = labels.slice(0,count).map(([icon,name,ink,bg],i) => ({
      icon, name:count === 1 ? 'Cả lớp' : name, ink, bg, score:0, burns:0,
      seat:1, size:Math.floor(size/count) + Number(i < size%count)
    }));
    let current = 0, card = draw(), turn = 1, round = 1, finished = false;
    function resolve(burned){
      if(finished) return;
      const t = teams[current];
      if(burned){ t.burns++; round++; } else t.score++;
      t.seat = t.seat % t.size + 1;
      finished = count === 1 ? turn === words.length : teams.filter(x=>x.burns<3).length === 1;
      if(finished) return;
      do { current = (current+1) % count; } while(count>1 && teams[current].burns>=3);
      card = draw();
      turn++;
    }
    return {
      teams, resolve, replace(){ card = draw(); },
      get active(){return teams[current];}, get card(){return card;},
      get finished(){return finished;}, get turn(){return turn;}, get round(){return round;}
    };
  }

  function prompt(word, mode){
    const vi = esc(word.vi);
    if(mode === 'picture' && word.img?.u){
      return `<img class="pep-photo" src="${esc(word.img.u)}" referrerpolicy="no-referrer" alt="Hình gợi ý">`;
    }
    if(mode === 'picture' && word.pic){
      const group = word.en === 'fruit' || word.en === 'thing';
      const glass = word.en === 'lemonade' || word.en === 'orange juice';
      const style = group ? 'group' : word.en === 'lime' ? 'lime' : word.en === 'lemonade' ? 'lemonade' : '';
      return `<span aria-hidden="true" class="pep-art ${style}">${glass ? '<i class="pep-juice"></i>' : ''}${word.pic}</span>` +
        (group ? `<span class="pep-general">${vi}</span>` : '');
    }
    if(mode !== 'blank' && vi) return `<span class="pep-clue">${vi}</span>`;
    const masked = word.en.split(/\s+/).map(w => [...w].map((c,i) =>
      i%3 === 0 && w.length>1 ? c : '_').join('')).join(' ');
    return `<span class="pep-clue pep-mask">${esc(masked)}</span>`;
  }

  let dispose;
  function leave(){
    if(dispose){ dispose(); dispose = null; }
  }

  function open(root){
    leave();
    const sets = [{name:'Trái cây & đồ uống', words:fruit}, ...Store.sets()
      .filter(s=>Array.isArray(s.words))
      .map(s=>({name:s.name,words:s.words.filter(w=>typeof w?.en==='string' && w.en.trim())}))
      .filter(s=>s.words.length>0)];
    const cfg = Store.cfg();
    let mode = 'picture', count = 3, size = 13, speed = 1, list = 0, muted = false;
    let game, phase, revealed, last, timer, deadline, duration, remaining, nextTick;
    const find = sel => root.querySelector(sel);
    const solo = () => count === 1;
    const words = () => sets[list].words;
    const sounds = () => !muted && cfg.sfx;
    const stopVoice = () => window.speechSynthesis?.cancel();
    const music = () => Sound.music(!muted && phase === 'live');
    function header(){
      return `<header class="pep-header">
        <button class="iconbtn" data-act="back" aria-label="Quay lại">${UI.icon('back')}</button>
        <h1>Chuyền ớt</h1>
        <button class="iconbtn" data-act="mute" aria-label="${muted?'Bật âm thanh':'Tắt âm thanh'}">${muted?'🔇':UI.icon('sound')}</button>
        ${document.fullscreenEnabled ? `<button class="iconbtn" data-act="full" aria-label="Toàn màn hình">${UI.icon('expand')}</button>` : ''}
      </header>`;
    }
    function render(body){
      root.innerHTML = `<main class="pep">${header()}${body}</main>`;
    }
    function options(items,value){
      return items.map((item,i)=>`<option value="${i}" ${i===value?'selected':''}>${esc(item)}</option>`).join('');
    }
    function setup(){
      phase = 'setup';
      clearTimeout(timer);
      Sound.stop(); stopVoice(); FX.clear();
      const split = Array.from({length:count},(_,i)=>Math.floor(size/count)+Number(i<size%count));
      render(`<section class="pep-setup">
        <div class="pep-intro">
          <div class="pep-sun">${mascot}</div>
          <h2>Nói nhanh, chuyền lẹ!</h2>
          <p>${solo() ? `Lần lượt từng bạn nói từ tiếng Anh. Cùng ghi điểm qua ${words().length} thẻ, không ai bị loại.` :
            'Đánh số các bạn trong từng đội từ 1. Bạn được gọi nói từ tiếng Anh. Đội bị nổ 3 lần sẽ dừng chơi. Đội còn lại cuối cùng thắng!'}</p>
          <div class="pep-split">${split.map((n,i)=>`<strong>${solo()?'🙌 Cả lớp':labels[i][0]+' '+labels[i][1]} · ${n} bạn</strong>`).join('')}</div>
        </div>
        <div class="pep-config">
          <label>Bộ từ<select data-option="list">${options(sets.map(s=>s.name+' · '+s.words.length+' từ'),list)}</select></label>
          <div class="pep-fields">
            <label>Sĩ số<input type="number" min="3" max="60" value="${size}" data-option="size"></label>
            <label>Cách chơi<select data-option="count">${options(['Cả lớp','2 đội','3 đội'],count-1)}</select></label>
          </div>
          <label>Gợi ý<select data-option="mode">${options(['Nhìn hình đoán từ','Điền chữ còn thiếu','Dịch từ tiếng Việt'],['picture','blank','vi'].indexOf(mode))}</select></label>
          <label>Thời gian ngẫu nhiên mỗi vòng<select data-option="speed">${options(['Chậm · 25–40 giây','Vừa · 15–25 giây','Nhanh · 8–15 giây'],speed)}</select></label>
          <button class="btn primary lg block" data-act="start">${UI.icon('play')} Bắt đầu chơi</button>
          <small>Đúng thì nhấn <kbd>Space</kbd> để cộng điểm và chuyền ớt.<br><kbd>A</kbd> Đáp án · <kbd>P</kbd> Tạm dừng / tiếp tục</small>
        </div>
      </section>
      <details class="pep-list"><summary>Xem trước ${words().length} thẻ</summary>
        <div>${words().map(w=>`<span><b>${esc(w.en)}</b> ${esc(w.vi)}</span>`).join('')}</div>
      </details>`);
    }

    function board(){
      return `<div class="pep-board">${game.teams.map(t=>{
        const active = phase==='live' && t===game.active;
        const out = !solo() && t.burns>=3;
        return `<div style="--team:${t.ink};--tint:${t.bg}" class="${active?'holding':out?'out':''}">
          <strong>${solo()?'🙌':t.icon} ${t.name}</strong>
          <span>${out?'Đã dừng':solo()?`Thẻ ${game.turn}/${words().length}`:'🔥'.repeat(t.burns)+'🤍'.repeat(3-t.burns)}</span>
          <b>${t.score} điểm</b>
        </div>`;
      }).join('')}</div>`;
    }
    function hear(){
      return !muted && window.speechSynthesis ? `<button data-act="hear" aria-label="Nghe phát âm" class="iconbtn">${UI.icon('sound')}</button>` : '';
    }
    function answer(w){
      return `<div class="pep-answer"><strong lang="en">${esc(w.en)}</strong>${hear()}</div><div class="pep-vi">${esc(w.vi)}</div>`;
    }
    function draw(){
      if(phase==='setup'){ setup(); return; }
      const t = game.active, w = game.card;
      const name = solo() ? 'Bạn số '+t.seat : t.icon+' '+t.name+' · Bạn số '+t.seat;
      let body;
      if(phase==='live'){
        body = `<div class="pep-turn" style="color:${t.ink}">${name}<span>Vòng ${game.round}</span></div>
          <div class="pep-stage">
            <div class="pep-heat" aria-hidden="true">${mascot}<b>🔥</b></div>
            <button class="pep-card" data-act="reveal" aria-label="${revealed?'Ẩn đáp án':'Lật thẻ xem đáp án'}">
              ${revealed ? `<strong lang="en">${esc(w.en)}</strong><span class="pep-vi">${esc(w.vi)}</span>` : prompt(w,mode)}
            </button>
          </div>
          <div class="pep-actions">
            <button class="btn" data-act="reveal">${revealed?'Ẩn đáp án':'Đáp án'}</button>
            ${revealed?hear():''}
            ${solo()?'':'<button class="btn" data-act="swap">Đổi thẻ</button>'}
            <button class="btn go lg" data-act="pass">Chuyền ớt <kbd>Space</kbd> →</button>
            <button class="btn" data-act="pause">Ⅱ Tạm dừng</button>
          </div>`;
      } else if(phase==='paused'){
        body = `<section class="pep-result"><h2>Đã tạm dừng</h2><p>${name} đang giữ ớt.</p>
          <button class="btn primary lg" data-act="resume">Tiếp tục</button>
          <button class="btn ghost" data-act="setup">Kết thúc và về cài đặt</button></section>`;
      } else {
        const done = phase==='end', out = !solo() && last.team.burns>=3;
        const winner = game.teams.find(x=>x.burns<3);
        const title = done ? (solo() ? `Cả lớp đạt ${t.score}/${words().length} điểm!` : `🏆 Đội ${winner.name} chiến thắng!`) :
          (solo() ? '💥 Ớt nổ rồi!' : `💥 Đội ${last.team.name} ${out?'dừng chơi':'bị nổ ớt'}!`);
        body = `<section class="pep-result"><h2>${title}</h2>
          <span>${last.burned?'Ớt nổ ở thẻ':'Thẻ cuối cùng'}</span>${answer(last.word)}
          ${done ? `<button class="btn primary lg" data-act="start">${UI.icon('replay')} Chơi lại</button>
            <button class="btn ghost" data-act="setup">Đổi cài đặt</button>` :
            `<p>Tiếp theo · ${name}</p><button class="btn primary lg" data-act="next">Vòng tiếp theo →</button>`}
        </section>`;
      }
      render(board()+body);
      const photo = find('.pep-photo');
      if(photo) photo.onerror = () => { photo.parentElement.innerHTML = prompt(w,'vi'); };
      if(phase==='live') heat();
    }

    // One deadline for the whole round. Passing, turning a card or changing
    // the clue never gives the holder a fresh fuse.
    function heat(){
      const node = find('.pep-heat');
      const left = (deadline-performance.now())/duration;
      node.classList.toggle('hot',left<.45);
      node.classList.toggle('urgent',left<.2);
    }
    function tick(){
      if(phase!=='live') return;
      const now = performance.now(), left = deadline-now;
      if(left<=0){ resolve(true); return; }
      heat();
      if(left/duration<.25 && now>=nextTick){
        if(sounds()) Sound.tick();
        nextTick = now + (left/duration<.12 ? 360 : 670);
      }
      timer = setTimeout(tick, Math.min(120,left));
    }
    function run(resume){
      if(!resume){
        const [min,max] = [[25,40],[15,25],[8,15]][speed];
        duration = remaining = (min + Math.random()*(max-min))*1000;
        revealed = false;
      }
      if(!resume) window.scrollTo(0,0);
      phase = 'live';
      deadline = performance.now()+remaining;
      nextTick = 0;
      stopVoice(); music(); draw(); tick();
    }
    function pause(){
      if(phase!=='live') return;
      remaining = deadline-performance.now();
      if(remaining<=0){ resolve(true); return; }
      phase = 'paused';
      clearTimeout(timer); Sound.stop(); stopVoice(); draw();
    }
    function resolve(burned){
      last = {team:game.active,word:game.card,burned};
      game.resolve(burned);
      stopVoice();
      if(game.finished || burned){
        clearTimeout(timer);
        Sound.stop();
        phase = game.finished ? 'end' : 'between';
        if(game.finished){ FX.show(); if(sounds()) Sound.fanfare(); }
        else if(sounds()) Sound.no();
      } else {
        revealed = false;
        if(sounds()) Sound.ok();
      }
      draw();
    }
    function act(action){
      if(phase==='live' && performance.now()>=deadline){ resolve(true); return; }
      if(action==='back'){
        if(phase==='setup') location.hash = '#home';
        else if(phase==='live') pause();
        else if(phase==='between') { if(window.confirm('Kết thúc ván chơi và về cài đặt?')) setup(); }
        else setup();
        return;
      }
      if(action==='full'){
        const task = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
        task.catch(()=>UI.toast('Không thể mở toàn màn hình trên thiết bị này.'));
        return;
      }
      if(action==='mute'){
        muted = !muted;
        if(muted) stopVoice();
        music(); draw(); return;
      }
      if(action==='hear' && !muted){
        UI.speak(phase==='live' ? game.card.en : last.word.en);
        return;
      }
      if(action==='start' && (phase==='setup'||phase==='end')){
        FX.clear(); Sound.unlock();
        game = match(words(),count,size);
        run(false);
      } else if(action==='next' && phase==='between') run(false);
      else if(action==='resume' && phase==='paused') run(true);
      else if(action==='setup' && phase!=='live') setup();
      else if(phase==='live'){
        if(action==='pause') pause();
        if(action==='pass') resolve(false);
        if(action==='reveal'){ revealed = !revealed; draw(); }
        if(action==='swap' && !solo()){ stopVoice(); game.replace(); revealed = false; draw(); }
      }
    }

    const events = new AbortController();
    const opts = {signal:events.signal};
    root.addEventListener('change',e=>{
      const key = e.target.dataset.option, value = Number(e.target.value);
      if(!key) return;
      if(key==='list') list = value;
      if(key==='size'){
        size = Math.min(60,Math.max(3,Math.round(value)||13));
        e.target.value = size;
        // A blur may be followed by a click on Start. Preserve that button.
        root.querySelectorAll('.pep-split strong').forEach((tag,i)=>{
          const n = Math.floor(size/count)+Number(i<size%count);
          tag.textContent = (solo()?'🙌 Cả lớp':labels[i][0]+' '+labels[i][1])+' · '+n+' bạn';
        });
        return;
      }
      if(key==='count') count = value+1;
      if(key==='speed') speed = value;
      if(key==='mode') mode = ['picture','blank','vi'][value];
      setup();
      find('[data-option="'+key+'"]').focus({preventScroll:true});
    },opts);
    root.addEventListener('click',e=>{
      const button = e.target.closest('[data-act]');
      if(button) act(button.dataset.act);
    },opts);
    document.addEventListener('keydown',e=>{
      if(e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea')) return;
      const key = e.key.toLowerCase();
      if(![' ','p','a'].includes(key)) return;
      if(key===' ' && phase!=='live' && e.target.closest('button')) return;
      e.preventDefault();
      if(e.repeat) return;
      if(key===' ') act(({setup:'start',live:'pass',between:'next',paused:'resume'})[phase]);
      if(key==='p') act(phase==='paused'?'resume':'pause');
      if(key==='a') act('reveal');
    },opts);
    document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause(); },opts);
    dispose = () => {
      events.abort(); clearTimeout(timer); Sound.stop(); stopVoice(); FX.clear();
    };
    setup();
  }
  return {open,leave,mascot};
})();
