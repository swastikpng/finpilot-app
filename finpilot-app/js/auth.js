/* ================= optional email account (Supabase Auth) =================
   Rules that keep the privacy promise intact:
   1. Email login never runs by itself: no request until the user taps a
      button. Turning it off restores a strictly zero-network app.
   2. Only email + password are sent, and only when the user taps Sign in.
   3. The refresh token lives INSIDE the encrypted vault (state.account),
      never in plaintext localStorage. Access tokens live in memory only.
   4. Backups strip the account, so a backup cannot silently sign in a device.
   5. No transaction, balance, note or photo is ever sent to the auth server.

   FinPilot ships one shared Supabase project so login works with zero setup.
   Both values below are public (they are meant to be shipped in clients).
   Users can paste their own project in Server settings, or turn login off.
*/

const AUTH_CFG_KEY = "finpilot_authcfg";

const AUTH_DEFAULTS = {
  url: "https://jqouhdxnnnlcbhjictcg.supabase.co",
  key: "sb_publishable_db5a4pRFhxxqZXIfRPl_Bg_era4FyTj"
};

let authCfg = null;
let authOff = false;         /* user explicitly chose local-only */
let authSession = null;      /* access token, memory only */
let authMode = "signin";     /* signin | signup */
let authView = "auto";       /* auto | config */
let authDraftEmail = "";
let authBusy = false;

/* ---------- config ---------- */
function authLoad(){
  authOff = false;
  try{
    const c = JSON.parse(safeGet(AUTH_CFG_KEY) || "null");
    if(c && c.off){ authOff = true; authCfg = null; return; }
    if(c && c.url && c.key){
      authCfg = { url:String(c.url), key:String(c.key), custom:true };
      return;
    }
  }catch(e){}
  authCfg = (AUTH_DEFAULTS.url && AUTH_DEFAULTS.key)
    ? { url:AUTH_DEFAULTS.url, key:AUTH_DEFAULTS.key, custom:false }
    : null;
}
function authConfigured(){ return !!(authCfg && authCfg.url && authCfg.key); }

function authNormalizeUrl(v){
  const s = String(v || "").trim().replace(/\/+$/, "");
  return /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(s) ? s : "";
}
function authSaveConfig(url, key){
  const u = authNormalizeUrl(url);
  const k = String(key || "").trim();
  if(!u) return { ok:false, err:"Project URL must start with https://" };
  if(k.length < 20 || /\s/.test(k)) return { ok:false, err:"Paste the anon public key" };
  if(/service_role/i.test(k)) return { ok:false, err:"Never put the service_role key in an app" };
  authCfg = { url:u, key:k, custom:true };
  authOff = false;
  safeSet(AUTH_CFG_KEY, JSON.stringify({ url:u, key:k }));
  renderAccountCard();
  return { ok:true };
}
function authUseDefault(){
  if(!AUTH_DEFAULTS.url || !AUTH_DEFAULTS.key) return false;
  authCfg = { url:AUTH_DEFAULTS.url, key:AUTH_DEFAULTS.key, custom:false };
  authOff = false;
  safeDel(AUTH_CFG_KEY);
  renderAccountCard();
  return true;
}
function authDisable(){
  authCfg = null;
  authOff = true;
  safeSet(AUTH_CFG_KEY, JSON.stringify({ off:true }));
  renderAccountCard();
}
function authClearConfig(){ authDisable(); }

/* ---------- HTTP ---------- */
async function authApi(path, opts){
  if(!authConfigured()) throw new Error("not-configured");
  const o = opts || {};
  const ctrl = new AbortController();
  const timer = setTimeout(()=>ctrl.abort(), 15000);
  try{
    const res = await fetch(authCfg.url + path, {
      method: o.method || "GET",
      headers: Object.assign({
        "apikey": authCfg.key,
        "Content-Type": "application/json"
      }, o.headers || {}),
      body: o.body,
      signal: ctrl.signal,
      cache: "no-store"
    });
    let text = "";
    try{ text = await res.text(); }catch(e){}
    let json = null;
    if(text){ try{ json = JSON.parse(text); }catch(e){} }
    return { ok:res.ok, status:res.status, json, text };
  }finally{
    clearTimeout(timer);
  }
}
function authServerMsg(r){
  const j = (r && r.json) || {};
  return String(j.msg || j.error_description || j.error || j.message || "").trim();
}
function authErrorText(e){
  if(!e) return "Something went wrong.";
  if(e.name === "AbortError") return "The server did not answer. Check your connection.";
  if(e instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(String(e.message || "")))
    return "No connection. Email login needs internet.";
  if(e.message === "not-configured") return "Add your auth server first.";
  return String(e.message || "Something went wrong.").slice(0, 180);
}

