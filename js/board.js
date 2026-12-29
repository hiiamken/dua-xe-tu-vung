/* =====================================================================
   Chạy đập số — the TV shows numbered pictures and says one word; two
   pupils run to the whiteboard, where the teacher wrote 1 2 3, and slap
   the number of the right picture. Nobody has to touch the TV.
   Everything around the round is js/duel.js; the teacher shows it with a round of her own, or with js/film.js.
   ===================================================================== */
window.Board = (function(){
  'use strict';
  const game = {
    id:'board', title:'Run and Slap', cls:'slap far',
    gist:n => `Write a big <b>${Array.from({length:n}, (_,i) => i+1).join(', ')}</b> on the whiteboard. Two players listen, run and slap the number of the right picture.`,
    counts:[3,4,5], count:0,
    looks:[2,3,5,8], look:1, lookLabel:'Time to look', skip:'Say the word',
    extra:{ label:'To get a star', items:['Slap the number','Slap and say the word · harder'] },
    listen:true, apart:true, film:true, show:true,
    heads:{ look:'Every picture has a number. Look!', get ask(){ return `${UI.icon('sound', 40)} Listen! What number?`; } },     // UI is loaded after the games
    wait:'Stay behind the line. Look, don’t run yet!',
    hint:v => (v.move ? '' : 'Run on the green light, <b>GO!</b> ')+(v.extra ? 'The first to <b>slap it and say the word</b> gets the star.' : 'The first to <b>slap the right number</b> gets the star. Wrong? Try again!'),
    demo:['Point and say <b>the numbers and the words</b>.', 'Listen to the word. <b>What number is it?</b>', 'Green light, <b>GO!</b> Run and <b>slap the number</b>.', 'Correct? <b>You get a star!</b> Say the word together.'],
    ask:word => word.en,
    card:(w, v, i) => ({
      cls:v.phase==='reveal' && w!==v.word ? 'dim' : '',
      html:`<i class="tv-num">${i+1}</i>${Pepper.prompt(w,'picture')}`
    })
  };
  const ink = 'stroke="#1e2340" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  const num = (x, n, col) => `<text x="${x}" y="90" font-size="56" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="800" fill="${col}">${n}</text>`;
  const art = () => `<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="24" y="14" width="206" height="116" rx="12" fill="#fff" ${ink}/>${num(62,1,'#1e2340')}${num(125,2,'#d92d4b')}${num(190,3,'#1e2340')}
      <g transform="translate(124 50) rotate(-14 50 56) scale(.92)">${Slap.hand.replace(/<svg[^>]*>|<\/svg>/g,'')}</g><path d="M252 34l12-12M268 62h18" fill="none" ${ink}/></svg>`;
  return { open:(root, setId) => Duel.open(root, setId, game), art };
})();
