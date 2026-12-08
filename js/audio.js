/* =====================================================================
   Sound — a cheerful backing loop and game effects, synthesised in the
   browser with the Web Audio API. No audio files, works offline.
   Volume and on/off come from Store.cfg().
   ===================================================================== */
window.Sound = (function(){
  'use strict';
  let AC = null, master = null, musicG = null, sfxG = null, playing = false, timer = null, nextT = 0;
  let leadI = 0, bassI = 0, leadBeat = 0, bassBeat = 0, pos = 0;

  // a bright bouncy loop in C major — [midi, beats]; bass walks underneath
  const LEAD = [[72,.5],[76,.5],[79,.5],[76,.5],[77,.5],[74,.5],[71,1],[72,.5],[74,.5],[76,1],[72,.5],[71,.5],[69,1],[67,1]];
  const BASS = [[48,1],[55,1],[53,1],[55,1],[48,1],[55,1],[50,1],[55,1]];
  const BPM = 130, SPB = 60 / BPM;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const cfg = () => (window.Store ? Store.cfg() : { vol:.6, music:true, sfx:true });

  function ctx(){
    if(AC) return AC;
    try{
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain(); master.gain.value = cfg().vol; master.connect(AC.destination);
      musicG = AC.createGain(); musicG.gain.value = .55; musicG.connect(master);
      sfxG = AC.createGain(); sfxG.gain.value = 1; sfxG.connect(master);
    }catch(e){ AC = null; }
    return AC;
  }
  function resume(){ const a = ctx(); if(a && a.state !== 'running'){ try{ a.resume(); }catch(e){} } }
  function note(freq, t, dur, type, gain, dest){
    if(!AC) return;
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + .02);
    g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    o.connect(g); g.connect(dest || sfxG); o.start(t); o.stop(t + dur + .05);
  }
  function schedule(){
    if(!AC) return;
    if(AC.state !== 'running'){ try{ AC.resume(); }catch(e){} } // speech / lost focus can suspend us — bring music back
    const now = AC.currentTime;
    if(nextT < now - .2) nextT = now + .05;                      // context was frozen (e.g. during a spoken word): resync, don't dump a burst of catch-up notes
    while(nextT < AC.currentTime + .25){
      if(pos + 1e-6 >= leadBeat){ const [lm, lb] = LEAD[leadI]; if(lm) note(hz(lm), nextT, lb * SPB * .9, 'triangle', .2, musicG); leadBeat += lb; leadI = (leadI + 1) % LEAD.length; }
      if(pos + 1e-6 >= bassBeat){ const [bm, bb] = BASS[bassI]; if(bm) note(hz(bm), nextT, bb * SPB * .8, 'sawtooth', .09, musicG); bassBeat += bb; bassI = (bassI + 1) % BASS.length; }
      note(9200, nextT, .025, 'square', .012, musicG); // light hat
      pos += .5; nextT += SPB / 2;
    }
    timer = setTimeout(schedule, 60);
  }

  return {
    unlock(){ resume(); },
    setVol(v){ if(master) master.gain.setTargetAtTime(v, (AC || {}).currentTime || 0, .02); },
    music(on){
      if(on && !cfg().music) on = false;
      if(on){ if(playing || !ctx()) return; resume(); playing = true; leadI = bassI = 0; leadBeat = bassBeat = pos = 0; nextT = AC.currentTime + .1; schedule(); }
      else { playing = false; clearTimeout(timer); }
    },
    stop(){ playing = false; clearTimeout(timer); },
    ok(){ if(!cfg().sfx || !ctx()) return; resume(); const t = AC.currentTime; [60, 64, 67, 72].forEach((m, i) => note(hz(m), t + i * .07, .25, 'triangle', .28)); },
    no(){ if(!cfg().sfx || !ctx()) return; resume(); const t = AC.currentTime; note(196, t, .18, 'sawtooth', .2); note(146, t + .12, .3, 'sawtooth', .2); },
    tick(){ if(!cfg().sfx || !ctx()) return; resume(); note(880, AC.currentTime, .05, 'square', .1); },
    fanfare(){ if(!ctx()) return; resume(); const t = AC.currentTime; let o = 0; [[72,.18],[72,.18],[72,.18],[76,.5],[74,.18],[76,.18],[79,.75]].forEach(([m, d]) => { note(hz(m), t + o, d, 'triangle', .3); note(hz(m - 12), t + o, d, 'sawtooth', .12); o += d; }); }
  };
})();
