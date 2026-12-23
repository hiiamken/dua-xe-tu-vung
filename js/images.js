/* =====================================================================
   Images — picture search for a word, from the browser (no server).
   Prefers CARTOON / pictogram pictures for kids, in this order:
     1) ARASAAC pictograms     — clean single-object clipart made for
        teaching children (no people, no scene); NO key needed. Primary.
     2) Pixabay illustrations  — extra clipart variety, needs a free key
        (its illustrations often show whole scenes, so it comes second)
     3) Openverse illustrations — more variety, no key
     4) Wikipedia / Wikimedia  — real photos, only if nothing cartoon found
   Results are cached per query so a word isn't fetched twice.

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
  const MEM = {}, CK = 'wd.imgc.v6.', DAY = 864e5;
  const term = s => {
    const base = String(s || '').split(/[\/,(]/)[0].replace(/[^a-zA-Z\s-]/g, '').trim();
    return ALIAS[base.toLowerCase()] || base || String(s || '').trim();
  };

  function cacheGet(q){ if(MEM[q]) return MEM[q]; try{ const c = JSON.parse(localStorage.getItem(CK + q)); if(c && Date.now() - c.t < 60 * DAY) return (MEM[q] = c.l); }catch(e){} return null; }
  function cacheSet(q, l){ MEM[q] = l; try{ localStorage.setItem(CK + q, JSON.stringify({ t:Date.now(), l })); }catch(e){} }
  async function getJSON(url, ms){ const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 7000); try{ const r = await fetch(url, { signal:c.signal }); return r.ok ? await r.json() : null; }catch(e){ return null; } finally{ clearTimeout(t); } }

  // 1) Pixabay — rich clipart (needs a key)
  // webformatURL stops working after a day; the preview's address stays, and has a 640px twin
  const lasting = h => /_150\.\w+$/.test(h.previewURL || '') ? h.previewURL.replace(/_150(\.\w+)$/, '_640$1') : h.previewURL || h.webformatURL;
  async function pixabay(q){
    if(!PIXABAY_KEY) return [];
    const j = await getJSON(`https://pixabay.com/api/?key=${PIXABAY_KEY}&q=${encodeURIComponent(q)}&image_type=illustration&safesearch=true&per_page=30`);
    return (j && j.hits || []).map(h => ({ u:lasting(h), p:h.pageURL, s:'Pixabay' }));
  }

  // 2) ARASAAC — clear pictograms made for teaching kids (no key, CC BY-NC-SA)
  async function arasaac(q){
    const j = await getJSON(`https://api.arasaac.org/v1/pictograms/en/search/${encodeURIComponent(q)}`);
    if(!Array.isArray(j)) return [];
    return j.slice(0, 24).map(p => ({ u:`https://static.arasaac.org/pictograms/${p._id}/${p._id}_500.png`, p:`https://arasaac.org/pictograms/en/${p._id}`, s:'ARASAAC' }));
  }

  // 3) Openverse — open illustrations, no key
  async function openverse(q){
    const j = await getJSON(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&category=illustration&mature=false&page_size=30`);
    return (j && j.results || []).map(r => ({ u:r.thumbnail || r.url, p:r.foreign_landing_url || r.url, s:'Openverse' })).filter(o => o.u);
  }

  // 4) Wikipedia + Wikimedia — photos, last resort
  async function wikimedia(q){
    const out = [];
    const wp = await getJSON(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages|pageprops&ppprop=disambiguation&piprop=thumbnail&pithumbsize=480&titles=${encodeURIComponent(q)}`);
    const pg = wp && wp.query && Object.values(wp.query.pages || {})[0];
    if(pg && pg.thumbnail && !(pg.pageprops && 'disambiguation' in pg.pageprops)) out.push({ u:pg.thumbnail.source, p:'https://en.wikipedia.org/wiki/' + encodeURIComponent(String(pg.title).replace(/ /g, '_')), s:'Wikipedia' });
    const cm = await getJSON(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap')}&prop=imageinfo&iiprop=url&iiurlwidth=400`);
    if(cm && cm.query) Object.values(cm.query.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).forEach(p => { const ii = p.imageinfo && p.imageinfo[0]; if(ii && ii.thumburl) out.push({ u:ii.thumburl, p:ii.descriptionurl, s:'Wikimedia Commons' }); });
    return out;
  }

  async function search(query){
    const q = String(query || '').trim(); if(!q) return [];
    const hit = cacheGet(q); if(hit) return hit;
    const seen = new Set(), out = [];
    const add = list => list.forEach(o => { if(o && o.u && !seen.has(o.u) && !/\.svg(\?|$)/i.test(o.u)){ seen.add(o.u); out.push(o); } });

    try{ add(await arasaac(q)); }catch(e){}                            // clean kid clipart, keyless — primary
    if(out.length < 12){ try{ add(await pixabay(q)); }catch(e){} }     // extra clipart (with key)
    if(out.length < 12){ try{ add(await openverse(q)); }catch(e){} }   // more cartoon variety
    if(out.length < 3){ try{ add(await wikimedia(q)); }catch(e){} }    // photos, only if nothing cartoon

    const l = out.slice(0, 30);
    if(l.length) cacheSet(q, l);
    return l;
  }

  // the first good picture for a word (auto-fill): search its main word, ignoring "/ ( ,"
  async function best(word){ const l = await search(term(word)); return l[0] || null; }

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
