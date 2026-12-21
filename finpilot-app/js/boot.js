/* ================= boot, lock screen, privacy ================= */

let lockMode = "unlock";   /* setup | confirm | unlock */
let firstPin = "";
let pinBuf = "";
let pinLen = 4;            /* 4 or 6; the chosen length is stored in meta */
let busy = false;
let lastTouch = Date.now();
let hiddenAt = 0;
let suppressLockUntil = 0;

/* ---------- lock overlay ---------- */
function showLockOverlay(){
  const l = $("lockScreen"); if(l) l.classList.add("open");
  const a = $("appRoot"); if(a) a.style.display = "none";
  setTimeout(()=>{ const b = $("keypad") && $("keypad").querySelector("button"); if(b) b.focus(); }, 60);
}
function hideLockOverlay(){
  const l = $("lockScreen"); if(l) l.classList.remove("open");
  const w = $("welcomeScreen"); if(w) w.classList.remove("open");
  const a = $("appRoot"); if(a) a.style.display = "";
  const m = $("mainContent"); if(m && m.focus){ try{ m.focus(); }catch(e){} }
}

/* ---------- slide-out navigation drawer ---------- */
function openDrawer(){
  const d = $("drawer"), b = $("drawerBackdrop"), m = $("menuBtn");
  if(!d) return;
  d.classList.add("open"); if(b) b.classList.add("open");
  d.setAttribute("aria-hidden","false");
  if(m) m.setAttribute("aria-expanded","true");
  document.body.classList.add("drawer-open");
  const c = $("drawerClose");
  if(c && c.focus){ setTimeout(()=>{ try{ c.focus(); }catch(e){} }, 60); }
}
function closeDrawer(){
  const d = $("drawer"), b = $("drawerBackdrop"), m = $("menuBtn");
  if(!d || !d.classList.contains("open")) return;
  d.classList.remove("open"); if(b) b.classList.remove("open");
  d.setAttribute("aria-hidden","true");
  if(m){ m.setAttribute("aria-expanded","false"); if(m.focus){ try{ m.focus(); }catch(e){} } }
  document.body.classList.remove("drawer-open");
}

/* ---------- welcome / login screen (shown only before a vault exists) ---------- */
let welcomeBusy = false;
let welcomeEmailMode = "signin";   /* signin | signup */

