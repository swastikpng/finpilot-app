/* ================= FinPilot security layer =================
   Threat model this code defends against:
   1. Someone picks up the unlocked phone      -> PIN + auto-lock + content wipe
   2. Someone reads localStorage / devtools    -> AES-256-GCM encrypted vault
   3. A tampered backup file / injected HTML   -> strict import sanitizer + escaping
   4. Backup file shared or leaked             -> password-encrypted exports
   5. Ad/tracker profiling of financial data   -> zero network calls, no telemetry
   It cannot defend against: rooted device with live memory access, screen
   recording by the OS, or a keylogger. No local app can. Be honest about it.
*/

const META_KEY  = "finpilot_meta";    /* salt + kdf params + attempt counter (no secret) */
const VAULT_KEY = "finpilot_vault";   /* AES-GCM ciphertext */
const PLAIN_KEY = "finpilot_plain";   /* fallback only when WebCrypto is unavailable */
const PREFS_KEY = "finpilot_prefs";   /* non-sensitive UI prefs so the lock screen looks right */
const LEGACY_KEYS = ["finpilot_v3", "finpilot_v2"];
const PBKDF2_ITER = 210000;

let meta = null;
let cryptoKey = null;
let prefs = { dark:false, accent:"#4f46e5", currency:"₹", autoLockMin:2, lockOnHide:true };
let saveChain = Promise.resolve();
let quotaRecovered = false;

/* ---------- storage primitives (never throw) ---------- */
function safeGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function safeSet(k,v){ try{ localStorage.setItem(k,v); return true; }catch(e){ return false; } }
function safeDel(k){ try{ localStorage.removeItem(k); }catch(e){} }

function cryptoAvailable(){
  return !!(window.crypto && window.crypto.subtle && window.crypto.getRandomValues && window.TextEncoder);
}

/* ---------- base64 <-> bytes ---------- */
function b64e(buf){
  const b = new Uint8Array(buf); let s = "";
  for(let i=0;i<b.length;i++) s += String.fromCharCode(b[i]);
  return btoa(s);
}
function b64d(str){
  const s = atob(str); const b = new Uint8Array(s.length);
  for(let i=0;i<s.length;i++) b[i] = s.charCodeAt(i);
  return b;
}

/* ---------- key derivation + encryption ---------- */
async function deriveKey(pin, saltB64, iter){
  const base = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name:"PBKDF2", salt:b64d(saltB64), iterations:iter, hash:"SHA-256" },
    base, { name:"AES-GCM", length:256 }, false, ["encrypt","decrypt"]
  );
}
async function encryptStr(text, key){
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name:"AES-GCM", iv }, key, new TextEncoder().encode(text));
  return { iv:b64e(iv), ct:b64e(ct) };
}
async function decryptStr(ivB64, ctB64, key){
  const pt = await crypto.subtle.decrypt({ name:"AES-GCM", iv:b64d(ivB64) }, key, b64d(ctB64));
  return new TextDecoder().decode(pt);
}

/* ---------- meta / prefs ---------- */
function readMeta(){
  try{ meta = JSON.parse(safeGet(META_KEY) || "null"); }catch(e){ meta = null; }
  return meta;
}
function writeMeta(){
  if(!meta) return false;
  return safeSet(META_KEY, JSON.stringify(meta));
}
function hasVault(){
  return !!safeGet(VAULT_KEY) || !!safeGet(PLAIN_KEY);
}
function isPlainMode(){ return !!(meta && meta.plain); }

function loadPrefs(){
  try{
    const p = JSON.parse(safeGet(PREFS_KEY) || "null");
    if(p && typeof p === "object") prefs = Object.assign(prefs, {
      dark: !!p.dark,
      accent: ACCENTS.indexOf(p.accent) >= 0 ? p.accent : "#4f46e5",
      currency: ["₹","$","€","£"].indexOf(p.currency) >= 0 ? p.currency : "₹",
      autoLockMin: [0,1,2,5,15,30].indexOf(Number(p.autoLockMin)) >= 0 ? Number(p.autoLockMin) : 2,
      lockOnHide: p.lockOnHide !== false
    });
  }catch(e){}
}
function savePrefs(){ safeSet(PREFS_KEY, JSON.stringify(prefs)); }
function mirrorPrefs(){
  if(!state) return;
  prefs.dark = !!state.settings.dark;
  prefs.accent = state.settings.accent;
  prefs.currency = state.settings.currency;
  savePrefs();
}

