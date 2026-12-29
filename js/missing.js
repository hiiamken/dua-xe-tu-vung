/* =====================================================================
   What is missing? — two pupils look at some pictures, the pictures are
   covered, one disappears. First to say it in English gets the point.
   Everything around the round is js/duel.js.
   ===================================================================== */
window.Missing = (function(){
  'use strict';
  const tile = x => `<em>${x}</em>`;
  const game = {
    id:'missing', title:'What is missing?', lang:'en',
    gist:'Look at the pictures. They turn over and one is gone. The first to say the missing word gets a point.',
    counts:[3,4,6,8], count:0,           // three pictures: enough to remember for the little ones
    looks:[3,5,8,12], look:1, lookLabel:'Time to look', skip:'Turn them over',
    extra:{ label:'After that', items:['Easy · leave a gap','Hard · move the pictures'] },
    cover:1100,
    heads:{ look:'Look and remember!', cover:'Close your eyes…', ask:'<span lang="en">What is missing?</span>' },
    wait:'Look only. Don’t say it yet!',
    hint:'The first correct word gets the point. Wrong? Try again!',
    how:v => [
      [['🍎','🍌','🍇'].map(tile).join(''), `Two players come up. <b>Look and remember</b> for ${v.secs} seconds.`],
      [tile('🍎')+'<em class="gone">?</em>'+tile('🍇'), 'The pictures turn over and <b>one is gone</b>.'],
      [Cast.two()[0].face+Lobby.say('banana!'), 'The first to <b>say the word</b> gets 1 point.'],
      [Cast.two()[0].face+'<i>🏆</i>', `The first with <b>${v.goal} ${v.goal>1?'points':'point'}</b> wins. Then the next pair!`]
    ],
    ask:() => 'What is missing?',
    after:(cards, word, v) => v.extra ? [...Words.mix(cards.filter(w => w!==word)), word] : cards,
    card(w, v){
      const down = v.phase==='cover', hole = v.phase==='ask' && w===v.word;
      return { cls:down ? 'down' : hole ? 'hole' : '', html:down || hole ? '<b>?</b>' : Pepper.prompt(w,'picture') };
    }
  };
  return { open:(root, setId) => Duel.open(root, setId, game) };
})();