function welcomeIsOpen(){
  const w = $("welcomeScreen");
  return !!(w && w.classList.contains("open"));
}
function welcomeSetMsg(err, note){
  const e = $("welcomeErr"), n = $("welcomeNote");
  if(e){ e.textContent = err || ""; e.style.display = err ? "block" : "none"; }
  if(n){ n.textContent = note || ""; n.style.display = note ? "block" : "none"; }
}
function welShow(id, on){
  const el = $(id); if(el) el.style.display = on ? "" : "none";
}
function welcomeSetBusy(b, activeId){
  welcomeBusy = b;
  ["welcomeGoogle","welcomeEmailBtn","welcomeContinue","welcomeLocal","welcomeSwitch","welGo","welBack"].forEach(id=>{
    const el = $(id); if(el) el.disabled = b;
  });
  const seg = $("welcomeSeg");
  if(seg && seg.querySelectorAll){
    seg.querySelectorAll("button").forEach(btn=>{ btn.disabled = b; });
  }
  const labels = { welcomeGoogle:"Opening Google…" };
  Object.keys(labels).forEach(id=>{
    const el = $(id); if(!el) return;
    if(!el.dataset.label) el.dataset.label = el.innerHTML;
    el.innerHTML = (b && activeId === id) ? labels[id] : el.dataset.label;
  });
  const go = $("welGo");
  if(go){
    const label = welcomeEmailMode === "signup" ? "Create account" : "Sign in";
    go.textContent = (b && activeId === "welGo") ? "Working…" : label;
    go.dataset.label = label;
  }
  const sp = $("welcomeSpinner"); if(sp) sp.style.display = b ? "block" : "none";
}
function welcomeEmailModeSet(mode){
  welcomeEmailMode = mode === "signup" ? "signup" : "signin";
  const seg = $("welcomeSeg");
  if(seg && seg.querySelectorAll){
    seg.querySelectorAll("button[data-m]").forEach(b=>{
      b.classList.toggle("on", b.dataset.m === welcomeEmailMode);
    });
  }
  const wrap = $("welConfirmWrap");
  if(wrap) wrap.style.display = welcomeEmailMode === "signup" ? "" : "none";
  const pw = $("welPw");
  if(pw) pw.setAttribute("autocomplete", welcomeEmailMode === "signup" ? "new-password" : "current-password");
  const go = $("welGo");
  if(go && !welcomeBusy){
    go.textContent = welcomeEmailMode === "signup" ? "Create account" : "Sign in";
    go.dataset.label = go.textContent;
  }
}
function welcomeShowMain(){
  welShow("welcomeGoogle", true);
  welShow("welcomeOr", true);
  welShow("welcomeEmailBtn", true);
  welShow("welcomeLocal", true);
  welShow("welcomeEmailForm", false);
  welShow("welcomeSigned", false);
  welShow("welcomeContinue", false);
  welShow("welcomeSwitch", false);
}
function welcomeEmailReset(){
  ["welEmail","welPw","welPw2"].forEach(id=>{ const el = $(id); if(el) el.value = ""; });
  welcomeEmailModeSet("signin");
}
function resetWelcome(){
  welcomeEmailReset();
  welcomeShowMain();
  const em = $("welcomeEmail"); if(em) em.textContent = "";
  welcomeSetMsg("", "");
  welcomeSetBusy(false);
}
function showWelcome(){
  const w = $("welcomeScreen"); if(!w) return;
  resetWelcome();
  w.classList.add("open");
  const a = $("appRoot"); if(a) a.style.display = "none";
  setTimeout(()=>{ const b = $("welcomeGoogle"); if(b) b.focus(); }, 60);
}
function closeWelcome(){
  const w = $("welcomeScreen"); if(w) w.classList.remove("open");
}
function welcomeContinue(){
  if(welcomeBusy) return;
  closeWelcome();
  const warn = cryptoAvailable() ? ""
    : "Heads up: this browser cannot encrypt. You can still continue, but data stays readable on this device.";
  startSetup(warn);
}
async function welcomeOAuth(provider){
  if(welcomeBusy) return;
  welcomeSetMsg("", "");
  welcomeSetBusy(true, "welcomeGoogle");
  try{
    await authStartOAuth(provider, "welcome");
    welcomeSetMsg("", "Opening " + authOauthName(provider) + " sign-in… Finish in your browser, then come back.");
  }catch(e){
    welcomeSetBusy(false);
    welcomeSetMsg(authErrorText(e), "");
  }
}
function welcomeGoogle(){ return welcomeOAuth("google"); }
function welcomeAuthResult(result){
  welcomeSetBusy(false);
  if(!welcomeIsOpen()){
    if(result && result.ok){ renderAccountCard(); toast("Signed in as " + result.email); }
    else if(result && result.error) toast(result.error);
    return;
  }
  if(result && result.ok){
    const em = $("welcomeEmail"); if(em) em.textContent = result.email || "Account";
    welShow("welcomeSigned", true);
    welShow("welcomeGoogle", false);
    welShow("welcomeOr", false);
    welShow("welcomeEmailBtn", false);
    welShow("welcomeEmailForm", false);
    welShow("welcomeContinue", true);
    welShow("welcomeSwitch", true);
    welShow("welcomeLocal", false);
    welcomeSetMsg("", "");
    setTimeout(()=>{ const b = $("welcomeContinue"); if(b) b.focus(); }, 50);
  }else{
    welcomeSetMsg((result && result.error) || "Sign-in failed.", "");
    if(!welcomeEmailOpen()) welcomeShowMain();
  }
}

