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
  // The times below are the story's own. The draw is put in at DRAW, and the rest of the story waits for it.
  const DRAW = 3200, LONG = 6200, STORY = 46000, END = STORY+LONG, ink = '#1e2340';
  const story = ms => ms<DRAW ? ms : Math.max(DRAW, ms-LONG), film = t => t<DRAW ? t : t+LONG;
  const clamp = x => Math.min(1, Math.max(0, x)), ease = x => { x = clamp(x); return x*x*(3-2*x); };
  const part = (ms, from, to) => clamp((ms-from)/(to-from));
  const bump = (ms, from, long) => Math.sin(Math.PI*part(ms, from, from+long));          // 0 → 1 → 0
  const pop = (ms, from) => { const x = part(ms, from, from+380); return x<=0 ? 0 : x<.7 ? x/.7*1.18 : 1.18-(x-.7)/.3*.18; };

  // when the teacher is speaking: the draw (counted from its own start), the story, and the count
  const drawSpeaks = [[300,2800],[3400,5600]];
  const speaks = [[600,2800],[4400,5700],[8900,11200],[12350,14000],[15300,17500],[18000,20900],[21000,23000],[23450,25800],[26900,28600],[28700,30200],[33400,34800],[37500,39700]];
  // [from, the step's picture, the line under the scene, the same when the word has to be said too]
  const lines = [
    [0, '🎉', 'Chạy đập số! Chơi sao ta?'],
    [3200, '👂', '1. Nghe cho kỹ nha!'],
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
  // the camera: [from, how long it takes, x, y it looks at, zoom]; first the draw, then the story
  const shots = [[0,1,640,360,1],[3150,600,533,318,1.2],[6350,550,620,432,1.25],[8300,900,640,360,1],
    ...[[4500,700,533,318,1.2],[12150,260,426,250,1.5],[13350,450,640,360,1],[14450,700,768,300,1.25],[15200,800,492,443,1.3],[17900,2800,413,488,1.55],[20750,450,560,400,1.12],[21250,1700,760,385,1.27],
      [23080,110,853,335,1.5],[24500,700,800,370,1.3],[25680,110,880,325,1.6],[26900,500,768,330,1.25],[28500,700,640,360,1],[35000,450,533,318,1.2],[37400,260,426,250,1.5],[37850,400,640,360,1],[39400,1700,700,385,1.25],
      [41380,110,800,325,1.6],[42500,600,640,360,1]].map(([t, ...s]) => [film(t), ...s])];
  // a round: the card asked for, when it lights up, when its number flies to the whiteboard, when it is slapped, and when all is quiet again
  const rounds = [{ card:1, lit:12300, fly:13500, hit:25700, out:33200 }, { card:0, lit:37500, fly:37900, hit:41400, out:STORY+1 }];
  const heard = [[6100,1100,'banana!'],[7500,1200,'banana!'],[35400,1000,'apple!'],[36500,950,'apple!']];

  const cards = [['🍎',118],['🍌',290],['🍇',462]], spots = [800,960,1120], HOME = { fox:338, panda:470 }, KID = .9;
  // the rest of the class, drawn like the fox and the panda
  const friend = (line, fur, ears, more) => `<g stroke="${line}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${ears}<path d="M60 20c30 0 46 18 46 40 0 26-26 46-46 46S14 86 14 60c0-22 16-40 46-40Z" fill="${fur}"/>${more}<path d="M40 57v5M80 57v5" stroke-width="9"/></g>`;
  const nose = (c, y) => `<path d="M53 ${y}q7-4 14 0-2 8-7 8t-7-8Z" fill="${c}"/><path d="M51 ${y+15}q4.5 5 9 0 4.5 5 9 0" fill="none"/>`;
  const pals = [
    ['bunny','#ff7f9c',friend('#5b3d56','#fff',['34','86'].map((x,i) => `<g transform="rotate(${i ? 9 : -9} ${x} 30)"><ellipse cx="${x}" cy="4" rx="13" ry="34" fill="#fff"/><ellipse cx="${x}" cy="6" rx="5" ry="22" fill="#ffc4d6" stroke="none"/></g>`).join(''),nose('#ff7f9c',74)+'<path d="M25 78h6M89 78h6" stroke="#ffc4d6" stroke-width="8"/>')],
    ['bear','#4cc37f',friend('#45260f','#b9793f','<circle cx="24" cy="28" r="16" fill="#b9793f"/><circle cx="96" cy="28" r="16" fill="#b9793f"/>','<ellipse cx="60" cy="84" rx="22" ry="17" fill="#f3d9b5" stroke="none"/>'+nose('#45260f',75))],
    ['cat','#8f7bf0',friend('#5a3a10','#ffd45e','<path d="M18 50 16 10q0-6 6-3l26 18M102 50l2-40q0-6-6-3L72 25" fill="#ffd45e"/>',nose('#ff7f9c',74)+'<path d="M60 24v12M49 26v8M71 26v8M8 74l14 2M8 86l14-3M112 74l-14 2M112 86l-14-3" fill="none" stroke-width="3.5"/>')],
    ['frog','#ffb02e',friend('#1d4a2a','#7bd16a','<circle cx="36" cy="26" r="17" fill="#7bd16a"/><circle cx="84" cy="26" r="17" fill="#7bd16a"/>','<path d="M38 80q22 18 44 0" fill="none"/><path d="M24 76h7M89 76h7" stroke="#ff9db0" stroke-width="8"/>')]
  ];
  const ROW = { bunny:338, fox:470, bear:602, cat:734, panda:866, frog:998 }, SEAT = { bunny:322, bear:436, cat:550, frog:664 };
  const bare = face => face.replace(/<svg[^>]*>|<\/svg>/g,'');
  // the two windows of the draw: which face it stops at, and when
  const wheel = i => (i ? [Pepper.faces[1], pals[3][2], pals[0][2], Pepper.faces[0], pals[1][2], pals[2][2]] : [Pepper.faces[0], pals[1][2], pals[2][2], Pepper.faces[1], pals[0][2], pals[3][2]]).map(bare);
  const windows = [[210,2300],[456,2950]];
  const kid = (id, face, shirt) => `<g data-k="${id}"><ellipse cx="0" cy="2" rx="52" ry="9" fill="#0002"/>
      ${[0,1,2].map(i => `<circle data-k="${id}-d${i}" fill="#fff" opacity=".8"/>`).join('')}
      <g fill="none" stroke="${ink}" stroke-width="15" stroke-linecap="round"><path data-k="${id}-l1"/><path data-k="${id}-l2"/></g>
      <g data-k="${id}-top"><path data-k="${id}-a1" fill="none" stroke="${shirt}" stroke-width="17" stroke-linecap="round"/>
        <rect x="-33" y="-122" width="66" height="78" rx="24" fill="${shirt}" stroke="${ink}" stroke-width="4"/>
        <path data-k="${id}-a2" fill="none" stroke="${shirt}" stroke-width="17" stroke-linecap="round"/><circle data-k="${id}-h" r="12" fill="#ffe3c2" stroke="${ink}" stroke-width="4"/>
        <g data-k="${id}-head"><g transform="translate(-63 -224) scale(1.05)">${bare(face).replace(/<path (d="M40 5\dv\dM80 5\dv\d")/, `<path data-k="${id}-eyes" $1`)}<ellipse data-k="${id}-m" cx="60" cy="93" fill="#8d1f3c" stroke="${ink}" stroke-width="3"/></g></g>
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
      <defs>${windows.map((w,i) => `<clipPath id="film-w${i}"><rect x="-78" y="-72" width="156" height="144" rx="26"/></clipPath>`).join('')}</defs>
      <g data-k="cam"><rect x="-40" y="-40" width="1360" height="800" fill="#fff1d6"/><rect x="-40" y="520" width="1360" height="240" fill="#eebf8c"/><rect x="-40" y="514" width="1360" height="9" fill="#c98f58"/>
      <path d="M640 14Q960 74 1280 14" fill="none" stroke="${ink}" stroke-width="3"/>${Array.from({length:11},(_,i) => { const x = 672+i*58, u = (x-640)/640, y = 14+120*u*(1-u); return `<path d="M${x-17} ${y.toFixed(1)}h34l-17 32Z" fill="${['#ff5d78','#ffd45e','#4cc37f','#4cc3e6','#8f7bf0'][i%5]}"/>`; }).join('')}
      ${at('tv', 333, 174, `<rect x="-305" y="-150" width="610" height="300" rx="22" fill="${ink}"/><rect x="-291" y="-136" width="582" height="272" rx="12" fill="#5648c4"/>`)}
      ${cards.map(([e,x],i) => at('card'+i, x+43, 176, `<rect x="-78" y="-112" width="156" height="224" rx="20" fill="#fff" stroke="#fff" stroke-width="10" data-k="edge${i}"/>
        <text y="66" font-size="112" text-anchor="middle">${e}</text>${at('tag'+i, -46, -76, tag(i+1))}`)).join('')}
      <g data-k="draw"><text class="film-big" x="333" y="84" font-size="40" fill="#ffd45e">Bốc thăm</text><text class="film-big" x="333" y="208" font-size="44" fill="#fff">và</text>
        ${windows.map(([x],i) => at('win'+i, x, 186, `<rect x="-78" y="-72" width="156" height="144" rx="26" fill="#fff"/><g clip-path="url(#film-w${i})">${wheel(i).map((f,j) => `<g data-k="w${i}-${j}"><g transform="translate(-63 -56) scale(1.05)">${f}</g></g>`).join('')}</g><rect x="-78" y="-72" width="156" height="144" rx="26" fill="none" stroke-width="10" data-k="edge-w${i}"/>`)).join('')}</g>
      ${at('wall', 965, 257, `<rect x="-275" y="-165" width="550" height="330" rx="14" fill="#fff" stroke="#9a6b3f" stroke-width="14"/><rect x="-85" y="167" width="170" height="13" rx="6" fill="#9a6b3f"/>`)}
      ${spots.map((x,i) => at('spot'+i, x, 250, `<circle r="68" data-k="ring${i}" fill="none"/><text class="film-big" y="42" font-size="124" fill="#1b57b8">${i+1}</text>`)).join('')}
      ${teacher}
      <path d="M560 548 530 640" stroke="#d92d4b" stroke-width="11" stroke-linecap="round" stroke-dasharray="26 15"/>
      ${at('smack', 0, 0, `<polygon points="${burst(100,68,11)}" fill="#ffd45e" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/><text class="film-big" y="17" font-size="50" fill="#d92d4b">BỐP!</text>`)}
      ${kid('panda', panda, '#38a9f2')}${kid('fox', fox, '#ff8f3f')}${pals.map(([id, shirt, face]) => kid(id, face, shirt)).join('')}
      ${at('waves', 532, 366, `<g fill="none" stroke="#ff8f3f" stroke-width="8" stroke-linecap="round"><path d="M-146 -20q-14 20 0 40M146 -20q14 20 0 40"/><path d="M-168 -34q-24 34 0 68M168 -34q24 34 0 68"/></g>`)}
      ${bubble('voice', 532, 366, 260, '', 'M-20 -38 L-52 -84 L22 -38Z')}
      ${at('think', 338, 366, `<circle cx="0" cy="54" r="7" fill="#fff" stroke="${ink}" stroke-width="4"/>
        <rect x="-90" y="-42" width="180" height="84" rx="42" fill="#fff" stroke="${ink}" stroke-width="5"/><text class="film-big" y="17" font-size="48" data-k="think-t"></text>`)}
      ${at('fly', 0, 0, tag('<tspan data-k="fly-t"></tspan>'))}
      ${at('wrong', 1120, 160, '<circle r="40" fill="#d92d4b" stroke="#fff" stroke-width="6"/><path d="m-15-15 30 30m0-30-30 30" stroke="#fff" stroke-width="10" stroke-linecap="round"/>')}
      ${at('right', 0, 158, '<circle r="42" fill="#1b8a50" stroke="#fff" stroke-width="6"/><path d="m-19 1 13 14 25-29" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>')}
      ${bubble('talk', 0, 0, 230, '', 'M60 -20 L142 6 L60 22Z')}
      ${bubble('all', 440, 446, 330, '', 'M-24 38 L-6 84 L30 38Z')}
      ${at('point', 0, 0, `<rect x="-112" y="-40" width="224" height="80" rx="26" fill="#ffd45e" stroke="${ink}" stroke-width="5"/><text class="film-big" y="17" font-size="48">+1 điểm</text>`)}
      </g>
      ${at('shout', 640, 250, `<rect x="-210" y="-105" width="420" height="210" rx="50" fill="#ffd45e" stroke="${ink}" stroke-width="8"/><text class="film-big" y="46" font-size="138" data-k="shout-t"></text>`)}
      <g data-k="credit"><rect width="1280" height="30" fill="#fff"/><text x="640" y="21" font-size="18.2" text-anchor="middle" fill="${ink}">Giọng Anh: Dvortygirl (Wikimedia Commons, CC BY-SA 3.0) · Nhạc: Monkeys Spinning Monkeys, Kevin MacLeod (incompetech.com, CC BY 4.0)</text></g>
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

    // p: x, y of the feet; run: do the legs go; left: running back; hand: [dx, dy, amount] of the slapping hand; hop; tall: squashed or stretched; lean;
    //    look: where the eyes go; ear: a hand behind the ear; happy; shock; dizzy
    const MOOD = { fox:0, panda:2, bunny:.9, bear:3.1, cat:4.4, frog:5.6 };                  // nobody moves at the same moment as somebody else
    function child(id, ms, p){
      const own = MOOD[id], run = p.run ? 1 : 0, a = Math.sin(ms/58+own)*run, hop = p.hop||0, up = Math.abs(Math.cos(ms/58+own))*run*12 + hop;
      const way = p.left ? -1 : 1, shake = p.dizzy ? Math.sin(ms/70)*7 : 0, tall = (p.tall||1)+Math.sin(ms/420+own)*.012*(1-run), ear = p.ear||0;
      el[id].setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${(KID/Math.sqrt(tall)).toFixed(3)} ${(KID*tall).toFixed(3)})`);
      el[id+'-top'].setAttribute('transform', `translate(0 ${(-up).toFixed(1)}) rotate(${(run*9*way+(p.lean||0)).toFixed(1)})`);
      el[id+'-head'].setAttribute('transform', `rotate(${(shake+(p.happy ? Math.sin(ms/110+own)*6 : Math.sin(ms/700+own)*1.6)+ear*9-(p.lean||0)*.6).toFixed(1)} 0 -120)`);
      const open = p.happy ? 8+Math.sin(ms/70+own)*3 : p.shock ? 11 : p.dizzy ? 5 : 0; el[id+'-m'].style.display = open ? '' : 'none'; el[id+'-m'].setAttribute('rx', open*(p.shock ? .8 : 1.2)); el[id+'-m'].setAttribute('ry', open);
      const blink = (ms+own*900)%3100<120 && !p.shock, look = p.look||[0,0];
      el[id+'-eyes'].setAttribute('transform', `translate(${(60+look[0]).toFixed(1)} ${(59+look[1]).toFixed(1)}) scale(${p.shock ? 1.12 : 1} ${blink ? .15 : p.shock ? 1.9 : 1}) translate(-60 -59)`);
      const foot = (s, k) => `M${s*15} ${(-48-up).toFixed(1)} L${(s*15+k*36).toFixed(1)} ${(-4-hop-Math.max(0,k)*18).toFixed(1)}`;
      el[id+'-l1'].setAttribute('d', foot(-1, a)); el[id+'-l2'].setAttribute('d', foot(1, -a));
      const wave = p.happy && !p.hand?.[2] ? 1 : 0, armY = -66-wave*88+wave*Math.sin(ms/80+own)*10, trail = Math.min(26, hop*.7)*(1-wave);
      el[id+'-a1'].setAttribute('d', `M-27 -104 L${(-48-a*28-wave*10-trail*.5).toFixed(1)} ${(p.happy ? -154+Math.sin(ms/93+own)*10 : -66+a*8-trail).toFixed(1)}`);
      const h = ear ? [66,-166,ear] : p.hand, r = h ? h[2] : 0, hx = 48-a*28+wave*10, x = hx+((h?h[0]:0)-hx)*r, y = armY-a*8+((h?h[1]:0)-(armY-a*8))*r;
      el[id+'-a2'].setAttribute('d', `M27 -104 ${ear>.05 ? `L${(27+44*ear).toFixed(1)} ${(-104+6*ear).toFixed(1)} ` : ''}L${x.toFixed(1)} ${y.toFixed(1)}`);
      el[id+'-h'].style.display = Math.abs(r)>.05 ? '' : 'none'; el[id+'-h'].setAttribute('cx', x); el[id+'-h'].setAttribute('cy', y);
      [0,1,2].forEach(i => {
        const k = (ms/330+i/3)%1, d = el[id+'-d'+i]; d.style.display = run ? '' : 'none';                  // dust behind the feet
        d.setAttribute('cx', (-way*(34+k*62)).toFixed(1)); d.setAttribute('cy', (-6-k*20).toFixed(1)); d.setAttribute('r', (13*(1-k)).toFixed(1));
        const w = ms/260+i*2.1; el[id+'-z'+i].setAttribute('transform', `translate(${(Math.cos(w)*62).toFixed(1)} ${(-226+Math.sin(w)*15).toFixed(1)})`);
      });
      el[id+'-z'].style.display = p.dizzy ? '' : 'none';
    }
    // where a child is: a list of [from, to, x, y] runs, starting behind the line; it crouches before each run and brakes after it
    function place(ms, id, runs){
      let x = HOME[id], y = 632, run = false, left = false, tall = 1, lean = 0;
      for(const [a, b, tx, ty] of runs){
        const way = tx<x ? -1 : 1, ready = ms>=a-260 && ms<a ? Math.sin(Math.PI/2*part(ms,a-260,a)) : 0, brake = bump(ms, b, 300);
        tall -= ready*.17+brake*.1; lean -= way*(ready*9+brake*10);
        if(ms<a) break;
        const k = ease(part(ms,a,b)); run = ms<b; left = way<0; x += (tx-x)*k; y += (ty-y)*k; if(run) break;
      }
      return { x, y, run, left, tall, lean };
    }
    // the arm swings back first, then shoots out a little too far
    const reach = (ms, from, until, dx, dy) => [dx/KID, dy/KID, ms<from-150 ? -.12*ease(part(ms,from-420,from-150)) : (-.12+1.12*ease(part(ms,from-150,from))+.05*bump(ms,from,160))*(1-ease(part(ms,until-250,until)))];
    const hops = (ms, from, to) => ms>from && ms<to ? Math.abs(Math.sin((ms-from)/165))*34 : 0;
    const spring = p => { if(p.hop || p.jumps) p.tall = (p.tall||1)*(.9+Math.min(1, p.hop/24)*.17); return p; };       // flat on the floor, long in the air
    const camera = ms => {
      let [, , x, y, z] = shots[0];
      for(const [a, long, tx, ty, tz] of shots){ if(ms<a) break; const k = ease((ms-a)/long); x += (tx-x)*k; y += (ty-y)*k; z += (tz-z)*k; }
      return { x:Math.min(1280-640/z, Math.max(640/z, x)), y:Math.min(720-360/z, Math.max(360/z, y)), z };
    };

    return now => {
      const ms = story(now), d = now>=DRAW && now<DRAW+LONG ? now-DRAW : -1;                 // d: the draw's own time, or -1
      const cam = camera(now), jolt = [23100,25700,41400].map(t => ms>=t && ms<t+320 ? 1-(ms-t)/320 : 0).reduce((a, b) => a+b)*9;
      el.cam.setAttribute('transform', `translate(${(640-cam.x*cam.z+Math.sin(ms/13)*jolt).toFixed(2)} ${(360-cam.y*cam.z+Math.cos(ms/11)*jolt).toFixed(2)}) scale(${cam.z.toFixed(4)})`);
      el.draw.style.display = d>=0 && d<LONG-150 ? '' : 'none';
      if(d>=0) windows.forEach(([, stop], i) => {
        const k = part(d,350,stop), left = 17*(1-k)**2.2, done = d>=stop;                     // faces still to go by, slower and slower
        put('win'+i, pop(d,i*120)*(done ? 1+.14*bump(d,stop,380) : 1)*(1-ease(part(d,LONG-450,LONG-150))));
        el['edge-w'+i].setAttribute('stroke', done ? '#ffc21f' : ink);
        for(let j=0;j<6;j++){ const at = ((j+left+3)%6+6)%6-3, n = el['w'+i+'-'+j]; n.style.display = Math.abs(at)<1.1 ? '' : 'none'; n.setAttribute('transform', `translate(0 ${(at*146).toFixed(1)})`); }
      });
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
      const start = now<DRAW, party = (from, to) => ms>=from && ms<to, early = now<DRAW+LONG;
      const ear = Math.max(...[[4500,8700],[33700,37200]].map(([f, t]) => ease(part(ms,f,f+350))*(1-ease(part(ms,t-300,t))))), counting = party(17900,20650) ? Math.abs(Math.sin((ms-18000)/800*Math.PI)) : 0;
      const eyes = early ? [d<0 ? 0 : -3, -3] : party(3300,14300) || party(33400,38600) ? [3,-4] : party(14300,20900) ? [5,-2] : [0,0];
      Object.assign(panda, { hand:ms<30000 ? reach(ms,23100,24300,50,-326) : reach(ms,41400,44800,54,-326), ear:ms>33000 ? ear : ear*ease(part(ms,4900,5300)), look:panda.run ? [4,-1] : eyes, shock:party(23230,23850), dizzy:party(23850,25500), happy:start || party(27900,33000) || party(41450,STORY+1), hop:hops(ms,30200,32800)+hops(ms,41600,44600)+bump(ms,23230,330)*30 });
      Object.assign(fox, { hand:reach(ms,25700,28400,56,-326), ear, look:fox.run ? [4,-1] : party(23230,24600) ? [6,-1] : eyes, happy:start || party(25750,33000) || party(42700,STORY+1), hop:hops(ms,25900,28400)+hops(ms,30300,32800)+hops(ms,42900,44900) });
      if(party(17900,20650)){ panda.tall -= .1+counting*.05; fox.tall -= .09+(1-counting)*.05; panda.lean += 7; fox.lean += 6; }      // on your marks
      // the draw: the class waits in a row, the two names jump out, and the others sit down
      if(early){
        const hit = { fox:3600, panda:4650 };
        for(const [id, p] of [['fox',fox],['panda',panda]]){
          const g = d>=5000 ? ease(part(d,5250,6050)) : 0;
          Object.assign(p, { x:ROW[id]+(HOME[id]-ROW[id])*g, y:632, run:g>0 && g<1, left:true, hop:start ? hops(ms,300+ROW[id]%7*60,3000) : hops(d,hit[id],hit[id]+1036), happy:start || d>=hit[id] && d<5200, hand:null, ear:0 });
        }
      }
      child('panda', now, spring(panda)); child('fox', now, spring(fox));
      const cheer = ms<rounds[0].out ? [28700,33000] : [42500,STORY+500];
      pals.forEach(([id], i) => {
        const p = early ? { x:ROW[id], y:632+ease(part(d,4900+i*90,5400+i*90))*270+-26*bump(d,4650+i*90,300), look:d<0 ? [0,0] : d<3400 ? [-3,-4] : [d<4500 ? (ROW[id]<470 ? 5 : -5) : (ROW[id]<866 ? 5 : -5), 0], happy:start, hop:start ? hops(ms,280+i*95,3000) : 0 }
          : { x:SEAT[id], y:715+(1-ease(part(ms,cheer[0]+i*70,cheer[0]+400+i*70)))*220+ease(part(ms,cheer[1]-300,cheer[1]))*220, happy:true, hop:Math.abs(Math.sin(ms/190+i*.8))*20 };
        el[id].style.display = early ? '' : ms>cheer[0] && ms<cheer[1] ? '' : 'none';
        child(id, now, spring(p));
      });

      // the teacher: talks, presses a key for every word, holds up a hand while she counts, waves her arms when it is right
      const talks = d>=0 ? drawSpeaks.some(k => d>=k[0] && d<k[1]) : speaks.some(k => ms>=k[0] && ms<k[1]), counts = ms>=17900 && ms<20900 || ms>=39100 && ms<40000, cheers = party(25750,28600) || ms>=41450;
      const key = said ? bump(ms, said[0]-150, 350) : bump(d, 150, 350), wide = talks ? 2.5+Math.abs(Math.sin(now/85))*5 : cheers ? 6 : 0;
      el['t-body'].setAttribute('transform', `translate(0 ${(Math.sin(now/500)*1.5-(cheers ? Math.abs(Math.sin(ms/170))*7 : 0)).toFixed(1)})`);
      el['t-head'].setAttribute('transform', `rotate(${(Math.sin(now/600)*2.5+(talks ? Math.sin(now/210)*3 : 0)).toFixed(1)} 0 -60)`);
      el['t-mouth'].style.display = wide ? '' : 'none'; el['t-smile'].style.display = wide ? 'none' : ''; el['t-mouth'].setAttribute('ry', wide.toFixed(1));
      el['t-eyes'].setAttribute('transform', now%3300<130 ? 'translate(0 -84.6) scale(1 .1)' : '');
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
      put('shout', n ? show(ms, n[0], n[0]+(n[1]==='GO!' ? 850 : 740))*(ms<30000 ? .85 : 1) : 0, 0, ms<30000 ? -125 : 0, n ? Math.sin(ms/60)*(n[1]==='GO!' ? 4 : 0) : 0); if(n) el['shout-t'].textContent = n[1];
      const hit = [[23100,1120],[25700,960],[41400,800]].find(h => ms>=h[0] && ms<h[0]+620);
      put('smack', hit ? pop(ms,hit[0])*.82 : 0, hit ? hit[1]+(hit[1]>1000 ? 68 : 108) : 0, hit && hit[1]>1000 ? 352 : 345, hit ? -10 : 0);
      put('wrong', show(ms, 23300, 25600), 0, 0, Math.sin(ms/90)*7);
      put('right', good ? pop(ms, r.hit+150) : 0, spots[r.card]);
      const one = r===rounds[0], say = one ? 26000 : 41700, hush = one ? 27500 : 42700;
      put('talk', talk ? show(ms, say, hush) : 0, one ? 690 : 540, one ? 470 : 480); el['talk-t'].textContent = one ? 'Banana!' : 'Apple!';
      const pt = one ? 27000 : 42300; put('point', show(ms, pt, pt+1700)*(1+Math.sin(ms/110)*.04), one ? 770 : 640, (one ? 385 : 380)-part(ms,pt,pt+1700)*70);
      const shout = (one ? [30200,31600] : [42800,44000]).filter(t => ms>=t).pop();
      put('all', shout && ms<shout+1250 ? pop(ms,shout)*(1+Math.sin(ms/70)*.03) : 0); el['all-t'].textContent = one ? 'Banana! 🍌' : 'Apple! 🍎';

      put('title', start ? pop(ms,150)*(1-ease(part(ms,2850,3150))) : 0, 0, Math.sin(ms/260)*8, Math.sin(ms/330)*2.5);
      el.credit.style.display = ms>=40700 ? '' : 'none';
      const rain = one ? 25800 : 41500, dry = one ? 30600 : STORY+1;
      el.paper.style.display = ms>rain && ms<dry ? '' : 'none';
      paper.forEach((c,i) => { const t = ms-rain-c.late, y = -30+t*c.v*1.7; el['p'+i].setAttribute('transform', `translate(${(c.x+Math.sin(t/330+c.w)*34).toFixed(1)} ${(t<0 ? -40 : y).toFixed(1)}) rotate(${(t/4+c.w*40).toFixed(0)}) scale(1 ${Math.cos(t/140+c.w).toFixed(2)})`); });
      const line = d<0 ? lines.filter(l => ms>=l[0]).pop() : d<3300 ? [0, '🎲', 'Bốc thăm nè! Cặp nào đây ta?'] : [3300, '🎲', 'Bạn Cáo gặp bạn Gấu Trúc!'];
      put('step', 1+.35*bump(d<0 ? ms : d, line[0], 420), 0, 0, Math.sin(now/260)*6); el['step-t'].textContent = line[1];
      el.line.textContent = (talk && line[3]) || line[2];
      el.bar.setAttribute('width', 1280*part(now,0,END));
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
      while(cue<cues.length && film(cues[cue][0])<=ms){ const [, what, text] = cues[cue++]; if(broken) o[what]?.(text); }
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
    if(o.moving) run(); else { paint(film(14600)); play.hidden = false; }
  }
  return { page, start, picture, painter, END, pals };
})();
