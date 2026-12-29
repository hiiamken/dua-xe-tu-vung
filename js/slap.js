/* =====================================================================
   Đập từ — pictures on the board, the computer says one word in English,
   two pupils race to slap the right picture. The teacher sees who was
   first. Everything around the round is js/duel.js.
   ===================================================================== */
window.Slap = (function(){
  'use strict';
  const esc = Lobby.esc;
  const hand = `<svg class="slap-hand" viewBox="0 0 100 112" aria-hidden="true"><g fill="#ffd0a1" stroke="#5a2410" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M30 62V22a7.500 7.500 0 0 1 15 0V13a7.500 7.500 0 0 1 15 0v9a7.500 7.500 0 0 1 15 0v12a7 7 0 0 1 14 0v36c0 24-13 37-33 37-16 0-25-7-33-20L9 65c-6-10 6-17 13-9Z"/>
    <path d="M45 22v28M60 22v28M75 34v18" fill="none"/></g></svg>`;
  const game = {
    id:'slap', title:'Slap the Word', cls:'slap',
    gist:'Listen to the word. Two players race to slap the right picture. The first one gets a point.',
    looks:[2,3,5,8], look:1, lookLabel:'Time to look', skip:'Say the word',
    extra:{ label:'What is on the cards?', items:['Pictures','English words'] },
    listen:true,
    heads:{ look:'Look at the cards. Get ready!', get ask(){ return `${UI.icon('sound', 40)} Listen and slap!`; } },     // UI is loaded after the games
    wait:'Look only. Don’t slap yet!',
    hint:'The first correct slap gets the point. Wrong? Your friend can try.',
    how:v => [
      [Cast.two().map(c => c.face).join(''), 'Two players come to the board and <b>look at the cards</b>.'],
      [`<i>🔊</i>${Lobby.say('banana!')}`, '<b>Listen</b> to the word.'],
      [`<em>${v.extra ? 'banana' : '🍌'}</em>${hand}`, `<b>Slap the right ${v.extra ? 'word' : 'picture'}</b>. The first one gets 1 point.`],
      [Cast.two()[0].face+'<i>🏆</i>', `The first with <b>${v.goal} ${v.goal>1?'points':'point'}</b> wins. Then the next pair!`]
    ],
    ask:word => word.en,
    card:(w, v) => ({
      cls:v.phase==='reveal' && w!==v.word ? 'dim' : '',
      html:v.extra ? `<span class="pep-clue" lang="en">${esc(w.en)}</span>` : Pepper.prompt(w,'picture')
    })
  };
  return { open:(root, setId) => Duel.open(root, setId, game), hand };
})();