/* welcome screen email sign-in / create account */
function welcomeEmailOpen(){
  const f = $("welcomeEmailForm");
  return !!(f && f.style.display !== "none");
}
function welcomeOpenEmail(){
  if(welcomeBusy) return;
  welcomeSetMsg("", "");
  welShow("welcomeGoogle", false);
  welShow("welcomeOr", false);
  welShow("welcomeEmailBtn", false);
  welShow("welcomeLocal", false);
  welShow("welcomeContinue", false);
  welShow("welcomeSwitch", false);
  welShow("welcomeSigned", false);
  welShow("welcomeEmailForm", true);
  welcomeEmailModeSet("signin");
  const em = $("welEmail"); if(em && em.focus) em.focus();
}
function welcomeCloseEmail(){
  if(welcomeBusy) return;
  welcomeSetMsg("", "");
  welcomeEmailReset();
  welcomeShowMain();
  const b = $("welcomeEmailBtn"); if(b && b.focus) b.focus();
}
function welcomeEmailSeg(e){
  const b = e.target && e.target.closest ? e.target.closest("button[data-m]") : null;
  if(!b) return;
  welcomeSetMsg("", "");
  welcomeEmailModeSet(b.dataset.m);
}
async function welcomeEmailSubmit(){
  if(welcomeBusy) return;
  const emEl = $("welEmail"), pwEl = $("welPw");
  if(!emEl || !pwEl) return;
  const email = String(emEl.value || "").trim();
  const pw = String(pwEl.value || "");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254)
    return welcomeSetMsg("Enter a valid email address.", "");
  if(pw.length < 8 || pw.length > 72)
    return welcomeSetMsg("Password must be 8–72 characters.", "");
  const signup = welcomeEmailMode === "signup";
  if(signup){
    const pw2 = $("welPw2") ? String($("welPw2").value || "") : "";
    if(pw !== pw2) return welcomeSetMsg("Passwords do not match.", "");
  }
  welcomeSetMsg("", "");
  welcomeSetBusy(true, "welGo");
  try{
    if(signup){
      const r = await authSignUp(email, pw);
      if(r.signedIn){
        welcomeSetBusy(false);
        welcomeAuthResult({ ok:true, email: email });
        return;
      }
      welcomeSetBusy(false);
      welcomeEmailModeSet("signin");
      ["welPw","welPw2"].forEach(id=>{ const el = $(id); if(el) el.value = ""; });
      welcomeSetMsg("", "Account created. Confirm " + email + " from your inbox, then sign in.");
    }else{
      const r = await authSignIn(email, pw);
      welcomeSetBusy(false);
      welcomeAuthResult({ ok:true, email: r.email || email });
    }
  }catch(e){
    welcomeSetBusy(false);
    welcomeSetMsg(authErrorText(e), "");
  }
}
function setLockError(msg){
  const e = $("lockErr"); if(!e) return;
  e.textContent = msg || "";
  e.style.display = msg ? "block" : "none";
}
function setBusy(b){
  busy = b;
  const s = $("lockSpinner"); if(s) s.style.display = b ? "block" : "none";
  const k = $("keypad"); if(k) k.style.pointerEvents = b ? "none" : "auto";
  if(k) k.style.opacity = b ? ".5" : "1";
}
function updateDots(){
  const wrap = $("pinDots");
  if(wrap && wrap.children.length !== pinLen){
    wrap.innerHTML = Array.from({ length: pinLen }, () => '<div class="dot"></div>').join("");
  }
  document.querySelectorAll("#pinDots .dot").forEach((d,i)=>d.classList.toggle("on", i < pinBuf.length));
}

function startSetup(msg){
  lockMode = "setup"; firstPin = ""; pinBuf = "";
  $("lockTitle").textContent = "Create your PIN";
  $("lockSub").textContent = pinLen === 6
    ? "6 digits. Longer PIN = harder to brute-force."
    : "4 or 6 digits. This PIN encrypts your data on this device.";
  $("lockDemo").style.display = "inline-block";
  $("lockReset").style.display = "none";
  const l = $("lockLen"); if(l){ l.style.display = "inline-block"; l.textContent = pinLen === 6 ? "Use 4 digits" : "Use 6 digits (stronger)"; }
  updateDots(); setLockError(msg || ""); showLockOverlay();
}
function togglePinLen(){
  if(lockMode !== "setup") return;
  pinLen = pinLen === 4 ? 6 : 4;
  pinBuf = ""; firstPin = "";
  startSetup("");
}
function startConfirm(){
  lockMode = "confirm"; pinBuf = "";
  $("lockTitle").textContent = "Confirm PIN";
  $("lockSub").textContent = "Enter the same " + pinLen + " digits again";
  $("lockDemo").style.display = "none";
  const l = $("lockLen"); if(l) l.style.display = "none";
  updateDots(); setLockError(""); showLockOverlay();
}
function startUnlock(msg){
  lockMode = "unlock"; pinBuf = "";
  pinLen = (meta && meta.pinLen === 6) ? 6 : 4;
  $("lockTitle").textContent = "Enter PIN";
  $("lockSub").textContent = msg || "Unlock FinPilot";
  $("lockDemo").style.display = "none";
  $("lockReset").style.display = "inline-block";
  const l = $("lockLen"); if(l) l.style.display = "none";
  updateDots(); setLockError(""); showLockOverlay();
}

/* ---------- pin entry ---------- */
function onKey(k){
  if(busy) return;
  if(k === "⌫"){ pinBuf = pinBuf.slice(0,-1); updateDots(); return; }
  if(k === "✓"){ submitPin(); return; }
  if(pinBuf.length < pinLen){ pinBuf += k; updateDots(); }
  if(pinBuf.length === pinLen) setTimeout(submitPin, 110);
}

