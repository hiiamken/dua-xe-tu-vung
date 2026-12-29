/* =====================================================================
   FX — confetti bursts and a fireworks finale on one full-screen canvas.
   FX.burst(x,y,color) for a correct answer, FX.show() for the winner,
   FX.show(true) a short one, when there are many winners.
   ===================================================================== */
window.FX = (function(){
  'use strict';
  let cv = null, cx = null, parts = [], raf = 0, running = false;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#ffd93d','#ff6b6b','#4dabf7','#51cf66','#cc5de8','#ff922b','#ffffff','#ff6fb5'];

  function ensure(){
    if(cv) return;
    cv = document.createElement('canvas'); cv.className = 'fxlayer'; document.body.appendChild(cv);
    cx = cv.getContext('2d'); resize(); addEventListener('resize', resize);
  }
  function resize(){ if(!cv) return; const d = window.devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function loop(){
    raf = requestAnimationFrame(loop);
    cx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0);
    if(!parts.length){ running = false; cancelAnimationFrame(raf); return; }
    parts.forEach(p => {
      p.vy += .18; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.life--; p.rot += p.vr;
      cx.globalAlpha = Math.max(0, Math.min(1, p.life / 20));
      cx.fillStyle = p.c;
      if(p.sq){ cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); cx.restore(); }
      else { cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, 7); cx.fill(); }
    });
    cx.globalAlpha = 1;
  }
  function run(){ if(!running){ running = true; loop(); } }
  function emit(x, y, n, spread, cols){
    ensure(); if(RM) n = Math.min(n, 12);
    for(let i = 0; i < n; i++){
      const a = Math.random() * Math.PI * 2, sp = Math.random() * spread + 1;
      parts.push({ x, y, vx:Math.cos(a) * sp, vy:Math.sin(a) * sp - 2, s:Math.random() * 4 + 2,
        c:(cols || COLORS)[(Math.random() * (cols || COLORS).length) | 0], life:Math.random() * 30 + 42,
        sq:Math.random() < .6, rot:Math.random() * 6, vr:(Math.random() - .5) * .3 });
    }
    run();
  }
  let rainTimer = 0, fwTimer = 0;
  function rain(ticks, per){
    ensure(); clearInterval(rainTimer);
    const drop = () => { for(let i = 0; i < (per || 22); i++) parts.push({ x:Math.random() * innerWidth, y:-20, vx:(Math.random() - .5) * 3, vy:Math.random() * 2.2 + .7, s:Math.random() * 6 + 3, c:COLORS[(Math.random() * COLORS.length) | 0], life:360, sq:Math.random() < .7, rot:Math.random() * 6, vr:(Math.random() - .5) * .35 }); run(); };
    if(RM){ drop(); return; }
    let n = 0; rainTimer = setInterval(() => { drop(); if(++n > (ticks || 22)) clearInterval(rainTimer); }, 140);
  }

  return {
    burst(x, y, color){ emit(x, y, 28, 7, color ? [color, '#ffffff', '#ffd93d'] : null); },
    firework(){ const c = COLORS[(Math.random() * COLORS.length) | 0]; emit(innerWidth * (.15 + Math.random() * .7), innerHeight * (.12 + Math.random() * .3), 70, 10, [c, '#ffffff']); },
    show(brief){
      ensure(); clearInterval(fwTimer); rain(brief ? 16 : 52);                       // ~7s of dense falling confetti
      if(RM){ this.firework(); return; }
      emit(0, innerHeight * .78, 48, 13, null); emit(innerWidth, innerHeight * .78, 48, 13, null); // opening side cannons
      let n = 0; fwTimer = setInterval(() => { this.firework(); if(Math.random() < .6) this.firework(); if(++n > (brief ? 7 : 22)) clearInterval(fwTimer); }, 300); // ~7s of fireworks
    },
    clear(){ clearInterval(rainTimer); clearInterval(fwTimer); parts = []; if(cx) cx.clearRect(0, 0, innerWidth, innerHeight); running = false; cancelAnimationFrame(raf); }
  };
})();