/* ---------- session ---------- */
function authAdopt(j){
  const u = (j && j.user) || {};
  const prev = (state && state.account) || {};
  authSession = {
    accessToken: (j && j.access_token) || "",
    expiresAt: Date.now() + (Number(j && j.expires_in) || 3600) * 1000,
    email: u.email || prev.email || "",
    uid: u.id || prev.uid || ""
  };
  if(state){
    state.account = {
      email: authSession.email,
      uid: authSession.uid,
      refreshToken: (j && j.refresh_token) || prev.refreshToken || ""
    };
    save();
  }
}

async function authSignIn(email, password){
  const r = await authApi("/auth/v1/token?grant_type=password", {
    method:"POST",
    body: JSON.stringify({ email, password })
  });
  if(!r.ok){
    const m = authServerMsg(r).toLowerCase();
    if(r.status === 400 && m.indexOf("invalid login") >= 0) throw new Error("Email or password is wrong.");
    if(m.indexOf("email not confirmed") >= 0) throw new Error("Confirm your email first — check your inbox.");
    if(m.indexOf("user already registered") >= 0) throw new Error("That email already has an account. Sign in instead.");
    throw new Error(authServerMsg(r) || "Sign-in failed.");
  }
  if(!r.json || !r.json.access_token) throw new Error("The server returned no session.");
  authAdopt(r.json);
  return { ok:true, email: authSession.email };
}

async function authSignUp(email, password){
  const r = await authApi("/auth/v1/signup", {
    method:"POST",
    body: JSON.stringify({ email, password })
  });
  if(!r.ok){
    const m = authServerMsg(r).toLowerCase();
    if(m.indexOf("already") >= 0 || m.indexOf("registered") >= 0)
      throw new Error("That email already has an account. Sign in instead.");
    if(m.indexOf("password") >= 0) throw new Error("Password must be at least 8 characters.");
    throw new Error(authServerMsg(r) || "Could not create the account.");
  }
  if(r.json && r.json.access_token){ authAdopt(r.json); return { ok:true, signedIn:true }; }
  return { ok:true, signedIn:false };
}

async function authRefresh(){
  const rt = state && state.account && state.account.refreshToken;
  if(!rt || !authConfigured()) return false;
  const r = await authApi("/auth/v1/token?grant_type=refresh_token", {
    method:"POST",
    body: JSON.stringify({ refresh_token: rt })
  });
  if(!r.ok){
    const m = authServerMsg(r).toLowerCase();
    if(r.status === 400 || r.status === 401 || m.indexOf("refresh") >= 0)
      throw new Error("Session expired — sign in again.");
    throw new Error(authServerMsg(r) || "Could not refresh the session.");
  }
  authAdopt(r.json);
  return true;
}

async function authSignOut(){
  const token = authSession && authSession.accessToken;
  authSession = null;
  if(state){ state.account = null; save(); }
  renderAccountCard();
  if(token && authConfigured()){
    authApi("/auth/v1/logout", { method:"POST", headers:{ Authorization:"Bearer " + token } }).catch(()=>{});
  }
  toast("Signed out — your vault stays on this device");
}

async function authReset(email){
  const r = await authApi("/auth/v1/recover", {
    method:"POST",
    body: JSON.stringify({ email })
  });
  if(!r.ok) throw new Error(authServerMsg(r) || "Could not send the reset email.");
  return true;
}

/* Changing the account password never touches the vault: the PIN keeps
   encrypting local data, and this only updates the password hash on the server. */
async function authUpdatePassword(newPw){
  if(!authSession || !authSession.accessToken){
    const ok = await authRefresh();
    if(!ok) throw new Error("Sign in again first.");
  }
  const put = ()=>authApi("/auth/v1/user", {
    method:"PUT",
    headers:{ Authorization:"Bearer " + authSession.accessToken },
    body: JSON.stringify({ password: newPw })
  });
  let r = await put();
  if(r.status === 401){
    await authRefresh();
    r = await put();
  }
  if(!r.ok) throw new Error(authServerMsg(r) || "Could not change the password.");
  return true;
}

