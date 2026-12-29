/* =====================================================================
   Words — what every game needs from a word set: a fair pile to draw
   from, and a different picture each time a word comes back.
   A word's pictures: `img` (the first, also read by older copies of the
   app) and `more` (the rest).
   ===================================================================== */
window.Words = (function(){
  'use strict';
  const MAX = 6;                           // pictures per word
  const key = w => w.en.trim().toLowerCase();
  const mix = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const pics = w => [w.img, ...(Array.isArray(w.more) ? w.more : [])].filter(p => p && p.u);
  function setPics(w, list){ w.img = list[0] || null; if(list.length > 1) w.more = list.slice(1, MAX); else delete w.more; }

  // The word as it looks this time: its pictures take turns. Built-in words
  // also have an emoji (`pic`), which counts as one of them.
  const turn = new Map();
  function show(w){
    const all = (w.pic ? [null] : []).concat(pics(w));
    if(!all.length) return w;
    const k = key(w), i = turn.has(k) ? turn.get(k) + 1 : Math.floor(Math.random() * all.length);
    turn.set(k, i);
    return Object.assign({}, w, { img:all[i % all.length] });
  }
  // fetch the pictures before the clock runs
  function preload(words){ words.forEach(w => window.Voice?.ready(w.en)); words.forEach(w => pics(w).forEach(p => { const i = new Image(); i.referrerPolicy = 'no-referrer'; i.src = p.u; })); }

  // Every word comes up once before the pile is shuffled again. On top of that,
  // a word never returns within one turn (until fresh()) while another is left.
  function deck(words){
    let pile = [], last;
    const used = new Set();
    const take = () => { for(let i = pile.length - 1; i >= 0; i--){ const k = key(pile[i]); if(k !== last && !used.has(k)) return pile.splice(i, 1)[0]; } };
    function draw(){
      let w = take();
      if(!w){ pile = mix(words.filter(x => !pile.includes(x))).concat(pile); w = take(); }
      if(!w){ used.clear(); w = take() || pile.pop(); }
      last = key(w); used.add(last);
      return w;
    }
    draw.fresh = () => used.clear();
    return draw;
  }
  // "fruit" also fits an apple and "orange" is part of "orange juice": never ask the children to tell those apart
  const GENERAL = /^(fruits?|things?|objects?|food|drinks?|animals?|pets?|colou?rs?|toys?|clothes|vegetables?|furniture|numbers?|shapes?|sports?|people|person)$/i;
  function clash(a, b){
    const first = w => String(w.en).split(/[\/,(]/)[0].trim();              // "television / TV" → television
    const x = first(a).toLowerCase(), y = first(b).toLowerCase(), has = (l,s) => (' '+l+' ').includes(' '+s+' ');
    return GENERAL.test(x) || GENERAL.test(y) || has(x,y) || has(y,x) || key(a)===key(b);
  }

  /* the ready-made set. It is not in the teacher's data until she edits it; the
     edited copy keeps the id, so it takes this one's place (see Store.get). */
  // pictures for the built-in words, each one looked at: ARASAAC pictograms
  // (arasaac.org, CC BY-NC-SA). The picture search puts the same ones first.
  const drawn = { fruit:[28339,37842], apple:[2462,13644], pineapple:[2525], banana:[2530,10218], coconut:[10224], grape:[3247,34120],
    kiwi:[2955], orange:[2483,8730], pear:[2561], watermelon:[2557], lime:[15453],
    lemon:[3022,10235], lemonade:[6551], 'orange juice':[2624] };
  const fruit = () => [
    ['fruit','trái cây','🍎🍌🍇'], ['apple','quả táo','🍎'],
    ['pineapple','quả dứa','🍍'], ['banana','quả chuối','🍌'],
    ['coconut','quả dừa','🥥'], ['grape','quả nho','🍇'],
    ['kiwi','quả kiwi','🥝'], ['mango','quả xoài','🥭'],
    ['orange','quả cam','🍊'], ['pear','quả lê','🍐'],
    ['watermelon','dưa hấu','🍉'], ['lime','chanh xanh','🍋'],
    ['lemon','chanh vàng','🍋'], ['lemonade','nước chanh pha đường','🍋'],
    ['orange juice','nước cam','🍊'], ['thing','đồ vật','🎒⚽🧸']
  ].map(([en,vi,pic],i) => ({id:'fruit-'+i,en,vi,pic, img:null, more:(drawn[en]||[]).map(id => ({ u:`https://static.arasaac.org/pictograms/${id}/${id}_500.png` }))}));
  const starter = () => ({ id:'fruit', name:'Fruit & drinks', emoji:'🍉', color:'#28c76f', words:fruit() });

  // the sets a game can offer: the ready-made one first, then hers with at least `least` words
  function choices(least, tidy){
    const usable = s => ({ id:s.id, name:s.name, words:(tidy || (x => x))((Array.isArray(s.words) ? s.words : []).filter(w => typeof w?.en === 'string' && w.en.trim())) });
    const first = usable(Store.get('fruit'));
    return [first.words.length >= least ? first : usable(starter()), ...Store.sets().filter(s => s.id !== 'fruit').map(usable).filter(s => s.words.length >= least)];
  }
  return { starter, drawn, choices, MAX, key, mix, pics, setPics, show, preload, deck, clash };
})();
