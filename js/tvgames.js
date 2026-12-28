/* =====================================================================
   TvGames — games for a TV nobody can touch. Two teams; js/party.js
   runs everything around them. To add one, write its description here and
   list it at the bottom with a tile picture: menus and routes follow.
   ===================================================================== */
window.TvGames = (function(){
  'use strict';
  const { rounds, goal, button, answer, esc } = Party;
  const [fox, panda] = Pepper.faces, say = Lobby.say, trophy = o => [fox+'<i>🏆</i>', `Đội nào được <b>${[3,5,8,10][o.goal]} điểm</b> trước là thắng.`];
  const called = [fox+panda, 'Chia <b>hai đội</b>. Mỗi lượt máy gọi tên <b>một bạn của mỗi đội</b>.'];
  const pic = w => `<div class="tv-pic" data-w="${esc(w.id)}">${Pepper.prompt(w,'picture')}</div>`;
  const rnd = n => Math.floor(Math.random()*n), clamp = (x,a,b) => Math.min(b,Math.max(a,x));
  const first = w => String(w.en).split(/[\/,(]/)[0].trim();              // "television / TV" → television
  const sayIt = 'Bạn được gọi nói từ tiếng Anh. Bấm <b>Đúng</b> bên đội nói đúng trước.';

  // "fruit" also fits an apple and "orange" is part of "orange juice": never ask the children to tell those apart
  const GENERAL = /^(fruits?|things?|objects?|food|drinks?|animals?|pets?|colou?rs?|toys?|clothes|vegetables?|furniture|numbers?|shapes?|sports?|people|person)$/i;
  function clash(a, b){
    const x = first(a).toLowerCase(), y = first(b).toLowerCase(), has = (l,s) => (' '+l+' ').includes(' '+s+' ');
    return GENERAL.test(x) || GENERAL.test(y) || has(x,y) || has(y,x) || Words.key(a)===Words.key(b);
  }

  /* 1 ---- tiles lift off a picture, one by one */
  const mystery = {
    id:'mystery', title:'Hình bí ẩn', pictures:true, music:true, gist:'Hình bị che kín, các ô mở dần. Đội nào đoán ra và nói đúng từ tiếng Anh trước thì được điểm.',
    fields:[{ key:'pace', label:'Ô mở nhanh hay chậm?', items:['Chậm · 3 giây một ô','Vừa · 2 giây một ô','Nhanh · 1 giây một ô'], value:1 }, goal],
    how:o => [called, ['<span class="how-tiles"><u>🍎</u><s></s><s></s><s></s><s></s></span>','Có một hình bị che. Các ô <b>mở dần</b>.'], [fox+say('apple!'),'Đoán ra thì <b>nói to từ tiếng Anh</b>. Sai thì đội kia nói.'], trophy(o)],
    play(t){
      const step = [3000,2000,1000][t.o.pace], N = 12;
      const count = ms => clamp(Math.floor(ms/step), 0, N);
      return rounds(t, {
        next(){
          // roughly from the edges to the middle
          const far = i => Math.hypot(i%4-1.5, (Math.floor(i/4)-1)*1.3);
          return { word:t.draw(), order:Array.from({length:N},(_,i)=>i).map(i=>[i,far(i)+Math.random()*2.5]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]) };
        },
        head:() => 'Hình gì đây?', hint:sayIt,
        main:(s,held) => ['hold', held ? 'Mở tiếp' : 'Dừng lại'],
        body:(s,open) => `<div class="tv-frame">${pic(s.word)}<div class="tv-tiles" ${open?'hidden':''}>${Array.from({length:N},(_,i)=>`<i data-k="${s.order.indexOf(i)}">${i+1}</i>`).join('')}</div></div>`,
        paint(el, s, ms){ const n = count(ms); el.querySelectorAll('.tv-tiles i').forEach(x => x.classList.toggle('off', +x.dataset.k<n)); }
      });
    }
  };

  /* 2 ---- a tiny part of a picture, slowly zooming out */
  const zoom = {
    id:'zoom', title:'Phóng to', pictures:true, music:true, gist:'Hình được phóng thật to rồi thu nhỏ dần. Đội nào nhận ra và nói đúng từ trước thì được điểm.',
    fields:[{ key:'pace', label:'Thu nhỏ trong bao lâu?', items:['Chậm · 25 giây','Vừa · 16 giây','Nhanh · 9 giây'], value:1 }, goal],
    how:o => [called, ['<span class="how-zoom">🍌</span>','Hình được <b>phóng thật to</b> nên rất khó nhận ra.'], [`<i>🍌</i>${say('banana!')}`,'Hình <b>nhỏ dần</b>. Nhận ra thì <b>nói to từ tiếng Anh</b>.'], trophy(o)],
    play(t){
      const long = [25000,16000,9000][t.o.pace];
      return rounds(t, {
        next:() => ({ word:t.draw(), x:35+rnd(31), y:35+rnd(31) }),
        head:() => 'Đây là gì?', hint:sayIt,
        main:(s,held) => ['hold', held ? 'Thu nhỏ tiếp' : 'Dừng lại'],
        body:(s,open) => `<div class="tv-frame"><div class="tv-zoom" style="transform-origin:${s.x}% ${s.y}%;${open?'':'transform:scale(9)'}">${pic(s.word)}</div></div>`,
        paint(el, s, ms){ const z = el.querySelector('.tv-zoom'), left = 1-clamp(ms/long,0,1); if(z) z.style.transform = `scale(${(1+8*left*left).toFixed(3)})`; }
      });
    }
  };

  /* 3 ---- the picture is there for a blink */
  const READY = 1500;
  const flash = {
    id:'flash', title:'Nhanh như chớp', pictures:true, gist:'Hình chỉ hiện trong nháy mắt. Đội nào nói đúng từ tiếng Anh trước thì được điểm.',
    fields:[{ key:'pace', label:'Hình hiện bao lâu?', items:['Dễ · 1 giây','Vừa · nửa giây','Khó · một phần tư giây'], value:1 }, goal],
    how:o => [called, ['<i>👀</i><i>⚡</i>','Nhìn thật kỹ. Hình <b>chớp lên một cái</b> rồi biến mất.'], [panda+say('grape!'),'Thấy gì thì <b>nói to từ tiếng Anh</b>. Chưa kịp thấy thì xem lại.'], trophy(o)],
    play(t){
      const on = [1000,500,250][t.o.pace];
      return rounds(t, {
        next:() => ({ word:t.draw() }), head:() => 'Nhìn kỹ nhé!', hint:sayIt,
        main:() => ['replay','Chớp lại'],
        body:(s,open) => `<div class="tv-frame tv-flash ${open?'on':''}">${pic(s.word)}<b data-eye>👀</b></div>`,
        paint(el, s, ms){ const f = el.querySelector('.tv-flash'); if(!f) return; f.classList.toggle('on', ms>=READY && ms<READY+on); f.querySelector('[data-eye]').textContent = ms<READY ? '👀' : '❓'; }
      });
    }
  };

  /* 4 ---- put the letters in order */
  const letters = w => first(w).toUpperCase();
  function jumble(text){
    const from = [...text].map((c,i)=>[c,i]).filter(([c]) => /[\p{L}\p{N}]/u.test(c));
    let a = from; for(let n=0; n<20 && a.map(x=>x[0]).join('')===from.map(x=>x[0]).join(''); n++) a = Words.mix(from);
    return a.map(x => x[1]);
  }
  const scramble = {
    id:'scramble', title:'Xếp chữ', gist:'Các chữ cái bị đảo lộn. Đội nào đọc đúng từ và đánh vần được trước thì được điểm.',
    fields:[{ key:'pic', label:'Có hình gợi ý không?', items:['Có hình','Không hình · khó hơn'], value:0 }, goal],
    how:o => [called, ['<span class="how-abc"><u>A</u><u>R</u><u>P</u><u>E</u></span>','Các chữ cái bị <b>đảo lộn</b>.'], [`${fox}${say('P-E-A-R, pear!')}`,'Ai tìm ra thì <b>đọc từ và đánh vần</b>.'], trophy(o)],
    play(t){
      return rounds(t, {
        next(){ const word = t.draw(), text = letters(word); return { word, text, order:jumble(text), hint:0 }; },
        head:() => 'Xếp lại thành từ gì?', hint:'Đọc đúng từ và đánh vần được thì bấm <b>Đúng</b>.',
        main:s => s.hint < s.order.length-1 ? ['hint','Gợi ý một chữ'] : null,
        act(a, s){ if(a!=='hint' || s.hint>=s.order.length-1) return false; s.hint++; return true; },
        body(s, open){
          const spots = [...s.text].map((c,i) => [c,i]), real = spots.filter(([,i]) => s.order.includes(i)).map(x => x[1]), done = new Set(open ? real : real.slice(0,s.hint));
          const row = s.text.split(' ').reduce((r, part) => { const at = r.at; r.html.push(`<span>${[...part].map((c,k) => s.order.includes(at+k) ? `<u class="${done.has(at+k)?'in':''}">${done.has(at+k)?esc(c):''}</u>` : `<em>${esc(c)}</em>`).join('')}</span>`); r.at += [...part].length+1; return r; }, { at:0, html:[] }).html.join('');
          return `<div class="tv-abc">${t.o.pic===0 || open ? pic(s.word) : ''}<div class="abc-row" lang="en" style="--n:${Math.max(...s.text.split(' ').map(x=>x.length))}">${row}</div>
            <div class="abc-pile" lang="en" style="--n:${s.order.length}" ${open?'hidden':''}>${s.order.map(i => `<u class="${done.has(i)?'used':''}">${esc(s.text[i])}</u>`).join('')}</div></div>`;
        }
      });
    }
  };

  /* 5 ---- numbered pictures: listen, then show the number with your fingers … */
  const fingers = {
    id:'fingers', title:'Nghe giơ ngón tay', gist:'Máy đọc một từ. Mỗi hình có một số, các em giơ đúng số ngón tay của hình đó.',
    fields:[{ key:'n', label:'Số hình', items:['3 hình','4 hình','5 hình'], value:1 }, { key:'show', label:'Trên thẻ hiện gì?', items:['Hình ảnh','Chữ tiếng Anh'], value:0 }, goal],
    how:o => [called, [`<i>🔊</i>${say('banana!')}`,'Mỗi hình có <b>một số</b>. Máy đọc một từ tiếng Anh.'], ['<em class="how-num">🍌<b>2</b></em><i>✌️</i>','<b>Giơ ngón tay</b> theo số của hình đúng, không nói gì cả.'], trophy(o)],
    play:t => numbered(t, { head:'Nghe rồi giơ ngón tay!', hint:'Đếm <b>một, hai, ba</b> rồi cả hai cùng giơ. Đội nào giơ đúng thì được điểm.' })
  };
  // … or run to the whiteboard, where the teacher wrote 1 2 3, and slap it
  const board = {
    id:'board', title:'Chạy đập số', gist:'Cô viết <b>1, 2, 3</b> thật to lên bảng. Máy đọc một từ, hai em chạy lên đập số của hình đó.',
    fields:[{ key:'n', label:'Số hình', items:['3 hình · dễ','4 hình','5 hình'], value:0 }, { key:'show', label:'Trên thẻ hiện gì?', items:['Hình ảnh','Chữ tiếng Anh'], value:0 },
      { key:'say', label:'Được điểm khi', items:['Đập đúng số','Đập đúng và nói từ · khó hơn'], value:0 }, goal],
    film:true,                           // a cartoon instead of the rules in pictures (js/film.js)
    play:t => numbered(t, { cls:'far', head:'Nghe rồi chạy lên đập số!',
      hint:'Hô <b>“One, two, three, go!”</b> rồi hai em mới chạy. '+(t.o.say ? 'Ai <b>đập đúng và nói đúng từ</b> trước thì được điểm.' : 'Ai <b>đập đúng số</b> trước thì được điểm.') })
  };
  function numbered(t, g){
    const n = Math.min([3,4,5][t.o.n], t.words.length);
    return rounds(t, {
      next(){
        let word, rest, tries = 0;
        do { word = t.draw(); rest = t.words.filter(w => !clash(w,word)); } while(rest.length<n-1 && ++tries<20);
        if(rest.length<n-1) rest = t.words.filter(w => Words.key(w)!==Words.key(word));
        return { word, cards:Words.mix([word, ...Words.mix(rest).slice(0,n-1).map(Words.show)]) };
      },
      speak(s){ t.say(s.word.en); t.later(() => t.say(s.word.en), 3500); },
      head:s => t.silent() ? `<small>Cô đọc to từ này:</small><span lang="en">${esc(s.word.en)}</span>` : `${UI.icon('sound',40)} ${g.head}`,
      hint:g.hint, both:true,
      main:() => t.silent() ? null : ['hear','Nghe lại'],
      body:(s,open) => `<div class="mis-grid n${n} ${g.cls||''}">${s.cards.map((w,i) => `<div class="mis-card ${open?(w===s.word?'found':'dim'):''}" data-w="${esc(w.id)}"><i class="tv-num">${i+1}</i>${t.o.show ? `<span class="pep-clue" lang="en">${esc(w.en)}</span>` : Pepper.prompt(w,'picture')}</div>`).join('')}</div>`
    });
  }

  /* 6 ---- does the word fit the picture? */
  const truth = {
    id:'truth', title:'Đúng hay sai?', gist:'Màn hình hiện một hình và một từ. Từ đó có đúng với hình không?',
    fields:[{ key:'how', label:'Các em được gì?', items:['Nhìn chữ và nghe','Chỉ nghe · khó hơn'], value:0 }, goal],
    how:o => [called, [`<i>🍎</i>${say('banana?')}`,'Có một hình và <b>một từ tiếng Anh</b>. Từ đó đúng hay sai?'], ['<i>👍</i><i>👎</i>','Đếm một, hai, ba: đúng thì <b>giơ ngón cái lên</b>, sai thì <b>chỉ xuống</b>.'], trophy(o)],
    play(t){
      let run = 0, was;
      return rounds(t, {
        next(){
          let yes = Math.random()<.5; if(yes===was && ++run>2) yes = !yes; if(yes!==was) run = 0; was = yes;    // never the same answer four times
          const word = t.draw(), other = Words.mix(t.words.filter(w => !clash(w,word)))[0];
          return { word, yes:yes || !other, said:(yes || !other ? word : other).en };
        },
        speak:s => t.say(s.said), heard:s => s.said, both:true,
        head:s => t.o.how===0 || t.silent() ? `<span lang="en">${esc(s.said)}</span> <small>đúng hay sai?</small>` : `${UI.icon('sound',40)} Nghe từ, đúng hay sai?`,
        done:s => `<b class="tv-yes ${s.yes?'':'no'}">${s.yes?'👍 Đúng:':'👎 Sai, đây là'}</b> ${answer(s.word)}`,
        hint:'Đếm <b>một, hai, ba</b> rồi cả hai cùng giơ 👍 hoặc 👎.',
        main:() => t.silent() ? null : ['hear','Nghe lại'],
        body:s => `<div class="tv-frame">${pic(s.word)}</div>`
      });
    }
  };

  /* ---- board games: one team at a time ----
     s is a plain object, so undo can put an older copy back. */
  const undoButton = t => t.undoable ? button('undo','Hoàn tác') : '';
  const judge = (t, s) => (s.shown ? '' : button('show','Xem đáp án','A')) + button('wrong','Sai, đổi lượt','X') + button('right','Đúng','Space','go lg');

  /* 7 ---- noughts and crosses */
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const tictac = {
    id:'tictac', title:'Cờ ca-rô', least:4, gist:'Chín ô, mỗi ô một hình. Nói đúng từ thì chiếm được ô. Ba ô thẳng hàng là thắng.',
    fields:[{ key:'show', label:'Trên ô hiện gì?', items:['Hình ảnh','Nghĩa tiếng Việt'], value:0 }],
    how:() => [called, ['<i>☝️</i>'+say('Five!'),'Đến lượt đội nào thì bạn được gọi <b>chọn một số</b>.'], [fox+say('apple!'),'<b>Nói đúng từ</b> thì chiếm ô đó. Nói sai thì mất lượt.'], [`<span class="how-three">${fox}${fox}${fox}</span>`,'Có <b>ba ô thẳng hàng</b> là thắng: ngang, dọc hoặc chéo.']],
    play(t){
      let s = { cells:Array.from({length:9},() => ({ w:t.draw(), own:-1 })), on:0, at:-1, shown:false, line:null };
      const face = (w,cls) => t.o.show ? `<span class="pep-clue">${esc(w.vi || w.en)}</span>` : Pepper.prompt(w,'picture');
      const pass = () => { s.on = 1-s.on; if(s.on===0) t.call(); s.at = -1; s.shown = false; };
      return {
        view(){
          const c = s.at<0 ? null : s.cells[s.at];
          return { on:s.line ? s.line.own : s.on, won:s.line?.own,
            head:s.line ? 'Ba ô thẳng hàng!' : c ? (s.shown ? answer(c.w) : `Ô số ${s.at+1}: từ tiếng Anh là gì?`) : `Mời <b>${t.who(s.on)}</b> chọn một số`,
            body:c && !s.line ? `<div class="tv-frame" data-w="${esc(c.w.id)}"><div class="tv-pic">${face(c.w)}</div></div>` :
              `<div class="tv-board">${s.cells.map((x,i) => `<button data-do="pick" data-v="${i}" data-w="${esc(x.w.id)}" class="mis-card ${x.own>=0?'own o'+x.own:''} ${s.line?.at.includes(i)?'found':''}" ${x.own>=0||s.line?'disabled':''} aria-label="Ô ${i+1}">${x.own>=0 ? Pepper.faces[x.own] : `<i class="tv-num">${i+1}</i>${face(x.w)}`}</button>`).join('')}</div>`,
            hint:s.line ? '' : c ? 'Nói đúng thì chiếm ô, nói sai thì đến lượt đội kia.' : 'Các em nói số, cô bấm phím số <b>1–9</b> hoặc bấm vào ô.',
            foot:s.line ? undoButton(t) + button('finish','Xem kết quả','Space','go lg') : c ? button('close','Chọn ô khác') + judge(t,s) : undoButton(t) };
        },
        key:k => s.line ? (k==='Space' ? ['finish'] : null) : s.at<0 ? (/^[1-9]$/.test(k) ? ['pick',k-1] : null) : k==='Space' ? ['right'] : k==='X' ? ['wrong'] : k==='A' ? ['show'] : null,
        act(a, v){
          const c = s.cells[s.at];
          if(a==='pick' && s.at<0 && !s.line && s.cells[v]?.own<0) s.at = +v;
          else if(a==='close' && c) { s.at = -1; s.shown = false; }
          else if(a==='show' && c){ s.shown = true; t.say(c.w.en); }
          else if(a==='hear' && c) { t.say(c.w.en); return; }
          else if(a==='right' && c && !s.line){
            t.keep(s); c.own = s.on; t.say(c.w.en); t.add(s.on,1);
            const line = LINES.find(l => l.every(i => s.cells[i].own===s.on));
            if(line) s.line = { at:line, own:s.on }; else if(s.cells.every(x => x.own>=0)){ t.redraw(); t.end({ winner:-1, unit:'ô' }); return; } else pass();
          }
          else if(a==='wrong' && c){ t.keep(s); c.w = t.draw(); if(t.sounds()) Sound.no(); pass(); }
          else if(a==='undo' && t.undoable) s = t.undo();
          else if(a==='finish' && s.line){ t.end({ winner:s.line.own, unit:'ô' }); return; }
          else return;
          t.redraw();
        }
      };
    }
  };

  /* 8 ---- lettered boxes with a present behind the word */
  const GIFTS = [1,2,'x2',1,3,'boom',2,'swap',1,2,5,'boom',3,1,'x2',2];
  const GIFT = { 1:['⭐','+1 điểm'], 2:['⭐⭐','+2 điểm'], 3:['⭐⭐⭐','+3 điểm'], 5:['🏆','+5 điểm!'], x2:['🚀','Nhân đôi điểm!'], boom:['💣','Bom nổ, mất 2 điểm'], swap:['🔄','Hai đội đổi điểm cho nhau!'] };
  const lucky = {
    id:'lucky', title:'Ô quà may mắn', gist:'Chọn một ô, nói đúng từ thì mở được quà: thêm điểm, nhân đôi, đổi điểm hoặc trúng bom!',
    fields:[{ key:'n', label:'Số ô quà', items:['8 ô','12 ô','16 ô'], value:1 }, { key:'show', label:'Câu hỏi hiện gì?', items:['Hình ảnh','Nghĩa tiếng Việt'], value:0 }],
    how:() => [called, ['<span class="how-abc"><u>A</u><u>B</u><u>C</u></span>','Bạn được gọi <b>chọn một chữ cái</b>.'], [`<em>🍇</em>${say('grape!')}`,'<b>Nói đúng từ</b> thì được mở quà. Nói sai thì mất lượt.'], ['<i>🎁</i><i>💣</i>','Quà có thể là <b>điểm, nhân đôi, đổi điểm</b> hoặc <b>bom</b>. Hết ô, đội nhiều điểm hơn thắng.']],
    play(t){
      const n = [8,12,16][t.o.n];
      let s = { boxes:Words.mix(GIFTS.slice(0,n)).map(g => ({ g, w:t.draw(), open:false })), on:0, at:-1, shown:false, gift:false };
      const name = i => String.fromCharCode(65+i);
      const pass = () => { s.on = 1-s.on; if(s.on===0) t.call(); s.at = -1; s.shown = s.gift = false; };
      return {
        view(){
          const b = s.at<0 ? null : s.boxes[s.at], left = s.boxes.filter(x => !x.open).length;
          return { on:s.on, won:s.gift && !['boom'].includes(b.g) ? s.on : undefined,
            head:s.gift ? answer(b.w) : b ? (s.shown ? answer(b.w) : `Ô ${name(s.at)}: từ tiếng Anh là gì?`) : `Mời <b>${t.who(s.on)}</b> chọn một ô`,
            body:s.gift ? `<div class="tv-gift"><i>${GIFT[b.g][0]}</i><strong>${GIFT[b.g][1]}</strong></div>` :
              b ? `<div class="tv-frame" data-w="${esc(b.w.id)}"><div class="tv-pic">${t.o.show ? `<span class="pep-clue">${esc(b.w.vi || b.w.en)}</span>` : Pepper.prompt(b.w,'picture')}</div></div>` :
              `<div class="tv-boxes n${n}">${s.boxes.map((x,i) => `<button data-do="pick" data-v="${i}" class="${x.open?'open':''}" ${x.open?'disabled':''} aria-label="Ô ${name(i)}">${x.open ? GIFT[x.g][0] : name(i)}</button>`).join('')}</div>`,
            hint:s.gift ? '' : b ? 'Nói đúng thì mở quà, nói sai thì đến lượt đội kia.' : `Các em đọc chữ cái, cô bấm phím chữ đó hoặc bấm vào ô. Còn <b>${left} ô</b>.`,
            foot:s.gift ? undoButton(t) + button('go', left ? 'Tiếp tục' : 'Xem kết quả','Space','go lg') : b ? button('close','Chọn ô khác') + judge(t,s) : undoButton(t) + button('stop','Kết thúc sớm') };
        },
        key:k => s.gift ? (k==='Space' ? ['go'] : null) : s.at<0 ? (/^[A-Z]$/.test(k) && k.charCodeAt(0)-65<n ? ['pick',k.charCodeAt(0)-65] : null) : k==='Space' ? ['right'] : k==='X' ? ['wrong'] : k==='A' ? ['show'] : null,
        act(a, v){
          const b = s.boxes[s.at];
          if(a==='pick' && s.at<0 && s.boxes[v] && !s.boxes[v].open) s.at = +v;
          else if(a==='close' && b && !s.gift){ s.at = -1; s.shown = false; }
          else if(a==='show' && b){ s.shown = true; t.say(b.w.en); }
          else if(a==='hear' && b){ t.say(b.w.en); return; }
          else if(a==='right' && b && !s.gift){
            t.keep(s); s.gift = b.open = true; t.say(b.w.en);
            const i = s.on, [x,y] = t.score;
            if(b.g==='boom'){ t.add(i,-2); if(t.sounds()) Sound.boom(); } else if(b.g==='swap'){ t.set(y,x); if(t.sounds()) Sound.ok(); } else t.add(i, b.g==='x2' ? Math.max(2,t.score[i]) : b.g);
          }
          else if(a==='wrong' && b && !s.gift){ t.keep(s); b.w = t.draw(); if(t.sounds()) Sound.no(); pass(); }
          else if(a==='go' && s.gift){ if(s.boxes.every(x => x.open)){ t.end(); return; } pass(); }
          else if(a==='undo' && t.undoable) s = t.undo();
          else if(a==='stop' && s.at<0){ t.end(); return; }
          else return;
          t.redraw();
        }
      };
    }
  };

  /* 9 ---- one pupil turns away from the TV, the team acts the words out */
  const back = {
    id:'back', title:'Quay lưng đoán từ', gist:'Một bạn đứng quay lưng lại tivi. Đội diễn tả để bạn đoán được càng nhiều từ càng tốt.',
    fields:[{ key:'secs', label:'Mỗi lượt', items:['30 giây','45 giây','60 giây','90 giây'], value:1 }, { key:'times', label:'Mỗi đội chơi', items:['1 lượt','2 lượt','3 lượt','4 lượt','5 lượt','6 lượt'], value:2 }],
    how:o => [[fox+panda,'Chia <b>hai đội</b>, lần lượt mỗi đội cử một bạn lên.'], ['<i>📺</i><i>🙈</i>','Bạn đó đứng <b>quay lưng lại tivi</b>, không được nhìn.'], ['<i>🙆</i>'+say('It is yellow!'),'Cả đội <b>diễn tả</b> bằng động tác hoặc tiếng Anh, <b>không được nói từ đó</b>.'], [`<i>⏱️</i>${say('banana!')}`,`Mỗi từ đoán đúng được <b>1 điểm</b>. Mỗi lượt ${[30,45,60,90][o.secs]} giây.`]],
    play(t){
      const long = [30,45,60,90][t.o.secs]*1000, turns = (t.o.times+1)*2;
      let phase = 'ready', n = 0, word, got = [], until = 0, left = long, timer, sec;
      const on = () => n%2, rest = () => phase==='run' ? Math.max(0,until-performance.now()) : left;
      function tick(){
        clearTimeout(timer); if(phase!=='run') return;
        const ms = rest(), c = t.find('.tv-clock');
        if(ms<=0){ phase = 'done'; left = 0; if(t.sounds()) Sound.boom(); t.redraw(); return; }
        if(c){ const x = Math.ceil(ms/1000); if(x!==sec){ sec = x; c.textContent = x; c.classList.toggle('low',x<=5); if(x<=5 && t.sounds()) Sound.tick(); } }
        timer = setTimeout(tick, Math.min(100,ms));
      }
      const pause = () => { if(phase!=='run') return; left = rest(); phase = 'held'; clearTimeout(timer); };
      const mark = ok => { got.push([word, ok]); word = t.draw(); if(ok) t.add(on(),1); };
      return {
        view(){
          const good = got.filter(x => x[1]).length;
          if(phase==='ready') return { on:on(), head:`Mời <b>${t.who(on())}</b> lên bảng`, body:'<div class="tv-gift"><i>📺 🙈</i><strong>Đứng quay lưng lại tivi</strong></div>', hint:'Bạn ấy quay lưng rồi hãy bấm bắt đầu, để không nhìn thấy từ.', foot:button('run','Bắt đầu tính giờ','Space','go lg') };
          if(phase==='done') return { on:on(), won:good ? on() : undefined, head:`Hết giờ! Đoán đúng ${good} từ`, body:`<ul class="tv-got">${got.map(([w,ok]) => `<li class="${ok?'ok':''}"><b lang="en">${esc(w.en)}</b> ${esc(w.vi)}</li>`).join('') || '<li>Chưa đoán được từ nào.</li>'}</ul>`,
            hint:'Chấm nhầm thì sửa điểm ở đây.', foot:button('minus','Bớt 1 điểm') + button('plus','Thêm 1 điểm') + button('next', n+1<turns ? 'Lượt tiếp theo' : 'Xem kết quả','Space','go lg') };
          const held = phase==='held';
          return { on:on(), head:`<b class="tv-clock ${rest()<=5000?'low':''}">${Math.ceil(rest()/1000)}</b><span>${good} từ</span>`,
            body:held ? '<div class="tv-gift"><strong>Đang tạm dừng</strong></div>' : `<div class="tv-frame">${pic(word)}</div><div class="tv-word" lang="en">${esc(word.en)}</div>`,
            hint:held ? '' : 'Diễn tả bằng động tác hoặc tiếng Anh. Lỡ nói ra từ đó thì bấm Bỏ qua.',
            foot:held ? button('run','Tiếp tục','Space','go lg') : button('hold','Tạm dừng','P') + button('skip','Bỏ qua','→') + button('right','Đoán đúng','Space','go lg') };
        },
        key:k => phase==='run' ? (k==='Space' ? ['right'] : k==='Right' ? ['skip'] : k==='P' ? ['hold'] : null) : k==='Space' ? [phase==='done' ? 'next' : 'run'] : null,
        act(a){
          if(a==='run' && (phase==='ready' || phase==='held')){ if(phase==='ready'){ word = t.draw(); got = []; left = long; } phase = 'run'; sec = 0; until = performance.now()+left; }
          else if((a==='right' || a==='skip') && phase==='run'){ if(rest()<=0){ tick(); return; } mark(a==='right'); }
          else if(a==='hold') pause();
          else if((a==='plus' || a==='minus') && phase==='done') t.add(on(), a==='plus' ? 1 : -1);
          else if(a==='next' && phase==='done'){ if(++n>=turns){ t.end(); return; } if(n%2===0) t.call(); phase = 'ready'; left = long; }
          else return;
          t.redraw(); tick();
        },
        pause(){ if(phase==='run'){ pause(); t.redraw(); } },
        stop(){ clearTimeout(timer); }
      };
    }
  };

  /* 10 ---- guess the word letter by letter before the balloons are gone */
  const LIVES = 6;
  const balloons = {
    id:'balloons', title:'Bong bóng chữ', gist:'Hai đội thay nhau đoán từng chữ cái. Đoán sai thì một quả bóng nổ. Đừng để nổ hết!',
    fields:[{ key:'pic', label:'Có hình gợi ý không?', items:['Có hình','Không hình · khó hơn'], value:0 }, { key:'n', label:'Số từ', items:['4 từ','6 từ','8 từ','10 từ'], value:1 }],
    how:() => [called, ['<span class="how-abc"><u>P</u><u></u><u></u><u>R</u></span>','Mỗi ô trống là <b>một chữ cái</b>. Đến lượt thì đọc một chữ, ví dụ “A”.'], ['<i>🎈</i><i>💥</i>','Có chữ đó: <b>1 điểm</b> và đoán tiếp. Không có: <b>một quả bóng nổ</b>, đến lượt đội kia.'], [`${panda}${say('Pear!')}`,'Biết cả từ thì <b>nói luôn</b>: thêm <b>3 điểm</b>.']],
    play(t){
      const total = [4,6,8,10][t.o.n], isLetter = c => /[A-Z]/.test(c);
      const fresh = on => { const w = t.draw(); return { w, text:letters(w).normalize('NFD').replace(/[\u0300-\u036f]/g,''), used:[], lives:LIVES, on, n:0, over:'' }; };
      let s = fresh(0);
      const hidden = () => [...s.text].some(c => isLetter(c) && !s.used.includes(c));
      const finish = how => { s.over = how; t.say(s.w.en); };
      const pass = () => { s.on = 1-s.on; t.call(); };
      return {
        view(){
          return { on:s.on, won:s.over==='won'?s.on:undefined, cls:s.over?'reveal':'',
            head:s.over ? answer(s.w) : `<span class="tv-lives" aria-label="Còn ${s.lives} quả bóng">${Array.from({length:LIVES},(_,i)=>`<i class="${i<s.lives?'':'pop'}">${i<s.lives?'🎈':'💥'}</i>`).join('')}</span><small>Từ ${s.n+1}/${total}</small>`,
            body:`<div class="tv-abc">${t.o.pic===0 || s.over ? pic(s.w) : ''}<div class="abc-row" lang="en" style="--n:${Math.max(...s.text.split(' ').map(x=>x.length))}">${s.text.split(' ').map(part => `<span>${[...part].map(c => { const seen = s.used.includes(c); return isLetter(c) ? `<u class="${seen?'in':s.over?'miss':''}">${seen||s.over?c:''}</u>` : `<em>${esc(c)}</em>`; }).join('')}</span>`).join('')}</div>
              <div class="abc-keys" lang="en" ${s.over?'hidden':''}>${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => `<button data-do="letter" data-v="${c}" class="${s.used.includes(c) ? (s.text.includes(c)?'yes':'no') : ''}" ${s.used.includes(c)?'disabled':''}>${c}</button>`).join('')}</div></div>`,
            hint:s.over==='won' ? `<b>${t.team(s.on)}</b> đã tìm ra từ!` : s.over ? (s.over==='lost' ? 'Bóng nổ hết rồi! Xem từ đúng nhé.' : 'Xem từ đúng nhé.') : `Đến lượt <b>${t.who(s.on)}</b>. Các em đọc chữ cái, cô gõ chữ đó trên bàn phím.`,
            foot:s.over ? undoButton(t) + button('next', s.n+1<total ? 'Từ tiếp theo' : 'Xem kết quả','Space','go lg') : undoButton(t) + button('give','Xem đáp án') + button('whole','Nói đúng cả từ: +3','Space','go lg') };
        },
        key:k => s.over ? (k==='Space' ? ['next'] : null) : /^[A-Z]$/.test(k) ? ['letter',k] : k==='Space' ? ['whole'] : null,
        act(a, v){
          if(a==='letter' && !s.over && !s.used.includes(v)){
            t.keep(s); s.used.push(v);
            const hits = [...s.text].filter(c => c===v).length;
            if(hits){ t.add(s.on,1); if(!hidden()) finish('won'); }
            else { s.lives--; if(t.sounds()) Sound.no(); if(!s.lives) finish('lost'); else pass(); }
          }
          else if(a==='whole' && !s.over){ t.keep(s); t.add(s.on,3); s.used = [...new Set(s.used.concat([...s.text].filter(isLetter)))]; finish('won'); }
          else if(a==='give' && !s.over){ t.keep(s); finish('shown'); }
          else if(a==='hear' && s.over){ t.say(s.w.en); return; }
          else if(a==='next' && s.over){ if(s.n+1>=total){ t.end(); return; } const n = s.n+1, on = 1-s.on; s = fresh(on); s.n = n; t.call(); }
          else if(a==='undo' && t.undoable) s = t.undo();
          else return;
          t.redraw();
        }
      };
    }
  };

  /* ---- tiles for the menus: [game, line, dark, light, picture] ---- */
  const art = inner => `<svg viewBox="0 0 320 150" aria-hidden="true">${inner}</svg>`;
  const ink = 'stroke="#1e2340" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  const box = (x,y,w,h,fill,more) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" ${ink} ${more||''}/>`;
  const txt = (x,y,size,s,fill) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="800" fill="${fill||'#1e2340'}">${s}</text>`;
  const apple = (x,y,k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-18C-9-29-34-26-34 3c0 21 15 34 25 34 5 0 6-2 9-2s4 2 9 2c10 0 25-13 25-34C34-26 9-29 0-18Z" fill="#ff4d4d" ${ink}/><path d="M0-18c0-9 3-14 8-18" fill="none" ${ink}/></g>`;
  const mini = (x,y,k,i) => `<g transform="translate(${x} ${y}) scale(${k})">${Pepper.faces[i].replace(/<svg[^>]*>|<\/svg>/g,'')}</g>`;
  const tiles = [
    [mystery,'Các ô mở dần, đoán xem hình gì.','#5b2a86','#b57be6', art(`${box(100,12,120,126,'#fff')}${apple(160,78,1.25)}${[[100,12],[160,12],[100,75]].map(([x,y],i)=>box(x,y,60,63,['#ffd45e','#8f5cc4','#8f5cc4'][i])).join('')}${txt(130,57,40,'?')}`)],
    [zoom,'Hình phóng thật to rồi nhỏ dần.','#0b5a75','#4cc3e6', art(`<path d="m196 100 40 36" fill="none" stroke="#1e2340" stroke-width="20" stroke-linecap="round"/><circle cx="152" cy="68" r="56" fill="#fff" ${ink}/><clipPath id="tvz"><circle cx="152" cy="68" r="52"/></clipPath><g clip-path="url(#tvz)">${apple(176,96,2.3)}</g>`)],
    [flash,'Hình chỉ hiện trong nháy mắt.','#8a5a00','#ffc93d', art(`<path d="M176 8 112 84h38l-16 58 72-82h-42Z" fill="#fff" ${ink}/><path d="M62 40l24 12M52 80h26M258 40l-24 12M268 80h-26" fill="none" ${ink}/>`)],
    [scramble,'Xếp chữ cái thành từ đúng.','#1d5b39','#6bcf8e', art(['A','R','P','E'].map((c,i)=>`<g transform="translate(${64+i*64} ${i%2?84:68}) rotate(${[-9,7,-5,10][i]})">${box(-27,-30,54,60,'#fff')}${txt(0,15,42,c)}</g>`).join(''))],
    [board,'Nghe từ, chạy lên bảng đập đúng số.','#17614a','#7fdcb0', art(`${box(24,14,206,116,'#fff')}${txt(62,90,56,'1')}${txt(125,90,56,'2','#d92d4b')}${txt(190,90,56,'3')}<g transform="translate(124 50) rotate(-14 50 56) scale(.92)">${Slap.hand.replace(/<svg[^>]*>|<\/svg>/g,'')}</g><path d="M252 34l12-12M268 62h18" fill="none" ${ink}/>`)],
    [fingers,'Nghe từ, giơ số ngón tay của hình đúng.','#8f1549','#ff8fb6', art(`<g transform="translate(116 14) scale(1.1)"><path d="M28 62 16 18a8 8 0 0 1 15-4l12 36 4-42a8 8 0 0 1 16 1l-2 47c12 2 18 9 17 21-1 24-14 33-31 33-19 0-29-14-32-29-2-10 5-18 13-19Z" fill="#ffd0a1" ${ink}/></g>${box(212,22,54,54,'#fff')}${txt(239,64,42,'2')}<path d="M52 60h12l18-15v52L64 82H52Z" fill="#fff" ${ink}/>`)],
    [truth,'Từ này có đúng với hình không?','#274690','#8fb4ff', art(`<circle cx="104" cy="75" r="46" fill="#4cc37f" ${ink}/><path d="m83 76 15 16 28-33" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="216" cy="75" r="46" fill="#ff6b6b" ${ink}/><path d="m199 58 34 34m0-34-34 34" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/>`)],
    [tictac,'Nói đúng từ để chiếm ô, ba ô là thắng.','#8a3a12','#ffb07a', art(`${box(95,8,130,134,'#fff')}<path d="M138 12v126M182 12v126M99 53h122M99 97h122" ${ink}/>${mini(99,16,.31,0)}${mini(142,60,.31,0)}${mini(186,103,.31,0)}${mini(186,16,.31,1)}${mini(99,103,.31,1)}`)],
    [lucky,'Mở ô nhận quà, coi chừng trúng bom!','#9c1f1f','#ff9a8f', art(`${box(104,60,112,78,'#ffd45e')}${box(94,40,132,30,'#ffe9a8')}<path d="M160 40v98" stroke="#d92d4b" stroke-width="18"/><path d="M160 38c-46 0-48-34-22-30 14 2 20 16 22 30 2-14 8-28 22-30 26-4 24 30-22 30Z" fill="#ff5d78" ${ink}/>`)],
    [back,'Quay lưng lại tivi, nhìn bạn diễn tả mà đoán.','#33407a','#a5b4fc', art(`${box(40,14,140,92,'#1e2340')}<rect x="52" y="26" width="116" height="68" rx="6" fill="#fff"/>${apple(110,60,.75)}<path d="M84 132h52M110 108v22" ${ink}/><circle cx="238" cy="58" r="26" fill="#5a2f14" ${ink}/><path d="M196 142c0-34 18-52 42-52s42 18 42 52Z" fill="#ff8f3f" ${ink}/>`)],
    [balloons,'Đoán từng chữ trước khi bóng nổ hết.','#0f5f63','#7fe0d4', art(`${[[96,'#ff5d78','A'],[160,'#ffd45e','B'],[224,'#8fb4ff','C']].map(([x,c,l],i)=>`<path d="M${x} ${98-(i%2)*14}q8 20-2 46" fill="none" ${ink}/><ellipse cx="${x}" cy="${60-(i%2)*14}" rx="29" ry="37" fill="${c}" ${ink}/>${txt(x,74-(i%2)*14,38,l)}`).join('')}`)]
  ];
  const games = Object.fromEntries(tiles.map(([g]) => [g.id, g]));
  return {
    has:id => Object.hasOwn(games, id),
    open:(root, id, setId) => Party.open(root, setId, games[id]),
    // entries for js/games.js
    list:tiles.map(([g, text, dark, light, picture]) => ({ id:g.id, byName:true, cls:'tvg', title:g.title, text, dark, light, art:() => picture,
      play(setId){ location.hash = '#' + g.id + (setId ? '/' + setId : ''); } }))
  };
})();
