/* Chuyền ớt — local, spoken vocabulary practice. No writes to the teacher's sets. */
window.Pepper = (function(){
  'use strict';
  const mascot = `<svg class="pep-mascot" viewBox="0 0 160 150" aria-hidden="true">
    <g stroke="#642536" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M75 41C108 20 148 45 140 83Q132 132 48 137C15 137 7 110 21 112Q76 111 65 81Q55 56 75 41Z" fill="#ff493f"/>
      <path d="M18 116Q74 130 118 95Q133 81 137 62C150 119 58 147 27 128Z" fill="#d82442" stroke="none"/>
      <path d="M99 35Q95 9 115 7Q124 7 121 18Q106 19 111 35Q134 37 137 55L118 49Q114 61 96 62L92 48Q80 52 66 44Q81 29 99 35Z" fill="#65c958" stroke="#196348"/>
      <path d="M77 62Q74 68 76 74" stroke="#ffb5a2" stroke-width="7"/>
      <g class="pep-calm"><path d="M88 79v4m33-13v4" stroke="#351f37" stroke-width="7"/>
      <path d="M98 85q9 11 17-4" fill="none" stroke="#351f37"/></g>
      <g class="pep-panic" stroke="#351f37"><circle cx="87" cy="78" r="10" fill="#fff"/><circle cx="120" cy="69" r="10" fill="#fff"/>
      <path d="M88 78v1m31-10v1" stroke-width="8"/><ellipse cx="107" cy="96" rx="8" ry="10" transform="rotate(-14 107 96)" fill="#7a1230"/>
      <path d="M72 62l9-3m31-12 9-2" fill="none"/></g>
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
  const foxy = `<svg class="pep-face" viewBox="0 0 120 112" aria-hidden="true"><g stroke="#4a1f0c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M18 52 12 8q0-6 6-3l28 20M102 52l6-44q0-6-6-3L74 25" fill="#f2701d"/><path d="M22 34 20 16l14 11M98 34l2-18-14 11" fill="#ffd9b8" stroke="none"/>
    <path d="M60 20c30 0 46 18 46 40 0 26-26 46-46 46S14 86 14 60c0-22 16-40 46-40Z" fill="#ff8a35"/>
    <path d="M16 64c14-6 32-2 44 16 12-18 30-22 44-16-2 24-26 42-44 42S18 88 16 64Z" fill="#fff4e6" stroke="none"/>
    <path d="M52 78q8-5 16 0-2 9-8 9t-8-9Z" fill="#4a1f0c"/><path d="M50 93q5 5 10 0 5 5 10 0" fill="none"/><path d="M40 57v5M80 57v5" stroke-width="9"/></g></svg>`;
  const panda = `<svg class="pep-face" viewBox="0 0 120 112" aria-hidden="true"><g stroke="#1c2440" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <circle cx="25" cy="25" r="17" fill="#2b3556"/><circle cx="95" cy="25" r="17" fill="#2b3556"/>
    <path d="M60 14c30 0 48 20 48 46s-20 46-48 46-48-20-48-46 18-46 48-46Z" fill="#fff"/>
    <ellipse cx="38" cy="58" rx="13" ry="16" transform="rotate(24 38 58)" fill="#2b3556" stroke="none"/><ellipse cx="82" cy="58" rx="13" ry="16" transform="rotate(-24 82 58)" fill="#2b3556" stroke="none"/>
    <path d="M40 56v4M80 56v4" stroke="#fff" stroke-width="8"/><path d="M53 76q7-4 14 0-2 8-7 8t-7-8Z" fill="#1c2440"/><path d="M51 90q4.5 5 9 0 4.5 5 9 0" fill="none"/>
    <path d="M24 78h7M89 78h7" stroke="#ff9db0" stroke-width="8"/></g></svg>`;
  const duo = [[foxy,'#a8400a','#ff8f3f'],[panda,'#0d56a6','#38a9f2']];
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

  // Random pairs where everybody plays `times` times. Everyone gets a first go
  // before anyone gets a second. An odd total gives one pupil an extra go.
  // Keep the best of many shuffles: never yourself, and as far as the class size
  // allows no repeated pair and nobody up twice in a row.
  // `listed`: the first round follows the class list (1–2, 3–4, …) instead.
  function pairUp(size, times, listed){
    const mix = a => { for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
    const cost = line => {
      const met = new Set();
      let bad = 0, prev = [];
      for(let i=0;i+1<line.length;i+=2){
        const [a,b] = [line[i],line[i+1]], key = Math.min(a,b)+'-'+Math.max(a,b);
        if(a===b) bad += 1000;
        if(met.has(key)) bad += 10;
        if(prev.includes(a) || prev.includes(b)) bad++;
        met.add(key); prev = [a,b];
      }
      return bad;
    };
    // the best of many ways to add the next round to what is already drawn
    const extend = (line, next) => {
      let best, least = Infinity;
      for(let n=0; n<300 && least; n++){
        const now = line.concat(next()), bad = cost(now);
        if(bad<least){ least = bad; best = now; }
      }
      return best;
    };
    const all = () => Array.from({length:size},(_,i)=>i+1);
    let best, least = Infinity;
    for(let n=0; n<8 && least; n++){
      let line = listed ? all() : mix(all());
      for(let k=1;k<times;k++) line = extend(line, () => mix(all()));
      if(line.length%2) line = extend(line, () => [1+Math.floor(Math.random()*size)]);
      const bad = cost(line);
      if(bad<least){ least = bad; best = line; }
    }
    return Array.from({length:best.length/2},(_,i)=>[best[i*2],best[i*2+1]]);
  }

  // Two pupils at a time. Whoever holds the pepper when it blows loses.
  function duel(words, list){
    const draw = deck(words), pairs = list.length, results = [];
    const seat = p => list[p].map((n,i) => ({
      icon:duo[i][0], ink:duo[i][1], bg:duo[i][2], name:'Bạn số '+n, seat:n, score:0, burns:0
    }));
    let teams = seat(0), current = 0, card = draw(), done = 0;
    return {
      pairs, seat, results, replace(){ card = draw(); },
      resolve(burned){
        if(done === pairs) return;
        if(!burned){ teams[current].score++; current = 1-current; card = draw(); return; }
        results.push({win:teams[1-current], lose:teams[current]});
        if(++done === pairs) return;
        teams = seat(done); current = 0; card = draw();
      },
      get teams(){return teams;}, get active(){return teams[current];}, get card(){return card;},
      get finished(){return done === pairs;}, get turn(){return 0;}, get round(){return done+1;}
    };
  }

  function prompt(word, mode){
    const vi = esc(String(word.vi ?? '').trim());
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
    const masked = word.en.trim().split(/\s+/).map(w => [...w].map((c,i) =>
      (i%3 === 0 && w.length>1) || !/[\p{L}\p{N}]/u.test(c) ? c : '_').join('')).join(' ');
    return `<span class="pep-clue pep-mask">${esc(masked)}</span>`;
  }

  // Shaking, flying and the blast follow the computer's "reduce motion" setting
  // until somebody chooses here. The choice is about this screen, so it stays on it.
  const MOTION = 'wd.pep.motion';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let motion = null;
  try{ motion = localStorage.getItem(MOTION); }catch(e){}
  const moving = () => motion ? motion==='on' : !reduced();

  // Who is away is remembered until the page is reloaded; which class was used
  // last is remembered on this screen. The lists themselves are only read.
  const LAST = 'wd.pep.class', away = new Set();
  const useClass = id => { try{ localStorage.setItem(LAST,id); }catch(e){} };

  let dispose;
  function leave(){
    if(dispose){ dispose(); dispose = null; }
  }

  function open(root, setId){
    leave();
    const sets = [{name:'Trái cây & đồ uống', words:fruit}, ...Store.sets()
      .filter(s=>Array.isArray(s.words))
      .map(s=>({id:s.id,name:s.name,words:s.words.filter(w=>typeof w?.en==='string' && w.en.trim())}))
      .filter(s=>s.words.length>0)];
    const cfg = Store.cfg();
    Sound.prepare();
    // count: 0 = duels, 1 = whole class, 2–3 = teams
    let mode = 'picture', count = 0, size = 13, times = 3, speed = 2, speedSet = false, list = Math.max(0, sets.findIndex(s => setId && s.id===setId)), muted = false;
    let game, phase, revealed, last, timer, deadline, duration, remaining, nextTick, settled = 0, quitBox;
    // Pupils' names by number. Only in memory: gone as soon as she leaves the game.
    const typed = {};                    // for classes without a list
    let names = typed, squads = null;
    const classes = Store.classes();
    let lastClass = ''; try{ lastClass = localStorage.getItem(LAST) || ''; }catch(e){}
    let klass = classes.find(c => c.id===lastClass) || (lastClass==='none' ? null : classes[0]) || null;
    const here = () => klass.pupils.filter(p => !away.has(p.id));
    const total = () => klass ? here().length : size;
    const least = () => pairs() ? 2 : solo() ? 1 : count;
    let shown = 0, editing = false;      // which finished duel is on screen, and whether its names are being typed
    const called = t => esc(names[t.seat] || t.name);
    const find = sel => root.querySelector(sel);
    const solo = () => count === 1;
    const pairs = () => count === 0;
    const words = () => sets[list].words;
    const sounds = () => !muted && cfg.sfx;
    const stopVoice = () => window.speechSynthesis?.cancel();
    const music = () => Sound.music(!muted && phase === 'live', 'chase');
    function header(){
      return `<header class="pep-header">
        <button class="iconbtn" data-act="back" aria-label="Quay lại">${UI.icon('back')}</button>
        <h1>Chuyền ớt</h1>
        ${pairs() && (phase==='live'||phase==='paused') ? `<strong class="pep-count">Cặp ${game.round}/${game.pairs}</strong>` : ''}
        <button class="iconbtn" data-act="mute" aria-label="${muted?'Bật âm thanh':'Tắt âm thanh'}">${muted?'🔇':UI.icon('sound')}</button>
        ${document.fullscreenEnabled ? `<button class="iconbtn" data-act="full" aria-label="Toàn màn hình">${UI.icon('expand')}</button>` : ''}
      </header>`;
    }
    function render(body){
      root.innerHTML = `<main class="pep ${moving()?'pep-motion':''} ${pairs()&&phase!=='setup'&&phase!=='draw'?'pep-wide':''}">${header()}${body}</main>`;
    }
    function options(items,value){
      return items.map((item,i)=>`<option value="${i}" ${i===value?'selected':''}>${esc(item)}</option>`).join('');
    }
    function rules(){
      const look = 'Ai giữ ớt thì nhìn thẻ và <b>nói to từ tiếng Anh</b>.';
      if(pairs()) return [['Bốc thăm <b>ghép cặp</b>. Hai bạn lên bảng, đứng hai bên.'],[look],
        ['Nói đúng thì <b>chuyền ớt</b> sang bạn kia.'],['Ớt nổ bất ngờ. Ai <b>đang giữ ớt là thua</b>, rồi đến cặp tiếp theo.']];
      if(solo()) return [[klass ? 'Trò chơi gọi tên lần lượt từng bạn.' : 'Các bạn lần lượt theo số, từ bạn số 1.'],[look],
        ['Nói đúng thì <b>cả lớp được 1 điểm</b>, chuyền cho bạn sau.'],[`Ớt nổ thì thẻ đó không có điểm. Chơi hết ${words().length} thẻ, không ai bị loại.`]];
      return [[klass ? 'Bốc thăm <b>chia đội</b>. Trò chơi gọi tên từng bạn.' : 'Đánh số các bạn trong <b>từng đội</b> từ 1.'],[look],
        ['Nói đúng: được 1 điểm, <b>chuyền ớt</b> sang đội kế tiếp.'],['Ớt nổ: đội đang giữ mất 1 ❤️. Hết 3 ❤️ thì dừng. <b>Đội còn lại cuối cùng thắng.</b>']];
    }
    function who(){
      const tag = text => `<strong>${text}</strong>`;
      if(pairs()) return tag(`${total()} bạn, mỗi bạn ${times} lần: ${Math.ceil(total()*times/2)} cặp`) +
        (total()*times%2 ? tag('Lẻ 1 lượt: một bạn được chơi thêm') : '');
      return Array.from({length:count},(_,i)=>tag((solo()?'🙌 Cả lớp':labels[i][0]+' '+labels[i][1])+' · '+(Math.floor(total()/count)+Number(i<total()%count))+' bạn')).join('');
    }
    // Whose turn it is within a team or the whole class
    function person(t){
      if(solo()) return called({seat:t.seat,name:'Bạn số '+t.seat});
      return squads ? esc(names[squads[game.teams.indexOf(t)][t.seat-1]]) : 'Bạn số '+t.seat;
    }
    function showRules(){
      quitBox = UI.modal(`<div class="sheet-h"><h2>Luật chơi</h2><button class="sheet-x" data-x aria-label="Đóng">×</button></div>
        <div class="sheet-b"><div class="pep-scene" aria-hidden="true">${pairs() ? foxy+mascot+panda : solo() ? '<b>🙌</b>'+mascot+'<b>🙌</b>' : `<b>${labels[0][0]}</b>${mascot}${labels.slice(1,count).map(x=>`<b>${x[0]}</b>`).join('')}`}</div>
          <ol class="pep-steps">${rules().map(([text],i)=>`<li><i aria-hidden="true">${i+1}</i><span>${text}</span></li>`).join('')}</ol>
          <p class="pep-keys">Phím tắt: <kbd>Space</kbd> đúng, chuyền ớt · <kbd>A</kbd> đáp án · <kbd>P</kbd> tạm dừng</p></div>
        <div class="sheet-f"><button class="btn primary" data-x>Đã hiểu</button></div>`);
      quitBox.querySelector('.sheet-f [data-x]').focus();
    }
    const attendance = () => {
      const n = here().length, off = klass.pupils.length-n;
      return !klass.pupils.length ? 'Lớp này chưa có em nào. Bấm “Sửa danh sách” để thêm tên.' :
        off ? `<b>${n} em có mặt</b>, ${off} em vắng` : `<b>${n} em có mặt.</b> Em nào vắng thì chạm vào tên.`;
    };
    // Refresh the numbers in place, so the names do not jump under the finger.
    function recount(){
      find('.pep-split').innerHTML = who();
      find('.pep-go').disabled = total()<least();
      if(!klass) return;
      find('.pep-att').innerHTML = attendance();
      find('[data-act="allhere"]').hidden = here().length===klass.pupils.length;
      root.querySelectorAll('[data-act="away"]').forEach(b => b.setAttribute('aria-pressed', !away.has(b.dataset.id)));
    }
    function roster(){
      const tab = (id,label,on) => `<button data-act="class" data-id="${esc(id)}" aria-pressed="${on}">${esc(label)}</button>`;
      return `<div class="pep-who"><h2>Hôm nay ai chơi?</h2>
        <div class="pep-tabs" role="group" aria-label="Chọn lớp">${classes.map(c=>tab(c.id,c.name,c===klass)).join('')}${classes.length ? tab('none','Không dùng tên',!klass) : ''}
          <a href="#class/new/pepper">＋ Thêm lớp</a></div>
        ${klass ? `<p class="pep-att" role="status">${attendance()}</p>
          <div class="pep-chips">${klass.pupils.map(p=>`<button data-act="away" data-id="${esc(p.id)}" aria-pressed="${!away.has(p.id)}">${esc(p.name)}</button>`).join('')}</div>
          <div class="pep-tools"><a class="btn ghost sm" href="#class/${esc(klass.id)}/pepper">${UI.icon('edit',15)} Sửa danh sách</a>
            <button class="btn ghost sm" data-act="allhere" ${here().length===klass.pupils.length?'hidden':''}>Cả lớp có mặt</button></div>` :
          `<label class="pep-size">Số học sinh<input type="number" min="3" max="60" value="${size}" data-option="size"></label>
          <p class="pep-att">${classes.length ? 'Các em được gọi theo số thứ tự.' : 'Các em được gọi theo số. Muốn gọi bằng tên thì bấm <b>Thêm lớp</b>, chỉ phải nhập một lần.'}</p>`}
        <div class="pep-split">${who()}</div></div>`;
    }
    // The draw: everybody sees who meets whom before the first pair comes up.
    function drawPairs(){
      if(squads) return `<section class="pep-result pep-draw"><h2>Chia đội</h2>
        <div class="pep-squads">${game.teams.map((t,i)=>`<div style="--team:${t.ink};--tint:${t.bg}"><h3>${t.icon} ${t.name}</h3><ol>${squads[i].map(n=>`<li>${esc(names[n])}</li>`).join('')}</ol></div>`).join('')}</div>
        <div class="pep-actions"><button class="btn" data-act="shuffle">${UI.icon('replay')} Chia lại</button>
          <button class="btn go lg" data-act="begin">Bắt đầu <kbd>Space</kbd></button></div></section>`;
      return `<section class="pep-result pep-draw"><h2>${listed?'Cặp đấu theo danh sách':'Bốc thăm cặp đấu'}</h2>
        ${listed ? `<p>Lượt đầu ghép hai em liền nhau trong danh sách${times>1?', các lượt sau ghép ngẫu nhiên':''}.</p>` : ''}
        <ol class="pep-pairs">${Array.from({length:game.pairs},(_,i)=>{ const [a,b] = game.seat(i);
          return `<li style="--i:${Math.min(i,20)}"><b>${i+1}</b><span>${called(a)}</span><i>gặp</i><span>${called(b)}</span></li>`; }).join('')}</ol>
        <div class="pep-actions"><button class="btn" data-act="shuffle">${UI.icon('replay')} Ghép ngẫu nhiên</button>
          <button class="btn" data-act="listed" aria-pressed="${listed}">${listed?'✓ ':''}Theo thứ tự danh sách</button>
          <button class="btn go lg" data-act="begin">Mời cặp 1 lên bảng <kbd>Space</kbd></button></div></section>`;
    }
    let listed = false;                  // first round as the class list has it
    function shuffle(){
      const n = total();
      names = klass ? Object.fromEntries(here().map((p,i) => [i+1,p.name])) : typed;
      squads = null;
      if(pairs()) game = duel(words(), pairUp(n,times,listed));
      else {
        game = match(words(),count,n);
        if(klass && !solo()){
          const mix = here().map((_,i) => [Math.random(),i+1]).sort((a,b) => a[0]-b[0]);
          squads = game.teams.map((_,t) => mix.filter((_,i) => i%count===t).map(x => x[1]));
        }
      }
      if(!pairs() && !squads){ run(false); return; }      // nothing to draw
      phase = 'draw'; draw(); window.scrollTo(0,0);
    }
    function setup(){
      phase = 'setup'; settled = 0;
      clearTimeout(timer);
      Sound.stop(); stopVoice(); FX.clear();
      const kinds = [[0,'🤜🤛','Đấu cặp','2 bạn lên bảng'],[3,'🐯','3 đội','Hổ, Cá voi, Ếch'],[2,'🐳','2 đội','Hổ, Cá voi'],[1,'🙌','Cả lớp','Cùng ghi điểm']];
      const gist = pairs() ? 'Hai em đấu nhau. Ai đang giữ ớt lúc nổ là thua.' : solo() ? 'Cả lớp cùng ghi điểm, không ai bị loại.' : 'Mỗi đội có 3 ❤️, ớt nổ thì mất 1. Đội còn lại cuối cùng thắng.';
      render(`<section class="pep-setup">
        ${roster()}
        <div class="pep-config"><h2>Chơi thế nào?</h2>
          <div class="pep-kinds" role="group" aria-label="Cách chơi">${kinds.map(([n,icon,title,sub])=>
            `<button data-act="kind" data-count="${n}" aria-pressed="${n===count}"><i aria-hidden="true">${icon}</i><b>${title}</b><span>${sub}</span></button>`).join('')}</div>
          <p class="pep-gist">${gist} <button class="linkbtn" data-act="rules">Xem luật chơi</button></p>
          <div class="pep-fields">
            <label>Bộ từ<select data-option="list">${options(sets.map(s=>s.name+' · '+s.words.length+' từ'),list)}</select></label>
            ${pairs() ? `<label>Mỗi bạn chơi<select data-option="times">${options(['1 lần','2 lần','3 lần','4 lần'],times-1)}</select></label>` : ''}
          </div>
          <div class="pep-fields">
            <label>Trên thẻ hiện gì?<select data-option="mode">${options(['Hình ảnh','Từ thiếu chữ cái','Nghĩa tiếng Việt'],['picture','blank','vi'].indexOf(mode))}</select></label>
            <label>Bao lâu thì ớt nổ?<select data-option="speed">${options(['Chậm · 25–40 giây','Vừa · 15–25 giây','Nhanh · 10–15 giây'],speed)}</select></label>
          </div>
          <button class="btn go lg block pep-go" data-act="start" ${total()<least()?'disabled':''}>${UI.icon('play')} Bắt đầu chơi</button>
        </div>
        <div class="pep-motionbar ${!motion&&reduced()?'ask':''}"><span>${moving() ? 'Hoạt ảnh rung lắc, nổ: đang bật' : !motion ? 'Máy này đang tắt hoạt ảnh nên quả ớt sẽ không rung lắc.' : 'Hoạt ảnh rung lắc, nổ: đang tắt'}</span>
          <button class="btn sm ${moving()?'':'primary'}" data-act="motion">${moving()?'Tắt hoạt ảnh':'Bật hoạt ảnh'}</button></div>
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
          <span>${out?'Đã dừng':solo()?`Thẻ ${game.turn}/${words().length}`:'❤️'.repeat(3-t.burns)+'💥'.repeat(t.burns)}</span>
          <b>${t.score} điểm</b>
        </div>`;
      }).join('')}</div>`;
    }
    const pepper = `<div class="pep-heat" aria-hidden="true"><div class="pep-swell"><div class="pep-shake">${mascot}</div></div><i></i><i></i><i></i><b>🔥</b></div>`;
    // Duel: the pepper sits with the pupil who is holding it.
    function player(i){
      const t = game.teams[i], on = t===game.active;
      return `<div class="pep-player ${on?'holding':''}" style="--team:${t.ink};--tint:${t.bg}">
        <strong>${called(t)}</strong>
        <div class="pep-hold">${t.icon}${on ? pepper : ''}</div>
        <b>${on ? 'Đang giữ ớt!' : 'Chờ ớt'}</b><span>${t.score} từ đúng</span></div>`;
    }
    // Score sheet beside the game: every duel, who won and who lost.
    const brief = t => esc(names[t.seat] || 'Bạn '+t.seat);
    function sheet(){
      const now = phase==='live' || phase==='paused', editable = !now;

      return `<aside class="pep-sheet"><h2>Bảng kết quả</h2>
        <div class="pep-scroll"><table><thead><tr><th>Cặp</th><th>Thắng</th><th>Thua</th></tr></thead><tbody>${
        Array.from({length:game.pairs},(_,i)=>{
          const r = game.results[i];
          if(!r){ const [a,b] = game.seat(i); return `<tr class="${i===game.results.length?'now':'wait'}"><td>${i+1}</td><td colspan="2">${brief(a)} gặp ${brief(b)}</td></tr>`; }
          return `<tr class="${editable && i===shown?'open':''}"><td>${editable ? `<button data-act="edit" data-pair="${i}" aria-label="Sửa tên cặp ${i+1}">${i+1}${UI.icon('edit',14)}</button>` : i+1}</td>
            <td class="win">🏆 ${brief(r.win)}</td><td>${brief(r.lose)}</td></tr>`;
        }).join('')}</tbody></table></div>
        <small>${editable ? 'Bấm số cặp để sửa tên. ' : ''}Bảng này mất khi thoát trò chơi.</small></aside>`;
    }
    function duelTitle(){
      const r = game.results[shown];
      if(shown !== game.results.length-1) return `Sửa tên cặp ${shown+1}`;
      return `${called(r.win)} thắng!`;
    }
    function nextLine(done){
      if(!done) return `Mời lên bảng: <b>${game.teams.map(called).join(' và ')}</b>`;
      const wins = {};
      game.results.forEach(r => { wins[r.win.seat] = (wins[r.win.seat]||0)+1; });
      const most = Math.max(...Object.values(wins));
      return `Đấu xong! Thắng nhiều nhất (${most} lần): <b>${Object.keys(wins).filter(n=>wins[n]===most).map(n=>called({seat:n,name:'Bạn số '+n})).join(', ')}</b>`;
    }
    function duelResult(done){
      const r = game.results[shown], latest = shown === game.results.length-1;
      const side = (t,won) => `<label class="${won?'won':'lost'}" style="--tint:${t.bg};--team:${t.ink}">
        <span class="pep-hold">${t.icon}${won?'<b>🏆</b>':'<b>💥</b>'}</span><strong>${won?'Thắng':'Thua'}</strong>
        ${!editing ? `<em>${called(t)}</em>` : `<input data-seat="${t.seat}" value="${esc(names[t.seat]||'')}" placeholder="Tên ${esc(t.name.toLowerCase())}" aria-label="Tên bạn ${won?'thắng':'thua'}, số ${t.seat}" maxlength="20" autocomplete="off" spellcheck="false" enterkeyhint="next">`}</label>`;
      return `<section class="pep-result pep-verdict"><h2>${duelTitle()}</h2>
        <div class="pep-names">${side(r.win,true)}${side(r.lose,false)}</div>
        ${latest ? `<div class="pep-was"><span>Từ lúc ớt nổ</span>${answer(last.word)}</div>` : ''}
        <p class="pep-next">${nextLine(done)}</p>
        ${done ? `<div class="pep-actions"><button class="btn primary lg" data-act="start">${UI.icon('replay')} Chơi lại</button>
          <button class="btn ghost" data-act="setup">Đổi cài đặt</button></div>` :
          `<button class="btn primary lg" data-act="next">Cặp tiếp theo <kbd>${editing?'Enter':'Space'}</kbd></button>`}
      </section>`;
    }
    function focusName(){
      // Not on phones: the on-screen keyboard would cover the result.
      if(editing && matchMedia('(hover:hover) and (pointer:fine)').matches) find('.pep-names input')?.focus({preventScroll:true});
    }
    function hear(){
      return !muted && window.speechSynthesis ? `<button data-act="hear" aria-label="Nghe phát âm" class="iconbtn">${UI.icon('sound')}</button>` : '';
    }
    function answer(w){
      return `<div class="pep-answer"><strong lang="en">${esc(w.en)}</strong>${hear()}</div><div class="pep-vi">${esc(w.vi)}</div>`;
    }
    function draw(){
      if(phase==='setup'){ setup(); return; }
      if(phase==='draw'){ render(drawPairs()); return; }
      const t = game.active, w = game.card;
      const name = solo() ? person(t) : pairs() ? called(t) : t.icon+' '+t.name+' · '+person(t);
      let body;
      if(phase==='live'){
        body = `${pairs() ? '' : `<div class="pep-turn" style="color:${t.ink}">${name}<span>Vòng ${game.round}</span></div>`}
          <div class="pep-stage ${pairs()?'pep-duel '+(t===game.teams[1]?'right':'left'):''}">
            ${pairs() ? player(0) : pepper}
            <button class="pep-card" data-act="reveal" aria-label="${revealed?'Ẩn đáp án':'Lật thẻ xem đáp án'}">
              ${revealed ? `<strong lang="en">${esc(w.en)}</strong><span class="pep-vi">${esc(w.vi)}</span>` : prompt(w,mode)}
            </button>
            ${pairs() ? player(1) : ''}
          </div>
          <p class="pep-hint">Nói đúng: bấm <b>nút vàng</b> để chuyền. Nói sai: nói lại, ớt vẫn đang cháy!</p>
          <div class="pep-actions">
            <button class="btn" data-act="reveal">${revealed?'Ẩn đáp án':'Xem đáp án'}</button>
            ${revealed?hear():''}
            ${solo()?'':'<button class="btn" data-act="swap">Đổi thẻ</button>'}
            <button class="btn go lg" data-act="pass">✓ Đúng, chuyền ớt <kbd>Space</kbd></button>
            <button class="btn" data-act="pause">Ⅱ Tạm dừng</button>
          </div>`;
      } else if(phase==='paused'){
        body = `<section class="pep-result"><h2>Đã tạm dừng</h2><p>${name} đang giữ ớt. Bấm Tiếp tục khi cả lớp sẵn sàng.</p>
          <button class="btn primary lg" data-act="resume">Tiếp tục</button>
          <button class="btn ghost" data-act="setup">Kết thúc và về cài đặt</button></section>`;
      } else if(pairs()){
        body = duelResult(phase==='end');
      } else {
        const done = phase==='end', out = !solo() && last.team.burns>=3;
        const winner = game.teams.find(x=>x.burns<3);
        const title = done ? (solo() ? `Cả lớp đạt ${t.score}/${words().length} điểm!` : `🏆 Đội ${winner.name} chiến thắng!`) :
          (solo() ? '💥 Ớt nổ rồi!' : `💥 Đội ${last.team.name} ${out?'dừng chơi':'bị nổ ớt'}!`);
        body = `<section class="pep-result"><h2>${title}</h2>
          <span>${last.burned?'💥 Ớt nổ ở thẻ':'Thẻ cuối cùng'}</span>${answer(last.word)}
          ${done ? `<button class="btn primary lg" data-act="start">${UI.icon('replay')} Chơi lại</button>
            <button class="btn ghost" data-act="setup">Đổi cài đặt</button>` :
            `<p class="pep-next">Tiếp theo: <b>${name}</b></p>
              <button class="btn primary lg" data-act="next">Vòng tiếp theo</button>`}
        </section>`;
      }
      render(pairs() ? `<div class="pep-duo ${phase}"><div class="pep-main">${body}</div>${sheet()}</div>` : board()+body);
      const row = find('.pep-sheet .now, .pep-sheet .open'), box = find('.pep-scroll');
      if(row) box.scrollTop = row.offsetTop - box.clientHeight/2;
      const photo = find('.pep-photo');
      if(photo) photo.onerror = () => { photo.parentElement.innerHTML = prompt(w,'vi'); };
      if(phase==='live') heat();
    }

    // One deadline for the whole round. Passing, turning a card or changing
    // the clue never gives the holder a fresh fuse.
    function heat(){
      const node = find('.pep-heat');
      const left = (deadline-performance.now())/duration;
      node.style.setProperty('--heat', Math.min(1,Math.max(0,1-left)**1.6).toFixed(3));
      node.classList.toggle('critical',left<.1);
      find('.pep-stage').classList.toggle('danger',left<.2);
      node.classList.toggle('hot',left<.45);
      node.classList.toggle('urgent',left<.2);
      Sound.heat(left<.2 ? 2 : left<.45 ? 1 : 0);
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
        const [min,max] = [[25,40],[15,25],[10,15]][speed];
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
    // The blast stays on top of the result screen for a moment, then clears itself.
    function bang(x,y){
      if(!moving()) return;
      const node = document.createElement('div');
      node.className = 'pep-bang'; node.setAttribute('aria-hidden','true');
      node.style.cssText = `left:${x}px;top:${y}px`;
      node.innerHTML = '<i></i><b>💥</b>';
      node.onanimationend = e => { if(e.target===node.lastChild) node.remove(); };
      find('.pep').append(node);
      FX.burst(x,y,'#ff493f'); FX.burst(x,y,'#ff9f2e');
    }
    // The pepper hops from one pupil to the other.
    function fly(from){
      if(!moving()) return;
      const node = find('.pep-heat'), to = node.getBoundingClientRect(), x = from.left-to.left, y = from.top-to.top;
      node.animate([{transform:`translate(${x}px,${y}px)`},{transform:`translate(${x/2}px,${y/2-90}px) rotate(${x<0?200:-200}deg) scale(1.25)`,offset:.5},{transform:'none'}],{duration:380,easing:'ease-in-out'});
    }
    function resolve(burned){
      last = {team:game.active,word:game.card,burned};
      game.resolve(burned);
      if(pairs() && burned){
        shown = game.results.length-1;
        editing = [last.team, game.results[shown].win].some(t => !names[t.seat]);
      }
      const spot = burned && find('.pep-heat')?.getBoundingClientRect();
      stopVoice();
      if(game.finished || burned){
        clearTimeout(timer);
        Sound.stop();
        phase = game.finished ? 'end' : 'between';
        settled = performance.now()+700;
        if(burned && sounds()) Sound.boom();
        if(game.finished){ FX.show(); if(sounds()) Sound.fanfare(); }
      } else {
        revealed = false;
        if(sounds()) Sound.ok();
      }
      const from = pairs() && !burned && find('.pep-heat')?.getBoundingClientRect();
      draw();
      if(from) fly(from);
      if(spot) bang(spot.left+spot.width/2, spot.top+spot.height/2);
      if(pairs() && burned) focusName();
    }
    // Leaving a match always needs a second, separate confirmation.
    function askQuit(){
      quitBox = UI.modal(`<div class="sheet-h"><h2>Kết thúc ván chơi?</h2><button class="sheet-x" data-x aria-label="Đóng">×</button></div>
        <div class="sheet-b"><p class="pep-quit">Điểm của ván này sẽ không được giữ lại.</p></div>
        <div class="sheet-f"><button class="btn ghost" data-quit>Kết thúc</button><button class="btn primary" data-x>Chơi tiếp</button></div>`);
      quitBox.querySelector('[data-quit]').onclick = () => { UI.close(quitBox); setup(); };
      quitBox.querySelector('.sheet-f [data-x]').focus();
    }
    function act(action){
      if(phase==='live' && performance.now()>=deadline){ resolve(true); return; }
      if(action==='back'){
        if(phase==='setup') location.hash = '#home';
        else if(phase==='live') pause();
        else if(phase==='between' || phase==='paused') askQuit();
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
      // A pass that lands just after the bang must not skip the answer screen.
      if((action==='next' || action==='start') && performance.now()<settled) return;
      if(action==='start' && (phase==='setup'||phase==='end')){
        FX.clear(); Sound.unlock();
        if(total()<least()){ UI.toast(`Cần ít nhất ${least()} em có mặt.`); return; }
        shuffle();
      } else if((action==='shuffle' || action==='listed') && phase==='draw'){ listed = action==='listed'; shuffle(); }
      else if(action==='begin' && phase==='draw') run(false);
      else if(action==='rules' && phase==='setup') showRules();
      else if(action==='motion' && phase==='setup'){
        motion = moving() ? 'off' : 'on';
        try{ localStorage.setItem(MOTION,motion); }catch(e){}
        setup();
      }
      else if(action==='next' && phase==='between') run(false);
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
        recount();
        return;
      }
      if(key==='times') times = value+1;
      if(key==='speed'){ speed = value; speedSet = true; }
      if(key==='mode') mode = ['picture','blank','vi'][value];
      setup();
      find('[data-option="'+key+'"]').focus({preventScroll:true});
    },opts);
    root.addEventListener('input',e=>{
      const seat = e.target.dataset.seat;
      if(!seat) return;
      names[seat] = e.target.value.trim();
      find('.pep-verdict h2').innerHTML = duelTitle();
      find('.pep-next').innerHTML = nextLine(phase==='end');
      const top = find('.pep-scroll').scrollTop;
      find('.pep-sheet').outerHTML = sheet();
      find('.pep-scroll').scrollTop = top;
    },opts);
    root.addEventListener('click',e=>{
      const button = e.target.closest('[data-act]');
      if(!button) return;
      if(phase==='setup'){
        const {act:a, id} = button.dataset;
        if(a==='away'){ if(!away.delete(id)) away.add(id); recount(); return; }
        if(a==='allhere'){ klass.pupils.forEach(p => away.delete(p.id)); recount(); return; }
        if(a==='class'){ klass = classes.find(c => c.id===id) || null; useClass(id); setup(); if(!e.detail) find(`.pep-tabs [data-id="${CSS.escape(id)}"]`).focus({preventScroll:true}); return; }
      }
      if(button.dataset.act==='edit'){ shown = Number(button.dataset.pair); editing = true; draw(); find('.pep-names input').focus(); return; }
      if(button.dataset.act==='kind'){
        count = Number(button.dataset.count);
        if(!speedSet) speed = pairs() ? 2 : 1;       // duels are many, so keep them short
        setup();
        if(!e.detail) find(`[data-count="${count}"]`).focus({preventScroll:true});
        return;
      }
      // After a mouse/touch click, give Space back to the game.
      if(e.detail) button.blur();
      // A double click must not score twice.
      if(e.detail>1 && button.dataset.act==='pass') return;
      act(button.dataset.act);
    },opts);
    document.addEventListener('keydown',e=>{
      // Enter: first name → second name → next pair. Let Vietnamese typing finish first.
      if(e.key==='Enter' && e.target.dataset?.seat && !e.isComposing){
        e.preventDefault();
        if(e.repeat) return;
        const boxes = [...root.querySelectorAll('.pep-names input')];
        if(e.target===boxes[0]) boxes[1].focus();
        else if(phase==='between') act('next');
        else e.target.blur();
        return;
      }
      if(e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea') || quitBox?.isConnected) return;
      const key = e.key.toLowerCase();
      if(![' ','p','a'].includes(key)) return;
      if(key===' ' && phase!=='live' && e.target.closest('button,summary')) return;
      e.preventDefault();
      if(e.repeat) return;
      if(key===' ') act(({setup:'start',draw:'begin',live:'pass',between:'next',paused:'resume'})[phase]);
      if(key==='p') act(phase==='paused'?'resume':'pause');
      if(key==='a') act('reveal');
    },opts);
    document.addEventListener('visibilitychange',()=>{ if(document.hidden) pause(); },opts);
    dispose = () => {
      events.abort(); clearTimeout(timer); Sound.stop(); stopVoice(); FX.clear(); UI.close(quitBox);
    };
    setup();
  }
  return {open,leave,mascot,faces:[foxy,panda],useClass};
})();
