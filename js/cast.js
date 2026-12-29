/* =====================================================================
   Cast — the sixteen animals that stand for the children. Every pupil
   gets one of their own when the pairs are drawn, a team gets one as its
   name. They blink, laugh when they win and sit in the audience; which of
   that is shown is up to the classes around them (css/cast.css).
     Cast.two()        → two different animals
     Cast.deal()       → seats(n): the animal of pupil n; seats.pair(a, b): never two alike
     Cast.crowd(list)  → the audience at the bottom of the screen
   An animal: { id, en, name, icon, face }
   The fox and panda are drawn in js/pepper.js, four more in js/film.js.
   ===================================================================== */
window.Cast = (function(){
  'use strict';
  const HEAD = 'M60 20c30 0 46 18 46 40 0 26-26 46-46 46S14 86 14 60c0-22 16-40 46-40Z';
  const nose = (c, y) => `<path d="M53 ${y}q7-4 14 0-2 8-7 8t-7-8Z" fill="${c}"/><path d="M51 ${y+15}q4.500 5 9 0 4.500 5 9 0" fill="none"/>`;
  const cheeks = (c, y) => `<path d="M24 ${y}h7M89 ${y}h7" stroke="${c}" stroke-width="8"/>`;
  // line colour, fur, what is behind the head, what is on it
  const draw = (line, fur, behind, on, eyes) => `<g stroke="${line}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${behind}<path d="${HEAD}" fill="${fur}"/>${on}<path d="M40 57v5M80 57v5" stroke-width="9"${eyes ? ` stroke="${eyes}"` : ''}/></g>`;
  const small = (k, dy, inner) => `<g transform="translate(${60-60*k} ${dy}) scale(${k})">${inner}</g>`;
  const both = (left, right) => left + (right || `<g transform="matrix(-1 0 0 1 120 0)">${left}</g>`);
  const ring = (n, r, size, fill) => Array.from({length:n}, (_, i) => { const a = i/n*Math.PI*2; return `<circle cx="${(60+Math.cos(a)*r).toFixed(1)}" cy="${(62+Math.sin(a)*r).toFixed(1)}" r="${size}" fill="${fill}"/>`; }).join('');

  const pals = Object.fromEntries(Film.pals.map(([id, , face]) => [id, face]));
  // id, English, emoji, picture, then where they differ: colour and shape of the laughing eyes, place of the open mouth
  const list = [
    ['fox','fox','🦊', Pepper.faces[0]],
    ['panda','panda','🐼', Pepper.faces[1], '#fff', 'M32 62q7-10 13 0M75 62q7-10 13 0'],
    ['bunny','rabbit','🐰', small(.78, 26, pals.bunny)],
    ['bear','bear','🐻', pals.bear],
    ['cat','cat','🐱', pals.cat],
    ['frog','frog','🐸', pals.frog],
    ['pig','pig','🐷', draw('#7a2f47','#ffb3c7', both('<path d="M24 46 14 16q-1-6 6-5 18 3 26 17" fill="#ff93b0"/>'),
      '<ellipse cx="60" cy="75" rx="18" ry="12" fill="#ff8aab"/><path d="M54 73v4M66 73v4" stroke-width="6"/><path d="M52 94q8 5 16 0" fill="none"/>'+cheeks('#ff7f9c',80))],
    ['chick','chick','🐥', draw('#8a5a00','#ffe05c', '<path d="M60 22q-14-6-12-16 8 0 12 8 1-10 9-13 5 11-9 21Z" fill="#ffc52e"/>',
      '<path d="M46 74q14-13 28 0-14 13-28 0Z" fill="#ff8f3f"/><path d="M46 74q14 5 28 0" fill="none"/>'+cheeks('#ff9db0',76))],
    ['lion','lion','🦁', small(.8, 6, ring(13, 50, 15, '#c8621b')+draw('#5e2d0c','#ffc655', '',
      '<path d="M38 76q22-18 44 0-2 24-22 26-20-2-22-26Z" fill="#fff0cf" stroke="none"/>'+nose('#5e2d0c',74)))],
    ['tiger','tiger','🐯', draw('#46220a','#ff9f38', both('<circle cx="24" cy="29" r="15" fill="#ff9f38"/><circle cx="24" cy="29" r="6" fill="#ffd9b8" stroke="none"/>'),
      '<path d="M38 78q22-18 44 0-2 22-22 25-20-3-22-25Z" fill="#fff4e6" stroke="none"/>'+nose('#ff7f9c',74)+'<path d="M60 23v15M47 25v10M73 25v10M16 58l13 3M17 71l11 1M104 58l-13 3M103 71l-11 1" fill="none" stroke-width="6"/>')],
    ['koala','koala','🐨', draw('#3c465f','#b3bed3', both('<circle cx="20" cy="36" r="21" fill="#b3bed3"/><circle cx="19" cy="38" r="11" fill="#ffc4d6" stroke="none"/>'),
      '<ellipse cx="60" cy="71" rx="10" ry="14" fill="#3c465f"/><path d="M52 93q8 5 16 0" fill="none"/>'+cheeks('#ff9db0',79))],
    ['monkey','monkey','🐵', draw('#4a240d','#a8653a', both('<circle cx="13" cy="62" r="14" fill="#a8653a"/><circle cx="13" cy="62" r="6" fill="#ffd9b0" stroke="none"/>')+'<path d="M60 22q-10-8-4-16 2 6 10 4-4 4-6 12Z" fill="#a8653a"/>',
      '<path d="M60 42c12-12 34-4 32 16-1 8-4 11-4 18 0 16-13 26-28 26S32 92 32 76c0-7-3-10-4-18-2-20 20-28 32-16Z" fill="#ffd9b0" stroke="none"/><path d="M56 73v2M64 73v2" stroke-width="5"/><path d="M46 85q14 10 28 0" fill="none"/>')],
    ['penguin','penguin','🐧', draw('#1c2440','#33437a', '',
      '<path d="M60 48c12-14 36-8 34 14-1 22-17 40-34 40S27 84 26 62c-2-22 22-28 34-14Z" fill="#fff" stroke="none"/><path d="M49 73q11-9 22 0-11 14-22 0Z" fill="#ffa42e"/>'+cheeks('#ff9db0',80))],
    ['elephant','elephant','🐘', small(.86, 4, draw('#2f4668','#a9c2e2', both('<path d="M22 34C-2 20-18 44-12 66c4 16 22 20 32 8Z" fill="#8fadd4"/><path d="M14 44C2 38-6 50-3 62c3 8 11 10 17 5Z" fill="#ffc4d6" stroke="none"/>'),
      '<path d="M49 66c-1 20-3 48 17 50 15 1 18-14 9-17-5-1-7 3-6 6-6-4-1-20 2-39q-11-9-22 0Z" fill="#bcd2ee"/><path d="M51 80h10M51 91h10" fill="none" stroke-width="3"/>'+cheeks('#ff9db0',78))), , , [36,87]],
    ['unicorn','unicorn','🦄', small(.86, 15, draw('#5a3f86','#fdf6ff', '<path d="M51 22 60-14l9 36Z" fill="#ffd45e"/><path d="M54 8l11 4M53 16l14 4" fill="none" stroke-width="3"/>'+both('<path d="M28 34 20 6q14 2 24 18" fill="#fdf6ff"/>'),
      '<path d="M44 20c-22-4-40 14-37 34 7-2 9-6 11-10 0 10 6 12 9 12 0-14 8-24 24-28 6-2 0-7-7-8Z" fill="#ff8fc0"/><path d="M76 20c12-2 24 6 28 18-9 2-14-1-18-5-8 1-14-4-10-13Z" fill="#9b7bf0"/><path d="M53 80v2M67 80v2" stroke-width="6"/><path d="M50 93q10 6 20 0" fill="none"/>'+cheeks('#ff9db0',78)))],
    ['dino','dinosaur','🦖', draw('#14502f','#63cf8c', '<path d="M30 30 32 8l16 12L60 0l12 20L88 8l2 22Z" fill="#ff9f38"/>',
      '<path d="M54 70v2M66 70v2" stroke-width="6"/><path d="M36 82q24 18 48 0" fill="none"/><path d="M46 88l4 7 5-5M74 88l-4 7-5-5" fill="#fff" stroke-width="3"/>'+cheeks('#ffd45e',76))]
  ].map(([id, en, icon, pic, joy, smile, mouth = [60,95]], i) => {
    const eyes = /<path d="M40 5\dv\dM80 5\dv\d"[^>]*>/;                      // every animal has the same two
    const inner = pic.replace(/<svg[^>]*>|<\/svg>/g, '').replace(eyes, e => `<g class="cast-eyes">${e}</g><path class="cast-joy" d="${smile || 'M31 62q9-12 18 0M71 62q9-12 18 0'}" fill="none" stroke-width="6"${joy ? ` stroke="${joy}"` : ''}/><ellipse class="cast-wow" cx="${mouth[0]}" cy="${mouth[1]}" rx="${mouth[0]===60 ? 10 : 7}" ry="8" fill="#8d1f3c"/>`);
    return { id, en, name:en[0].toUpperCase()+en.slice(1), icon, inner, face:`<svg class="pep-face cast" style="--at:-${(i*.73%4).toFixed(2)}s" viewBox="0 0 120 112" aria-hidden="true"><g class="cast-body">${inner}</g></svg>` };
  });

  const two = () => Words.mix(list).slice(0, 2);
  function deal(){
    const order = Words.mix(list), seats = n => order[n % order.length];
    // more pupils than animals: two of the same kind may meet, then the second one borrows another
    seats.pair = (a, b) => seats(a)!==seats(b) ? [seats(a), seats(b)] : [seats(a), seats(b+1)];
    return seats;
  }
  const crowd = (who, cheer) => who.length ? `<div class="cast-crowd ${cheer ? 'cheer' : ''}" aria-hidden="true">${who.slice(0, 14).map((c, i) => `<span style="--i:${i*5%7}">${c.face}</span>`).join('')}</div>` : '';
  return { list, two, deal, crowd, get:id => list.find(c => c.id===id) };
})();
