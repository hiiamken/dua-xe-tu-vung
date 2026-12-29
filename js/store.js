/* =====================================================================
   Store — word sets and settings, kept in this browser (localStorage).
   A set:  { id, name, emoji, color, words:[word], created, updated }
   A word: { id, en, vi, img:{u,p,s}|null, more?:[{u,p,s}] }  (js/words.js)
   Nothing leaves the device except the picture searches in images.js.
   ===================================================================== */
window.Store = (function(){
  'use strict';
  const K_SETS = 'wd.sets.v5', K_CFG = 'wd.cfg.v1';
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const read = (k, f) => { try{ const v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; }catch(e){ return f; } };
  const write = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } };

  const COLORS = ['#6d5efc','#3b7bff','#ff6fb5','#28c76f','#ff9f43','#ff5a6e','#00b8d4','#8d6e63'];

  /* a handful of ready-to-play sets so the app isn't empty on first open.
     Pictures are fetched by the English word when a game starts. */
  const SEED = [
    { name:'Furniture', emoji:'🛋️', color:'#8d6e63', words:[
      ['house / home','ngôi nhà'],['flat','căn hộ'],['window','cửa sổ'],['door','cái cửa'],
      ['table','cái bàn'],['armchair','ghế bành'],['sofa','ghế sô-pha'],['chair','cái ghế'],
      ['bookcase','kệ sách'],['lamp','cái đèn'],['mirror','cái gương'],['picture','bức tranh'],
      ['television / TV','ti vi'],['floor','sàn nhà'],['wall','bức tường'],['rug / mat','tấm thảm'] ] }
  ];

  function hydrate(seed, i){
    return { id:uid(), name:seed.name, emoji:seed.emoji, color:seed.color || COLORS[i % COLORS.length],
      created:Date.now(), updated:Date.now(),
      words:seed.words.map(([en, vi]) => ({ id:uid(), en, vi, img:null })) };
  }

  function all(){ return read(K_SETS, null); }
  function persist(list){ return write(K_SETS, list); }

  // the sets as stored now (no auto-seeding — a new teacher is seeded once,
  // on first login, by the cloud layer, or on load when the cloud is off).
  function seedIfEmpty(){ return all() || []; }

  // anyone (the cloud sync) can listen for local changes to push them up
  let changeCb = null;
  function fire(){ if(changeCb){ try{ changeCb(); }catch(e){} } }

  return {
    uid, COLORS,
    sets(){ return seedIfEmpty(); },
    // the ready-made fruit set is there until she saves her own version of it
    get(id){ return seedIfEmpty().find(s => s.id === id) || (id === 'fruit' ? Words.starter() : null); },
    library(){ const l = seedIfEmpty(); return l.some(s => s.id === 'fruit') ? l : l.concat(Words.starter()); },
    create(name){ const list = seedIfEmpty(); const s = { id:uid(), name:name || 'Bộ từ mới', emoji:'📚', color:Store.COLORS[list.length % Store.COLORS.length], words:[], created:Date.now(), updated:Date.now() }; list.unshift(s); persist(list); fire(); return s; },
    save(set){ const list = seedIfEmpty(); const i = list.findIndex(s => s.id === set.id); set.updated = Date.now(); if(i < 0) list.unshift(set); else list[i] = set; const ok = persist(list); fire(); return ok; },
    remove(id){ persist(seedIfEmpty().filter(s => s.id !== id)); fire(); },
    newWord(en, vi){ return { id:uid(), en:(en||'').trim(), vi:(vi||'').trim(), img:null }; },
    cfg(){ return Object.assign({ turns:0, dist:'same', mode:'turn', peek:false, useTime:true, theme:'race', music:true, sfx:true, vol:0.6, blue:'Blue Team', red:'Red Team', lastSet:null }, read(K_CFG, {})); },
    setCfg(patch){ const c = Object.assign(this.cfg(), patch); write(K_CFG, c); fire(); return c; },

    // ----- class lists -----
    // { id, name, pupils:[{ id, name }] }, kept inside the settings object so they
    // sync and back up with it, and survive a visit from an older copy of the app.
    classes(){
      const list = this.cfg().classes;
      return (Array.isArray(list) ? list : []).filter(c => c && c.id && Array.isArray(c.pupils))
        .map(c => ({ id:String(c.id), name:String(c.name || 'Lớp'), pupils:c.pupils.filter(p => p && p.id && p.name).map(p => ({ id:String(p.id), name:String(p.name) })) }));
    },
    saveClass(k){ const list = this.classes(), i = list.findIndex(c => c.id === k.id); if(i < 0) list.push(k); else list[i] = k; return this.setClasses(list); },
    removeClass(id){ return this.setClasses(this.classes().filter(c => c.id !== id)); },
    setClasses(list){ const ok = write(K_CFG, Object.assign(read(K_CFG, {}), { classes:list })); fire(); return ok; },

    // the starter set a brand-new teacher gets: Furniture, no pictures yet
    // (she picks each one herself). Written silently; caller decides to push.
    seedDefault(){ const list = SEED.map(hydrate); persist(list); return list; },
    // forget everything in this browser (on logout, so the next teacher
    // starts clean and no data leaks between accounts on a shared computer).
    clearLocal(){ try{ localStorage.removeItem(K_SETS); localStorage.removeItem(K_CFG); }catch(e){} },

    // ----- used by the cloud sync (js/cloud.js) -----
    onChange(cb){ changeCb = cb; },
    snapshot(){ return { sets:all() || [], cfg:read(K_CFG, {}) }; },
    // write a snapshot from the cloud into this browser, without firing a
    // push back up (silent = true). Returns true on success.
    loadSnapshot(data, silent){
      if(!data || !Array.isArray(data.sets)) return false;
      const clean = data.sets.filter(s => s && s.id && Array.isArray(s.words));
      const ok = persist(clean);
      if(data.cfg && typeof data.cfg === 'object') write(K_CFG, data.cfg);
      if(!silent) fire();
      return ok;
    },

    /* backup: everything to a JSON string the teacher can save as a file */
    exportAll(){ return JSON.stringify({ app:'dua-xe-tu-vung', v:1, at:Date.now(), sets:all() || [], cfg:read(K_CFG, {}) }); },
    /* restore: load a backup. mode 'merge' adds sets (skipping ids already
       present); 'replace' overwrites everything. Returns how many sets came in. */
    importAll(text, mode){
      let data; try{ data = JSON.parse(text); }catch(e){ throw new Error('Tệp sao lưu không đọc được.'); }
      const incoming = data && Array.isArray(data.sets) ? data.sets : null;
      if(!incoming) throw new Error('Tệp này không phải bản sao lưu của trò chơi.');
      const clean = incoming.filter(s => s && s.id && Array.isArray(s.words));
      let list;
      if(mode === 'replace'){ list = clean; }
      else { list = all() || []; const have = new Set(list.map(s => s.id)); clean.forEach(s => { if(!have.has(s.id)) list.push(s); }); }
      if(!persist(list)) throw new Error('Không lưu được (bộ nhớ đầy hoặc bị chặn).');
      if(data.cfg && typeof data.cfg === 'object'){
        const mine = this.classes(), theirs = Array.isArray(data.cfg.classes) ? data.cfg.classes : null;
        const merged = !theirs ? mine : mode === 'replace' ? theirs : mine.concat(theirs.filter(c => c && !mine.some(m => m.id === c.id)));
        write(K_CFG, Object.assign(read(K_CFG, {}), data.cfg, { classes:merged }));
      }
      return clean.length;
    }
  };
})();
