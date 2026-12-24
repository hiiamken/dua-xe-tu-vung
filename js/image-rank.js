/* =====================================================================
   ImageRank — which picture really shows the word? Works only on the text
   that comes with a picture (labels, tags, title), never on its pixels.
   No network, no storage, so it can be tested on its own (Node too).

   A candidate: { id, source, labels:[phrase], tags?:[phrase], ordered?, w?, h?,
     vector?, label? }   labels name the picture, tags describe it;
     ordered = the first tags matter most (Pixabay).
   ===================================================================== */
(function(root){
  'use strict';
  const norm = s => String(s ?? '').normalize('NFC').toLowerCase().replace(/[_-]+/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  const single = t => t.length < 4 || /ss$/.test(t) ? t : t.replace(/ies$/, 'y').replace(/(ss|x|ch|sh)es$/, '$1').replace(/s$/, '');
  const base = s => norm(s).split(' ').map(single).join(' ');
  // whole words only: "apple" is not in "pineapple"
  const inside = (text, phrase) => !!phrase && (' ' + text + ' ').includes(' ' + phrase + ' ');

  /* What a word means in class. q: what to ask the picture sites for, ar: what to
     ask ARASAAC for, names: other names of the same thing, vi: a Vietnamese meaning
     with one of these words is this sense, like: nice to have, less: rather not,
     not: wrong picture. */
  const TREE = ['tree','orchard','plantation','plant'], DRINK = ['juice','smoothie','cocktail','drink','beverage','wine','jam','cake','pie','ice cream','sorbet','syrup','canned','tin'];
  const WORDS = {
    fruit:{ q:'mixed fresh fruits', names:['fruits','mixed fruit','fruit basket','fruit bowl'], vi:['trái','quả','hoa'], like:['basket','bowl','assortment','mixed','variety','strawberry'], less:['vegetable','tomato','dried fruit'], not:['pattern','tree','cake'].concat(DRINK), group:3 },
    apple:{ q:'red apple fruit', names:['red apple'], vi:['táo'], like:['red','fruit'], not:['logo','phone','iphone','computer','laptop','custard apple','caramel apple','pineapple'].concat(TREE, DRINK) },
    pineapple:{ q:'pineapple fruit isolated', names:['ananas'], vi:['dứa','thơm','khóm'], like:['tropical'], not:['pizza'].concat(TREE, DRINK) },
    banana:{ q:'yellow banana fruit', names:['bunch of bananas'], vi:['chuối'], like:['yellow','fruit'], not:['banana skin','banana peel','skin','bread','chip','crisp','fufu','split'].concat(TREE, DRINK) },
    coconut:{ q:'coconut fruit half', names:['coconut half','half coconut'], vi:['dừa'], like:['half','nut','shell'], not:['palm','palm tree','coconut palm','beach','island','sea','sunset','oil'].concat(TREE, DRINK) },
    grape:{ q:'bunch of grapes', ar:'grapes', names:['bunch of grapes','green grape','purple grape','black grape','red grape'], vi:['nho'], like:['bunch','cluster'], not:['grapefruit','vineyard','raisin','winemaking','vine','grapevine'].concat(TREE, DRINK), soft:['vine','grapevine','winemaking'] },
    kiwi:{ q:'kiwi fruit sliced', names:['kiwi fruit','kiwifruit'], vi:['kiwi'], unless:['chim'], like:['slice','half','green'], not:['bird','new zealand','map','flag'].concat(TREE, DRINK) },
    mango:{ q:'ripe mango fruit', names:['mango fruit'], vi:['xoài'], like:['ripe','yellow','slice'], less:['green mango','unripe','green'], not:['mangosteen'].concat(TREE, DRINK), poor:['ARASAAC:16813'] },   // its round stone looks like an apricot
    orange:{ q:'orange citrus fruit', names:['orange fruit','orange slice'], vi:['cam'], like:['citrus','slice'], not:['splash','paint','stain','color','flower','sunset'].concat(TREE, DRINK) },
    pear:{ q:'green pear fruit', names:['green pear'], vi:['lê'], like:['green','half','slice'], not:['prickly pear','cactus','cactus pear','pear tomato','avocado'].concat(TREE, DRINK) },
    watermelon:{ q:'watermelon slice', names:['water melon','watermelon slice'], vi:['hấu'], like:['slice','red'], not:TREE.concat(DRINK) },
    lime:{ q:'green lime citrus', names:['green lime','lime slice'], vi:['chanh'], like:['citrus','green','slice'], not:['limestone','palette','mojito'].concat(TREE, DRINK) },
    lemon:{ q:'yellow lemon fruit', names:['yellow lemon','lemon slice','half lemon','half a lemon'], vi:['chanh'], like:['citrus','yellow','slice'], not:['glass','lemonade','icing','glaze','tea'].concat(TREE, DRINK) },
    lemonade:{ q:'glass of lemonade', names:['glass of lemonade','lemon juice'], vi:['chanh'], like:['glass','drink','beverage','ice','straw'], need:['glass','drink','beverage','lemonade'], less:['carafe','pitcher','jug','ice cream'], not:['stand','lemonade stand','wine','beer','book','owl','monkey','tree','cocktail','alcohol'] },
    'orange juice':{ q:'glass of orange juice', names:['glass of orange juice'], vi:['cam'], like:['glass','drink','beverage','straw'], need:['juice','glass','drink','beverage'], less:['carton','packaging','bottle','label'], not:['tree','cocktail','alcohol','wine','milk','grape juice','apple juice','tomato juice','peach juice','carrot juice'] },
    thing:{ q:'everyday objects', ar:'everyday objects', names:['everyday object','object','household object','household item'], vi:['vật','thứ','cái'], like:['household','collection','set'], not:['logo','quality','contradict','oppose','typography','text','internet','iot','technology','sign','business','mind map','infographic','background'], group:0 }
  };
  const FRUITS = ['apple','pineapple','banana','coconut','grape','kiwi','mango','orange','pear','watermelon','lime','lemon','strawberry','cherry','raspberry','peach','tomato','avocado','plum','blueberry','papaya','carrot','grapefruit','vegetable'];
  // backdrops, patterns, line drawings: hard to read from the back row
  const NOISE = ['pattern','seamless','seamless pattern','wallpaper','texture','background','backdrop','frame','border','banner','collage','logo','silhouette','line art','outline','coloring page','coloring book','sketch','watercolor','painting','black and white','landscape','sunset','beach','abstract','low poly','card','greeting card','cat','dog','girl','boy','woman','man','child','people'];
  // a smiling fruit with arms: fun, but not the thing itself
  const FACE = ['character','mascot','anthropomorphic','kawaii','smile','smiling','smiley','emoji'];
  const CLEAN = ['isolated','white background','cut out','cutout','transparent background','transparent','clipart','clip art'];
  const forms = {};
  Object.entries(WORDS).forEach(([k, d]) => [k, ...d.names.filter(n => n.includes(k) || k === 'grape' || k === 'kiwi' || k === 'watermelon')].forEach(n => { forms[base(n)] = forms[base(n)] || k; }));

  /* Which sense is being looked for?
     query: what is in the search box; word: the word in the set. As long as the box
     still holds the word itself, its meaning and its set decide. Once the teacher
     types something else, only her words count. */
  function sense(query, ctx){
    const c = ctx || {}, q = base(query), own = !c.word || q === base(c.term || c.word);
    const vi = own ? norm(c.meaning) : '', vis = vi.split(' '), says = list => (list || []).some(t => vis.includes(t));
    const plain = tag => ({ id:q + (tag || ''), core:norm(query), names:[q], q:norm(query), ar:norm(query), like:[], less:[], not:[], soft:[], need:[], poor:[], known:false });
    const k = forms[q], d = WORDS[k];
    if(says(['màu'])) return Object.assign(plain('#color'), { q:norm(query) + ' color', like:['color'], not:['juice','tree','fruit','drink','bird'] });
    if(!d) return plain();
    // the meaning is clearly another one (kiwi: con chim), or nothing tells orange from orange
    if(vi && (!says(d.vi) || says(d.unless) || (says(['cây']) && !says(['trái','quả'])))) return plain('#other');
    return { id:k, core:k, names:[k, ...d.names].map(base), q:d.q, ar:d.ar || k, like:d.like.map(base), less:(d.less || []).map(base), not:d.not.map(base), soft:(d.soft || []).map(base), need:(d.need || []).map(base), poor:d.poor || [], group:d.group, known:true };
  }

  // null: a wrong picture. Otherwise higher is better; from GOOD on, it surely shows the word.
  const GOOD = 60, FAIR = 20;
  function score(c, s, approved){
    const at = (approved || []).indexOf(c.source + ':' + c.id);
    if(at >= 0) return 1000 - at;
    const labels = (c.labels || (c.label ? [c.label] : [])).map(base).filter(Boolean), tags = (c.tags || []).map(base).filter(Boolean);
    const all = labels.concat(tags), has = p => all.some(t => inside(t, p));
    let n = 0;
    if(s.not.some(p => labels.some(l => inside(l, p)))) return null;
    if(c.ordered && s.not.some(p => tags.slice(0, 4).some(t => inside(t, p)))) return null;
    if(s.need.length && !s.need.some(has)) return null;
    n -= Math.min(75, 25 * s.not.filter(p => !s.soft.includes(p) && tags.some(t => inside(t, p))).length);
    const exact = list => list.some(t => s.names.includes(t)), part = list => list.some(t => s.names.some(m => inside(t, m)));
    if(exact(labels)) n += 100;
    else if(part(labels)) n += 70;
    else {
      const i = tags.findIndex(t => s.names.includes(t)), j = tags.findIndex(t => s.names.some(m => inside(t, m)));
      const near = i < 0 ? (j < 0 ? -1 : j + 1) : j < 0 ? i : Math.min(i, j + 1);
      if(near >= 0) n += !c.ordered ? 60 : near < 1 ? 85 : near < 3 ? 65 : 25;
      else {
        const words = s.core.split(' ').map(single);
        if(words.length > 1 && words.every(has)) n += 45;
        else if(s.known) return null;                      // nothing says it shows the word
        else if(!all.length) n += 1;
        else n += words.some(has) ? 8 : 2;
      }
    }
    n += Math.min(24, 8 * s.like.filter(has).length);
    n -= Math.min(40, 20 * s.less.filter(p => all.includes(p)).length) + (FACE.some(p => all.includes(p)) ? 35 : 0);
    if(CLEAN.some(p => all.includes(base(p)))) n += 15;
    n -= Math.min(90, 30 * NOISE.filter(p => all.includes(base(p)) && !s.names.some(m => inside(m, base(p)))).length);
    if(s.group && c.ordered && FRUITS.filter(f => tags.includes(f)).length < s.group) n -= 70;   // one cherry is not "fruit"
    if(s.known && s.group === undefined){
      const others = FRUITS.filter(f => !s.names.includes(f) && !inside(s.core, f) && !(s.id === 'lemonade' && f === 'lemon') && tags.includes(f)).length;
      n -= others > 2 ? 90 : others * 20;                   // a table full of fruit does not say "kiwi"
    }
    if(tags.includes('ai generated')) n -= 10;
    if(c.vector) n += 10;
    if(c.w && c.h){ if(Math.max(c.w, c.h) < 200) n -= 30; if(Math.max(c.w / c.h, c.h / c.w) > 1.9) n -= 12; }
    if(s.poor.includes(c.source + ':' + c.id)) n -= 60;
    return n;
  }

  const address = u => { try{ const x = new URL(u); return x.host.toLowerCase() + x.pathname + x.search; }catch(e){ return String(u || ''); } };
  /* Best first, wrong ones out, each picture once. Equal scores keep the order they
     came in. Returns the candidates themselves; `n` is the score. */
  function rank(list, s, approved){
    const rated = list.map((c, i) => ({ c, i, n:score(c, s, approved) })).filter(x => x.n !== null && (!s.known || x.n >= FAIR));
    rated.sort((a, b) => b.n - a.n || a.i - b.i);
    const ids = new Set(), urls = new Set();
    return rated.filter(({ c }) => {
      const id = c.id == null ? null : c.source + ':' + c.id, u = c.u ? address(c.u) : null;
      if((id && ids.has(id)) || (u && urls.has(u))) return false;
      if(id) ids.add(id); if(u) urls.add(u);
      return true;
    }).map(x => Object.assign({}, x.c, { n:x.n }));
  }

  const api = { norm, sense, score, rank, GOOD, WORDS };
  if(typeof module === 'object' && module.exports) module.exports = api; else root.ImageRank = api;
})(typeof window === 'undefined' ? globalThis : window);
