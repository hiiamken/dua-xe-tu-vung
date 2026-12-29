/* =====================================================================
   Voice — recordings of common words and of what the games say, much
   louder and clearer than the browser's own voice (which cannot go above
   its normal volume). UI.speak plays one when there is one and lets the
   browser read every other word.
   The files are audio/voice/<text>.mp3, made with Kokoro-82M (Apache 2.0).
     Voice.has(text) · Voice.ready(text) loads it · Voice.play(text, done, fail) · Voice.stop()
   ===================================================================== */
window.Voice = (function(){
  'use strict';
  const LIST = new Set(`angry animal ant apple arm armchair arms aunt autumn avocado baby backpack bag ball balloon banana bat bath bathroom beach beans bear beautiful bed bedroom bee bicycle big bike bird birthday black blanket blue board board-game boat body book bookcase bookshop boots bottle bounce box boy bread breakfast brother brown brush burger bus butter butterfly cake camera candle candy cap car carrot carrots cat catch chair cheese cherry chick chicken children chips chocolate circle clap clap-your-hands classroom clean climb clock close cloud cloudy clown coat coconut coffee cold color colour computer cook cookie corn cousin cow crab crayon crocodile cucumber cup cupboard dad dance dance-like-a-monkey dentist desk diamond dining-room dinner dinosaur dirty doctor dog doll dolphin door dragon-fruit draw dress drink drive driver drum duck ear ears eat egg eggs eight eighteen elephant eleven eraser eye eyes face family fan farm farmer fast father feet fifteen finger firefighter fish five flat floor flower fly fly-like-a-bird foot fork four fourteen fox friday fridge fried-rice friend frog fruit game garden giraffe girl glass glasses gloves glue go go-in-slow-motion goat golden-round-two-stars good-morning good-night goodbye grandfather grandma grandmother grandpa grape grapes grass gray great-job-everybody green grey guitar hair hall hand handbag hands happy hat head heart helicopter hello high-five-your-friend hippo hit home honey hop hop-like-a-rabbit hop-on-one-foot horse hospital hot house house-home hungry ice-cream jacket jeans jellyfish juice jump jump-like-a-frog jump-like-a-frog-3-times kangaroo key kick king kitchen kite kiwi knee koala lamp leaf leg legs lemon lemonade library lime lion listen living-room lizard long look lorry lunch man mango map mat meat melon milk mirror mom monday monkey moon mother motorbike mountain mouse move-like-a-robot mum mushroom new nine nineteen no noodles nose notebook nurse old one onion open orange orange-juice owl paint panda papaya paper park parrot party peach pear peas pen pencil pencil-case penguin phone piano picture pie pig pillow pilot pineapple pink pizza plane plate play playground please plum point polar-bear police-officer policeman potato potatoes present pumpkin purple puzzle queen rabbit radio rain rainbow rainy reach-for-the-stars read ready rectangle red rice ride river roar-like-a-lion robot rocket rubber rug rug-mat ruler run sad salad salt sand sandwich saturday sausage scared scarf school school-bag scissors scooter sea seven seventeen shark sheep shelf shell ship shirt shoe shoes shop short shorts shoulder sing singer sister sit six sixteen skip skirt sky sleep sleepy slow small snail snake snow snowy soap sock socks sofa sorry soup speak spider spoon spring square stand star steady stomp-like-an-elephant stop strawberry street sugar summer sun sunday sunny sweets swim t-shirt table take-a-bow tall taxi tea teacher teddy teddy-bear teeth television television-tv ten thank-you the-bear-wins the-cat-wins the-chick-wins the-dinosaur-wins the-elephant-wins the-fox-wins the-frog-wins the-koala-wins the-lion-wins the-monkey-wins the-panda-wins the-penguin-wins the-pig-wins the-rabbit-wins the-tiger-wins the-unicorn-wins thing thirsty thirteen three throw thursday tiger tiptoe-like-a-cat tired toe tomato tomatoes too-early-go-back tooth toothbrush towel train tree triangle trousers truck tuesday turtle tv twelve twenty two ugly umbrella uncle unicorn walk walk-like-a-penguin walk-like-a-robot walk-like-an-elephant walk-sideways-like-a-crab watch water watermelon wave wednesday whale what-is-missing white wind window windy winter wolf woman write yellow yes yo-yo yogurt young zebra zoo`.split(/\s+/));
  const slug = t => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const kept = new Map();
  let now = null;
  const has = t => LIST.has(slug(t));
  function get(t){
    const k = slug(t);
    if(!kept.has(k)){ const a = new Audio(`audio/voice/${k}.mp3`); a.preload = 'auto'; kept.set(k, a); }
    return kept.get(k);
  }
  function stop(){ if(now){ now.onended = now.onerror = null; now.pause(); now = null; } }
  function play(text, done, fail){
    if(!has(text)) return false;
    stop();
    const a = now = get(text), lost = () => { if(now === a){ stop(); kept.delete(slug(text)); fail(); } };
    a.onended = done; a.onerror = lost; a.volume = 1;
    try{ a.currentTime = 0; }catch(e){}
    a.play().catch(e => { if(e.name !== 'AbortError') lost(); });
    return true;
  }
  return { has, play, stop, ready:t => { if(has(t)) get(t); } };
})();
