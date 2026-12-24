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
    id:'slap', title:'Đập từ', cls:'slap',
    gist:'Máy đọc một từ tiếng Anh. Hai em thi nhau đập vào đúng hình trên bảng. Ai đập đúng trước thì được điểm.',
    looks:[2,3,5,8], look:1, lookLabel:'Xem hình trước', skip:'Đọc từ ngay',
    extra:{ label:'Trên thẻ hiện gì?', items:['Hình ảnh','Chữ tiếng Anh'] },
    listen:true,
    heads:{ look:'Nhìn các thẻ, chuẩn bị nghe!', get ask(){ return `${UI.icon('sound', 40)} Nghe và đập!`; } },     // UI is loaded after the games
    wait:'Hai em nhìn các thẻ, chưa đập vội.',
    hint:'Em nào đập đúng trước thì bấm <b>Đúng</b> bên em đó. Đập sai thì bạn kia được đập tiếp.',
    how:v => [
      [Pepper.faces.join(''), 'Hai bạn lên bảng, đứng hai bên và <b>nhìn các thẻ</b>.'],
      [`<i>🔊</i>${Lobby.say('banana!')}`, 'Máy đọc <b>một từ tiếng Anh</b>. Nghe thật kỹ nhé.'],
      [`<em>${v.extra ? 'banana' : '🍌'}</em>${hand}`, `<b>Đập vào đúng ${v.extra ? 'từ' : 'hình'}</b>. Ai đúng trước thì được 1 điểm.`],
      [Pepper.faces[0]+'<i>🏆</i>', `Được <b>${v.goal} điểm</b> trước là thắng, rồi đến cặp tiếp theo.`]
    ],
    ask:word => word.en,
    card:(w, v) => ({
      cls:v.phase==='reveal' && w!==v.word ? 'dim' : '',
      html:v.extra ? `<span class="pep-clue" lang="en">${esc(w.en)}</span>` : Pepper.prompt(w,'picture')
    })
  };
  return { open:(root, setId) => Duel.open(root, setId, game), hand };
})();
