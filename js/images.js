/* =====================================================================
   Images — picture search for a word, from the browser (no server).
   ARASAAC (pictograms made for teaching children, no key) and Pixabay
   (clipart, free key) are asked together, Openverse when few pictures fit,
   Wikipedia / Wikimedia photos as a last resort. js/image-rank.js then
   throws out what does not show the word and puts the best first.
   Only the search words go out: never the meaning, the class or the set.

   >>> Optional, for extra clipart variety: a FREE Pixabay key (30 seconds)
       1. Sign up at https://pixabay.com/accounts/register/
       2. Open https://pixabay.com/api/docs/  — your key is near the top
       3. Paste it between the quotes on the next line and save.
   Leaving it empty still gives cartoon pictures (ARASAAC + Openverse).
   ===================================================================== */
window.Images = (function(){
  'use strict';
  const PIXABAY_KEY = '53768525-7e2f36bcd12acddb40db39668';   // free Pixabay key (client-side, read-only)

  // a few ambiguous words search better under a clearer keyword
  const ALIAS = { flat:'apartment', picture:'painting', mat:'rug', bookcase:'bookshelf' };
  const MAX = 30, ENOUGH = 8, DAY = 864e5;
  // the 8 is the version of the ranking: raise it when js/image-rank.js changes
  const MEM = {}, RUN = new Map(), OLD = /^wd\.imgc\.v[1-7]\./, CK = 'wd.imgc.v8.';
  try{ Object.keys(localStorage).filter(k => OLD.test(k)).forEach(k => localStorage.removeItem(k)); }catch(e){}   // only our own old search results
  const term = s => {
    const base = String(s || '').split(/[\/,(]/)[0].replace(/[^a-zA-Z\s-]/g, '').trim();
    return ALIAS[base.toLowerCase()] || base || String(s || '').trim();
  };

  function cacheGet(k){ if(MEM[k]) return MEM[k]; try{ const c = JSON.parse(localStorage.getItem(CK + k)); if(c && Array.isArray(c.l) && c.l.length && Date.now() - c.t < 30 * DAY) return (MEM[k] = c.l); }catch(e){} return null; }
  function cacheSet(k, l){ MEM[k] = l; try{ localStorage.setItem(CK + k, JSON.stringify({ t:Date.now(), l })); }catch(e){} }
  // null = the site did not answer, which is not the same as "nothing found"
  async function getJSON(url, ms){ const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 7000); try{ const r = await fetch(url, { signal:c.signal }); return r.ok ? await r.json() : r.status === 404 ? [] : null; }catch(e){ return null; } finally{ clearTimeout(t); } }

  /* Every source answers with candidates for ImageRank plus u (address), p (page), s (name). */

  // clear pictograms made for teaching kids (no key, CC BY-NC-SA)
  const pictogram = id => ({ u:`https://static.arasaac.org/pictograms/${id}/${id}_500.png`, p:`https://arasaac.org/pictograms/en/${id}`, s:'ARASAAC' });
  async function arasaac(q){
    const j = await getJSON(`https://api.arasaac.org/v1/pictograms/en/search/${encodeURIComponent(q)}`);
    return j && (Array.isArray(j) ? j : []).slice(0, 40).map(p => Object.assign(pictogram(p._id), { source:'ARASAAC', id:p._id,
      labels:(p.keywords || []).map(k => k.keyword), tags:[].concat(p.tags || [], p.categories || []) }));
  }

  // rich clipart (needs a key). webformatURL stops working after a day, so it is
  // never kept; the preview's address stays, and has a 640px twin
  const lasting = h => (h.previewURL || '').replace(/_150(\.\w+)$/, '_640$1');
  async function pixabay(q, type){
    if(!PIXABAY_KEY) return [];
    const j = await getJSON(`https://pixabay.com/api/?key=${PIXABAY_KEY}&q=${encodeURIComponent(q)}&image_type=${type}&safesearch=true&per_page=30`);
    return j && (j.hits || []).filter(h => h.previewURL).map(h => ({ u:lasting(h), p:h.pageURL, s:'Pixabay', source:'Pixabay', id:h.id, labels:[],
      tags:String(h.tags || '').split(','), ordered:true, vector:type === 'vector', w:h.imageWidth, h:h.imageHeight }));
  }

  // open illustrations, no key
  async function openverse(q){
    const j = await getJSON(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&category=illustration&mature=false&page_size=20`);
    return j && (j.results || []).filter(r => r.thumbnail || r.url).map(r => ({ u:r.thumbnail || r.url, p:r.foreign_landing_url || r.url, s:'Openverse', source:'Openverse', id:r.id,
      labels:[r.title], tags:(r.tags || []).map(t => t.name), w:r.width, h:r.height }));
  }

  // photos, last resort: titles are short, so ask for the word itself
  async function wikimedia(q){
    const [wp, cm] = await Promise.all([
      getJSON(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages|pageprops&ppprop=disambiguation&piprop=thumbnail&pithumbsize=480&titles=${encodeURIComponent(q)}`),
      getJSON(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap')}&prop=imageinfo&iiprop=url|size&iiurlwidth=400`)]);
    if(!wp && !cm) return null;
    const out = [], pg = wp && wp.query && Object.values(wp.query.pages || {})[0];
    if(pg && pg.thumbnail && !(pg.pageprops && 'disambiguation' in pg.pageprops)) out.push({ u:pg.thumbnail.source, p:'https://en.wikipedia.org/wiki/' + encodeURIComponent(String(pg.title).replace(/ /g, '_')), s:'Wikipedia', source:'Wikipedia', id:pg.pageid, labels:[pg.title] });
    if(cm && cm.query) Object.values(cm.query.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).forEach(p => { const ii = p.imageinfo && p.imageinfo[0]; if(ii && ii.thumburl) out.push({ u:ii.thumburl, p:ii.descriptionurl, s:'Wikimedia Commons', source:'Wikimedia', id:p.pageid, labels:[String(p.title || '').replace(/^File:|\.\w+$/g, '')], w:ii.width, h:ii.height }); });
    return out;
  }

  /* Pictures for what is in the search box, best first, at most 30.
     ctx = { word, meaning, setId } tells kiwi the fruit from kiwi the bird; it is
     used here only and never sent. */
  function search(query, ctx){
    const q = String(query || '').trim(); if(!q) return Promise.resolve([]);
    const s = ImageRank.sense(q, ctx && Object.assign({ term:term(ctx.word) }, ctx)), k = ImageRank.norm(q) + '|' + s.id;
    const hit = cacheGet(k); if(hit) return Promise.resolve(hit);
    if(!RUN.has(k)) RUN.set(k, gather(s, k).finally(() => RUN.delete(k)));
    return RUN.get(k);
  }
  async function gather(s, k){
    const drawn = s.known && window.Words && Words.drawn[s.core] || [];
    const approved = drawn.map(id => 'ARASAAC:' + id);
    let pool = drawn.map(id => Object.assign(pictogram(id), { source:'ARASAAC', id, labels:[s.core] })), whole = true, l = [];
    const take = async list => {
      (await Promise.all(list.map(p => p.catch(() => null)))).forEach(r => { if(r) pool = pool.concat(r.filter(o => o.u && !/\.svg(\?|$)/i.test(o.u))); else whole = false; });
      l = ImageRank.rank(pool, s, approved);
    };
    const good = () => l.filter(o => o.n >= ImageRank.GOOD).length;
    await take([arasaac(s.ar), pixabay(s.q, 'illustration'), pixabay(s.core, 'vector')]);
    if(good() < ENOUGH) await take([openverse(s.q)].concat(s.q !== s.core ? pixabay(s.core, 'illustration') : []));
    if(good() < 3) await take([wikimedia(s.core)]);
    l = l.slice(0, MAX).map(o => ({ u:o.u, p:o.p, s:o.s }));
    if(l.length && whole) cacheSet(k, l);                 // a half answer is shown, but asked again next time
    return l;
  }

  // the first good picture for a word (auto-fill): search its main word, ignoring "/ ( ,"
  async function best(word, ctx){ const l = await search(term(word), Object.assign({ word }, ctx)); return l[0] || null; }

  // a picture chosen from the device: shrink it so it fits in the browser's
  // storage, then keep it as data (no network needed to show it afterwards).
  function fromFile(file, max){
    max = max || 480;
    return new Promise((resolve, reject) => {
      if(!file || !/^image\//.test(file.type || '')){ reject(new Error('not-image')); return; }
      const fr = new FileReader();
      fr.onerror = () => reject(new Error('read'));
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('decode'));
        img.onload = () => {
          const scale = Math.min(1, max / Math.max(img.width, img.height) || 1);
          const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          const cx = cv.getContext('2d');
          cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h);           // flatten transparency to white
          cx.drawImage(img, 0, 0, w, h);
          let u; try{ u = cv.toDataURL('image/jpeg', 0.85); }catch(e){ u = fr.result; }
          resolve({ u, p:'', s:'Thiết bị' });
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  return { search, best, term, fromFile };
})();
