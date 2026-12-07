/* =====================================================================
   Images — picture search for a word, from the browser (no server).
   Prefers CARTOON / illustration pictures for kids:
     1) Pixabay illustrations  — best cartoon look, needs a free key (below)
     2) Openverse illustrations — cartoon-ish, no key needed
     3) Wikipedia / Wikimedia  — real photos, only if nothing cartoon found
   Results are cached per query so a word isn't fetched twice.

   >>> Want nicer cartoon pictures? Get a FREE Pixabay key (30 seconds):
       1. Sign up at https://pixabay.com/accounts/register/
       2. Open https://pixabay.com/api/docs/  — your key is shown near the top
       3. Paste it between the quotes on the next line and save.
   Leaving it empty still works (uses Openverse + Wikipedia).
   ===================================================================== */
window.Images = (function(){
  'use strict';
  const PIXABAY_KEY = '';            // <-- paste your free Pixabay key here

  const MEM = {}, CK = 'wd.imgc.v2.', DAY = 864e5;
  const term = s => String(s || '').split(/[\/,(]/)[0].replace(/[^a-zA-Z\s-]/g, '').trim() || String(s || '').trim();

  function cacheGet(q){ if(MEM[q]) return MEM[q]; try{ const c = JSON.parse(localStorage.getItem(CK + q)); if(c && Date.now() - c.t < 60 * DAY) return (MEM[q] = c.l); }catch(e){} return null; }
  function cacheSet(q, l){ MEM[q] = l; try{ localStorage.setItem(CK + q, JSON.stringify({ t:Date.now(), l })); }catch(e){} }
  async function getJSON(url, ms){ const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 7000); try{ const r = await fetch(url, { signal:c.signal }); return r.ok ? await r.json() : null; }catch(e){ return null; } finally{ clearTimeout(t); } }

  // 1) Pixabay — clean cartoon illustrations (needs a key)
  async function pixabay(q){
    if(!PIXABAY_KEY) return [];
    const j = await getJSON(`https://pixabay.com/api/?key=${PIXABAY_KEY}&q=${encodeURIComponent(q)}&image_type=illustration&safesearch=true&per_page=30&category=`);
    if(!j || !j.hits) return [];
    return j.hits.map(h => ({ u:h.webformatURL || h.largeImageURL || h.previewURL, p:h.pageURL, s:'Pixabay' }));
  }

  // 2) Openverse — open illustrations, no key
  async function openverse(q){
    const j = await getJSON(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&category=illustration&mature=false&page_size=30`);
    if(!j || !j.results) return [];
    return j.results.map(r => ({ u:r.thumbnail || r.url, p:r.foreign_landing_url || r.url, s:'Openverse' })).filter(o => o.u);
  }

  // 3) Wikipedia + Wikimedia — photos, last resort
  async function wikimedia(q){
    const out = [];
    const wp = await getJSON(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages|pageprops&ppprop=disambiguation&piprop=thumbnail&pithumbsize=480&titles=${encodeURIComponent(q)}`);
    const pg = wp && wp.query && Object.values(wp.query.pages || {})[0];
    if(pg && pg.thumbnail && !(pg.pageprops && 'disambiguation' in pg.pageprops)) out.push({ u:pg.thumbnail.source, p:'https://en.wikipedia.org/wiki/' + encodeURIComponent(String(pg.title).replace(/ /g, '_')), s:'Wikipedia' });
    const cm = await getJSON(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=16&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap')}&prop=imageinfo&iiprop=url&iiurlwidth=400`);
    if(cm && cm.query) Object.values(cm.query.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).forEach(p => { const ii = p.imageinfo && p.imageinfo[0]; if(ii && ii.thumburl) out.push({ u:ii.thumburl, p:ii.descriptionurl, s:'Wikimedia Commons' }); });
    return out;
  }

  async function search(query){
    const q = String(query || '').trim(); if(!q) return [];
    const hit = cacheGet(q); if(hit) return hit;
    const seen = new Set(), out = [];
    const add = list => list.forEach(o => { if(o && o.u && !seen.has(o.u) && !/\.svg(\?|$)/i.test(o.u)){ seen.add(o.u); out.push(o); } });

    try{ add(await pixabay(q)); }catch(e){}            // cartoon (with key)
    if(out.length < 8){ try{ add(await openverse(q)); }catch(e){} }   // cartoon-ish, keyless
    if(out.length < 4){ try{ add(await wikimedia(q)); }catch(e){} }   // photos, last resort

    const l = out.slice(0, 30);
    if(l.length) cacheSet(q, l);
    return l;
  }

  // the first good picture for a word (auto-fill): search its main word, ignoring "/ ( ,"
  async function best(word){ const l = await search(term(word)); return l[0] || null; }

  return { search, best, term };
})();