async function submitPin(){
  if(busy) return;
  const pin = pinBuf;
  if(pin.length !== pinLen) return;

  if(lockMode === "setup"){
    firstPin = pin; pinBuf = ""; updateDots(); startConfirm();
    return;
  }

  if(lockMode === "confirm"){
    if(pin !== firstPin){
      firstPin = ""; pinBuf = ""; updateDots();
      startSetup("PINs did not match. Try again.");
      return;
    }
    setBusy(true);
    try{
      await createVault(pin, buildInitialJson());
      pinBuf = ""; firstPin = ""; updateDots();
      await enterApp();
    }catch(e){
      startSetup("Could not create the vault. Try again.");
    }finally{ setBusy(false); }
    return;
  }

  /* unlock */
  setBusy(true);
  const r = await unlockWithPin(pin);
  setBusy(false);
  pinBuf = ""; updateDots();
  if(r.ok){ await enterApp(); return; }
  if(r.reason === "cooldown") setLockError("Too many attempts. Wait " + r.wait + "s.");
  else if(r.reason === "novault") setLockError("No vault found. Restart the app.");
  else if(r.reason === "nocrypto") setLockError("Encryption unavailable in this browser.");
  else setLockError("Wrong PIN" + (r.left !== undefined ? " — " + r.left + " tries left" : ""));
}

function buildInitialJson(){
  for(const k of LEGACY_KEYS){
    const raw = safeGet(k);
    if(!raw) continue;
    try{
      const o = JSON.parse(raw);
      if(o && Array.isArray(o.txns)){
        state = sanitizeState(o);
        authAttachPending();
        return JSON.stringify(state);
      }
    }catch(e){}
  }
  state = seed(); normalizeState(); authAttachPending();
  return JSON.stringify(state);
}

async function useDemoPin(){
  if(busy) return;
  pinLen = 4;
  setBusy(true);
  try{
    await createVault("1234", buildInitialJson());
    await enterApp();
    toast("Demo PIN: 1234 — change it in Privacy");
  }catch(e){
    startSetup("Setup failed. Try again.");
  }finally{ setBusy(false); }
}

/* ---------- session ---------- */
async function enterApp(){
  normalizeState();
  /* Browser fallback: an OAuth callback that arrived while the vault was locked. */
  if(authAttachPending()) save();
  state.settings.dark = !!prefs.dark;
  state.settings.accent = prefs.accent;
  state.settings.currency = prefs.currency;
  applyRecurring();
  applyPrefsTheme();
  hideLockOverlay();
  renderAll();
  renderAccountCard();
  if(typeof moveNavInd === "function") moveNavInd();
  if(typeof requestAnimationFrame === "function") requestAnimationFrame(moveNavInd);
  lastTouch = Date.now();
  LEGACY_KEYS.forEach(safeDel);
  if(!hasVault()) toast("Storage unavailable — changes will not be saved");
  else if(isPlainMode()) toast("Limited mode: data is not encrypted");
}

async function lockNow(reason){
  if(!state) return;
  await flushVault();
  state = null;
  closeDrawer();
  cryptoKey = null;
  authSession = null;
  pendingPhoto = null;
  const am = $("addModal"); if(am) am.classList.remove("open");
  ["fAmount","fNote","fTags","fWorth"].forEach(id=>{ const el = $(id); if(el) el.value = ""; });
  document.querySelectorAll(".modal.dyn").forEach(m=>m.remove());
  clearSensitiveDOM();
  readMeta();
  const msg = reason === "auto" ? "Locked after inactivity"
            : reason === "hidden" ? "Locked when you left the app"
            : "Unlock FinPilot";
  startUnlock(msg);
}

function noteActivity(){ lastTouch = Date.now(); }

/* ---------- settings actions ---------- */
function applyPrefsTheme(){
  document.documentElement.style.setProperty("--primary", prefs.accent);
  document.documentElement.style.setProperty("--primary-dark", shade(prefs.accent, -18));
  document.body.classList.toggle("dark", !!prefs.dark);
  syncNativeTheme();
  if(typeof syncThemeControls === "function") syncThemeControls();
}
function saveAutoLock(){
  const v = Number($("autoLockSel").value);
  prefs.autoLockMin = isFinite(v) ? v : 2;
  savePrefs(); lastTouch = Date.now();
  toast(v === 0 ? "Auto-lock off — not recommended" : "Auto-lock after " + v + " min");
}
function toggleLockOnHide(){
  prefs.lockOnHide = !!$("lockOnHide").checked;
  savePrefs();
  toast(prefs.lockOnHide ? "Locks when you leave the app" : "Stays unlocked in background");
}