/* ---------- vault write queue ---------- */
async function writeVaultNow(json){
  if(!cryptoKey) return true;
  const { iv, ct } = await encryptStr(json, cryptoKey);
  return safeSet(VAULT_KEY, JSON.stringify({ iv, ct, updated:Date.now() }));
}
function queueVaultWrite(json){
  /* Compatibility mode: no WebCrypto, so the best we can do is a plain write.
     The UI warns about it on the lock screen and the Privacy tab. */
  if(isPlainMode()){ safeSet(PLAIN_KEY, json); return; }
  if(!cryptoKey) return;
  saveChain = saveChain.then(async ()=>{
    const ok = await writeVaultNow(json);
    if(ok) return;
    /* Storage full: drop the oldest receipt photos, keep the numbers. */
    if(!quotaRecovered && state){
      quotaRecovered = true;
      let dropped = 0;
      for(let i=0;i<state.txns.length && dropped<10;i++){
        if(state.txns[i].photo){ state.txns[i].photo = ""; dropped++; }
      }
      if(dropped){
        await writeVaultNow(JSON.stringify(state));
        if(typeof toast==="function") toast("Storage full — " + dropped + " old receipt photo(s) removed");
      } else if(typeof toast==="function"){
        toast("Storage full — export a backup and clear old data");
      }
    }
  }).catch(()=>{});
}
async function flushVault(){ try{ await saveChain; }catch(e){} }

/* ---------- create / unlock / rekey ---------- */
async function createVault(pin, initialJson){
  if(!cryptoAvailable()){ return createPlainVault(pin, initialJson); }
  const salt = b64e(crypto.getRandomValues(new Uint8Array(16)));
  const iter = PBKDF2_ITER;
  cryptoKey = await deriveKey(pin, salt, iter);
  meta = { v:4, kdf:"PBKDF2-SHA256", iter, salt, pinLen:pin.length, created:new Date().toISOString(), attempts:{ n:0, until:0 } };
  writeMeta();
  const stored = await writeVaultNow(initialJson);
  state = JSON.parse(initialJson);
  return { ok:true, plain:false, stored:!!stored };
}

/* Fallback for browsers without WebCrypto: the data is NOT encrypted.
   The PIN only gates the screen, and the UI says so loudly. */
