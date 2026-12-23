/* =====================================================================
   Cloud — optional login + saving per username (Supabase).
   When turned on, a teacher logs in and her word sets + settings live in
   the cloud, the same on every device, instead of only in this browser.
   Leave the two keys below blank and the app keeps working exactly as
   before (saved in this browser only) — no login shown.

   >>> Turn it on (one time):
       1. Make a free project at https://supabase.com
       2. Project → Settings → API: copy the Project URL and the anon key.
       3. Paste them below and save.
       4. Supabase → Authentication → Providers → Email: turn OFF
          "Confirm email" (there is no real inbox for usernames).
       5. Supabase → SQL Editor: run the commands in supabase-schema.sql.
   ===================================================================== */
window.Cloud = (function(){
  'use strict';
  const SUPABASE_URL = 'https://yimdhtajotgkvbkzgvoo.supabase.co';   // Project URL
  const SUPABASE_ANON_KEY = 'sb_publishable_GnEICMFHq5Sgyxlboog0YA_9nw8mghW';   // publishable key (browser-safe with RLS)
  const EMAIL_DOMAIN = 'dua-xe.local';   // username is turned into a fake email for Auth
  const TABLE = 'game_data';

  let sb = null, user = null, pushT = 0, booted = false;
  const listeners = [];

  const configured = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);
  const ready = () => configured() && !!(window.supabase && window.supabase.createClient);
  function client(){ if(!sb && ready()) sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY); return sb; }

  const emailFor = u => String(u || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '') + '@' + EMAIL_DOMAIN;
  const nameOf = () => (user && user.user_metadata && user.user_metadata.username) || (user && user.email ? user.email.split('@')[0] : '');

  function emit(){ const n = user ? nameOf() : null; listeners.forEach(f => { try{ f(n); }catch(e){} }); }
  function onAuth(cb){ listeners.push(cb); try{ cb(user ? nameOf() : null); }catch(e){} }

  const OFFLINE = 'Không kết nối được database. Dữ liệu trên mạng vẫn giữ nguyên, hãy thử lại sau nhé.';
  function mapErr(e){
    const m = ((e && e.message) || '').toLowerCase();
    if((e && e.name === 'AuthRetryableFetchError') || m.includes('fetch') || m.includes('network') || m.includes('load failed')) return OFFLINE;
    if(m.includes('invalid login')) return 'Sai tên đăng nhập hoặc mật khẩu.';
    if(m.includes('already') && m.includes('registered')) return 'Tên đăng nhập này đã có người dùng.';
    if(m.includes('confirm')) return 'Hãy tắt "Confirm email" trong Supabase rồi thử lại.';
    if(m.includes('password')) return 'Mật khẩu chưa hợp lệ (tối thiểu 6 ký tự).';
    return (e && e.message) || 'Có lỗi, thử lại nhé.';
  }

  // null means "no row yet" (new account). A failed read must throw instead,
  // or the caller would mistake it for a new account and overwrite her data.
  async function pull(u){
    const { data, error } = await client().from(TABLE).select('data').eq('user_id', u.id).maybeSingle();
    if(error) throw new Error(OFFLINE);
    return data && data.data ? data.data : null;
  }
  async function pushNow(){
    const c = client(); if(!c || !user) return false;
    const row = { user_id:user.id, username:nameOf(), data:Store.snapshot(), updated_at:new Date().toISOString() };
    const { error } = await c.from(TABLE).upsert(row, { onConflict:'user_id' });
    return !error;
  }
  function pushSoon(){ if(!user) return; clearTimeout(pushT); pushT = setTimeout(async () => {
    let ok = false; try{ ok = await pushNow(); }catch(e){}
    if(!ok && user) UI.toast('⚠️ Chưa lưu được lên mạng. Hãy bấm Sao lưu để giữ bài.');
  }, 800); }

  // on login: load this teacher's cloud data; a brand-new account gets the
  // starter Furniture set (no pictures) and that is pushed up as her first copy.
  // `user` is only set once the read succeeded, so nothing can be pushed before.
  async function afterLogin(u){
    const remote = await pull(u);
    clearTimeout(pushT);
    user = u;
    Store.clearLocal();
    if(remote && Array.isArray(remote.sets) && remote.sets.length) Store.loadSnapshot(remote, true);
    else { if(remote) Store.loadSnapshot({ sets:[], cfg:remote.cfg }, true); Store.seedDefault(); await pushNow(); }   // no word sets left: keep her settings and classes
    emit();
  }

  async function signIn(username, password){
    const c = client(); if(!c) throw new Error('Chưa bật đăng nhập.');
    const { data, error } = await c.auth.signInWithPassword({ email:emailFor(username), password });
    if(error) throw new Error(mapErr(error));
    await afterLogin(data.user); return nameOf();
  }
  async function signUp(username, password){
    const c = client(); if(!c) throw new Error('Chưa bật đăng nhập.');
    const u = String(username || '').trim();
    if(u.length < 3) throw new Error('Tên đăng nhập cần ít nhất 3 ký tự.');
    if(String(password || '').length < 6) throw new Error('Mật khẩu cần ít nhất 6 ký tự.');
    const { data, error } = await c.auth.signUp({ email:emailFor(u), password, options:{ data:{ username:u } } });
    if(error) throw new Error(mapErr(error));
    let u2 = data.user;
    if(!data.session){                  // "Confirm email" still on → try to sign in anyway
      const r = await c.auth.signInWithPassword({ email:emailFor(u), password });
      if(r.error) throw new Error('Đã tạo tài khoản. Hãy tắt "Confirm email" trong Supabase rồi đăng nhập.');
      u2 = r.data.user;
    }
    await afterLogin(u2); return nameOf();
  }
  async function signOut(){ const c = client(); if(c){ try{ await c.auth.signOut({ scope:'local' }); }catch(e){} } user = null; Store.clearLocal(); emit(); }

  async function init(){
    if(!ready()){ booted = true; emit(); return; }
    const c = client();
    Store.onChange(pushSoon);                                   // local edits flow up
    let u = null, failed = false;
    try{ const { data } = await c.auth.getSession(); if(data && data.session) u = data.session.user; }catch(e){}
    if(u){ try{ await afterLogin(u); }catch(e){ failed = true; } }
    booted = true; emit();
    if(failed) UI.toast(OFFLINE);
    try{ c.auth.onAuthStateChange((ev) => { if(ev === 'SIGNED_OUT'){ user = null; Store.clearLocal(); emit(); } }); }catch(e){}
  }

  return { enabled:configured, ready, init, onAuth, signIn, signUp, signOut,
           username:nameOf, loggedIn:() => !!user, booted:() => booted };
})();
