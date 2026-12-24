/* =====================================================================
   Lobby — "who is playing today?", shared by every game that calls the
   children by name: pick a class, tap who is away, draw random pairs.
   It only reads the class lists; js/classes.js edits them.
   ===================================================================== */
window.Lobby = (function(){
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  // Who is away is remembered until the page is reloaded; which class was used
  // last is remembered on this screen.
  const LAST = 'wd.pep.class', away = new Set();
  const useClass = id => { try{ localStorage.setItem(LAST,id); }catch(e){} };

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

  // One lobby per opened game. `game` is its route, to come back to after editing a class.
  function open(game){
    const classes = Store.classes();
    let last = ''; try{ last = localStorage.getItem(LAST) || ''; }catch(e){}
    let klass = classes.find(c => c.id===last) || (last==='none' ? null : classes[0]) || null, size = 13;
    const here = () => klass.pupils.filter(p => !away.has(p.id));
    const attendance = () => {
      const n = here().length, off = klass.pupils.length-n;
      return !klass.pupils.length ? 'Lớp này chưa có em nào. Bấm “Sửa danh sách” để thêm tên.' :
        off ? `<b>${n} em có mặt</b>, ${off} em vắng` : `<b>${n} em có mặt.</b> Em nào vắng thì chạm vào tên.`;
    };
    // `sum`: the game's own line about pairs or teams
    function panel(sum){
      const tab = (id,label,on) => `<button data-act="class" data-id="${esc(id)}" aria-pressed="${on}">${esc(label)}</button>`;
      return `<div class="pep-who"><h2>Hôm nay ai chơi?</h2>
        <div class="pep-tabs" role="group" aria-label="Chọn lớp">${classes.map(c=>tab(c.id,c.name,c===klass)).join('')}${classes.length ? tab('none','Không dùng tên',!klass) : ''}
          <a href="#class/new/${game}">＋ Thêm lớp</a></div>
        ${klass ? `<p class="pep-att" role="status">${attendance()}</p>
          <div class="pep-chips">${klass.pupils.map(p=>`<button data-act="away" data-id="${esc(p.id)}" aria-pressed="${!away.has(p.id)}">${esc(p.name)}</button>`).join('')}</div>
          <div class="pep-tools"><a class="btn ghost sm" href="#class/${esc(klass.id)}/${game}">${UI.icon('edit',15)} Sửa danh sách</a>
            <button class="btn ghost sm" data-act="allhere" ${here().length===klass.pupils.length?'hidden':''}>Cả lớp có mặt</button></div>` :
          `<label class="pep-size">Số học sinh<input type="number" min="3" max="60" value="${size}" data-option="size"></label>
          <p class="pep-att">${classes.length ? 'Các em được gọi theo số thứ tự.' : 'Các em được gọi theo số. Muốn gọi bằng tên thì bấm <b>Thêm lớp</b>, chỉ phải nhập một lần.'}</p>`}
        <div class="pep-split">${sum}</div></div>`;
    }
    // Refresh the numbers in place, so the names do not jump under the finger.
    function refresh(root, sum){
      root.querySelector('.pep-split').innerHTML = sum;
      if(!klass) return;
      root.querySelector('.pep-att').innerHTML = attendance();
      root.querySelector('[data-act="allhere"]').hidden = here().length===klass.pupils.length;
      root.querySelectorAll('[data-act="away"]').forEach(b => b.setAttribute('aria-pressed', !away.has(b.dataset.id)));
    }
    // A click on one of the panel's buttons: 'refresh', 'redraw' or '' (not ours)
    function press({act, id}){
      if(act==='away'){ if(!away.delete(id)) away.add(id); return 'refresh'; }
      if(act==='allhere'){ klass.pupils.forEach(p => away.delete(p.id)); return 'refresh'; }
      if(act==='class'){ klass = classes.find(c => c.id===id) || null; useClass(id); return 'redraw'; }
      return '';
    }
    return {
      panel, refresh, press, here,
      total:() => klass ? here().length : size,
      setSize(v){ size = Math.min(60,Math.max(3,Math.round(v)||13)); return size; },
      // { 1:'An', 2:'Bình' } for the pupils who are here, or null without a list
      names:() => klass ? Object.fromEntries(here().map((p,i) => [i+1,p.name])) : null,
      get klass(){ return klass; }
    };
  }
  // The page the teacher explains the game with, before anything starts:
  // a few big pictures, [art, text] each.
  const say = word => `<q lang="en">${word}</q>`;
  const steps = list => `<ol class="how-steps n${list.length}">${list.map(([art, text], i) => `<li><div class="how-art" aria-hidden="true">${art}</div><p><b>${i+1}</b><span>${text}</span></p></li>`).join('')}</ol>`;
  const explain = list => `<section class="pep-result how"><h2>Cách chơi</h2>${steps(list)}
    <div class="pep-actions"><button class="btn go lg" data-act="go">${UI.icon('play')} Bắt đầu <kbd>Space</kbd></button></div></section>`;
  return { open, useClass, pairUp, esc, say, steps, explain };
})();
