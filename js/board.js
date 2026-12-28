/* =====================================================================
   Chạy đập số — the TV shows numbered pictures and says one word; two
   pupils run to the whiteboard, where the teacher wrote 1 2 3, and slap
   the number of the right picture. Nobody has to touch the TV.
   Everything around the round is js/duel.js; the rules are js/film.js.
   ===================================================================== */
window.Board = (function(){
  'use strict';
  const game = {
    id:'board', title:'Chạy đập số', cls:'slap far',
    gist:'Cô viết <b>1, 2, 3</b> thật to lên bảng. Bốc thăm từng cặp. Máy đọc một từ, hai em chạy lên đập số của hình đó.',
    counts:[3,4,5], count:0,
    looks:[2,3,5,8], look:1, lookLabel:'Xem hình trước', skip:'Đọc từ ngay',
    extra:{ label:'Được điểm khi', items:['Đập đúng số','Đập đúng và nói từ · khó hơn'] },
    listen:true, apart:true, film:true,
    heads:{ look:'Mỗi hình có một số. Nhìn kỹ nha!', get ask(){ return `${UI.icon('sound', 40)} Nghe rồi chạy lên đập số!`; } },     // UI is loaded after the games
    wait:'Hai em đứng sau vạch và nhìn các hình, chưa chạy vội.',
    hint:v => 'Hô <b>“One, two, three, go!”</b> rồi hai em mới chạy. '+(v.extra ? 'Em nào <b>đập đúng và nói đúng từ</b> trước thì được điểm.' : 'Em nào <b>đập đúng số</b> trước thì được điểm. Đập sai thì đập lại.'),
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