function fnv(str){
  let h = 0x811c9dc5;
  for(let i=0;i<str.length;i++){ h ^= str.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
  return h.toString(16);
}
function createPlainVault(pin, initialJson){
  meta = { v:4, plain:true, pinHash:fnv(pin), pinLen:pin.length, created:new Date().toISOString(), attempts:{ n:0, until:0 } };
  writeMeta();
  safeSet(PLAIN_KEY, initialJson);
  state = JSON.parse(initialJson);
  return { ok:true, plain:true };
}

async function unlockWithPin(pin){
  readMeta();
  if(!meta) return { ok:false, reason:"novault" };
  const a = meta.attempts || { n:0, until:0 };
  if(a.until && Date.now() < a.until){
    return { ok:false, reason:"cooldown", wait: Math.ceil((a.until - Date.now())/1000) };
  }

  if(meta.plain){
    if(fnv(pin) === meta.pinHash){
      meta.attempts = { n:0, until:0 }; writeMeta();
      const raw = safeGet(PLAIN_KEY);
      if(!raw) return { ok:false, reason:"novault" };
      state = JSON.parse(raw);
      return { ok:true, plain:true };
    }
    return registerFailure();
  }

  if(!cryptoAvailable()) return { ok:false, reason:"nocrypto" };

  let key;
  try{ key = await deriveKey(pin, meta.salt, meta.iter || PBKDF2_ITER); }
  catch(e){ return { ok:false, reason:"crypto" }; }

  const raw = safeGet(VAULT_KEY);
  if(!raw) return { ok:false, reason:"novault" };

  try{
    const v = JSON.parse(raw);
    const json = await decryptStr(v.iv, v.ct, key);
    const obj = JSON.parse(json);
    if(!obj || !Array.isArray(obj.txns)) throw new Error("shape");
    cryptoKey = key;
    state = obj;
    meta.attempts = { n:0, until:0 }; writeMeta();
    return { ok:true, plain:false };
  }catch(e){
    return registerFailure();
  }
}
function registerFailure(){
  const a = meta.attempts || { n:0, until:0 };
  a.n = (a.n || 0) + 1;
  if(a.n >= 5){
    const wait = Math.min(300, 30 * Math.pow(2, a.n - 5));
    meta.attempts = { n:0, until: Date.now() + wait*1000 };
    writeMeta();
    return { ok:false, reason:"cooldown", wait };
  }
  meta.attempts = a; writeMeta();
  return { ok:false, reason:"wrong", left: 5 - a.n };
}

async function verifyPin(pin){
  readMeta();
  if(!meta) return false;
  if(meta.plain) return fnv(pin) === meta.pinHash;
  if(!cryptoAvailable()) return false;
  try{
    const key = await deriveKey(pin, meta.salt, meta.iter || PBKDF2_ITER);
    const raw = safeGet(VAULT_KEY);
    if(!raw) return false;
    const v = JSON.parse(raw);
    await decryptStr(v.iv, v.ct, key);
    return true;
  }catch(e){ return false; }
}

async function changeVaultPin(oldPin, newPin){
  if(!(await verifyPin(oldPin))) return { ok:false, reason:"wrong" };
  await flushVault();
  if(isPlainMode()){
    const prev = Object.assign({}, meta);
    meta.pinHash = fnv(newPin); meta.pinLen = newPin.length;
    if(!writeMeta()){ meta = prev; return { ok:false, reason:"storage" }; }
    return { ok:true };
  }
  const prevMeta = Object.assign({}, meta);
  const prevCipher = safeGet(VAULT_KEY);
  const oldKey = cryptoKey;
  const salt = b64e(crypto.getRandomValues(new Uint8Array(16)));
  const iter = PBKDF2_ITER;
  const newKey = await deriveKey(newPin, salt, iter);
  const json = JSON.stringify(state);
  cryptoKey = newKey;
  meta = Object.assign({}, meta, { salt, iter, pinLen:newPin.length, attempts:{ n:0, until:0 } });
  /* Two-step commit with rollback: a failed write must never leave new
     metadata pointing at a vault the new key cannot open (or vice versa). */
  if(!writeMeta()){ meta = prevMeta; cryptoKey = oldKey; return { ok:false, reason:"storage" }; }
  const stored = await writeVaultNow(json);
  if(!stored){
    meta = prevMeta; cryptoKey = oldKey;
    safeSet(META_KEY, JSON.stringify(prevMeta));
    if(prevCipher) safeSet(VAULT_KEY, prevCipher);
    return { ok:false, reason:"storage" };
  }
  return { ok:true };
}

/* ---------- encrypted backup ---------- */
async function exportEncrypted(password){
  if(!cryptoAvailable()) throw new Error("no-crypto");
  await flushVault();
  const salt = b64e(crypto.getRandomValues(new Uint8Array(16)));
  const iter = PBKDF2_ITER;
  const key = await deriveKey(password, salt, iter);
  /* Never carry a login session into a backup file. */
  const copy = Object.assign({}, state, { account:null });
  const { iv, ct } = await encryptStr(JSON.stringify(copy), key);
  return JSON.stringify({
    app:"finpilot-backup", v:1, kdf:"PBKDF2-SHA256", iter, salt, iv, ct,
    created:new Date().toISOString(),
    note:"Encrypted backup. Restore needs the same password. FinPilot cannot recover it."
  }, null, 2);
}
async function importEncrypted(text, password){
  const o = JSON.parse(text);
  if(!o || o.app !== "finpilot-backup" || !o.ct) throw new Error("format");
  if(!cryptoAvailable()) throw new Error("no-crypto");
  const key = await deriveKey(password, o.salt, o.iter || PBKDF2_ITER);
  const json = await decryptStr(o.iv, o.ct, key);
  const obj = JSON.parse(json);
  if(!obj || !Array.isArray(obj.txns)) throw new Error("shape");
  return obj;
}

/* ---------- import sanitizer ----------
   Nothing from a file is trusted: ids are regenerated, categories and wallets
   are whitelisted, text is stripped of control chars and capped, photos must
   be real base64 images, and every number is clamped. This kills stored XSS
   and the "malicious id breaks out of onclick" class of bugs. */
function clampNum(v, min, max, def){
  const n = Number(v);
  if(!isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}
function cleanText(v, max){
  return String(v == null ? "" : v)
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}
function cleanDate(v){
  const s = String(v || "");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s)) return todayKey();
  const d = new Date(s + "T00:00:00");
  return isNaN(d) ? todayKey() : s;
}
function cleanPhoto(v){
  if(typeof v !== "string") return "";
  if(!/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) return "";
  if(v.length > 700000) return "";
  return v;
}

