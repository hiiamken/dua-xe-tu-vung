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

  function mapErr(e){
    const m = ((e && e.message) || '').toLowerCase();
    if(m.includes('invalid login')) return 'Sai tên đăng nhập hoặc mật khẩu.';
    if(m.includes('already') && m.includes('registered')) return 'Tên đăng nhập này đã có người dùng.';
    if(m.includes('confirm')) return 'Hãy tắt "Confirm email" trong Supabase rồi thử lại.';
    if(m.includes('password')) return 'Mật khẩu chưa hợp lệ (tối thiểu 6 ký tự).';
    return (e && e.message) || 'Có lỗi, thử lại nhé.';
  }

  async function pull(){
    const c = client(); if(!c || !user) return null;
    const { data, error } = await c.from(TABLE).select('data').eq('user_id', user.id).maybeSingle();
    if(error) return null;
    return data && data.data ? data.data : null;
  }
  async function pushNow(){
    const c = client(); if(!c || !user) return false;
    const row = { user_id:user.id, username:nameOf(), data:Store.snapshot(), updated_at:new Date().toISOString() };
    const { error } = await c.from(TABLE).upsert(row, { onConflict:'user_id' });
    return !error;
  }
  function pushSoon(){ if(!user) return; clearTimeout(pushT); pushT = setTimeout(() => { pushNow().catch(() => {}); }, 800); }

  // on login: load this teacher's cloud data; a brand-new account gets the
  // starter Furniture set (no pictures) and that is pushed up as her first copy.
  async function afterLogin(){
    Store.clearLocal();
    const remote = await pull();
    if(remote && Array.isArray(remote.sets) && remote.sets.length) Store.loadSnapshot(remote, true);
    else { Store.seedDefault(); await pushNow(); }
    emit();
  }

  async function signIn(username, password){
    const c = client(); if(!c) throw new Error('Chưa bật đăng nhập.');
    const { data, error } = await c.auth.signInWithPassword({ email:emailFor(username), password });
    if(error) throw new Error(mapErr(error));
    user = data.user; await afterLogin(); return nameOf();
  }
  async function signUp(username, password){
    const c = client(); if(!c) throw new Error('Chưa bật đăng nhập.');
    const u = String(username || '').trim();
    if(u.length < 3) throw new Error('Tên đăng nhập cần ít nhất 3 ký tự.');
    if(String(password || '').length < 6) throw new Error('Mật khẩu cần ít nhất 6 ký tự.');
    const { data, error } = await c.auth.signUp({ email:emailFor(u), password, options:{ data:{ username:u } } });
    if(error) throw new Error(mapErr(error));
    if(data.session){ user = data.user; }
    else {                              // "Confirm email" still on → try to sign in anyway
      const r = await c.auth.signInWithPassword({ email:emailFor(u), password });
      if(r.error) throw new Error('Đã tạo tài khoản. Hãy tắt "Confirm email" trong Supabase rồi đăng nhập.');
      user = r.data.user;
    }
    await afterLogin(); return nameOf();
  }
  async function signOut(){ const c = client(); if(c){ try{ await c.auth.signOut({ scope:'local' }); }catch(e){} } user = null; Store.clearLocal(); emit(); }

  async function init(){
    if(!ready()){ booted = true; emit(); return; }
    const c = client();
    Store.onChange(pushSoon);                                   // local edits flow up
    try{ const { data } = await c.auth.getSession(); if(data && data.session) user = data.session.user; }catch(e){}
    booted = true;
    if(user){ try{ await afterLogin(); }catch(e){ emit(); } } else emit();
    try{ c.auth.onAuthStateChange((ev) => { if(ev === 'SIGNED_OUT'){ user = null; Store.clearLocal(); emit(); } }); }catch(e){}
  }

  return { enabled:configured, ready, init, onAuth, signIn, signUp, signOut,
           username:nameOf, loggedIn:() => !!user, booted:() => booted };
})();
