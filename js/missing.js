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
    gist:'Hai em nhìn các hình. Hình úp xuống, một hình biến mất. Ai nói đúng từ còn thiếu trước thì được điểm.',
    counts:[3,4,6,8], count:0,           // three pictures: enough to remember for the little ones
    looks:[3,5,8,12], look:1, lookLabel:'Thời gian nhìn', skip:'Úp hình ngay',
    extra:{ label:'Khi mở lại', items:['Dễ · để ô trống','Khó · đổi chỗ các hình'] },
    cover:1100, music:true,
    heads:{ look:'Nhìn kỹ và nhớ nhé!', cover:'Nhắm mắt lại…', ask:'<span lang="en">What is missing?</span>' },
    wait:'Hai em nhìn hình, chưa nói vội.',
    hint:'Em nào nói đúng trước thì bấm <b>Đúng</b> bên em đó. Nói sai thì nói lại.',
    how:v => [
      [['🍎','🍌','🍇'].map(tile).join(''), `Hai bạn lên bảng, <b>nhìn và nhớ</b> các hình trong ${v.secs} giây.`],
      [tile('🍎')+'<em class="gone">?</em>'+tile('🍇'), 'Hình úp xuống, rồi <b>một hình biến mất</b>.'],
      [Pepper.faces[0]+Lobby.say('banana!'), 'Ai <b>nói đúng từ tiếng Anh</b> trước thì được 1 điểm.'],
      [Pepper.faces[0]+'<i>🏆</i>', `Được <b>${v.goal} điểm</b> trước là thắng, rồi đến cặp tiếp theo.`]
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
