/* =====================================================================
   Sound — a cheerful backing loop and game effects, synthesised in the
   browser with the Web Audio API. Recorded are the tunes (FILES, below; if one
   cannot be played, a synthesised tune takes over) and the claps, cheers, drum
   and whistle of the pair games (CLIPS, from Mixkit).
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
  /* "chase": a sneaky A-minor tune for Chuyền ớt. heat 0 → 1 → 2 adds drums
     and a running arpeggio, speeds up, and finally lifts the key. */
  const ROOTS = [45, 41, 38, 40], CHORDS = [[69,72,76],[65,69,72],[62,65,69],[64,68,71]];
  const SNEAK = [69,0,72,71,69,0,64,0, 65,0,69,67,65,0,60,0, 62,0,65,64,62,0,69,0, 68,0,71,68,64,0,76,0];
  const WALK = [0, 0, 12, 0, 0, 7, 12, 7];
  let theme = 'race', heat = 0, step = 0, noiseBuf = null;
  function noise(t, dur, gain, freq, dest, type){
    if(!noiseBuf){ noiseBuf = AC.createBuffer(1, AC.sampleRate * 1.5, AC.sampleRate); const d = noiseBuf.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noiseBuf; f.type = type || 'highpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + dur);
  }
  function thump(t, from, to, dur, gain, dest){
    const o = AC.createOscillator(), g = AC.createGain();
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .02);
  }
  // The tunes: `chase` is Chuyền ớt, `play` the pair games (js/duel.js). To change one, change its file here.
  // chuyen-ot.mp3 is "Happy Kids" by the_mountain, nhac-choi.mp3 "Monkey Game" by danyvin, both Pixabay.
  const FILES = { chase:'audio/chuyen-ot.mp3', play:'audio/nhac-choi.mp3' };
  const CLIPS = { clap:'audio/vo-tay.mp3', cheer:'audio/reo-ho.mp3', drum:'audio/trong.mp3', whistle:'audio/coi.mp3' };
  // The recorded tune. It speeds up with the heat (same pitch) and carries on
  // from where it stopped, so every round does not start with the same bars.
  const RATE = [1, 1.15, 1.32], TRACK_GAIN = .6;
  let track = null, low = false, talking = false;
  const tracks = {}, clips = {};
  const loud = () => Math.min(1, cfg().vol * TRACK_GAIN) * (talking ? .06 : low ? .16 : 1);
  const settle = () => { if(track) track.volume = loud(); if(musicG) musicG.gain.setTargetAtTime(talking ? .03 : low ? .09 : .55, AC.currentTime, .05); };
  function prepare(tune){
    const file = FILES[tune || 'chase'];
    if(!tracks[file]){ tracks[file] = new Audio(file); tracks[file].loop = true; tracks[file].preload = 'auto'; }
    track = tracks[file];
  }
  function clip(name, gain){
    if(!cfg().sfx) return;
    const a = clips[name] = clips[name] || new Audio(CLIPS[name]);
    a.full = Math.min(1, cfg().vol * (gain || 1)); a.volume = a.full * (talking ? .15 : 1); a.currentTime = 0; a.play().catch(() => {});
  }
  function playTrack(){
    const mine = theme;
    prepare(mine);
    track.volume = loud(); track.playbackRate = RATE[heat];
    track.play().catch(e => {
      if(e.name === 'AbortError' || !playing || theme !== mine) return;      // paused again before it began
      nextT = AC.currentTime + .1; clearTimeout(timer); schedule();
    });
  }
  function halt(){ playing = false; clearTimeout(timer); if(track) track.pause(); }
  function chaseStep(t){
    const bar = step >> 4, up = heat > 1 ? 3 : 0, six = 60 / [122, 140, 164][heat] / 4;
    if(step % 2 === 0){
      const e = step / 2, m = SNEAK[e];
      note(hz(ROOTS[bar] + WALK[e % 8] + up), t, six * 1.7, 'sawtooth', .13, musicG);
      if(m) note(hz(m + up), t, six * 1.8, 'triangle', .26, musicG);
      noise(t, .03, .05, 8000, musicG);
    }
    if(heat) note(hz(CHORDS[bar][step % 3] + 12 + up), t, six * .8, 'square', .035, musicG);
    if(step % (heat > 1 ? 2 : 4) === 0) thump(t, 150, 45, .14, .42, musicG);
    if(heat && step % 8 === 4) noise(t, .13, .16, 1500, musicG);
    step = (step + 1) % 64;
    return six;
  }
  function schedule(){
    if(!AC) return;
    if(AC.state !== 'running'){ try{ AC.resume(); }catch(e){} } // speech / lost focus can suspend us — bring music back
    const now = AC.currentTime;
    if(nextT < now - .2) nextT = now + .05;                      // context was frozen (e.g. during a spoken word): resync, don't dump a burst of catch-up notes
    if(theme === 'chase'){ while(nextT < AC.currentTime + .2) nextT += chaseStep(nextT); timer = setTimeout(schedule, 50); return; }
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
    music(on, tune){
      if(on && !cfg().music) on = false;
      if(on){ if(playing || !ctx()) return; resume(); playing = true; theme = tune || 'race'; heat = step = 0; leadI = bassI = 0; leadBeat = bassBeat = pos = 0; nextT = AC.currentTime + .1; if(FILES[theme]) playTrack(); else schedule(); }
      else halt();
    },
    stop(){ halt(); },
    prepare,
    // softer while a word is being read, so everybody hears it
    duck(on){ if(on === low) return; low = on; settle(); },
    // while a word is spoken (UI.speak) everything else is nearly silent
    talk(on){ if(on === talking) return; talking = on; settle(); Object.values(clips).forEach(a => { if(a.full) a.volume = a.full * (on ? .15 : 1); }); },
    ready(){ Object.keys(CLIPS).forEach(k => { if(!clips[k]){ clips[k] = new Audio(CLIPS[k]); clips[k].preload = 'auto'; } }); },
    clap(){ clip('clap', .8); }, cheer(){ clip('cheer', 1.1); }, drum(){ clip('drum', 1.2); }, whistle(){ clip('whistle', .8); },
    hushClips(){ Object.values(clips).forEach(a => a.pause()); },
    // red, yellow (0, 1): two low beeps; green (2): a high one
    light(n){ if(!cfg().sfx || !ctx()) return; resume(); const t = AC.currentTime; note(n > 1 ? 1047 : 523, t, n > 1 ? .5 : .2, 'triangle', .4); if(n < 2) thump(t, 130, 50, .16, .4, sfxG); },
    // a star lands: every star of the same pupil sounds higher
    star(n){ if(!cfg().sfx || !ctx()) return; resume(); const t = AC.currentTime; [76, 79, 84, 88].forEach((m, i) => note(hz(m + n * 2), t + i * .055, .3, 'triangle', .24)); },
    pop(n){ if(!cfg().sfx || !ctx()) return; resume(); note(hz(64 + (n || 0) % 14), AC.currentTime, .12, 'triangle', .22); },
    ok(){ if(!cfg().sfx || !ctx()) return; resume(); const t = AC.currentTime; [60, 64, 67, 72].forEach((m, i) => note(hz(m), t + i * .07, .25, 'triangle', .28)); },
    no(){ if(!cfg().sfx || !ctx()) return; resume(); const t = AC.currentTime; note(196, t, .18, 'sawtooth', .2); note(146, t + .12, .3, 'sawtooth', .2); },
    // how hot the pepper is, 0–2: drives the chase tune
    heat(level){ if(level === heat) return; heat = level; if(track) track.playbackRate = RATE[level]; },
    boom(){ if(!cfg().sfx || !ctx()) return; resume(); const t = AC.currentTime; noise(t, 1.1, .5, 900, sfxG, 'lowpass'); thump(t, 170, 28, .8, .6, sfxG); [72, 68, 65, 60].forEach((m, i) => note(hz(m), t + .35 + i * .13, .2, 'triangle', .22)); },
    tick(){ if(!cfg().sfx || !ctx()) return; resume(); note(880, AC.currentTime, .05, 'square', .1); },
    fanfare(){ if(!ctx()) return; resume(); const t = AC.currentTime; let o = 0; [[72,.18],[72,.18],[72,.18],[76,.5],[74,.18],[76,.18],[79,.75]].forEach(([m, d]) => { note(hz(m), t + o, d, 'triangle', .3); note(hz(m - 12), t + o, d, 'sawtooth', .12); o += d; }); }
  };
})();