/* ---------- account card (More tab) ---------- */
function renderAccountCard(){
  const t = $("accountTitle"), s = $("accountSub"), b = $("accountBtn");
  if(!t || !s || !b) return;
  const acc = state && state.account;
  if(acc && acc.email){
    t.textContent = acc.email;
    s.textContent = "Email account connected — session inside the encrypted vault";
    b.textContent = "Manage";
  }else{
    t.textContent = "Local only";
    s.textContent = authConfigured()
      ? "Sign-in is optional. Your data stays on this phone."
      : "Email login is off. Everything stays on this phone.";
    b.textContent = authConfigured() ? "Sign in" : "Account settings";
  }
  b.onclick = openAuth;
}

/* ---------- modal ---------- */
function openAuth(){
  if(!state) return;
  const old = $("authModal"); if(old) old.remove();
  const m = makeDialog('<div id="authBody"></div>');
  m.id = "authModal";
  authView = "auto";
  paintAuth();
}

function authFail(msg){
  const e = $("authErr");
  if(e){ e.textContent = msg; e.style.display = "block"; }
  const n = $("authNote"); if(n) n.style.display = "none";
}
function authNote(msg){
  const n = $("authNote");
  if(n){ n.textContent = msg; n.style.display = "block"; }
  const e = $("authErr"); if(e) e.style.display = "none";
}
function setAuthBusy(b){
  authBusy = b;
  const go = $("authGo"), cfg = $("cfgSave"), out = $("authOut"), reset = $("authReset"), verify = $("authVerify"), pw = $("pwGo");
  [go, cfg, out, reset, verify, pw].forEach(el=>{ if(el) el.disabled = b; });
  if(go){
    if(!go.dataset.label) go.dataset.label = go.textContent;
    go.textContent = b ? "Working…" : go.dataset.label;
  }
}