function sanitizeState(input){
  const o = (input && typeof input === "object") ? input : {};
  const out = {
    txns:[], budgets:{}, goals:[], recurring:[], subscriptions:[],
    wallets:{ Cash:0, Bank:0, UPI:0, Card:0 },
    settings:{ currency:"₹", dark:false, accent:"#4f46e5" },
    applied:{}, challengeDone:"", roundup:{ enabled:false, saved:0, base:0 }, shared:0,
    account:null            /* imports/backups never carry a login session */
  };

  const txns = Array.isArray(o.txns) ? o.txns.slice(0, 20000) : [];
  txns.forEach(t=>{
    if(!t || typeof t !== "object") return;
    const amount = clampNum(t.amount, 0, 1e9, 0);
    if(amount <= 0) return;
    out.txns.push({
      id: uid(),
      type: t.type === "income" ? "income" : "expense",
      amount,
      category: CATS.indexOf(t.category) >= 0 ? t.category : "Other",
      wallet: WALLETS.indexOf(t.wallet) >= 0 ? t.wallet : "Bank",
      note: cleanText(t.note, 120),
      date: cleanDate(t.date),
      mood: MOODS.some(m=>m.k === t.mood) ? t.mood : "",
      planned: t.planned === "impulse" ? "impulse" : "planned",
      worth: Math.round(clampNum(t.worth, 0, 5, 0)),
      tags: cleanText(t.tags, 60),
      photo: cleanPhoto(t.photo)
    });
  });

  if(o.budgets && typeof o.budgets === "object"){
    CATS.forEach(c=>{
      if(Object.prototype.hasOwnProperty.call(o.budgets, c)){
        const v = clampNum(o.budgets[c], 0, 1e9, 0);
        if(v > 0) out.budgets[c] = v;
      }
    });
  }

  (Array.isArray(o.goals) ? o.goals.slice(0,100) : []).forEach(g=>{
    if(!g || typeof g !== "object") return;
    const name = cleanText(g.name, 40);
    const rawTarget = Number(g.target);
    if(!name || !isFinite(rawTarget) || rawTarget <= 0) return;
    const target = Math.min(1e9, rawTarget);
    out.goals.push({ id:uid(), name, target, saved: clampNum(g.saved, 0, target, 0) });
  });

  (Array.isArray(o.recurring) ? o.recurring.slice(0,50) : []).forEach(r=>{
    if(!r || typeof r !== "object") return;
    const name = cleanText(r.name, 40);
    const amount = clampNum(r.amount, 0, 1e9, 0);
    if(!name || !amount) return;
    out.recurring.push({
      id: uid(), name, amount,
      category: CATS.indexOf(r.category) >= 0 ? r.category : "Other",
      type: r.type === "income" ? "income" : "expense",
      day: Math.round(clampNum(r.day, 1, 28, 1))
    });
  });

  (Array.isArray(o.subscriptions) ? o.subscriptions.slice(0,100) : []).forEach(s=>{
    if(!s || typeof s !== "object") return;
    const name = cleanText(s.name, 40);
    const amount = clampNum(s.amount, 0, 1e9, 0);
    if(!name || !amount) return;
    out.subscriptions.push({ id:uid(), name, amount, cycle: s.cycle === "yearly" ? "yearly" : "monthly" });
  });

  if(o.wallets && typeof o.wallets === "object"){
    WALLETS.forEach(w=>{ out.wallets[w] = clampNum(o.wallets[w], -1e9, 1e9, 0); });
  }

  const st = (o.settings && typeof o.settings === "object") ? o.settings : {};
  out.settings.currency = ["₹","$","€","£"].indexOf(st.currency) >= 0 ? st.currency : "₹";
  out.settings.dark = !!st.dark;
  out.settings.accent = ACCENTS.indexOf(st.accent) >= 0 ? st.accent : "#4f46e5";

  if(o.applied && typeof o.applied === "object"){
    Object.keys(o.applied).slice(0, 500).forEach(k=>{
      if(/^[0-9]{4}-[0-9]{2}:[a-z0-9]{1,12}$/.test(k) && o.applied[k] === true) out.applied[k] = true;
    });
  }
  out.challengeDone = /^\d{4}-\d{2}-\d{2}$/.test(String(o.challengeDone || "")) ? o.challengeDone : "";
  if(o.roundup && typeof o.roundup === "object"){
    out.roundup = {
      enabled: !!o.roundup.enabled,
      saved: clampNum(o.roundup.saved, 0, 1e9, 0),
      base: clampNum(o.roundup.base, 0, 1e12, 0)
    };
  }
  out.shared = Math.round(clampNum(o.shared, 0, 1e6, 0));
  return out;
}

