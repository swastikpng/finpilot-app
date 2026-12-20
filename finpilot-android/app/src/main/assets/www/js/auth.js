/* ================= optional account: Google + Facebook + email (Supabase Auth) =================
   Rules that keep the privacy promise intact:
   1. Sign-in never runs by itself: no request until the user taps a button.
      Turning it off restores a strictly zero-network app.
   2. Google + Facebook use OAuth 2.0 Authorization Code + PKCE in the system
      browser (Chrome Custom Tabs on Android). No client secret, no login inside
      the WebView, and the PKCE verifier stays in memory (browser fallback: the
      tab's sessionStorage only). Only the auth code exchange reaches Supabase.
   3. Email sends only email + password, and only when the user taps Sign in.
   4. The refresh token lives INSIDE the encrypted vault (state.account),
      never in plaintext localStorage. Access tokens live in memory only.
   5. Backups strip the account, so a backup cannot silently sign in a device.
   6. No transaction, balance, note or photo is ever sent to the auth server.

   FinPilot ships one shared Supabase project so login works with zero setup.
   Both values below are public (they are meant to be shipped in clients).
   Users can paste their own project in Server settings, or turn login off.
*/

const AUTH_CFG_KEY = "finpilot_authcfg";
const AUTH_PKCE_TMP = "finpilot_auth_pkce_tmp";
const AUTH_REDIRECT_URI = "finpilot://auth-callback";

const AUTH_DEFAULTS = {
  url: "https://jqouhdxnnnlcbhjictcg.supabase.co",
  key: "sb_publishable_db5a4pRFhxxqZXIfRPl_Bg_era4FyTj"
};

const GOOGLE_ICON_SVG =
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48" focusable="false">' +
    '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>' +
    '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>' +
    '<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>' +
    '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>' +
  '</svg>';

const FACEBOOK_ICON_SVG =
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" focusable="false">' +
    '<circle cx="12" cy="12" r="12" fill="#1877F2"/>' +
    '<path fill="#fff" d="M13.6 22v-7.1h2.4l.4-2.8h-2.8V10c0-.8.2-1.4 1.4-1.4h1.5V6.1c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.3H8.2V15h2.4v7z"/>' +
  '</svg>';

let authCfg = null;
let authOff = false;         /* user explicitly chose local-only */
let authSession = null;      /* access token, memory only */
let authMode = "signin";     /* signin | signup */
let authView = "auto";       /* auto | config */
let authDraftEmail = "";
let authBusy = false;
let authPkce = null;         /* active OAuth PKCE flow, never persisted in the Android app */
let authPendingAccount = null; /* account signed in before the vault exists */
let authPendingContext = ""; /* welcome | modal */
let authPendingProvider = ""; /* google | facebook while the browser is open */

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
    return "No connection. Sign-in needs internet.";
  if(e.message === "not-configured") return "Add your auth server first.";
  return String(e.message || "Something went wrong.").slice(0, 180);
}
function authOauthName(provider){
  return String(provider || "").toLowerCase() === "facebook" ? "Facebook" : "Google";
}
function authProviderLabel(provider){
  const p = String(provider || "").toLowerCase();
  if(p === "google") return "Google";
  if(p === "facebook") return "Facebook";
  return "Email";
}
function authOauthErrorText(code, desc, provider){
  const name = authOauthName(provider);
  const c = String(code || "").toLowerCase();
  if(c === "no_browser") return "No browser found to open " + name + " sign-in.";
  if(c === "access_denied" || c === "cancelled" || c === "canceled" || c === "cancel")
    return name + " sign-in was cancelled.";
  const d = String(desc || "").trim();
  if(d) return d.replace(/_/g, " ").slice(0, 180);
  return name + " sign-in failed. Try again.";
}