/* ---------- dialogs ---------- */
function makeDialog(inner){
  const prev = document.activeElement;
  const m = document.createElement("div");
  m.className = "modal open dyn";
  m.setAttribute("role", "dialog");
  m.setAttribute("aria-modal", "true");
  m.setAttribute("aria-label", "Dialog");
  m.style.alignItems = "center";
  m.innerHTML = '<div class="sheet" style="max-width:380px;border-radius:18px;padding:20px">' + inner + '</div>';
  document.body.appendChild(m);
  m.querySelectorAll(".x").forEach(b=>b.setAttribute("aria-label","Close"));
  const nativeRemove = m.remove.bind(m);
  m.remove = function(){
    nativeRemove();
    if(prev && prev.focus && document.contains(prev)){ try{ prev.focus(); }catch(e){} }
  };
  m.addEventListener("click", e=>{ if(e.target === m) m.remove(); });
  setTimeout(()=>{
    const f = m.querySelector("input,select,textarea") || m.querySelector("[data-ok],.x,button");
    if(f) f.focus();
  }, 50);
  return m;
}
function passwordDialog(title, sub, btn, cb, withConfirm, minLen){
  const min = minLen || 8;
  const m = makeDialog(
    '<h3>' + esc(title) + ' <button class="x" data-close>✕</button></h3>' +
    '<p class="muted" style="margin-bottom:6px;line-height:1.5">' + sub + '</p>' +
    '<label>Password</label><input id="dlgPw" type="password" autocomplete="new-password" />' +
    (withConfirm ? '<label>Confirm password</label><input id="dlgPw2" type="password" autocomplete="new-password" />' : '') +
    '<div class="row2" style="margin-top:16px">' +
      '<button class="btn ghost" style="margin:0" data-close>Cancel</button>' +
      '<button class="btn" style="margin:0" data-ok>' + esc(btn) + '</button>' +
    '</div>'
  );
  m.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>m.remove());
  m.querySelector("[data-ok]").onclick = ()=>{
    const pw = m.querySelector("#dlgPw").value;
    const pw2 = withConfirm ? m.querySelector("#dlgPw2").value : pw;
    if(pw.length < min){ toast("Use at least " + min + " characters"); return; }
    if(pw !== pw2){ toast("Passwords do not match"); return; }
    cb(pw, ()=>m.remove());
  };
}

function openChangePin(){
  const m = makeDialog(
    '<h3>Change PIN <button class="x" data-close>✕</button></h3>' +
    '<p class="muted" style="margin-bottom:6px">Changing the PIN re-encrypts everything with the new key.</p>' +
    '<label>Current PIN</label><input id="pinCur" type="password" inputmode="numeric" maxlength="6" autocomplete="off" />' +
    '<label>New PIN (4 or 6 digits)</label><input id="pinNew" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" />' +
    '<label>Confirm new PIN</label><input id="pinNew2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" />' +
    '<div class="row2" style="margin-top:16px">' +
      '<button class="btn ghost" style="margin:0" data-close>Cancel</button>' +
      '<button class="btn" style="margin:0" data-ok>Save</button>' +
    '</div>'
  );
  m.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>m.remove());
  m.querySelector("[data-ok]").onclick = async ()=>{
    const cur = m.querySelector("#pinCur").value;
    const np = m.querySelector("#pinNew").value;
    const np2 = m.querySelector("#pinNew2").value;
    if(!/^(\d{4}|\d{6})$/.test(np)){ toast("New PIN must be 4 or 6 digits"); return; }
    if(np !== np2){ toast("New PINs do not match"); return; }
    const btn = m.querySelector("[data-ok]");
    btn.textContent = "Working…"; btn.disabled = true;
    const r = await changeVaultPin(cur, np);
    btn.disabled = false; btn.textContent = "Save";
    if(r.ok){
      pinLen = np.length;
      m.remove(); toast("PIN changed — data re-encrypted");
    }
    else if(r.reason === "storage") toast("Storage full — PIN was not changed");
    else toast("Current PIN is wrong");
  };
}

/* ---------- backup ---------- */
function exportEncryptedBackup(){
  if(!cryptoAvailable()){ toast("This browser cannot encrypt backups"); return; }
  passwordDialog(
    "Encrypted backup",
    "Choose a password for the backup file. Restoring needs the same password. Nobody can recover it if you forget it.",
    "Create backup",
    (pw, done)=>{
      exportEncrypted(pw).then(txt=>{
        download("finpilot-backup-" + todayKey() + ".fpvault", txt, "application/json");
        done(); toast("Encrypted backup saved");
      }).catch(()=>toast("Backup failed"));
    }, true, 8
  );
}
function triggerImportBackup(){ const f = $("backupFile"); if(f) f.click(); }