function paintAuth(view){
  const box = $("authBody"); if(!box) return;
  authView = view || "auto";
  const closeBtn = '<button class="x" data-close>✕</button>';
  const acc = state && state.account;

  box.innerHTML = '';
  const customEdit = authView === "config-custom";
  if(authView === "config" || customEdit || !authConfigured()){
    const usingDefault = !!(authCfg && !authCfg.custom);
    const status = !authConfigured()
      ? "Email login is off. The app is strictly local-only and makes no network requests."
      : (usingDefault
          ? "FinPilot's built-in auth server is ready. Signing in is optional."
          : "Using your own Supabase project.");
    let body;
    if(customEdit){
      body =
        '<label>Supabase project URL</label>' +
        '<input id="cfgUrl" type="url" placeholder="https://xxxx.supabase.co" autocomplete="off" value="' + esc(authConfigured() && !usingDefault ? authCfg.url : "") + '" />' +
        '<label>Anon or publishable key</label>' +
        '<input id="cfgKey" type="password" placeholder="sb_publishable_… or eyJhbGci…" autocomplete="off" value="" />' +
        '<button class="btn" id="cfgSave">Save my server</button>' +
        '<button class="btn ghost" id="cfgCancel">Cancel</button>' +
        '<p class="muted" style="font-size:11px;line-height:1.55;margin-top:8px">supabase.com → your project → Settings → API Keys. Use the publishable (or anon) key, never the service_role/secret key.</p>';
    }else if(authConfigured()){
      body =
        '<button class="btn ghost" id="cfgCustom">Use my own Supabase project</button>' +
        '<button class="btn ghost" id="cfgOff">Turn off email login</button>' +
        '<button class="btn ghost" data-close>Done</button>';
    }else{
      body =
        '<button class="btn" id="cfgOn">Turn on email login</button>' +
        '<button class="btn ghost" id="cfgCustom">Use my own Supabase project</button>' +
        '<button class="btn ghost" data-close>Stay local-only</button>';
    }
    box.innerHTML =
      '<h3>Email login ' + closeBtn + '</h3>' +
      '<p class="muted" style="line-height:1.5;margin-bottom:8px">Optional. Your transactions, balances, notes and photos never leave this phone — only the email/password exchange reaches the auth server.</p>' +
      '<div class="priv-status' + (authConfigured() ? ' ok' : '') + '"><div class="priv-ico">' + (authConfigured() ? '🔐' : '📴') + '</div><div><div class="priv-s" style="margin:0">' + status + '</div></div></div>' +
      '<p class="lock-err" id="authErr" style="display:none"></p>' +
      body;
    box.querySelectorAll("[data-close]").forEach(b=>b.onclick = ()=>$("authModal").remove());
    const save = $("cfgSave");
    if(save) save.onclick = ()=>{
      const r = authSaveConfig($("cfgUrl").value, $("cfgKey").value);
      if(!r.ok){ authFail(r.err); return; }
      authView = "auto"; paintAuth("auto");
      toast("Server saved");
    };
    const cancel = $("cfgCancel");
    if(cancel) cancel.onclick = ()=>{ authView = "config"; paintAuth("config"); };
    const own = $("cfgCustom");
    if(own) own.onclick = ()=>paintAuth("config-custom");
    const off = $("cfgOff");
    if(off) off.onclick = ()=>{ authDisable(); paintAuth("config"); toast("Email login off — local-only mode"); };
    const on = $("cfgOn");
    if(on) on.onclick = ()=>{
      if(!authUseDefault()){ paintAuth("config-custom"); return; }
      authView = "auto"; paintAuth("auto");
      toast("Email login ready");
    };
    return;
  }

  if(authView === "pw" && acc && acc.email){
    box.innerHTML =
      '<h3>Change password ' + closeBtn + '</h3>' +
      '<p class="muted" style="line-height:1.5">This changes the password on the auth server only. Your vault PIN and local data stay exactly as they are.</p>' +
      '<label>New password</label>' +
      '<input id="pwNew" type="password" autocomplete="new-password" placeholder="8–72 characters" />' +
      '<label>Confirm new password</label>' +
      '<input id="pwNew2" type="password" autocomplete="new-password" />' +
      '<p class="lock-err" id="authErr" style="display:none"></p>' +
      '<p class="auth-note" id="authNote" style="display:none"></p>' +
      '<button class="btn" id="pwGo">Update password</button>' +
      '<button class="btn ghost" id="pwBack">Back</button>';
    box.querySelectorAll("[data-close]").forEach(b=>b.onclick = ()=>$("authModal").remove());
    $("pwBack").onclick = ()=>paintAuth("auto");
    $("pwGo").onclick = async ()=>{
      const a = String($("pwNew").value || "");
      const b2 = String($("pwNew2").value || "");
      if(a.length < 8 || a.length > 72) return authFail("Password must be 8–72 characters.");
      if(a !== b2) return authFail("Passwords do not match.");
      setAuthBusy(true);
      try{ await authUpdatePassword(a); authNote("Password updated. Use it next time you sign in."); }
      catch(e){ authFail(authErrorText(e)); }
      finally{ setAuthBusy(false); }
    };
    return;
  }

  if(acc && acc.email){
    box.innerHTML =
      '<h3>FinPilot account ' + closeBtn + '</h3>' +
      '<div class="priv-status ok"><div class="priv-ico">✅</div><div><div class="priv-t">' + esc(acc.email) + '</div>' +
      '<div class="priv-s">The refresh token is stored inside your encrypted vault. Signing out leaves your data untouched.</div></div></div>' +
      '<p class="lock-err" id="authErr" style="display:none"></p>' +
      '<p class="auth-note" id="authNote" style="display:none"></p>' +
      '<button class="btn ghost" id="authVerify">Verify connection</button>' +
      '<button class="btn ghost" id="authPwChange">Change password</button>' +
      '<button class="btn ghost" id="authReset">Send password reset email</button>' +
      '<button class="btn danger" id="authOut">Sign out on this device</button>' +
      '<button class="btn ghost" id="authServer">Server settings</button>';
    box.querySelectorAll("[data-close]").forEach(b=>b.onclick = ()=>$("authModal").remove());
    $("authPwChange").onclick = ()=>paintAuth("pw");
    $("authOut").onclick = async ()=>{
      setAuthBusy(true);
      await authSignOut();
      setAuthBusy(false);
      $("authModal").remove();
    };
    $("authServer").onclick = ()=>paintAuth("config");
    $("authVerify").onclick = async ()=>{
      setAuthBusy(true);
      try{ await authRefresh(); authNote("Session is valid — server reached."); }
      catch(e){ authFail(authErrorText(e)); }
      finally{ setAuthBusy(false); }
    };
    $("authReset").onclick = async ()=>{
      setAuthBusy(true);
      try{
        await authReset(acc.email);
        authNote("Reset link sent to " + acc.email);
      }catch(e){ authFail(authErrorText(e)); }
      finally{ setAuthBusy(false); }
    };
    return;
  }

  const signup = authMode === "signup";
  box.innerHTML =
    '<h3>FinPilot account ' + closeBtn + '</h3>' +
    '<p class="muted" style="line-height:1.5">Optional. Your transactions stay encrypted on this phone; only the email/password exchange reaches the auth server.</p>' +
    '<div class="seg" id="authSeg">' +
      '<button data-m="signin" class="' + (signup ? '' : 'on') + '">Sign in</button>' +
      '<button data-m="signup" class="' + (signup ? 'on' : '') + '">Create account</button>' +
    '</div>' +
    '<label>Email</label>' +
    '<input id="authEmail" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" value="' + esc(authDraftEmail) + '" />' +
    '<label>Password</label>' +
    '<input id="authPw" type="password" autocomplete="' + (signup ? 'new-password' : 'current-password') + '" placeholder="8+ characters" />' +
    (signup ? '<label>Confirm password</label><input id="authPw2" type="password" autocomplete="new-password" />' : '') +
    '<p class="lock-err" id="authErr" style="display:none"></p>' +
    '<p class="auth-note" id="authNote" style="display:none"></p>' +
    '<button class="btn" id="authGo">' + (signup ? 'Create account' : 'Sign in') + '</button>' +
    (signup ? '' : '<button class="btn ghost" id="authForgot">Forgot password?</button>') +
    '<button class="btn ghost" id="authServer">Server settings</button>' +
    '<p class="muted" style="font-size:11px;line-height:1.55;margin-top:8px">Financial data is never sent to this server. Email confirmation may be required before the first sign-in.</p>';

  box.querySelectorAll("[data-close]").forEach(b=>b.onclick = ()=>$("authModal").remove());
  $("authSeg").onclick = e=>{
    const b = e.target.closest("button[data-m]"); if(!b) return;
    const em = $("authEmail"); authDraftEmail = em ? em.value.trim() : authDraftEmail;
    authMode = b.dataset.m; paintAuth("auto");
  };
  $("authGo").onclick = authSubmit;
  $("authServer").onclick = ()=>paintAuth("config");
  if($("authForgot")) $("authForgot").onclick = async ()=>{
    const email = ($("authEmail").value || "").trim();
    if(!email) return authFail("Enter your email first.");
    setAuthBusy(true);
    try{ await authReset(email); authNote("Reset link sent to " + email); }
    catch(e){ authFail(authErrorText(e)); }
    finally{ setAuthBusy(false); }
  };
  $("authPw").addEventListener("keydown", e=>{ if(e.key === "Enter") authSubmit(); });
}

async function authSubmit(){
  if(authBusy) return;
  const emailEl = $("authEmail"), pwEl = $("authPw");
  if(!emailEl || !pwEl) return;
  const email = String(emailEl.value || "").trim();
  const pw = String(pwEl.value || "");
  authDraftEmail = email;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254)
    return authFail("Enter a valid email address.");
  if(pw.length < 8 || pw.length > 72)
    return authFail("Password must be 8–72 characters.");
  if(authMode === "signup"){
    const pw2 = $("authPw2") ? String($("authPw2").value || "") : "";
    if(pw !== pw2) return authFail("Passwords do not match.");
  }

  setAuthBusy(true);
  try{
    if(authMode === "signup"){
      const r = await authSignUp(email, pw);
      if(r.signedIn){
        $("authModal").remove();
        renderAccountCard();
        toast("Account created — signed in");
      }else{
        authMode = "signin";
        paintAuth("auto");
        authNote("Account created. Confirm " + email + " from your inbox, then sign in.");
      }
    }else{
      await authSignIn(email, pw);
      $("authModal").remove();
      renderAccountCard();
      toast("Signed in as " + email);
    }
  }catch(e){
    authFail(authErrorText(e));
  }finally{
    setAuthBusy(false);
  }
}