/* ---------- session ---------- */
function authProviders(u, hint){
  const out = [];
  const add = p=>{ const s = String(p || ""); if(s && out.indexOf(s) < 0) out.push(s); };
  const ids = Array.isArray(u && u.identities) ? u.identities : [];
  ids.forEach(x=>{ if(x) add(x.provider); });
  const am = (u && u.app_metadata) || {};
  if(Array.isArray(am.providers)) am.providers.forEach(add);
  if(am.provider) add(am.provider);
  if(hint) add(hint);
  return out;
}

function authAdopt(j, providerHint){
  const u = (j && j.user) || {};
  const meta = u.user_metadata || {};
  const prev = (state && state.account) || authPendingAccount || {};
  const providers = authProviders(u, providerHint || prev.provider);
  if(!providers.length && Array.isArray(prev.providers)) prev.providers.forEach(p=>{
    if(p && providers.indexOf(p) < 0) providers.push(p);
  });
  if(!providers.length && prev.provider) providers.push(prev.provider);
  const provider = providers[0] || providerHint || prev.provider || "email";
  const name = String(meta.full_name || meta.name || prev.name || "").trim().slice(0, 80);
  authSession = {
    accessToken: (j && j.access_token) || "",
    expiresAt: Date.now() + (Number(j && j.expires_in) || 3600) * 1000,
    email: String(u.email || prev.email || ""),
    uid: String(u.id || prev.uid || ""),
    name: name,
    provider: provider,
    providers: providers
  };
  const account = {
    email: authSession.email,
    uid: authSession.uid,
    refreshToken: (j && j.refresh_token) || prev.refreshToken || "",
    provider: provider,
    providers: providers,
    name: name
  };
  if(state){
    state.account = account;
    authPendingAccount = null;
    save();
  }else{
    authPendingAccount = account;
  }
}

/* The welcome screen can sign in before a vault exists. The pending account
   lives in memory only and is sealed into the vault as soon as it is created. */
function authAttachPending(){
  if(state && authPendingAccount){
    state.account = authPendingAccount;
    authPendingAccount = null;
    return true;
  }
  return false;
}