function handleBackupFile(file){
  if(!file) return;
  const r = new FileReader();
  r.onload = ()=>{
    const text = String(r.result || "");
    let obj = null;
    try{ obj = JSON.parse(text); }catch(e){ toast("Not a FinPilot backup"); return; }

    if(obj && obj.app === "finpilot-backup"){
      passwordDialog(
        "Unlock backup",
        "Enter the password you used when creating this file.",
        "Restore",
        (pw, done)=>{
          importEncrypted(text, pw).then(imported=>{ done(); applyImported(imported, true); })
            .catch(()=>toast("Wrong password or damaged file"));
        }, false, 1
      );
      return;
    }
    if(obj && Array.isArray(obj.txns)){
      askConfirm("This file is NOT encrypted (old-style backup). Anyone who gets the file can read your whole money history. Import anyway?", ()=>applyImported(obj, false));
      return;
    }
    toast("Not a FinPilot backup");
  };
  r.readAsText(file);
}
function applyImported(obj, encrypted){
  state = sanitizeState(obj);
  normalizeState();
  prefs.dark = state.settings.dark;
  prefs.accent = state.settings.accent;
  prefs.currency = state.settings.currency;
  savePrefs(); applyPrefsTheme();
  save(); renderAll();
  LEGACY_KEYS.forEach(safeDel);
  toast(encrypted ? "Encrypted backup restored" : "Backup restored");
}

function removeAllPhotos(){
  const n = photoCount();
  if(!n){ toast("No receipt photos stored"); return; }
  askConfirm("Remove " + n + " receipt photo(s)? Amounts, notes and budgets stay.", ()=>{
    state.txns.forEach(t=>{ t.photo = ""; });
    save(); renderAll(); toast("Receipt photos removed");
  });
}

function panicWipe(){
  askConfirm("This deletes the encrypted vault, the PIN and every transaction on this device. There is no undo.", ()=>{
    askConfirm("Really erase everything? Export a backup first if you might need it.", ()=>{
      wipeEverything();
      location.reload();
    });
  });
}
function forgotPin(){
  askConfirm("Your PIN is the only key to the encrypted data — it cannot be recovered. Resetting gives you a fresh install. Continue?", ()=>{
    askConfirm("Erase all FinPilot data on this device now?", ()=>{
      wipeEverything();
      location.reload();
    });
  });
}

/* ---------- privacy page ---------- */
function renderPrivacyPage(){
  const plain = isPlainMode() || !cryptoAvailable();
  const status = $("privacyStatus");
  if(status){
    status.innerHTML =
      '<div class="priv-status ' + (plain ? 'warn' : 'ok') + '">' +
        '<div class="priv-ico">' + (plain ? '⚠️' : '🔐') + '</div>' +
        '<div>' +
          '<div class="priv-t">' + (plain ? 'Not encrypted' : 'Encrypted at rest') + '</div>' +
          '<div class="priv-s">' + (plain
            ? 'This browser has no WebCrypto. Data is stored as plain text. Use the Android app or a modern browser.'
            : 'AES-256-GCM · key from your PIN via PBKDF2-SHA256, 210,000 rounds · key never stored') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="priv-list">' +
        '<div>PIN on device<b>' + (plain ? 'Yes (screen lock only)' : 'No — only a random salt') + '</b></div>' +
        '<div>PIN length<b>' + ((meta && meta.pinLen === 6) ? '6 digits' : '4 digits (6 is stronger)') + '</b></div>' +
        '<div>Data sent to a server<b>Google OAuth or email + password only (optional)</b></div>' +
        '<div>Analytics or trackers<b>None</b></div>' +
        '<div>Internet needed<b>Only if you sign in</b></div>' +
        '<div>Lock after wrong PINs<b>Yes — 5 tries, then cooldown</b></div>' +
      '</div>';
  }
  const sel = $("autoLockSel"); if(sel) sel.value = String(prefs.autoLockMin);
  const lh = $("lockOnHide"); if(lh) lh.checked = !!prefs.lockOnHide;
  const pc = $("privacyPhotos"); if(pc) pc.textContent = photoCount() + " receipt photo(s) stored";
  storageInfo().then(i=>{
    const el = $("privacyStorage"); if(!el) return;
    const pct = i.quota ? Math.min(100, Math.round(i.used / i.quota * 100)) : 0;
    el.innerHTML = '<div class="goal-row" style="margin:0">' +
      '<div class="goal-top"><span>Encrypted vault</span><span class="muted">' + fmtBytes(i.used) +
      (i.quota ? ' / ' + fmtBytes(i.quota) : '') + '</span></div>' +
      '<div class="progress"><i class="' + (pct > 80 ? 'over' : 'ok') + '" style="width:' + Math.max(2, pct) + '%"></i></div>' +
      '</div>';
  });
}