/* ---------- storage / privacy reporting ---------- */
function vaultBytes(){
  const v = safeGet(VAULT_KEY) || safeGet(PLAIN_KEY) || "";
  return v.length * 2;
}
function photoCount(){
  return state ? state.txns.filter(t=>t.photo).length : 0;
}
async function storageInfo(){
  let used = vaultBytes(), quota = 0;
  try{
    if(navigator.storage && navigator.storage.estimate){
      const e = await navigator.storage.estimate();
      quota = e.quota || 0;
      if(!used) used = e.usage || 0;
    }
  }catch(e){}
  return { used, quota };
}
function fmtBytes(n){
  if(n < 1024) return n + " B";
  if(n < 1048576) return (n/1024).toFixed(1) + " KB";
  return (n/1048576).toFixed(2) + " MB";
}

/* ---------- lock helpers ---------- */
const SENSITIVE_IDS = [
  "balanceAmt","incomeMonth","expenseMonth","savingsRate","safeToSpend","safeSub",
  "gradeText","scoreText","gradeMsg","breakdown","kpiToday","kpiAvg","kpiTop","kpiCount",
  "walletRow","levelText","xpText","badgeRow","challengeBox","dailyQuote","upcomingList",
  "recentList","txList","txCount","budgetList","budgetHealth","rule503020","goalList",
  "roundupJar","personality","moodInsight","impulseBox","momBox","anomalyBox","donutLegend",
  "calendar","forecast","insights","walletEdit","subsList","subsTotal","photoPreview",
  "privacyStatus","privacyStorage","privacyPhotos"
];
const SENSITIVE_CANVAS = ["gauge","trendChart","weekdayChart","donutChart","barChart"];

function clearSensitiveDOM(){
  SENSITIVE_IDS.forEach(id=>{
    const el = document.getElementById(id);
    if(el) el.innerHTML = "";
  });
  const bal = document.getElementById("balanceAmt");
  if(bal) bal.textContent = "•••••";
  SENSITIVE_CANVAS.forEach(id=>{
    const c = document.getElementById(id);
    if(c && c.getContext){
      try{ c.getContext("2d").clearRect(0,0,c.width,c.height); }catch(e){}
    }
  });
  const pp = document.getElementById("photoPreview");
  if(pp) pp.innerHTML = "";
}

/* ---------- full wipe ---------- */
function wipeEverything(){
  [META_KEY, VAULT_KEY, PLAIN_KEY, PREFS_KEY, "finpilot_authcfg"].concat(LEGACY_KEYS).forEach(safeDel);
  state = null; cryptoKey = null; meta = null;
}