function authForgetPending(){
  const token = authSession && authSession.accessToken;
  authSession = null;
  authPendingAccount = null;
  authPendingProvider = "";
  if(token && authConfigured()){
    authApi("/auth/v1/logout", { method:"POST", headers:{ Authorization:"Bearer " + token } }).catch(()=>{});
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
  authPendingAccount = null;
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

/* ---------- OAuth 2.0 + PKCE (system browser / Custom Tabs) ---------- */
function authBridge(){
  try{
    const b = window.FinPilotBridge;
    if(!b) return null;
    if(typeof b.startOAuth === "function") return b;
    if(typeof b.startGoogleAuth === "function") return b;
    return null;
  }catch(e){ return null; }
}

function authBridgeOpen(bridge, provider, url, redirectUri){
  try{
    if(typeof bridge.startOAuth === "function")
      return !!bridge.startOAuth(provider, url, redirectUri);
    if(provider === "google" && typeof bridge.startGoogleAuth === "function")
      return !!bridge.startGoogleAuth(url, redirectUri);
  }catch(e){}
  return false;
}

function authB64Url(buf){
  const b = new Uint8Array(buf);
  let s = "";
  for(let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function authRandomUrl(bytes){
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return authB64Url(b);
}
function authWebRedirectUri(){
  const here = String((window.location && window.location.href) || "").split(/[?#]/)[0];
  return /^https?:\/\//i.test(here) ? here : "";
}

/* Ask the auth server first so a disabled provider gives a clear message
   instead of opening a raw JSON error page in the browser. */
async function authProviderEnabled(provider){
  const r = await authApi("/auth/v1/settings");
  if(!r.ok){
    if(r.status === 401 || r.status === 403)
      throw new Error(authServerMsg(r) || "Check the auth server key in Server settings.");
    return true;
  }
  const ext = r.json && r.json.external;
  if(ext && typeof ext[provider] === "boolean") return ext[provider];
  return true;
}
async function authGoogleEnabled(){ return authProviderEnabled("google"); }
async function authFacebookEnabled(){ return authProviderEnabled("facebook"); }

async function authStartOAuth(provider, context){
  const p = String(provider || "").toLowerCase();
  if(p !== "google" && p !== "facebook") throw new Error("Unsupported sign-in provider.");
  if(!authConfigured()) throw new Error("not-configured");
  const name = authOauthName(p);
  const c = (typeof crypto !== "undefined") ? crypto : null;
  if(!c || !c.subtle || typeof c.getRandomValues !== "function")
    throw new Error(name + " login needs a secure browser context.");
  const bridge = authBridge();
  if(bridge && typeof bridge.startOAuth !== "function" &&
     !(p === "google" && typeof bridge.startGoogleAuth === "function"))
    throw new Error("Update FinPilot to use " + name + " sign-in.");
  const redirectUri = bridge ? AUTH_REDIRECT_URI : authWebRedirectUri();
  if(!redirectUri) throw new Error("Sign-in works in the Android app or on an https page.");

  const enabled = await authProviderEnabled(p);
  if(!enabled)
    throw new Error(name + " sign-in is not enabled on this auth server yet. In Supabase: Authentication → Providers → " + name + " (or use email instead).");

  const verifier = authRandomUrl(48);
  const digest = await c.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = authB64Url(digest);
  const authorizeUrl = authCfg.url + "/auth/v1/authorize?provider=" + encodeURIComponent(p) +
    "&redirect_to=" + encodeURIComponent(redirectUri) +
    "&code_challenge=" + encodeURIComponent(challenge) +
    "&code_challenge_method=s256";

  const ctx = context === "welcome" ? "welcome" : "modal";
  authPkce = { verifier, redirectUri, createdAt: Date.now(), context: ctx, provider: p };
  authPendingContext = ctx;
  authPendingProvider = p;

  if(bridge){
    const started = authBridgeOpen(bridge, p, authorizeUrl, redirectUri);
    if(!started){
      authPkce = null;
      authPendingContext = "";
      authPendingProvider = "";
      throw new Error("Could not open the browser for " + name + " sign-in.");
    }
    return { pending:true };
  }

  try{ sessionStorage.setItem(AUTH_PKCE_TMP, JSON.stringify(authPkce)); }catch(e){}
  window.location.href = authorizeUrl;
  return { pending:true };
}
function authStartGoogle(context){ return authStartOAuth("google", context); }
function authStartFacebook(context){ return authStartOAuth("facebook", context); }

function authParseCallback(raw){
  const out = {};
  const s = String(raw || "");
  const h = s.indexOf("#");
  const q = s.indexOf("?");
  const parts = [];
  if(q >= 0) parts.push(s.slice(q + 1, h > q ? h : undefined));
  if(h >= 0) parts.push(s.slice(h + 1));
  parts.forEach(part=>{
    String(part).split("&").forEach(pair=>{
      if(!pair) return;
      const i = pair.indexOf("=");
      const k = i < 0 ? pair : pair.slice(0, i);
      const v = i < 0 ? "" : pair.slice(i + 1);
      try{
        out[decodeURIComponent(k.replace(/\+/g, " "))] = decodeURIComponent(v.replace(/\+/g, " "));
      }catch(e){}
    });
  });
  return out;
}

function authCallbackResult(ctx, result){
  authBusy = false;
  const modal = $("authModal");
  if(ctx === "welcome" || (!modal && typeof welcomeIsOpen === "function" && welcomeIsOpen())){
    if(typeof welcomeAuthResult === "function"){ welcomeAuthResult(result); return; }
  }
  if(modal){
    if(result && result.ok){
      modal.remove();
      renderAccountCard();
      toast("Signed in as " + result.email);
    }else{
      paintAuth("auto");
      authFail((result && result.error) || "Google sign-in failed.");
    }
    return;
  }
  if(result && result.ok){
    renderAccountCard();
    toast("Signed in as " + result.email);
  }else{
    toast((result && result.error) || "Google sign-in failed.");
  }
}

async function authHandleCallback(raw){
  const p = authParseCallback(raw);
  const ctx = authPendingContext || (authPkce && authPkce.context) || "modal";
  const provider = authPendingProvider || (authPkce && authPkce.provider) || "google";
  const finish = (result)=>{
    authPendingContext = "";
    authPendingProvider = "";
    authPkce = null;
    try{ sessionStorage.removeItem(AUTH_PKCE_TMP); }catch(e){}
    authCallbackResult(ctx, result);
    return !!(result && result.ok);
  };
  if(p.error || p.error_description || p.error_code){
    return finish({ ok:false, error: authOauthErrorText(p.error_code || p.error, p.error_description, provider) });
  }
  if(!p.code) return finish({ ok:false, error: authOauthName(provider) + " sign-in was cancelled." });

  if(!authPkce){
    /* Browser fallback only: the page reloads during a full-page redirect. */
    try{
      const saved = JSON.parse(sessionStorage.getItem(AUTH_PKCE_TMP) || "null");
      if(saved && saved.verifier && Date.now() - Number(saved.createdAt || 0) < 600000){
        authPkce = saved;
      }
    }catch(e){}
  }
  if(!authPkce)
    return finish({ ok:false, error:"Sign-in expired — tap Continue with " + authOauthName(provider) + " again." });

  const verifier = authPkce.verifier;
  const flowProvider = authPkce.provider || provider;
  authPkce = null;
  try{
    const r = await authApi("/auth/v1/token?grant_type=pkce", {
      method:"POST",
      body: JSON.stringify({ auth_code: p.code, code_verifier: verifier })
    });
    if(!r.ok) throw new Error(authServerMsg(r) || authOauthName(flowProvider) + " sign-in could not be completed.");
    if(!r.json || !r.json.access_token) throw new Error("The server returned no session.");
    authAdopt(r.json, flowProvider);
    return finish({ ok:true, email: authSession.email });
  }catch(e){
    return finish({ ok:false, error: authErrorText(e) });
  }
}

/* Browser fallback: the page reloads when Supabase redirects back with ?code=.
   The Android app never navigates the WebView, so this is a no-op there. */
function authResumeFromLocation(){
  if(authBridge()) return;
  const s = String(window.location.search || "");
  const h = String(window.location.hash || "");
  if(!/[?&](code|error|error_code)=/.test(s) && !/^#.*(code|error|error_code)=/.test(h)) return;
  const full = String(window.location.href || "");
  try{ history.replaceState(null, "", window.location.pathname); }catch(e){}
  authHandleCallback(full);
}

/* Native Android bridge calls this with the finpilot://auth-callback URL. */
window.finpilotAuthCallback = function(url){ return authHandleCallback(url); };

/* ---------- account card (More tab) ---------- */
function renderAccountCard(){
  const t = $("accountTitle"), s = $("accountSub"), b = $("accountBtn");
  if(!t || !s || !b) return;
  const acc = state && state.account;
  if(acc && acc.email){
    const label = authProviderLabel(acc.provider);
    t.textContent = acc.email;
    s.textContent = label + " account connected — session inside the encrypted vault";
    b.textContent = "Manage";
  }else{
    t.textContent = "Local only";
    s.textContent = authConfigured()
      ? "Sign-in is optional. Your data stays on this phone."
      : "Account sign-in is off. Everything stays on this phone.";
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
  const go = $("authGo"), cfg = $("cfgSave"), out = $("authOut"), reset = $("authReset"),
        verify = $("authVerify"), pw = $("pwGo"), google = $("authGoogle"), fb = $("authFacebook");
  [go, cfg, out, reset, verify, pw, google, fb].forEach(el=>{ if(el) el.disabled = b; });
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
      ? "Account sign-in is off. The app is strictly local-only and makes no network requests."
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
        '<button class="btn ghost" id="cfgOff">Turn off account sign-in</button>' +
        '<button class="btn ghost" data-close>Done</button>';
    }else{
      body =
        '<button class="btn" id="cfgOn">Turn on account sign-in</button>' +
        '<button class="btn ghost" id="cfgCustom">Use my own Supabase project</button>' +
        '<button class="btn ghost" data-close>Stay local-only</button>';
    }
    box.innerHTML =
      '<h3>Account sign-in ' + closeBtn + '</h3>' +
      '<p class="muted" style="line-height:1.5;margin-bottom:8px">Optional. Your transactions, balances, notes and photos never leave this phone — only the sign-in exchange (Google/Facebook OAuth or email/password) reaches the auth server.</p>' +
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
    if(off) off.onclick = ()=>{ authDisable(); paintAuth("config"); toast("Account sign-in off — local-only mode"); };
    const on = $("cfgOn");
    if(on) on.onclick = ()=>{
      if(!authUseDefault()){ paintAuth("config-custom"); return; }
      authView = "auto"; paintAuth("auto");
      toast("Account sign-in ready");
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
    const providerLabel = authProviderLabel(acc.provider);
    const providers = Array.isArray(acc.providers) && acc.providers.length
      ? acc.providers : (acc.provider ? [acc.provider] : []);
    const hasPassword = !providers.length || providers.indexOf("email") >= 0;
    box.innerHTML =
      '<h3>FinPilot account ' + closeBtn + '</h3>' +
      '<div class="priv-status ok"><div class="priv-ico">✅</div><div><div class="priv-t">' + esc(acc.email) + '</div>' +
      '<div class="priv-s">' + esc(providerLabel) + ' account. The refresh token is stored inside your encrypted vault. Signing out leaves your data untouched.</div></div></div>' +
      '<p class="lock-err" id="authErr" style="display:none"></p>' +
      '<p class="auth-note" id="authNote" style="display:none"></p>' +
      '<button class="btn ghost" id="authVerify">Verify connection</button>' +
      (hasPassword
        ? '<button class="btn ghost" id="authPwChange">Change password</button>' +
          '<button class="btn ghost" id="authReset">Send password reset email</button>'
        : '') +
      '<button class="btn danger" id="authOut">Sign out on this device</button>' +
      '<button class="btn ghost" id="authServer">Server settings</button>';
    box.querySelectorAll("[data-close]").forEach(b=>b.onclick = ()=>$("authModal").remove());
    if($("authPwChange")) $("authPwChange").onclick = ()=>paintAuth("pw");
    $("authOut").onclick = async ()=>{
      setAuthBusy(true);
      await authSignOut();
      setAuthBusy(false);
      const m = $("authModal"); if(m) m.remove();
    };
    $("authServer").onclick = ()=>paintAuth("config");
    $("authVerify").onclick = async ()=>{
      setAuthBusy(true);
      try{ await authRefresh(); authNote("Session is valid — server reached."); }
      catch(e){ authFail(authErrorText(e)); }
      finally{ setAuthBusy(false); }
    };
    if($("authReset")) $("authReset").onclick = async ()=>{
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
    '<p class="muted" style="line-height:1.5">Optional. Sign in with Google, Facebook or email. Your transactions stay encrypted on this phone; only the sign-in exchange reaches the auth server.</p>' +
    '<button class="btn google" id="authGoogle" type="button">' + GOOGLE_ICON_SVG + '<span>Continue with Google</span></button>' +
    '<button class="btn fb" id="authFacebook" type="button">' + FACEBOOK_ICON_SVG + '<span>Continue with Facebook</span></button>' +
    '<div class="auth-or"><span>or with email</span></div>' +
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
  const modalOAuth = async (provider)=>{
    if(authBusy) return;
    setAuthBusy(true);
    suppressLockUntil = Date.now() + 600000;
    try{
      await authStartOAuth(provider, "modal");
      authNote("Opening " + authOauthName(provider) + " sign-in… Finish in your browser, then come back.");
    }catch(e){
      setAuthBusy(false);
      authFail(authErrorText(e));
    }
  };
  $("authGoogle").onclick = ()=>modalOAuth("google");
  $("authFacebook").onclick = ()=>modalOAuth("facebook");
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