/* ---------- wiring ---------- */
function wireAll(){
  $("nav").addEventListener("click", e=>{
    const b = e.target.closest(".tab"); if(b) go(b.dataset.page);
  });
  $("menuBtn").addEventListener("click", openDrawer);
  $("drawerClose").addEventListener("click", closeDrawer);
  $("drawerBackdrop").addEventListener("click", closeDrawer);
  $("drawer").addEventListener("click", e=>{
    const tb = e.target.closest("[data-theme-set]");
    if(tb){ toggleDark(tb.dataset.themeSet === "dark"); return; }
    const b = e.target.closest(".tab");
    if(b){ go(b.dataset.page); closeDrawer(); }
  });
  /* Dynamic ids live in data-* attributes, never inside inline JS strings. */
  ["txList","recentList"].forEach(id=>{
    const el = $(id); if(!el) return;
    const open = e=>{ const row = e.target.closest(".tx[data-txid]"); if(row) openTx(row.dataset.txid); };
    el.addEventListener("click", open);
    el.addEventListener("keydown", e=>{
      if(e.key !== "Enter" && e.key !== " ") return;
      const row = e.target.closest(".tx[data-txid]"); if(!row) return;
      e.preventDefault(); openTx(row.dataset.txid);
    });
  });
  $("goalList").addEventListener("click", e=>{
    const b = e.target.closest("button[data-goal-action]"); if(!b) return;
    if(b.dataset.goalAction === "delete") deleteGoal(b.dataset.goalId);
    else contributeGoal(b.dataset.goalId, Number(b.dataset.amt));
  });
  $("budgetList").addEventListener("click", e=>{
    const b = e.target.closest("button[data-budget]"); if(b) removeBudget(b.dataset.budget);
  });
  $("recurringList").addEventListener("click", e=>{
    const b = e.target.closest("button[data-rec-id]"); if(b) deleteRecurring(b.dataset.recId);
  });
  $("welcomeGoogle").addEventListener("click", welcomeGoogle);
  $("welcomeEmailBtn").addEventListener("click", welcomeOpenEmail);
  $("welBack").addEventListener("click", welcomeCloseEmail);
  $("welGo").addEventListener("click", welcomeEmailSubmit);
  $("welcomeSeg").addEventListener("click", welcomeEmailSeg);
  $("welPw").addEventListener("keydown", e=>{ if(e.key === "Enter") welcomeEmailSubmit(); });
  $("welPw2").addEventListener("keydown", e=>{ if(e.key === "Enter") welcomeEmailSubmit(); });
  $("welcomeContinue").addEventListener("click", welcomeContinue);
  $("welcomeLocal").addEventListener("click", welcomeContinue);
  $("welcomeSwitch").addEventListener("click", ()=>{
    if(welcomeBusy) return;
    authForgetPending();
    resetWelcome();
  });
  $("fabAdd").addEventListener("click", openAdd);
  $("addModal").addEventListener("click", e=>{ if(e.target.id === "addModal") closeModal(); });
  $("typeSeg").addEventListener("click", e=>{
    const b = e.target.closest("button"); if(b) setAddType(b.dataset.type);
  });
  $("fNote").addEventListener("input", e=>{
    const g = guessCategory(e.target.value); if(g) $("fCategory").value = g;
  });
  $("fPhoto").addEventListener("click", ()=>{ suppressLockUntil = Date.now() + 120000; });
  $("fPhoto").addEventListener("change", e=>{
    const f = e.target.files[0]; if(!f) return;
    compressImage(f, dataUrl=>{
      pendingPhoto = dataUrl;
      $("photoPreview").innerHTML = '<img src="' + dataUrl + '" style="width:100%;border-radius:10px;margin-top:8px" alt="receipt" />';
    });
  });
  $("roundupToggle").addEventListener("change", e=>{
    state.roundup.enabled = e.target.checked; save(); renderRoundup();
  });
  $("lockBtn").addEventListener("click", ()=>lockNow("manual"));
  $("keypad").addEventListener("click", e=>{
    const b = e.target.closest("button"); if(!b) return;
    onKey(b.dataset.k);
  });
  $("lockDemo").addEventListener("click", useDemoPin);
  $("lockLen").addEventListener("click", togglePinLen);
  $("lockReset").addEventListener("click", forgotPin);
  $("darkBtn").addEventListener("click", ()=>toggleDark());
  $("setDark").addEventListener("change", e=>toggleDark(e.target.checked));
  $("setCurrency").addEventListener("change", e=>{
    state.settings.currency = e.target.value;
    prefs.currency = e.target.value;
    savePrefs(); save(); renderAll();
  });
  $("autoLockSel").addEventListener("change", saveAutoLock);
  $("lockOnHide").addEventListener("change", toggleLockOnHide);
  $("backupFile").addEventListener("click", ()=>{ suppressLockUntil = Date.now() + 120000; });
  $("backupFile").addEventListener("change", e=>{
    const f = e.target.files[0];
    handleBackupFile(f);
    e.target.value = "";
  });

  wireFilters();

  /* auto-lock: activity tracking + a cheap 10s sweep (works even if timers drift) */
  ["pointerdown","keydown","touchstart","wheel"].forEach(ev=>{
    document.addEventListener(ev, noteActivity, { passive:true, capture:true });
  });
  setInterval(()=>{
    if(!state) return;
    const min = Number(prefs.autoLockMin) || 0;
    if(min > 0 && Date.now() - lastTouch > min * 60000) lockNow("auto");
  }, 10000);

  document.addEventListener("visibilitychange", ()=>{
    if(document.visibilityState === "hidden"){ hiddenAt = Date.now(); return; }
    const away = hiddenAt ? Date.now() - hiddenAt : 0;
    hiddenAt = 0;
    lastTouch = Date.now();
    if(state && prefs.lockOnHide && away > 30000 && Date.now() > suppressLockUntil) lockNow("hidden");
  });

  let rz = null;
  window.addEventListener("resize", ()=>{ clearTimeout(rz); rz = setTimeout(()=>{ renderAll(); if(typeof moveNavInd === "function") moveNavInd(); }, 150); });
}

