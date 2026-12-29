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

  const labels = [['🐯','Tiger','#ac4609','#ffedd3'],['🐳','Whale','#175bb3','#dff2ff'],['🐸','Frog','#107559','#dff9e8']];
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
  const duo = [['#a8400a','#ff8f3f'],['#0d56a6','#38a9f2']];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[c]));

  function match(words, count, size){
    const pile = Words.deck(words), draw = () => Words.show(pile());
    const teams = labels.slice(0,count).map(([icon,name,ink,bg],i) => ({
      icon, name:count === 1 ? 'Whole class' : name, ink, bg, score:0, burns:0,
      seat:1, size:Math.floor(size/count) + Number(i < size%count)
    }));
    let current = 0, card = draw(), turn = 1, round = 1, finished = false;
    function resolve(burned){
      if(finished) return;
      const t = teams[current];
      if(burned){ t.burns++; round++; if(count>1) pile.fresh(); } else t.score++;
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

  // Two pupils at a time. Whoever holds the pepper when it blows loses.
  // A finished pair can play again: redo(i) drops its result, and afterwards the
  // match goes on with the first pair that has none.
  function duel(words, list){
    const pile = Words.deck(words), draw = () => Words.show(pile()), pairs = list.length, results = [], animals = Cast.deal();
    const seat = p => list[p].map((n,i) => ({
      icon:animals.pair(...list[p])[i].face, ink:duo[i][0], bg:duo[i][1], name:'Player '+n, seat:n, score:0, burns:0
    }));
    let teams, current, card, at;
    const sit = p => { at = p; pile.fresh(); teams = seat(p); current = 0; card = draw(); };
    const open = () => list.findIndex((_,i) => !results[i]);      // -1: everybody has played
    sit(0);
    return {
      pairs, seat, results, replace(){ card = draw(); },
      redo(i){ delete results[i]; sit(i); },
      resolve(burned){
        if(open()<0) return;
        if(!burned){ teams[current].score++; current = 1-current; card = draw(); return; }
        results[at] = {win:teams[1-current], lose:teams[current]};
        if(open()>=0) sit(open());
      },
      get teams(){return teams;}, get active(){return teams[current];}, get card(){return card;},
      get finished(){return open()<0;}, get turn(){return 0;}, get round(){return at+1;}
    };
  }

  function prompt(word, mode){
    const vi = esc(String(word.vi ?? '').trim());
    if(mode === 'picture' && word.img?.u){
      return `<img class="pep-photo" src="${esc(word.img.u)}" referrerpolicy="no-referrer" alt="Picture clue">`;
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

  let dispose;
  function leave(){
    if(dispose){ dispose(); dispose = null; }
  }

  function open(root, setId){
    leave();
    const sets = Words.choices(1);
    const cfg = Store.cfg();
    Sound.prepare();
    // count: 0 = duels, 1 = whole class, 2–3 = teams
    let mode = 'picture', count = 0, times = 3, speed = 2, speedSet = false, list = Math.max(0, sets.findIndex(s => setId && s.id===setId)), muted = false;
    let game, phase, revealed, last, timer, deadline, duration, remaining, nextTick, settled = 0, quitBox;
    // Pupils' names by number. Only in memory: gone as soon as she leaves the game.
    const typed = {};                    // for classes without a list
    let names = typed, squads = null;
    const lobby = Lobby.open('pepper'), total = lobby.total;
    const least = () => pairs() ? 2 : solo() ? 1 : count;
    let shown = 0, newest = 0, editing = false;      // the finished duel on screen, the one just played, and whether names are being typed
    const COUNT = 5; let count5 = 0;     // seconds counted down before a pair starts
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
        <button class="iconbtn" data-act="back" aria-label="Back">${UI.icon('back')}</button>
        <h1>Hot Pepper</h1>
        ${pairs() && ['ready','count','live','paused'].includes(phase) ? `<strong class="pep-count">Pair ${game.round}/${game.pairs}</strong>` : ''}
        <button class="iconbtn" data-act="mute" aria-label="${muted?'Sound on':'Sound off'}">${muted?'🔇':UI.icon('sound')}</button>
        ${document.fullscreenEnabled ? `<button class="iconbtn" data-act="full" aria-label="Full screen">${UI.icon('expand')}</button>` : ''}
      </header>`;
    }
    function render(body){
      root.innerHTML = `<main class="pep ${moving()?'pep-motion':''} ${pairs()&&!['setup','how','draw'].includes(phase)?'pep-wide':''}">${header()}${body}</main>`;
    }
    function options(items,value){
      return items.map((item,i)=>`<option value="${i}" ${i===value?'selected':''}>${esc(item)}</option>`).join('');
    }
    function rules(){
      const look = 'Hold the pepper? Look at the card and <b>say the word</b>.';
      if(pairs()) return [['We <b>draw the pairs</b>. Two players come to the board.'],[look],
        ['Correct? <b>Pass the pepper</b> to your friend.'],['The pepper pops! <b>Who is holding it</b> loses. Next pair!']];
      if(solo()) return [[lobby.klass ? 'The game calls one name at a time.' : 'One player at a time. Player 1 goes first.'],[look],
        ['Correct? <b>The class gets 1 point</b>. Next player!'],[`If the pepper pops, no point for that card. Play all ${words().length} cards. Nobody is out.`]];
      return [[lobby.klass ? 'We <b>draw the teams</b>. The game calls the names.' : 'Count the players in <b>each team</b> from 1.'],[look],
        ['Correct: 1 point. <b>Pass the pepper</b> to the next team.'],['Pop! That team loses 1 ❤️. No ❤️ left? You are out. <b>The last team wins.</b>']];
    }
    // the same rules as pictures, for the teacher to explain on the big screen
    function how(){
      const [one,two] = Cast.two().map(c => c.face), people = pairs() ? one+two : solo() ? '<i>🙌</i>' : labels.slice(0,count).map(x=>`<i>${x[0]}</i>`).join('');
      const [a,b] = pairs() ? [one,two] : solo() ? ['<i>🙋</i>','<i>🙋</i>'] : labels.slice(0,2).map(x=>`<i>${x[0]}</i>`);
      const art = [people, `<em>🍎</em>${Lobby.say('apple!')}`, `${a}<u>${mascot}</u>${b}`, `<span class="how-bang">${mascot}</span>`];
      return Lobby.explain(rules().map(([text],i) => [art[i],text]));
    }
    function who(){
      const tag = text => `<strong>${text}</strong>`;
      if(pairs()) return tag(`${total()} players, ${times} ${times>1?'games':'game'} each: ${Math.ceil(total()*times/2)} pairs`) +
        (total()*times%2 ? tag('One player gets an extra game') : '');
      return Array.from({length:count},(_,i)=>tag((solo()?'🙌 Whole class':labels[i][0]+' '+labels[i][1])+' · '+(Math.floor(total()/count)+Number(i<total()%count))+' players')).join('');
    }
    // Whose turn it is within a team or the whole class
    function person(t){
      if(solo()) return called({seat:t.seat,name:'Player '+t.seat});
      return squads ? esc(names[squads[game.teams.indexOf(t)][t.seat-1]]) : 'Player '+t.seat;
    }
    function showRules(){
      quitBox = UI.modal(`<div class="sheet-h"><h2>Rules</h2><button class="sheet-x" data-x aria-label="Close">×</button></div>
        <div class="sheet-b"><div class="pep-scene" aria-hidden="true">${pairs() ? Cast.two().map(c => c.face).join(mascot) : solo() ? '<b>🙌</b>'+mascot+'<b>🙌</b>' : `<b>${labels[0][0]}</b>${mascot}${labels.slice(1,count).map(x=>`<b>${x[0]}</b>`).join('')}`}</div>
          <ol class="pep-steps">${rules().map(([text],i)=>`<li><i aria-hidden="true">${i+1}</i><span>${text}</span></li>`).join('')}</ol>
          <p class="pep-keys">Keys: <kbd>Space</kbd> correct, pass · <kbd>A</kbd> answer · <kbd>P</kbd> pause</p></div>
        <div class="sheet-f"><button class="btn primary" data-x>Got it</button></div>`);
      quitBox.querySelector('.sheet-f [data-x]').focus();
    }
    function recount(){
      lobby.refresh(root,who());
      find('.pep-go').disabled = total()<least();
    }
    // The draw: everybody sees who meets whom before the first pair comes up.
    function drawPairs(){
      if(squads) return `<section class="pep-result pep-draw"><h2>Teams</h2>
        <div class="pep-squads">${game.teams.map((t,i)=>`<div style="--team:${t.ink};--tint:${t.bg}"><h3>${t.icon} ${t.name}</h3><ol>${squads[i].map(n=>`<li>${esc(names[n])}</li>`).join('')}</ol></div>`).join('')}</div>
        <div class="pep-actions"><button class="btn" data-act="shuffle">${UI.icon('replay')} Mix again</button>
          <button class="btn go lg" data-act="begin">Start <kbd>Space</kbd></button></div></section>`;
      return `<section class="pep-result pep-draw"><h2>${listed?'Pairs from the class list':'Who plays who?'}</h2>
        ${listed ? `<p>Round 1 follows the class list${times>1?'. The next rounds are random':''}.</p>` : ''}
        <ol class="pep-pairs">${Array.from({length:game.pairs},(_,i)=>{ const [a,b] = game.seat(i);
          return `<li style="--i:${Math.min(i,20)}"><b>${i+1}</b><span><span class="cast-mini">${a.icon}</span>${called(a)}</span><i>vs</i><span><span class="cast-mini">${b.icon}</span>${called(b)}</span></li>`; }).join('')}</ol>
        <div class="pep-actions"><button class="btn" data-act="shuffle">${UI.icon('replay')} Mix the pairs</button>
          <button class="btn" data-act="listed" aria-pressed="${listed}">${listed?'✓ ':''}Use the class list</button>
          <button class="btn go lg" data-act="begin">Pair 1, come up! <kbd>Space</kbd></button></div></section>`;
    }
    let listed = false;                  // first round as the class list has it
    function shuffle(){
      const n = total();
      names = lobby.names() || typed;
      squads = null;
      Words.preload(words());
      if(pairs()) game = duel(words(), Lobby.pairUp(n,times,listed));
      else {
        game = match(words(),count,n);
        if(lobby.klass && !solo()){
          const mix = lobby.here().map((_,i) => [Math.random(),i+1]).sort((a,b) => a[0]-b[0]);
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
      const kinds = [[0,'🤜🤛','Pairs','2 players'],[3,'🐯','3 teams','Tiger, Whale, Frog'],[2,'🐳','2 teams','Tiger, Whale'],[1,'🙌','Whole class','Score together']];
      const gist = pairs() ? 'Two players. Don’t hold the pepper when it pops!' : solo() ? 'The class scores together. Nobody is out.' : 'Each team has 3 ❤️. A pop takes 1. The last team wins.';
      render(`<section class="pep-setup">
        ${lobby.panel(who())}
        <div class="pep-config"><h2>Game settings</h2>
          <div class="pep-kinds" role="group" aria-label="Ways to play">${kinds.map(([n,icon,title,sub])=>
            `<button data-act="kind" data-count="${n}" aria-pressed="${n===count}"><i aria-hidden="true">${icon}</i><b>${title}</b><span>${sub}</span></button>`).join('')}</div>
          <p class="pep-gist">${gist} <button class="linkbtn" data-act="rules">See the rules</button></p>
          <div class="pep-fields">
            <label>Word set<select data-option="list">${options(sets.map(s=>s.name+' · '+s.words.length+' words'),list)}</select></label>
            ${pairs() ? `<label>Games per player<select data-option="times">${options(['1 game','2 games','3 games','4 games'],times-1)}</select></label>` : ''}
          </div>
          <div class="pep-fields">
            <label>What is on the cards?<select data-option="mode">${options(['Pictures','Words with missing letters','Vietnamese meaning'],['picture','blank','vi'].indexOf(mode))}</select></label>
            <label>When does it pop?<select data-option="speed">${options(['Slow · 25–40 seconds','Medium · 15–25 seconds','Fast · 10–15 seconds'],speed)}</select></label>
          </div>
          <button class="btn go lg block pep-go" data-act="start" ${total()<least()?'disabled':''}>${UI.icon('play')} Start the game</button>
        </div>
        <div class="pep-motionbar ${!motion&&reduced()?'ask':''}"><span>${moving() ? 'Moving pictures are on' : !motion ? 'This computer has moving pictures turned off.' : 'Moving pictures are off'}</span>
          <button class="btn sm ${moving()?'':'primary'}" data-act="motion">${moving()?'Turn off':'Turn on'}</button></div>
      </section>
      <details class="pep-list"><summary>See the ${words().length} cards</summary>
        <div>${words().map(w=>`<span><b>${esc(w.en)}</b> ${esc(w.vi)}</span>`).join('')}</div>
      </details>`);
    }

    function board(){
      return `<div class="pep-board">${game.teams.map(t=>{
        const active = phase==='live' && t===game.active;
        const out = !solo() && t.burns>=3;
        return `<div style="--team:${t.ink};--tint:${t.bg}" class="${active?'holding':out?'out':''}">
          <strong>${solo()?'🙌':t.icon} ${t.name}</strong>
          <span>${out?'Out':solo()?`Card ${game.turn}/${words().length}`:'❤️'.repeat(3-t.burns)+'💥'.repeat(t.burns)}</span>
          <b>${t.score} ⭐</b>
        </div>`;
      }).join('')}</div>`;
    }
    const pepper = `<div class="pep-heat" aria-hidden="true"><div class="pep-swell"><div class="pep-shake">${mascot}</div></div><i></i><i></i><i></i><b>🔥</b></div>`;
    // Before a pair starts: who holds the pepper, then 5 4 3 2 1. The word stays hidden.
    const getReady = () => phase==='ready' || phase==='count';
    const number = () => `<strong class="pep-num">${count5}</strong>`;
    // Duel: the pepper sits with the pupil who is holding it.
    function player(i){
      const t = game.teams[i], on = t===game.active;
      return `<div class="pep-player ${on?'holding':''}" style="--team:${t.ink};--tint:${t.bg}">
        <strong>${called(t)}</strong>
        <div class="pep-hold">${t.icon}${on ? pepper : ''}</div>
        <b>${!on ? 'Wait' : getReady() ? 'You start!' : 'Hot! Hot!'}</b><span>${t.score} correct</span></div>`;
    }
    // Score sheet beside the game: every duel, who won and who lost.
    const brief = t => esc(names[t.seat] || 'Player '+t.seat);
    function sheet(){
      const editable = !['count','live','paused'].includes(phase);

      return `<aside class="pep-sheet"><h2>Results</h2>
        <div class="pep-scroll"><table><thead><tr><th>Pair</th><th>Winner</th><th>2nd</th></tr></thead><tbody>${
        Array.from({length:game.pairs},(_,i)=>{
          const r = game.results[i];
          if(!r){ const [a,b] = game.seat(i); return `<tr class="${i===game.round-1?'now':'wait'}"><td>${i+1}</td><td colspan="2">${brief(a)} vs ${brief(b)}</td></tr>`; }
          return `<tr class="${editable && phase!=='ready' && i===shown?'open':''}"><td>${editable ? `<button data-act="edit" data-pair="${i}" aria-label="Pair ${i+1}: change names or play again">${i+1}${UI.icon('edit',14)}</button>` : i+1}</td>
            <td class="win">🏆 ${brief(r.win)}</td><td>${brief(r.lose)}</td></tr>`;
        }).join('')}</tbody></table></div>
        <small>${editable ? 'Press a pair number to change names or play again.' : ''}This table is not saved.</small></aside>`;
    }
    function duelTitle(){
      const r = game.results[shown];
      if(shown !== newest) return `Pair ${shown+1}: ${called(r.win)} wins`;
      return `${called(r.win)} wins!`;
    }
    function nextLine(done){
      if(!done) return `Next up: <b>${game.teams.map(called).join(' and ')}</b>`;
      const wins = {};
      game.results.forEach(r => { wins[r.win.seat] = (wins[r.win.seat]||0)+1; });
      const most = Math.max(...Object.values(wins));
      return `All done! Most wins (${most}): <b>${Object.keys(wins).filter(n=>wins[n]===most).map(n=>called({seat:n,name:'Player '+n})).join(', ')}</b>`;
    }
    function duelResult(done){
      const r = game.results[shown], latest = shown === newest;
      const again = `<button class="btn" data-act="again">${UI.icon('replay')} Play this pair again</button>`;
      const side = (t,won) => `<label class="${won?'won':'lost'}" style="--tint:${t.bg};--team:${t.ink}">
        <span class="pep-hold">${t.icon}${won?'<b>🏆</b>':'<b>💥</b>'}</span><strong>${won?'Winner':'2nd place'}</strong>
        ${!editing ? `<em>${called(t)}</em>` : `<input data-seat="${t.seat}" value="${esc(names[t.seat]||'')}" placeholder="Name of ${esc(t.name.toLowerCase())}" aria-label="Name of the ${won?'winner':'second'}, player ${t.seat}" maxlength="20" autocomplete="off" spellcheck="false" enterkeyhint="next">`}</label>`;
      return `<section class="pep-result pep-verdict"><h2>${duelTitle()}</h2>
        <div class="pep-names">${side(r.win,true)}${side(r.lose,false)}</div>
        ${latest ? `<div class="pep-was"><span>The word when it popped</span>${answer(last.word)}</div>` : ''}
        <p class="pep-next">${nextLine(done)}</p>
        <div class="pep-actions">${again}${done ? `<button class="btn primary lg" data-act="start">New game</button>
          <button class="btn ghost" data-act="setup">Settings</button>` :
          `<button class="btn primary lg" data-act="next">Next pair <kbd>${editing?'Enter':'Space'}</kbd></button>`}</div>
      </section>`;
    }
    function focusName(){
      // Not on phones: the on-screen keyboard would cover the result.
      if(editing && matchMedia('(hover:hover) and (pointer:fine)').matches) find('.pep-names input')?.focus({preventScroll:true});
    }
    function hear(){
      return !muted && window.speechSynthesis ? `<button data-act="hear" aria-label="Listen" class="iconbtn">${UI.icon('sound')}</button>` : '';
    }
    function answer(w){
      return `<div class="pep-answer"><strong lang="en">${esc(w.en)}</strong>${hear()}</div><div class="pep-vi">${esc(w.vi)}</div>`;
    }
    function draw(){
      if(phase==='setup'){ setup(); return; }
      if(phase==='how'){ render(how()); return; }
      if(phase==='draw'){ render(drawPairs()); return; }
      const t = game.active, w = game.card;
      const name = solo() ? person(t) : pairs() ? called(t) : t.icon+' '+t.name+' · '+person(t);
      let body;
      if(getReady()){
        const ready = phase==='ready';
        body = `<div class="pep-stage pep-duel left">${player(0)}
            <div class="pep-card pep-ready">${ready ? '<strong>Ready?</strong>' : number()}<span><b>${name}</b> starts</span></div>
            ${player(1)}</div>
          <p class="pep-hint">${ready ? 'Take your places! The card comes after the countdown.' : 'The pepper gets hot after the countdown!'}</p>
          <div class="pep-actions">${ready ? '<button class="btn go lg" data-act="ready">Ready! <kbd>Space</kbd></button>' : '<button class="btn" data-act="wait">Wait</button>'}</div>`;
      } else if(phase==='live'){
        body = `${pairs() ? '' : `<div class="pep-turn" style="color:${t.ink}">${name}<span>Round ${game.round}</span></div>`}
          <div class="pep-stage ${pairs()?'pep-duel '+(t===game.teams[1]?'right':'left'):''}">
            ${pairs() ? player(0) : pepper}
            <button class="pep-card" data-act="reveal" aria-label="${revealed?'Hide the answer':'Turn the card'}">
              ${revealed ? `<strong lang="en">${esc(w.en)}</strong><span class="pep-vi">${esc(w.vi)}</span>` : prompt(w,mode)}
            </button>
            ${pairs() ? player(1) : ''}
          </div>
          <p class="pep-hint">Correct: press the <b>yellow button</b>. Wrong: try again, it’s still hot!</p>
          <div class="pep-actions">
            <button class="btn" data-act="reveal">${revealed?'Hide the answer':'Show the answer'}</button>
            ${revealed?hear():''}
            ${solo()?'':'<button class="btn" data-act="swap">New card</button>'}
            <button class="btn go lg" data-act="pass">✓ Correct, pass it! <kbd>Space</kbd></button>
            <button class="btn" data-act="pause">Ⅱ Pause</button>
          </div>`;
      } else if(phase==='paused'){
        body = `<section class="pep-result"><h2>Paused</h2><p>${name} has the pepper. Press Go on when everybody is ready.</p>
          <button class="btn primary lg" data-act="resume">Go on</button>
          ${pairs() ? `<button class="btn" data-act="again">${UI.icon('replay')} Play this pair again</button>` : ''}
          <button class="btn ghost" data-act="setup">Quit to settings</button></section>`;
      } else if(pairs()){
        body = duelResult(phase==='end');
      } else {
        const done = phase==='end', out = !solo() && last.team.burns>=3;
        const winner = game.teams.find(x=>x.burns<3);
        const title = done ? (solo() ? `The class got ${t.score}/${words().length} points!` : `🏆 Team ${winner.name} wins!`) :
          (solo() ? '💥 Pop!' : `💥 Team ${last.team.name} ${out?'is out':'got popped'}!`);
        body = `<section class="pep-result"><h2>${title}</h2>
          <span>${last.burned?'💥 It popped on':'The last card'}</span>${answer(last.word)}
          ${done ? `<button class="btn primary lg" data-act="start">${UI.icon('replay')} Play again</button>
            <button class="btn ghost" data-act="setup">Settings</button>` :
            `<p class="pep-next">Next: <b>${name}</b></p>
              <button class="btn primary lg" data-act="next">Next round</button>`}
        </section>`;
      }
      render(pairs() ? `<div class="pep-duo ${phase}"><div class="pep-main">${body}</div>${sheet()}</div>` : board()+body);
      const row = find('.pep-sheet .now, .pep-sheet .open'), box = find('.pep-scroll');
      if(row) box.scrollTop = row.offsetTop - box.clientHeight/2;
      const photo = find('.pep-photo');
      if(photo) photo.onerror = () => { photo.parentElement.innerHTML = prompt({...w,img:null}, w.pic ? 'picture' : 'vi'); };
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
    function ready(){
      phase = 'ready'; clearTimeout(timer); Sound.stop(); stopVoice(); FX.clear();
      draw(); window.scrollTo(0,0);
    }
    function countdown(){
      phase = 'count'; count5 = COUNT; deadline = performance.now()+COUNT*1000;
      Sound.unlock(); draw(); if(sounds()) Sound.tick();
      step();
    }
    function step(){
      if(phase!=='count') return;
      const ms = deadline-performance.now(), n = Math.ceil(ms/1000);
      if(ms<=0){ run(false); return; }
      if(n<count5){ count5 = n; find('.pep-num').outerHTML = number(); if(sounds()) Sound.tick(); }
      timer = setTimeout(step, Math.min(60,ms));
    }
    const start = () => pairs() ? ready() : run(false);
    // Play a pair again: the one on screen, or the one that is paused.
    function again(){
      if(phase==='paused'){ game.redo(game.round-1); ready(); return; }
      const i = shown, r = game.results[i];
      quitBox = UI.modal(`<div class="sheet-h"><h2>Play pair ${i+1} again?</h2><button class="sheet-x" data-x aria-label="Close">×</button></div>
        <div class="sheet-b"><p class="pep-quit">The old result (${called(r.win)} beat ${called(r.lose)}) will be deleted.</p></div>
        <div class="sheet-f"><button class="btn ghost" data-x>Keep the result</button><button class="btn primary" data-redo>Play again</button></div>`);
      quitBox.querySelector('[data-redo]').onclick = () => { UI.close(quitBox); game.redo(i); ready(); };
      quitBox.querySelector('[data-redo]').focus();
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
      const pair = game.round-1;
      last = {team:game.active,word:game.card,burned};
      game.resolve(burned);
      if(pairs() && burned){
        shown = newest = pair;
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
      quitBox = UI.modal(`<div class="sheet-h"><h2>Quit the game?</h2><button class="sheet-x" data-x aria-label="Close">×</button></div>
        <div class="sheet-b"><p class="pep-quit">The score will not be kept.</p></div>
        <div class="sheet-f"><button class="btn ghost" data-quit>Quit</button><button class="btn primary" data-x>Keep playing</button></div>`);
      quitBox.querySelector('[data-quit]').onclick = () => { UI.close(quitBox); setup(); };
      quitBox.querySelector('.sheet-f [data-x]').focus();
    }
    function act(action){
      if(phase==='live' && performance.now()>=deadline){ resolve(true); return; }
      if(action==='back'){
        if(phase==='setup') location.hash = '#home';
        else if(phase==='live') pause();
        else if(phase==='count') ready();
        else if(['ready','between','paused'].includes(phase)) askQuit();
        else setup();
        return;
      }
      if(action==='full'){
        const task = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
        task.catch(()=>UI.toast('Full screen does not work on this device.'));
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
        if(total()<least()){ UI.toast(`You need at least ${least()} players.`); return; }
        if(phase==='end'){ shuffle(); return; }              // they know the rules by now
        Words.preload(words()); phase = 'how'; draw(); window.scrollTo(0,0);
      } else if(action==='go' && phase==='how'){ shuffle();
      } else if((action==='shuffle' || action==='listed') && phase==='draw'){ listed = action==='listed'; shuffle(); }
      else if(action==='begin' && phase==='draw') start();
      else if(action==='ready' && phase==='ready') countdown();
      else if(action==='wait' && phase==='count') ready();
      else if(action==='again' && ['paused','between','end'].includes(phase)) again();
      else if(action==='rules' && phase==='setup') showRules();
      else if(action==='motion' && phase==='setup'){
        motion = moving() ? 'off' : 'on';
        try{ localStorage.setItem(MOTION,motion); }catch(e){}
        setup();
      }
      else if(action==='next' && phase==='between') start();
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
        e.target.value = lobby.setSize(value);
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
        const did = lobby.press(button.dataset);
        if(did==='refresh') recount();
        if(did==='redraw'){ setup(); if(!e.detail) find(`.pep-tabs [data-id="${CSS.escape(button.dataset.id)}"]`).focus({preventScroll:true}); }
        if(did) return;
      }
      if(button.dataset.act==='edit'){ shown = Number(button.dataset.pair); editing = true; if(phase==='ready') phase = 'between'; draw(); find('.pep-names input').focus(); return; }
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
      if(key===' ') act(({setup:'start',how:'go',draw:'begin',ready:'ready',live:'pass',between:'next',paused:'resume'})[phase]);
      if(key==='p') act(phase==='paused'?'resume':'pause');
      if(key==='a') act('reveal');
    },opts);
    document.addEventListener('visibilitychange',()=>{ if(document.hidden){ if(phase==='count') ready(); else pause(); } },opts);
    dispose = () => {
      events.abort(); clearTimeout(timer); Sound.stop(); stopVoice(); FX.clear(); UI.close(quitBox);
    };
    setup();
  }
  return {open,leave,mascot,faces:[foxy,panda],prompt,moving};
})();
