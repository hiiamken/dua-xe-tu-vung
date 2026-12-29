/* =====================================================================
   Duel — the engine of the pair games: two pupils at the board, pictures
   on the table, first one right gets the point, first to N points wins.
   It runs the class picker, the draw, the rounds, the scores and the
   results; a game only describes what is its own (js/missing.js,
   js/slap.js, js/board.js). The teacher gives the points; nothing is saved.

   A round: look → (cover) → ask → reveal
   With `show`: first a round the teacher plays herself to explain the game (demo),
   every pair is presented (meet), and red, yellow, green starts the run (light).
   To keep everybody in it: stars fly to the pupil, the deciding round is announced,
   and every star of any pupil also fills the present of the whole class (gift). Everybody is an animal of js/cast.js, the pupils who wait sit in the audience.
   A game: { id, title, lang, cls, gist, how(v), counts, count, looks, look, lookLabel,
     skip, heads, wait, hint, extra:{label, items}, cover, listen, show, demo (her four steps),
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

  // what the class sees when a star is won, and does together when its present opens
  const PRAISE = ['Awesome!','Great job!','Super!','Wow!','Well done!','Excellent!','Fantastic!','You rock!'];
  const CHEST = 8, TREATS = [['🐸','Jump like a frog 3 times!'],['🦁','Roar like a lion!'],['👏','Clap your hands!'],
    ['🐵','Dance like a monkey!'],['🐦','Fly like a bird!'],['🙌','High five your friend!'],
    ['🐘','Walk like an elephant!'],['🌟','Reach for the stars!'],['🐰','Hop like a rabbit!'],['🤖','Move like a robot!']];
  const any = list => list[Math.floor(Math.random()*list.length)];

  let dispose;
  function leave(){ if(dispose){ dispose(); dispose = null; } }

  function open(root, setId, game){
    leave();
    const lobby = Lobby.open(game.id), cfg = Store.cfg();
    const sets = Words.choices(3, distinct);
    const COUNTS = game.counts || [4,6,8], LOOKS = game.looks, GOALS = [1,2,3,5];
    let list = Math.max(0, sets.findIndex(s => setId && s.id===setId)), count = game.count ?? 1, look = game.look, goal = 2, times = 2, extra = 0, muted = false;
    let phase, listed, pairs, names, pair, score, results, table, left, until, timer, winner, box, deal, settled = 0;
    // demo: the teacher's own round · wins: who won each round of this pair · gone: they may run · light: the lamp that is on
    // jar: stars of the whole class, base: before this pair, opened: presents so far
    let demo = false, wins = [], gone = false, light = -1, jar = 0, base = 0, opened = 0, treats = [], treat, seats = Cast.deal();
    const duo = () => seats.pair(...pairs[pair]);
    // all the animals that are not at the board
    const crowd = cheer => { const two = duo(); return Cast.crowd(Cast.list.map((_,i) => seats(i+1)).filter(c => !two.includes(c)), cheer); };
    const find = q => root.querySelector(q);
    const words = () => sets[list].words;
    const many = () => Math.min(COUNTS[count], words().length);
    const called = n => demo ? ['Left','Right'][n] : esc(names?.[n] || 'Player '+n);
    const brief = n => esc(names?.[n] || 'Player '+n);
    const sounds = () => !muted && cfg.sfx;
    const say = text => { if(!muted) UI.speak(text); };
    const fx = (what, ...a) => { if(sounds()) Sound[what](...a); };
    const filled = () => Math.min(CHEST, Math.max(0, jar-opened*CHEST));
    const point = () => !demo && GOALS[goal]>1 && Math.max(...score)===GOALS[goal]-1;      // this round can decide it
    // quiet while they listen, fast while they run, faster when it is decisive
    function tune(){
      const on = !muted && ['meet','look','cover','ask'].includes(phase);
      Sound.music(on, 'play');
      if(on){ Sound.heat((phase==='ask' && gone ? 1 : 0) + (phase!=='meet' && point() ? 1 : 0)); Sound.duck(phase==='ask' && !gone); }
    }
    const view = () => ({ phase, word:table?.word, secs:LOOKS[look], goal:GOALS[goal], extra });
    const hush = () => window.speechSynthesis?.cancel();
    const options = (items,value) => items.map((x,i)=>`<option value="${i}" ${i===value?'selected':''}>${esc(x)}</option>`).join('');
    const sum = () => { const n = lobby.total()*times; return `<strong>${lobby.total()} players, ${times} ${times>1?'games':'game'} each: ${Math.ceil(n/2)} pairs</strong>${n%2?'<strong>One player gets an extra game</strong>':''}`; };

    function render(body, wide){
      root.innerHTML = `<main class="pep mis ${game.cls||''} ${Pepper.moving()?'pep-motion':''} ${wide?'pep-wide':''}"><header class="pep-header">
        <button class="iconbtn" data-act="back" aria-label="Back">${UI.icon('back')}</button><h1 lang="${game.lang||'en'}">${game.title}</h1>
        ${wide ? `${demo ? '' : `<span class="duel-jar" role="img" aria-label="Class present: ${filled()} of ${CHEST} stars">🎁<i><u style="width:${filled()/CHEST*100}%"></u></i>${filled()}/${CHEST}</span>`}
        <strong class="pep-count">${demo ? 'Practice' : `Pair ${Math.min(pair+1,pairs.length)}/${pairs.length}`}</strong>` : ''}
        <button class="iconbtn" data-act="mute" aria-label="${muted?'Sound on':'Sound off'}">${muted?'🔇':UI.icon('sound')}</button>
        ${document.fullscreenEnabled ? `<button class="iconbtn" data-act="full" aria-label="Full screen">${UI.icon('expand')}</button>` : ''}</header>${body}</main>`;
    }
    function quiet(){ clearTimeout(timer); Sound.stop(); Sound.duck(false); Sound.hushClips(); hush(); }

    function setup(){
      phase = 'setup'; demo = false; quiet(); FX.clear();
      render(`<section class="pep-setup">${lobby.panel(sum())}
        <div class="pep-config"><h2>Game settings</h2>
          <p class="pep-gist">${game.gist}</p>
          <div class="pep-fields"><label>Word set<select data-option="list">${options(sets.map(s=>s.name+' · '+s.words.length+' words'),list)}</select></label>
            <label>Games per player<select data-option="times">${options(['1 game','2 games','3 games','4 games'],times-1)}</select></label></div>
          <div class="pep-fields"><label>Pictures<select data-option="count">${options(COUNTS.map(n=>n+' pictures'),count)}</select></label>
            <label>${game.lookLabel}<select data-option="look">${options(LOOKS.map(n=>n+' seconds'),look)}</select></label></div>
          <div class="pep-fields"><label>Points to win<select data-option="goal">${options(GOALS.map(n=>n+(n>1?' points':' point')),goal)}</select></label>
            <label>${game.extra.label}<select data-option="extra">${options(game.extra.items,extra)}</select></label></div>
          <button class="btn go lg block pep-go" data-act="start" ${lobby.total()<2?'disabled':''}>${UI.icon('play')} Start the game</button>
          ${game.show ? `<p class="pep-gist">It starts with a practice round. No points yet.</p>` : ''}${game.film ? '<button class="btn ghost block" data-act="film">Watch the film (in Vietnamese)</button>' : ''}</div></section>`);
    }
    function draw(){
      if(phase==='setup'){ setup(); return; }
      if(phase==='how'){
        render(game.film ? Film.page() : Lobby.explain(game.how(view())));
        if(game.film) Film.start(find('.film'), { say, ok:() => sounds() && Sound.ok(), no:() => sounds() && Sound.no(), talk:!!extra, muted:() => muted, volume:Math.min(1, cfg.vol*1.5), moving:Pepper.moving() });
        return;
      }
      if(phase==='draw'){
        render(`<section class="pep-result pep-draw"><h2>${listed?'Pairs from the class list':'Who plays who?'}</h2>
          <ol class="pep-pairs">${pairs.map(([a,b],i)=>`<li style="--i:${Math.min(i,20)}"><b>${i+1}</b>${seats.pair(a,b).map((c,k) => `${k?'<i>vs</i>':''}<span><span class="cast-mini">${c.face}</span>${called(k?b:a)}</span>`).join('')}</li>`).join('')}</ol>
          <div class="pep-actions"><button class="btn" data-act="shuffle">${UI.icon('replay')} Mix the pairs</button>
            ${names && !listed ? '<button class="btn" data-act="listed">Use the class list</button>' : ''}
            <button class="btn go lg" data-act="begin">Pair 1, come up! <kbd>Space</kbd></button></div></section>`);
        return;
      }
      render(`<div class="pep-duo ${phase==='won'||phase==='end'?'end':'live'}"><div class="pep-main">${phase==='won'||phase==='end' ? verdict() : phase==='meet' ? meeting() : phase==='gift' ? present() : court()}</div>${sheet()}</div>${crowd(phase==='won' || phase==='end' || (phase==='gift' && treat) || (phase==='reveal' && winner>=0))}`, true);
      // a picture that will not load becomes its Vietnamese meaning
      root.querySelectorAll('.pep-photo').forEach(img => { img.onerror = () => { img.parentElement.innerHTML = (w => Pepper.prompt({...w,img:null}, w.pic ? 'picture' : 'vi'))(shown()[img.closest('[data-i]').dataset.i]); }; });
      const row = find('.pep-sheet .now'), scroll = find('.pep-scroll');
      if(row && scroll) scroll.scrollTop = row.offsetTop - scroll.clientHeight/2;
      if(phase==='look' && !demo) bar();
    }
    const shown = () => phase==='look' || phase==='cover' || phase==='paused' ? table.cards : table.after;

    // nothing can read the word aloud: show it, so the teacher can
    const silent = () => game.listen && (muted || !UI.canSpeak());
    const lamps = () => `<span class="duel-lamps" aria-hidden="true">${[0,1,2].map(i => `<i class="${i===light?'on':''}"></i>`).join('')}</span><span lang="en">${['Ready…','Steady…','GO!'][light]}</span>`;
    function headline(){
      return { look:game.heads.look, cover:game.heads.cover, paused:'Paused',
        ask:light>=0 ? lamps() : silent() ? `<small>Teacher, read this:</small><span lang="en">${esc(table.word.en)}</span>` : game.heads.ask,
        reveal:`<span lang="en">${esc(table.word.en)}</span><small>${esc(table.word.vi)}</small><button class="iconbtn" data-act="hear" aria-label="Listen">${UI.icon('sound')}</button>` }[phase];
    }
    function foot(){
      const waiting = game.show && !gone && silent();
      return {
        look:demo ? `<button class="btn" data-act="real">Skip the practice</button><button class="btn go lg" data-act="cover">${game.skip} <kbd>Space</kbd></button>` :
          `<button class="btn" data-act="pause">Ⅱ Pause</button><button class="btn go lg" data-act="cover">${game.skip} <kbd>Space</kbd></button>`,
        cover:'', paused:`<button class="btn go lg" data-act="resume">Look again <kbd>Space</kbd></button>${demo ? '' : `<button class="btn" data-act="again">${UI.icon('replay')} Play this pair again</button>`}`,
        ask:`${waiting ? '<button class="btn go lg" data-act="lights">🚦 Ready, steady, go! <kbd>Space</kbd></button>' : game.listen && !silent() ? `<button class="btn go lg" data-act="hear">${UI.icon('sound')} Listen again <kbd>Space</kbd></button>` : ''}<button class="btn" data-act="nobody">Nobody. Show the answer <kbd>A</kbd></button>`,
        reveal:demo ? `<button class="btn" data-act="try">${UI.icon('replay')} Practice again</button><button class="btn go lg" data-act="real">Let’s play! <kbd>Space</kbd></button>` :
          `<button class="btn" data-act="undo">Undo</button><button class="btn go lg" data-act="next">${jar>=(opened+1)*CHEST ? '🎁 Open the class present' : Math.max(...score)>=GOALS[goal]?'See the result':'Next round'} <kbd>Space</kbd></button>` }[phase];
    }
    const step = () => phase==='reveal' ? 3 : phase==='ask' ? (gone ? 2 : 1) : 0;
    function hint(){
      if(demo && !(phase==='reveal' && winner<0)) return phase==='paused' ? '' : game.demo[step()];
      if(phase==='look' && point()){
        const near = [0,1].filter(i => score[i]===GOALS[goal]-1);
        return near.length>1 ? 'It’s a tie! <b>This round decides!</b>' : `<b>${called(pairs[pair][near[0]])}</b> needs only 1 more star! Go, <b>${called(pairs[pair][1-near[0]])}</b>!`;
      }
      return { ask:typeof game.hint==='function' ? game.hint(view()) : game.hint, look:game.wait, reveal:story() }[phase] || '';
    }
    // what this star means in the match
    function story(){
      if(winner<0) return 'That was hard! Say the word together!';
      const me = `<b>${called(pairs[pair][winner])}</b>`, other = `<b>${called(pairs[pair][1-winner])}</b>`, mine = score[winner], theirs = score[1-winner];
      let run = 0; while(wins[wins.length-1-run]===winner) run++;
      return mine>=GOALS[goal] ? `${me} has ${mine} ${mine>1?'stars':'star'}!` : mine===theirs ? `${me} ties the game! ${mine} – ${theirs}!` : run>1 ? `${me} gets ${run} stars in a row! Go, ${other}!` : mine<theirs ? `${me} gets a star and is catching up!` : `${me} gets a star! Go, ${other}!`;
    }
    // new words in place: the pictures stay as they are
    function refresh(){
      find('.mis-head').innerHTML = headline(); find('.pep-hint').innerHTML = hint(); find('.pep-actions').innerHTML = foot();
      if(demo) find('.pep-sheet').outerHTML = sheet();
    }
    function court(){
      const two = duo(), ask = phase==='ask', back = phase==='reveal', hot = point() && ['look','cover','ask'].includes(phase);
      const side = i => `<div class="pep-player ${back&&winner===i?'won':''}" style="--team:${i?'#0d56a6':'#a8400a'}"><strong>${called(pairs[pair][i])}</strong>
        <div class="pep-hold">${two[i].face}</div><b class="mis-score" aria-label="${score[i]} of ${GOALS[goal]} points">${Array.from({length:GOALS[goal]},(_,k)=>`<i class="${k<score[i]?'on':''} ${back&&winner===i&&k===score[i]-1?'new':''}">★</i>`).join('')}</b>
        <button class="btn go" data-act="point" data-side="${i}" ${ask?'':'disabled'}>Correct <kbd>${i?'→':'←'}</kbd></button></div>`;
      const cards = phase==='paused' ? '' : shown().map((w,i) => {
        const c = game.card(w,view(),i);
        return `<div data-i="${i}" class="mis-card ${back&&w===table.word?'found':''} ${c.cls||''}">${c.html}</div>`;
      }).join('');
      return `<div class="pep-stage pep-duel mis-court ${hot?'hot':''} ${ask&&gone?'run':''}">${hot ? '<b class="duel-hot">⚡ Winning point ⚡</b>' : ''}${side(0)}<div class="mis-table"><div class="mis-head ${phase}">${headline()}</div>
        <div class="mis-bar" ${phase==='look'&&!demo?'':'hidden'}><i></i></div><div class="mis-grid n${table.cards.length}">${cards}</div></div>${side(1)}</div>
        <p class="pep-hint">${hint()}</p><div class="pep-actions">${foot()}</div>`;
    }
    function meeting(){
      const two = duo(), half = i => `<div class="duel-half"><div class="pep-hold">${two[i].face}</div><strong>${called(pairs[pair][i])}</strong><small lang="en">${two[i].en}</small></div>`;
      return `<div class="pep-stage pep-duel duel-meet">${half(0)}<b class="duel-vs" aria-label="versus">VS</b>${half(1)}</div>
        <p class="pep-hint">Stand behind the line! Everybody, clap your hands!</p><div class="pep-actions"><button class="btn go lg" data-act="play">${UI.icon('play')} Ready? Play! <kbd>Space</kbd></button></div>`;
    }
    function present(){
      return `<section class="pep-result duel-gift ${treat?'open':''}"><h2>${treat ? 'A present for the class!' : `The class has ${CHEST} stars!`}</h2><i aria-hidden="true">${treat ? treat[0] : '🎁'}</i>
        ${treat ? `<strong lang="en">${treat[1]}</strong>` : '<strong>What’s in the box?</strong>'}
        <div class="pep-actions">${treat ? '<button class="btn" data-act="hear">'+UI.icon('sound')+' Listen again</button>' : ''}<button class="btn go lg" data-act="unwrap">${treat ? 'Keep playing' : 'Open it'} <kbd>Space</kbd></button></div></section>`;
    }
    function verdict(){
      const r = results[results.length-1], done = phase==='end';
      const two = duo(), who = (n,won,pts) => `<div class="${won?'won':'lost'}" style="--tint:${pairs[pair][0]===n?'#ff8f3f':'#38a9f2'}"><span class="pep-hold">${two[pairs[pair].indexOf(n)].face}${won?'<b>🏆</b><u>👑</u>':'<b>👏</b>'}</span><em>${called(n)}</em><strong>${pts} ⭐</strong></div>`;
      let line = '';
      if(done){
        const wins = {}; results.forEach(x => { wins[x.win] = (wins[x.win]||0)+1; });
        const most = Math.max(...Object.values(wins));
        line = `All done! Most wins (${most}): <b>${Object.keys(wins).filter(n=>wins[n]===most).map(called).join(', ')}</b>`;
      } else line = `Next up: <b>${pairs[pair+1].map(called).join(' and ')}</b>`;
      const champ = called(r.win), cry = esc((names?.[r.win] || 'Player '+r.win).trim().split(/\s+/).slice(-2).join(' '))+'!';      // "Bảo Trân!", not the whole name three times
      return `<section class="pep-result pep-verdict"><h2>🎉 ${champ} wins! 🎉</h2><div class="pep-names">${who(r.win,true,r.a)}${who(r.lose,false,r.b)}</div>
        <p>Everybody: <b class="duel-chant"><span>${cry}</span> <span>${cry}</span> <span>${cry}</span></b><br>🙌 High five, you two!</p><p class="pep-next">${line}</p>
        <div class="pep-actions"><button class="btn" data-act="again">${UI.icon('replay')} Play this pair again</button>${done ? `<button class="btn primary lg" data-act="start">New game</button><button class="btn ghost" data-act="setup">Settings</button>` :
          '<button class="btn primary lg" data-act="nextpair">Next pair <kbd>Space</kbd></button>'}</div></section>`;
    }
    function sheet(){
      if(demo) return `<aside class="pep-sheet"><h2>Practice round</h2><ol class="duel-steps">${game.demo.map((x,i) => `<li class="${i===step()?'now':''}">${x}</li>`).join('')}</ol><small>No points in this round.</small></aside>`;
      return `<aside class="pep-sheet"><h2>Results</h2><div class="pep-scroll"><table><thead><tr><th>Pair</th><th>Winner</th><th>2nd</th></tr></thead><tbody>${pairs.map(([a,b],i) => {
        const r = results[i];
        return r ? `<tr><td>${i+1}</td><td class="win">🏆 ${brief(r.win)} (${r.a})</td><td>${brief(r.lose)} (${r.b})</td></tr>`
          : `<tr class="${i===results.length?'now':'wait'}"><td>${i+1}</td><td colspan="2">${brief(a)} vs ${brief(b)}</td></tr>`;
      }).join('')}</tbody></table></div><small>This table is not saved.</small></aside>`;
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
      tune(); draw();
      if(!demo) tick();                                  // she explains the pictures for as long as she likes
    }
    function round(){
      table = deal(many()); winner = -1; gone = false; light = -1;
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
      if(!game.listen) timer = setTimeout(go, 1800);
      else if(game.show && silent()) return;                            // she reads the word, then switches the lights on
      else timer = setTimeout(() => { say(text); timer = setTimeout(game.show ? lights : go, 2200); }, 3200);      // once more, for those who missed it
    }
    function lights(){
      clearTimeout(timer); light++; refresh(); fx('light',light);
      if(light<2){ timer = setTimeout(lights, 950); return; }
      fx('whistle'); shout('GO!'); go(); refresh();
      timer = setTimeout(() => { light = -1; refresh(); }, 1500);
    }
    function go(){ gone = true; tune(); find('.mis-court').classList.add('run'); }
    // big letters that jump over the pictures and are gone
    function shout(text){
      const b = document.createElement('b');
      b.className = 'duel-shout'; b.lang = 'en'; b.textContent = text; b.setAttribute('aria-hidden','true');
      find('.mis-table').append(b); setTimeout(() => b.remove(), 1300);
    }
    function hear(){
      clearTimeout(timer);
      if(phase==='gift'){ say(treat[1]); return; }
      if(phase==='ask'){ if(light>=0){ light = -1; refresh(); } Sound.duck(true); timer = setTimeout(gone ? () => Sound.duck(false) : game.show ? lights : go, 2400); }
      say(table.word.en);
    }
    function fly(side){                                  // the star travels from the picture to the pupil
      const to = find('.mis-score .new').getBoundingClientRect(), from = (find('.mis-card.found') || find('.mis-table')).getBoundingClientRect();
      const s = document.createElement('b'), x = r => r.left+r.width/2, y = r => r.top+r.height/2;
      s.className = 'duel-fly'; s.textContent = '⭐'; s.setAttribute('aria-hidden','true');
      find('.mis').append(s);
      const at = (px,py,k,t) => ({ transform:`translate(${px}px,${py}px) translate(-50%,-50%) scale(${k}) rotate(${t}deg)` });
      s.animate([at(x(from),y(from),.3,0), { ...at(x(from),y(from)-40,1.5,90), offset:.35 }, at(x(to),y(to),.35,360)], { duration:650, easing:'ease-in-out', fill:'both' });
      setTimeout(() => { s.remove(); if(phase==='reveal' && winner===side) FX.burst(x(to), y(to), side?'#38a9f2':'#ff8f3f'); }, 650);
    }
    function reveal(side){
      clearTimeout(timer); hush(); light = -1;
      winner = side; if(side>=0){ score[side]++; wins.push(side); if(!demo) jar++; }
      phase = 'reveal'; settled = performance.now()+500; Sound.stop(); draw();
      // the noise first, then the word on its own, so everybody hears it
      const word = () => say(table.word.en);
      if(side<0){ fx('no'); timer = setTimeout(word, 600); return; }
      fx('ok'); fx('clap'); shout(any(PRAISE));
      if(Pepper.moving()) fly(side); else { const r = find('.won .pep-hold').getBoundingClientRect(); FX.burst(r.left+r.width/2, r.top+r.height/2, side?'#38a9f2':'#ff8f3f'); }
      timer = setTimeout(() => { fx('star',score[side]); timer = setTimeout(word, 1000); }, 600);
    }
    function onward(){ clearTimeout(timer); if(Math.max(...score)>=GOALS[goal]) finish(); else round(); }
    function meet(){
      quiet(); FX.clear(); score = [0,0]; wins = []; base = jar; deal.fresh(); window.scrollTo(0,0);
      if(!game.show){ round(); return; }
      phase = 'meet'; tune(); draw(); fx('drum');
    }
    function gift(){
      quiet(); phase = 'gift'; treat = null; opened++; draw(); fx('drum');
      timer = setTimeout(unwrap, 1600);                  // on the last beat of the drum
    }
    function unwrap(){
      clearTimeout(timer);
      if(treat){ onward(); return; }
      if(!treats.length) treats = mix(TREATS);
      treat = treats.pop(); settled = performance.now()+500; draw(); FX.show(true); fx('cheer');
      timer = setTimeout(() => say(treat[1]), 1200);
    }
    function finish(){
      const w = score[0]>score[1] ? 0 : 1;
      results.push({win:pairs[pair][w], lose:pairs[pair][1-w], a:score[w], b:score[1-w]});
      phase = results.length===pairs.length ? 'end' : 'won';
      settled = performance.now()+500; quiet(); draw();
      fx('fanfare'); fx('cheer');
      FX.show(phase==='won');
    }
    // The teacher plays one round herself, to explain the game. Nothing counts.
    function tryOut(){
      quiet(); FX.clear();
      demo = true; seats = Cast.deal(); names = null; pairs = [[0,1]]; results = []; pair = 0; score = [0,0]; wins = []; deal = dealer(words(), game.apart);
      round(); window.scrollTo(0,0);
    }
    function drawPairs(byList){
      if(lobby.total()<2){ UI.toast('You need at least 2 players.'); return; }
      quiet(); FX.clear(); Sound.unlock();
      demo = false; seats = Cast.deal(); jar = base = opened = 0;
      names = lobby.names(); listed = byList; pairs = Lobby.pairUp(lobby.total(),times,listed); results = []; pair = 0; deal = dealer(words(), game.apart);
      Words.preload(words());
      phase = 'draw'; draw(); window.scrollTo(0,0);
      if(sounds()) pairs.slice(0,14).forEach((_,i) => setTimeout(() => { if(phase==='draw' && sounds()) Sound.pop(i); }, i*45));       // one for every pair that is dealt
    }
    function pause(){ if(phase!=='look' && phase!=='cover') return; quiet(); phase = 'paused'; draw(); }
    // The same pair from 0 : 0, when something went wrong.
    function replay(){ quiet(); FX.clear(); results.length = pair; score = [0,0]; wins = []; jar = base; deal.fresh(); round(); window.scrollTo(0,0); }
    function again(){
      const r = results[pair];
      if(!r){ replay(); return; }
      box = UI.modal(`<div class="sheet-h"><h2>Play pair ${pair+1} again?</h2><button class="sheet-x" data-x aria-label="Close">×</button></div>
        <div class="sheet-b"><p class="pep-quit">The old result (${called(r.win)} beat ${called(r.lose)}) will be deleted.</p></div>
        <div class="sheet-f"><button class="btn ghost" data-x>Keep the result</button><button class="btn primary" data-redo>Play again</button></div>`);
      box.querySelector('[data-redo]').onclick = () => { UI.close(box); replay(); };
      box.querySelector('[data-redo]').focus();
    }
    function askQuit(){
      box = UI.modal(`<div class="sheet-h"><h2>Quit the game?</h2><button class="sheet-x" data-x aria-label="Close">×</button></div>
        <div class="sheet-b"><p class="pep-quit">The results will not be kept.</p></div>
        <div class="sheet-f"><button class="btn ghost" data-quit>Quit</button>${phase==='won' ? '' : '<button class="btn" data-redo>Play this pair again</button>'}<button class="btn primary" data-x>Keep playing</button></div>`);
      if(phase!=='won') box.querySelector('[data-redo]').onclick = () => { UI.close(box); replay(); };
      box.querySelector('[data-quit]').onclick = () => { UI.close(box); setup(); };
      box.querySelector('.sheet-f [data-x]').focus();
    }
    function act(a, side){
      if(a==='back'){
        if(phase==='setup') location.hash = '#home';
        else if(phase==='how' || phase==='draw' || phase==='end' || demo) setup();
        else { pause(); askQuit(); }
      } else if(a==='full'){
        (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(()=>UI.toast('Full screen does not work on this device.'));
      } else if(a==='mute'){
        muted = !muted; if(muted){ hush(); Sound.hushClips(); }
        if(phase==='how' && game.film){ const b = find('[data-act=mute]'); b.innerHTML = muted ? '🔇' : UI.icon('sound'); b.setAttribute('aria-label', muted?'Sound on':'Sound off'); return; }      // drawing again would start the film again
        tune(); draw();
      } else if(a==='setup' && phase==='end') setup();
      else if(a==='start' && phase==='setup'){
        if(lobby.total()<2){ UI.toast('You need at least 2 players.'); return; }
        Sound.unlock(); Sound.ready(); Words.preload(words());
        if(game.show) tryOut(); else { phase = 'how'; draw(); window.scrollTo(0,0); }
      }
      else if(a==='film' && phase==='setup'){ Sound.unlock(); Sound.ready(); phase = 'how'; draw(); window.scrollTo(0,0); }
      else if(a==='go' && phase==='how'){ if(game.show) tryOut(); else drawPairs(false); }
      else if((a==='real' && demo && performance.now()>=settled) || (a==='start' && phase==='end' && performance.now()>=settled) || ((a==='shuffle' || a==='listed') && phase==='draw')) drawPairs(a==='listed');
      else if(a==='try' && demo && phase==='reveal') tryOut();
      else if(a==='begin' && phase==='draw') meet();
      else if(a==='play' && phase==='meet'){ Sound.hushClips(); round(); }
      else if(a==='lights' && phase==='ask' && !gone && light<0) lights();
      else if(a==='unwrap' && phase==='gift' && (!treat || performance.now()>=settled)) unwrap();
      else if(a==='again' && ['paused','won','end'].includes(phase)) again();
      else if(a==='pause') pause();
      else if(a==='resume' && phase==='paused') startLook();
      else if(a==='cover' && phase==='look') cover();
      else if(a==='point' && phase==='ask') reveal(side);
      else if(a==='nobody' && phase==='ask') reveal(-1);
      else if(a==='undo' && phase==='reveal'){ clearTimeout(timer); if(winner>=0){ score[winner]--; wins.pop(); jar--; } winner = -1; gone = true; phase = 'ask'; hush(); Sound.hushClips(); FX.clear(); tune(); draw(); }
      else if(a==='hear' && (phase==='reveal' || (phase==='gift' && treat) || (phase==='ask' && game.listen))) hear();
      else if(a==='next' && phase==='reveal' && performance.now()>=settled){ if(!demo && jar>=(opened+1)*CHEST) gift(); else onward(); }
      else if(a==='nextpair' && phase==='won' && performance.now()>=settled){ pair++; meet(); }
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
      const a = k===' ' ? {setup:'start',how:'go',draw:'begin',meet:'play',look:'cover',ask:!game.listen?'':game.show&&!gone&&silent()?'lights':'hear',paused:'resume',reveal:demo?'real':'next',gift:'unwrap',won:'nextpair'}[phase] :
        k==='p' ? (phase==='paused'?'resume':'pause') : k==='a' ? 'nobody' : k==='arrowleft'||k==='arrowright' ? 'point' : '';
      if(!a && k!==' ') return;
      if(a==='point' && phase!=='ask') return;
      e.preventDefault();
      if(!e.repeat && a) act(a, k==='arrowright' ? 1 : 0);
    }, opts);
    document.addEventListener('visibilitychange', () => {
      if(document.hidden){ pause(); Sound.stop(); } else tune();
    }, opts);
    dispose = () => { events.abort(); quiet(); FX.clear(); UI.close(box); };
    setup();
  }
  return { open, leave };
})();