/* ---------- boot ---------- */
function boot(){
  loadPrefs();
  applyPrefsTheme();
  readMeta();
  authLoad();
  buildKeypad();
  wireAll();
  if(window.FinPilotBridge && typeof FinPilotBridge.showPrivacyOptions === "function"){
    const c = $("adPrivacyCard"); if(c) c.style.display = "";
  }

  if(hasVault()){ startUnlock("Unlock FinPilot"); }
  else { showWelcome(); }
  authResumeFromLocation();
}

function buildKeypad(){
  const keys = ["1","2","3","4","5","6","7","8","9","⌫","0","✓"];
  $("keypad").innerHTML = keys.map(k=>{
    const label = k === "⌫" ? ' aria-label="Delete last digit"' : k === "✓" ? ' aria-label="Unlock"' : "";
    return '<button data-k="' + k + '"' + label + '>' + k + '</button>';
  }).join("");
}

function openAdPrivacy(){
  try{
    if(window.FinPilotBridge && typeof FinPilotBridge.showPrivacyOptions === "function"){
      FinPilotBridge.showPrivacyOptions();
    } else {
      toast("Ad privacy options are available in the Android app");
    }
  }catch(e){ toast("Could not open ad settings"); }
}

document.addEventListener("keydown", e=>{
  if(e.key === "Tab"){
    const modals = [...document.querySelectorAll(".modal.open")];
    const open = modals[modals.length-1];
    if(!open) return;
    const nodes = [...open.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]')]
      .filter(el=>el.getAttribute("aria-hidden") !== "true");
    if(!nodes.length) return;
    const first = nodes[0], last = nodes[nodes.length-1];
    if(e.shiftKey && (document.activeElement === first || !open.contains(document.activeElement))){
      e.preventDefault(); last.focus();
    } else if(!e.shiftKey && (document.activeElement === last || !open.contains(document.activeElement))){
      e.preventDefault(); first.focus();
    }
    return;
  }
  if(e.key === "Escape"){
    const d = $("drawer");
    if(d && d.classList.contains("open")){ closeDrawer(); return; }
  }
  if(e.key !== "Escape") return;
  const open = [...document.querySelectorAll(".modal.open")].pop();
  if(!open) return;
  if(open.id === "addModal"){ closeModal(); return; }
  open.classList.remove("open");
  if(open.classList.contains("dyn")) open.remove();
});

document.addEventListener("DOMContentLoaded", boot);
