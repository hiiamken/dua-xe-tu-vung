/* =====================================================================
   Film — the cartoon that shows the children how "Chạy đập số" is played.
   The whole picture is a function of the time: paint(ms) can draw any
   moment, so it can be replayed, or saved as a video frame by frame.
     Film.page()            → the "Cách chơi" screen
     Film.start(box, opts)  → runs it; opts: { say(text), ok(), no(), muted(), volume,
                              talk (they also have to say the word), moving }
   ===================================================================== */
window.Film = (function(){
  'use strict';
  const END = 46000, ink = '#1e2340';
  const clamp = x => Math.min(1, Math.max(0, x)), ease = x => { x = clamp(x); return x*x*(3-2*x); };
  const part = (ms, from, to) => clamp((ms-from)/(to-from));
  const bump = (ms, from, long) => Math.sin(Math.PI*part(ms, from, from+long));          // 0 → 1 → 0
  const pop = (ms, from) => { const x = part(ms, from, from+380); return x<=0 ? 0 : x<.7 ? x/.7*1.18 : 1.18-(x-.7)/.3*.18; };

  // when the teacher is speaking: the story, and the count
  const speaks = [[600,2800],[4400,5700],[8900,11200],[12350,14000],[15300,17500],[18000,20900],[21000,23000],[23450,25800],[26900,28600],[28700,30200],[33400,34800],[37500,39700]];
  // [from, the step's picture, the line under the scene, the same when the word has to be said too]
  const lines = [
    [0, '🎉', 'Chạy đập số! Chơi sao ta?'],
    [3400, '👂', '1. Nghe cho kỹ nha!'],
    [8800, '👀', '2. Tìm hình! Đó là trái gì ta?'],
    [12200, '👀', 'Trái chuối! Số 2!'],
    [15200, '✋', '3. Chờ cô đếm rồi mới chạy nha!'],
    [20900, '🏃', '4. Chạy lên bảng, đập số 2!', '4. Đập đúng, rồi nói to từ đó!'],
    [23700, '🙈', 'Ủa, sai rồi! Đập lại nha!'],
    [25700, '⭐', 'Đúng rồi! Được 1 điểm!'],
    [28600, '📣', 'Cả lớp cùng nói to nha!'],
    [33200, '👂', 'Chơi thêm lần nữa nha!'],
    [37500, '👀', 'Trái táo! Số 1!'],
    [39200, '🏃', 'Chạy lên, đập số 1!'],
    [41400, '⭐', 'Đúng rồi! Được 1 điểm!'],
    [42700, '📣', 'Cả lớp cùng nói to nha!']
  ];
  const COUNT = [[18000,'One'],[18800,'Two'],[19600,'Three'],[20400,'GO!'],[39200,'GO!']];
  // what the computer says when the recording cannot be played
  const cues = [[6100,'say','banana'],[7500,'say','banana'],[18000,'say','one'],[18800,'say','two'],[19600,'say','three'],[20400,'say','go!'],[23100,'no'],[25700,'ok'],[30200,'say','banana!'],
    [35400,'say','apple'],[36500,'say','apple'],[39200,'say','go!'],[41400,'ok'],[42800,'say','apple!']];
  // a round: the card asked for, when it lights up, when its number flies to the whiteboard, when it is slapped, and when all is quiet again
  const rounds = [{ card:1, lit:12300, fly:13500, hit:25700, out:33200 }, { card:0, lit:37500, fly:37900, hit:41400, out:END+1 }];
  const heard = [[6100,1100,'banana!'],[7500,1200,'banana!'],[35400,1000,'apple!'],[36500,950,'apple!']];

  const cards = [['🍎',118],['🍌',290],['🍇',462]], spots = [800,960,1120], HOME = { fox:338, panda:470 }, KID = .9;
  const kid = (id, face, shirt) => `<g data-k="${id}"><ellipse cx="0" cy="2" rx="52" ry="9" fill="#0002"/>
      ${[0,1,2].map(i => `<circle data-k="${id}-d${i}" fill="#fff" opacity=".8"/>`).join('')}
      <g fill="none" stroke="${ink}" stroke-width="15" stroke-linecap="round"><path data-k="${id}-l1"/><path data-k="${id}-l2"/></g>
      <g data-k="${id}-top"><path data-k="${id}-a1" fill="none" stroke="${shirt}" stroke-width="17" stroke-linecap="round"/>
        <rect x="-33" y="-122" width="66" height="78" rx="24" fill="${shirt}" stroke="${ink}" stroke-width="4"/>
        <path data-k="${id}-a2" fill="none" stroke="${shirt}" stroke-width="17" stroke-linecap="round"/><circle data-k="${id}-h" r="12" fill="#ffe3c2" stroke="${ink}" stroke-width="4"/>
        <g data-k="${id}-head"><g transform="translate(-63 -224) scale(1.05)">${face.replace(/<svg[^>]*>|<\/svg>/g,'')}<ellipse data-k="${id}-m" cx="60" cy="93" fill="#8d1f3c" stroke="${ink}" stroke-width="3"/></g></g>
        <g data-k="${id}-z" font-size="38" text-anchor="middle">${[0,1,2].map(i => `<text data-k="${id}-z${i}">⭐</text>`).join('')}</g></g></g>`;
  const teacher = `<path d="M96 562V326" stroke="#7b7f99" stroke-width="5" fill="none"/>
      <g transform="translate(140 566)"><g data-k="t-body">
        <path d="M-52-104C-56-172 56-172 52-104L58-30Q0-6-58-30Z" fill="#4a2a1c" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M-12-70h24v26h-24Z" fill="#f3c19c"/><path d="M-56 4C-60-42-36-54-12-55L0-42 12-55C36-54 60-42 56 4Z" fill="#ff7f9c" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>
        <g data-k="t-head"><ellipse cy="-101" rx="38" ry="41" fill="#ffd9b8" stroke="${ink}" stroke-width="4"/>
          <path d="M-41-98C-42-152 42-152 41-98C30-106 12-116 4-131C-6-114-26-104-41-98Z" fill="#4a2a1c" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>
          <g data-k="t-eyes" fill="${ink}"><circle cx="-15" cy="-94" r="4.5"/><circle cx="15" cy="-94" r="4.5"/></g>
          <g fill="#fff3" stroke="${ink}" stroke-width="3"><circle cx="-15" cy="-94" r="12"/><circle cx="15" cy="-94" r="12"/><path d="M-3-94h6"/></g>
          <g fill="#ff9db0"><circle cx="-26" cy="-79" r="5"/><circle cx="26" cy="-79" r="5"/></g>
          <path data-k="t-smile" d="M-9-77q9 9 18 0" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/><ellipse data-k="t-mouth" cy="-75" rx="8" ry="6" fill="#8d1f3c" stroke="${ink}" stroke-width="3"/></g></g>
        ${['l','r'].map(k => `<path data-k="t-a${k}" fill="none" stroke="${ink}" stroke-width="23" stroke-linecap="round" stroke-linejoin="round"/><path data-k="t-b${k}" fill="none" stroke="#ff7f9c" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><circle data-k="t-h${k}" r="10" fill="#ffd9b8" stroke="${ink}" stroke-width="3.5"/>`).join('')}
        <path d="M-52-58h104l8 60h-120Z" fill="#c9cee6" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/><path d="m0-42 4.5 9 10 1.5-7 7 1.5 10-9-4.5-9 4.5 1.5-10-7-7 10-1.500Z" fill="#fff"/>
        <rect x="-122" y="2" width="244" height="16" rx="5" fill="#b9793f" stroke="${ink}" stroke-width="4"/><path d="M-110 18h220v72h-220Z" fill="#d99a5b" stroke="${ink}" stroke-width="4"/><rect x="-92" y="34" width="184" height="40" rx="6" fill="#c98645"/>
        <g transform="translate(92 0)"><path d="M-10-2-13-26h26L10-2Z" fill="#4cc3e6" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-5-26-9-46M4-26 8-50" stroke="#ffb02e" stroke-width="5" stroke-linecap="round"/></g></g>`;
  const at = (id, x, y, inner) => `<g data-k="${id}" data-x="${x}" data-y="${y}">${inner}</g>`;
  const bubble = (id, x, y, w, text, tail) => at(id, x, y, `<path d="${tail}" fill="#fff" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>
      <rect x="${-w/2}" y="-42" width="${w}" height="84" rx="30" fill="#fff" stroke="${ink}" stroke-width="5"/><path d="${tail}" fill="#fff"/>
      <text class="film-big" y="17" font-size="50" data-k="${id}-t">${text}</text>`);
  const tag = n => `<circle r="31" fill="${ink}"/><text class="film-big" y="15" font-size="44" fill="#fff">${n}</text>`;
  const burst = (r1, r2, n) => Array.from({length:n*2},(_,i) => { const r = i%2 ? r2 : r1, a = Math.PI*i/n; return `${(Math.cos(a)*r).toFixed(1)},${(Math.sin(a)*r).toFixed(1)}`; }).join(' ');
  const paper = Array.from({length:46},(_,i) => ({ x:(i*283)%1280, v:.16+(i*37%50)/330, w:i*1.7, c:['#ff5d78','#ffd45e','#4cc37f','#4cc3e6','#8f7bf0'][i%5], late:(i*211)%900 }));

  function picture(){
    const [fox, panda] = Pepper.faces;
    return `<svg class="film-svg" viewBox="0 0 1280 720" role="img" aria-label="Phim hướng dẫn: nghe từ, tìm số của hình đúng, chờ đếm rồi chạy lên bảng đập số đó">
      <rect width="1280" height="720" fill="#fff1d6"/><rect y="520" width="1280" height="200" fill="#eebf8c"/><rect y="514" width="1280" height="9" fill="#c98f58"/>
      <path d="M640 14Q960 74 1280 14" fill="none" stroke="${ink}" stroke-width="3"/>${Array.from({length:11},(_,i) => { const x = 672+i*58, u = (x-640)/640, y = 14+120*u*(1-u); return `<path d="M${x-17} ${y.toFixed(1)}h34l-17 32Z" fill="${['#ff5d78','#ffd45e','#4cc37f','#4cc3e6','#8f7bf0'][i%5]}"/>`; }).join('')}
      ${at('tv', 333, 174, `<rect x="-305" y="-150" width="610" height="300" rx="22" fill="${ink}"/><rect x="-291" y="-136" width="582" height="272" rx="12" fill="#5648c4"/>`)}
      ${cards.map(([e,x],i) => at('card'+i, x+43, 176, `<rect x="-78" y="-112" width="156" height="224" rx="20" fill="#fff" stroke="#fff" stroke-width="10" data-k="edge${i}"/>
        <text y="66" font-size="112" text-anchor="middle">${e}</text>${at('tag'+i, -46, -76, tag(i+1))}`)).join('')}
      ${at('wall', 965, 257, `<rect x="-275" y="-165" width="550" height="330" rx="14" fill="#fff" stroke="#9a6b3f" stroke-width="14"/><rect x="-85" y="167" width="170" height="13" rx="6" fill="#9a6b3f"/>`)}
      ${spots.map((x,i) => at('spot'+i, x, 250, `<circle r="68" data-k="ring${i}" fill="none"/><text class="film-big" y="42" font-size="124" fill="#1b57b8">${i+1}</text>`)).join('')}
      ${teacher}
      <path d="M560 548 530 640" stroke="#d92d4b" stroke-width="11" stroke-linecap="round" stroke-dasharray="26 15"/>
      ${at('smack', 0, 0, `<polygon points="${burst(100,68,11)}" fill="#ffd45e" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/><text class="film-big" y="17" font-size="50" fill="#d92d4b">BỐP!</text>`)}
      ${kid('panda', panda, '#38a9f2')}${kid('fox', fox, '#ff8f3f')}
      ${at('waves', 532, 366, `<g fill="none" stroke="#ff8f3f" stroke-width="8" stroke-linecap="round"><path d="M-146 -20q-14 20 0 40M146 -20q14 20 0 40"/><path d="M-168 -34q-24 34 0 68M168 -34q24 34 0 68"/></g>`)}
      ${bubble('voice', 532, 366, 260, '', 'M-20 -38 L-52 -84 L22 -38Z')}
      ${at('think', 338, 366, `<circle cx="0" cy="54" r="7" fill="#fff" stroke="${ink}" stroke-width="4"/>
        <rect x="-90" y="-42" width="180" height="84" rx="42" fill="#fff" stroke="${ink}" stroke-width="5"/><text class="film-big" y="17" font-size="48" data-k="think-t"></text>`)}
      ${at('fly', 0, 0, tag('<tspan data-k="fly-t"></tspan>'))}
      ${at('wrong', 1120, 160, '<circle r="40" fill="#d92d4b" stroke="#fff" stroke-width="6"/><path d="m-15-15 30 30m0-30-30 30" stroke="#fff" stroke-width="10" stroke-linecap="round"/>')}
      ${at('right', 0, 158, '<circle r="42" fill="#1b8a50" stroke="#fff" stroke-width="6"/><path d="m-19 1 13 14 25-29" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>')}
      ${bubble('talk', 0, 0, 230, '', 'M60 -20 L142 6 L60 22Z')}
      <g data-k="class" font-size="76" text-anchor="middle">${['👧🏻','👦🏻','👧🏻','👦🏻'].map((e,i) => `<text data-k="pal${i}" x="${312+i*92}" y="622">${e}</text>`).join('')}</g>
      ${bubble('all', 440, 446, 330, '', 'M-24 38 L-6 84 L30 38Z')}
      ${at('point', 0, 0, `<rect x="-112" y="-40" width="224" height="80" rx="26" fill="#ffd45e" stroke="${ink}" stroke-width="5"/><text class="film-big" y="17" font-size="48">+1 điểm</text>`)}
      ${at('shout', 640, 250, `<rect x="-210" y="-105" width="420" height="210" rx="50" fill="#ffd45e" stroke="${ink}" stroke-width="8"/><text class="film-big" y="46" font-size="138" data-k="shout-t"></text>`)}
      <text data-k="credit" x="884" y="643" font-size="15" text-anchor="middle" fill="${ink}">Giọng đọc tiếng Anh: Dvortygirl, Wikimedia Commons, CC BY-SA 3.0</text>
      ${at('title', 640, 236, `<rect x="-440" y="-105" width="880" height="210" rx="56" fill="#ff5d78" stroke="${ink}" stroke-width="9"/><text class="film-big" y="42" font-size="122" fill="#fff">Chạy đập số!</text>`)}
      <g data-k="paper">${paper.map((c,i) => `<rect data-k="p${i}" x="-8" y="-12" width="16" height="24" rx="4" fill="${c.c}"/>`).join('')}</g>
      <rect y="654" width="1280" height="66" fill="${ink}"/><text class="film-line" x="600" y="700" font-size="38" data-k="line"></text><rect y="714" height="6" fill="#ffd45e" data-k="bar"/>
      ${at('step', 1206, 646, `<circle r="60" fill="#ffd45e" stroke="${ink}" stroke-width="7"/><text y="24" font-size="66" text-anchor="middle" data-k="step-t"></text>`)}</svg>`;
  }
  const page = () => `<section class="pep-result how film"><h2>Cách chơi</h2><div class="film-box">${picture()}<button class="film-play" data-film="play" hidden>${UI.icon('play', 40)} Xem phim</button></div>
    <div class="pep-actions"><button class="btn lg" data-film="play">${UI.icon('replay')} Xem lại</button><button class="btn go lg" data-act="go">${UI.icon('play')} Bắt đầu <kbd>Space</kbd></button></div></section>`;

  function painter(box, talk){
    const el = {}; box.querySelectorAll('[data-k]').forEach(n => { el[n.dataset.k] = n; });
    const put = (id, scale, dx, dy, turn) => { const n = el[id]; n.style.display = scale>0 ? '' : 'none'; n.setAttribute('transform', `translate(${(+n.dataset.x+(dx||0)).toFixed(1)} ${(+n.dataset.y+(dy||0)).toFixed(1)}) rotate(${(turn||0).toFixed(1)}) scale(${Math.max(scale,.01).toFixed(3)})`); };
    const show = (ms, from, to) => ms>=from && ms<to ? pop(ms,from) : 0;

    // p: x, y of the feet; run: do the legs go; left: running back; hand: [dx, dy, 0–1] of the slapping hand; hop; happy; dizzy
    function child(id, ms, p){
      const run = p.run ? 1 : 0, a = Math.sin(ms/58)*run, hop = p.hop||0, up = Math.abs(Math.cos(ms/58))*run*12 + hop + Math.sin(ms/380+(id==='fox'?0:2))*2*(1-run);
      const way = p.left ? -1 : 1, shake = p.dizzy ? Math.sin(ms/70)*7 : 0;
      el[id].setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${KID})`);
      el[id+'-top'].setAttribute('transform', `translate(0 ${(-up).toFixed(1)}) rotate(${(run*9*way).toFixed(1)})`);
      el[id+'-head'].setAttribute('transform', `rotate(${(shake+(p.happy ? Math.sin(ms/110)*6 : 0)).toFixed(1)} 0 -120)`);
      const open = p.happy ? 8+Math.sin(ms/70)*3 : p.dizzy ? 5 : 0; el[id+'-m'].style.display = open ? '' : 'none'; el[id+'-m'].setAttribute('rx', open*1.2); el[id+'-m'].setAttribute('ry', open);
      const foot = (s, k) => `M${s*15} ${(-48-up).toFixed(1)} L${(s*15+k*36).toFixed(1)} ${(-4-hop-Math.max(0,k)*18).toFixed(1)}`;
      el[id+'-l1'].setAttribute('d', foot(-1, a)); el[id+'-l2'].setAttribute('d', foot(1, -a));
      const wave = p.happy && !p.hand?.[2] ? 1 : 0, armY = -66-wave*88+wave*Math.sin(ms/80)*10;
      el[id+'-a1'].setAttribute('d', `M-27 -104 L${(-48-a*28-wave*10).toFixed(1)} ${(p.happy ? -154+Math.sin(ms/80)*10 : -66+a*8).toFixed(1)}`);
      const r = p.hand ? p.hand[2] : 0, hx = 48-a*28+wave*10, x = hx+((p.hand?p.hand[0]:0)-hx)*r, y = armY-a*8+((p.hand?p.hand[1]:0)-(armY-a*8))*r;
      el[id+'-a2'].setAttribute('d', `M27 -104 L${x.toFixed(1)} ${y.toFixed(1)}`);
      el[id+'-h'].style.display = r>.05 ? '' : 'none'; el[id+'-h'].setAttribute('cx', x); el[id+'-h'].setAttribute('cy', y);
      [0,1,2].forEach(i => {
        const k = (ms/330+i/3)%1, d = el[id+'-d'+i]; d.style.display = run ? '' : 'none';                  // dust behind the feet
        d.setAttribute('cx', (-way*(34+k*62)).toFixed(1)); d.setAttribute('cy', (-6-k*20).toFixed(1)); d.setAttribute('r', (13*(1-k)).toFixed(1));
        const w = ms/260+i*2.1; el[id+'-z'+i].setAttribute('transform', `translate(${(Math.cos(w)*62).toFixed(1)} ${(-226+Math.sin(w)*15).toFixed(1)})`);
      });
      el[id+'-z'].style.display = p.dizzy ? '' : 'none';
    }
    // where a child is: a list of [from, to, x, y] runs, starting behind the line
    function place(ms, id, runs){
      let x = HOME[id], y = 632, run = false, left = false;
      for(const [a, b, tx, ty] of runs){ if(ms<a) break; const k = ease(part(ms,a,b)); run = ms<b; left = tx<x; x += (tx-x)*k; y += (ty-y)*k; if(run) break; }
      return { x, y, run, left };
    }
    const reach = (ms, from, until, dx, dy) => [dx/KID, dy/KID, ease(part(ms,from-170,from))*(1-ease(part(ms,until-250,until)))];
    const hops = (ms, from, to) => ms>from && ms<to ? Math.abs(Math.sin((ms-from)/165))*34 : 0;

    return ms => {
      const r = ms<rounds[0].out ? rounds[0] : rounds[1], lit = ms>=r.lit && ms<r.out, good = ms>=r.hit && ms<r.out;
      const said = heard.find(h => ms>=h[0] && ms<h[0]+h[1]);
      put('tv', 1+(said ? Math.sin(ms/45)*.008 : 0));
      const thump = Math.max(...[23100,25700,41400].map(t => ms>=t && ms<t+350 ? Math.sin((ms-t)/18)*7*(1-(ms-t)/350) : 0));
      put('wall', 1, thump);
      cards.forEach((_, i) => {
        const asked = lit && i===r.card;
        put('card'+i, pop(ms, 3400+i*350) * (asked ? 1.06+Math.sin(ms/150)*.03 : said ? 1+Math.sin(ms/90+i)*.02 : 1), 0, 0, asked && ms<r.fly ? Math.sin(ms/90)*4 : 0);
        el['card'+i].style.opacity = lit && !asked ? .4 : 1;
        el['edge'+i].setAttribute('stroke', asked ? '#ffc21f' : '#fff');
        put('tag'+i, 1+(asked ? .3*Math.abs(Math.sin(ms/230)) : 0));
        const known = asked && ms>=r.fly+900, wrong = i===2 && ms>=23100 && ms<25200;
        put('spot'+i, (known && !good ? 1.06+Math.sin(ms/150)*.07 : 1) + .3*(known ? bump(ms,r.fly+900,350) : 0) - (asked ? .2*bump(ms,r.hit,260) : 0) - (i===2 ? .2*bump(ms,23100,260) : 0), thump);
        el['ring'+i].setAttribute('fill', asked && good ? '#a9e8bf' : known ? '#ffe9a0' : wrong ? '#ffc4ce' : 'none');
      });
      // its number hops from the TV to the whiteboard
      const f = part(ms, r.fly, r.fly+900), x0 = cards[r.card][1]-3, x1 = spots[r.card];
      put('fly', f>0 && f<1 ? 1.2+Math.sin(Math.PI*f)*.9 : 0, x0+(x1-x0)*ease(f), 100+(250-100)*f-Math.sin(Math.PI*f)*-40, f*360); el['fly-t'].textContent = r.card+1;

      // round 1: the panda is quicker but slaps the wrong number, the fox gets it right. Round 2: the panda's turn to win.
      const panda = place(ms, 'panda', [[20900,22850,1062,604],[33200,35000,HOME.panda,632],[39500,41150,746,604]]);
      const fox = place(ms, 'fox', [[21050,23600,898,604],[33250,35050,HOME.fox,632],[39600,41700,930,604]]);
      const start = ms<3200;
      const party = (from, to) => ms>=from && ms<to;
      Object.assign(panda, { hand:ms<30000 ? reach(ms,23100,24300,50,-326) : reach(ms,41400,44800,54,-326), dizzy:party(23200,25500), happy:start || party(27900,33000) || party(41450,END+1), hop:hops(ms,300,3000)+hops(ms,30200,32800)+hops(ms,41600,44600) });
      Object.assign(fox, { hand:reach(ms,25700,28400,56,-326), happy:start || party(25750,33000) || party(42700,END+1), hop:hops(ms,500,3000)+hops(ms,25900,28400)+hops(ms,30300,32800)+hops(ms,42900,44900) });
      child('panda', ms, panda); child('fox', ms, fox);

      // the teacher: talks, presses a key for every word, holds up a hand while she counts, waves her arms when it is right
      const talks = speaks.some(k => ms>=k[0] && ms<k[1]), counts = ms>=17900 && ms<20900 || ms>=39100 && ms<40000, cheers = party(25750,28600) || ms>=41450;
      const key = said ? bump(ms, said[0]-150, 350) : 0, wide = talks ? 2.5+Math.abs(Math.sin(ms/85))*5 : cheers ? 6 : 0;
      el['t-body'].setAttribute('transform', `translate(0 ${(Math.sin(ms/500)*1.5-(cheers ? Math.abs(Math.sin(ms/170))*7 : 0)).toFixed(1)})`);
      el['t-head'].setAttribute('transform', `rotate(${(Math.sin(ms/600)*2.5+(talks ? Math.sin(ms/210)*3 : 0)).toFixed(1)} 0 -60)`);
      el['t-mouth'].style.display = wide ? '' : 'none'; el['t-smile'].style.display = wide ? 'none' : ''; el['t-mouth'].setAttribute('ry', wide.toFixed(1));
      el['t-eyes'].setAttribute('transform', ms%3300<130 ? 'translate(0 -84.6) scale(1 .1)' : '');
      const beat = counts ? Math.abs(Math.sin((ms-18000)/800*Math.PI))*14 : 0, sway = Math.sin(ms/120)*8;
      const arm = (k, side, up) => {
        const hx = up ? side*(82+(cheers ? sway*side : 0)) : side*62, hy = up ? -118-beat : -4+(side>0 ? key*5 : 0), d = `M${side*46}-34L${(side*(up ? 74 : 72))} ${up ? -62 : -20}L${hx.toFixed(1)} ${hy.toFixed(1)}`;
        el['t-a'+k].setAttribute('d', d); el['t-b'+k].setAttribute('d', d); el['t-h'+k].setAttribute('cx', hx.toFixed(1)); el['t-h'+k].setAttribute('cy', hy.toFixed(1));
      };
      arm('l', -1, cheers); arm('r', 1, cheers || counts);

      const word = said ? said[2] : '';
      put('voice', said ? pop(ms,said[0])*(1+Math.sin(ms/60)*.03) : 0); el['voice-t'].textContent = word;
      put('waves', said && Math.floor((ms-said[0])/160)%2 ? 1 : 0);
      put('think', Math.max(show(ms,9200,12300), show(ms,12300,15000)), 0, 0, ms<12300 ? Math.sin(ms/200)*5 : 0); el['think-t'].textContent = ms<12300 ? '❓❓' : '🍌 = 2';
      const n = COUNT.filter(c => ms>=c[0]).pop();
      put('shout', n ? show(ms, n[0], n[0]+(n[1]==='GO!' ? 850 : 740)) : 0, 0, 0, n ? Math.sin(ms/60)*(n[1]==='GO!' ? 4 : 0) : 0); if(n) el['shout-t'].textContent = n[1];
      const hit = [[23100,1120],[25700,960],[41400,800]].find(h => ms>=h[0] && ms<h[0]+620);
      put('smack', hit ? pop(ms,hit[0])*.82 : 0, hit ? hit[1]+(hit[1]>1000 ? 68 : 108) : 0, hit && hit[1]>1000 ? 352 : 345, hit ? -10 : 0);
      put('wrong', show(ms, 23300, 25600), 0, 0, Math.sin(ms/90)*7);
      put('right', good ? pop(ms, r.hit+150) : 0, spots[r.card]);
      const one = r===rounds[0], say = one ? 26000 : 41700, hush = one ? 27500 : 42700;
      put('talk', talk ? show(ms, say, hush) : 0, one ? 690 : 540, one ? 470 : 480); el['talk-t'].textContent = one ? 'Banana!' : 'Apple!';
      const pt = one ? 27000 : 42300; put('point', show(ms, pt, pt+1700)*(1+Math.sin(ms/110)*.04), one ? 770 : 640, (one ? 385 : 380)-part(ms,pt,pt+1700)*70);
      const from = one ? 28700 : 42500, to = one ? 33000 : END+500;
      el.class.style.display = ms>from && ms<to ? '' : 'none';
      [0,1,2,3].forEach(i => el['pal'+i].setAttribute('transform', `translate(0 ${((1-ease(part(ms,from,from+400)))*150 + ease(part(ms,to-300,to))*150 - Math.abs(Math.sin(ms/190+i))*18).toFixed(1)})`));
      const shout = (one ? [30200,31600] : [42800,44000]).filter(t => ms>=t).pop();
      put('all', shout && ms<shout+1250 ? pop(ms,shout)*(1+Math.sin(ms/70)*.03) : 0); el['all-t'].textContent = one ? 'Banana! 🍌' : 'Apple! 🍎';

      put('title', start ? pop(ms,150)*(1-ease(part(ms,2850,3150))) : 0, 0, Math.sin(ms/260)*8, Math.sin(ms/330)*2.5);
      el.credit.style.display = ms>=42500 ? '' : 'none';
      const rain = one ? 25800 : 41500, dry = one ? 30600 : END+1;
      el.paper.style.display = ms>rain && ms<dry ? '' : 'none';
      paper.forEach((c,i) => { const t = ms-rain-c.late, y = -30+t*c.v*1.7; el['p'+i].setAttribute('transform', `translate(${(c.x+Math.sin(t/330+c.w)*34).toFixed(1)} ${(t<0 ? -40 : y).toFixed(1)}) rotate(${(t/4+c.w*40).toFixed(0)}) scale(1 ${Math.cos(t/140+c.w).toFixed(2)})`); });
      const line = lines.filter(l => ms>=l[0]).pop();
      put('step', 1+.35*bump(ms, line[0], 420), 0, 0, Math.sin(ms/260)*6); el['step-t'].textContent = line[1];
      el.line.textContent = (talk && line[3]) || line[2];
      el.bar.setAttribute('width', 1280*part(ms,0,END));
    };
  }

  // The voices, tune and noises are one recording, and the picture follows it.
  // If it cannot be played, the computer's own voice reads the cues instead.
  function start(box, o){
    const paint = painter(box, o.talk), play = box.querySelector('.film-play');
    const track = new Audio(o.talk ? 'audio/chay-dap-so-noi.mp3' : 'audio/chay-dap-so.mp3');
    track.preload = 'auto';
    let ms = 0, was, id, cue = 0, broken = false, go = 0;
    function step(now){
      if(!box.isConnected){ track.pause(); return; }
      ms = Math.min(END, ms + Math.min(100, Math.max(0, now-was))); was = now;        // a hidden tab pauses the film
      if(!broken){
        track.muted = o.muted(); track.volume = o.volume;
        const real = track.currentTime*1000;
        if(!track.paused && Math.abs(real-ms)>120) ms = Math.min(END, real);
      }
      while(cue<cues.length && cues[cue][0]<=ms){ const [, what, text] = cues[cue++]; if(broken) o[what]?.(text); }
      paint(ms);
      if(ms<END) id = requestAnimationFrame(step);
    }
    function run(){
      const mine = ++go;
      cancelAnimationFrame(id); play.hidden = true; ms = 0; cue = 0; paint(0);
      const roll = ok => { if(mine!==go || !box.isConnected){ if(!box.isConnected) track.pause(); return; } if(rolling) return; rolling = true; broken = !ok; if(broken) track.pause(); was = performance.now(); id = requestAnimationFrame(step); };
      let rolling = false;
      track.currentTime = 0; track.muted = o.muted(); track.volume = o.volume;
      track.play().then(() => roll(true), () => roll(false));
      setTimeout(() => roll(false), 2500);                                            // slow internet: do not keep the class waiting
    }
    const hide = () => {
      if(!box.isConnected){ track.pause(); document.removeEventListener('visibilitychange', hide); return; }
      if(document.hidden) track.pause(); else if(!broken && go && ms>0 && ms<END) track.play().catch(() => { broken = true; });
    };
    document.addEventListener('visibilitychange', hide);
    box.addEventListener('click', e => { const b = e.target.closest('[data-film]'); if(b){ if(e.detail) b.blur(); run(); } });
    // "reduce motion": nothing moves until she asks for it
    if(o.moving) run(); else { paint(14600); play.hidden = false; }
  }
  return { page, start, painter, END };
})();
