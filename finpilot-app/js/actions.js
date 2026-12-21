/* ================= actions: transactions, goals, settings ================= */

/* ---------- add transaction ---------- */
function openAdd(){
  if(!state) return;
  lastFocused = document.activeElement;
  editingTxId = null;
  const title = $("addTitleText"); if(title) title.textContent = "Add Transaction";
  const saveBtn = $("saveTxBtn"); if(saveBtn) saveBtn.textContent = "Save Transaction";
  $("addModal").classList.add("open");
  $("fCategory").innerHTML = CATS.map(c=>'<option>' + c + '</option>').join("");
  $("fWallet").innerHTML = WALLETS.map(w=>'<option>' + w + '</option>').join("");
  $("fMood").innerHTML = '<option value="">—</option>' + MOODS.map(m=>'<option value="' + m.k + '">' + m.e + " " + m.l + '</option>').join("");
  $("fDate").value = todayKey();
  $("templates").innerHTML = TEMPLATES.map((t,i)=>'<button class="chip" onclick="useTemplate(' + i + ')">' + t.l + '</button>').join("");
  $("fTags").value = ""; $("fWorth").value = "0"; $("fPlanned").value = "planned";
  $("fAmount").value = ""; $("fNote").value = "";
  $("photoPreview").innerHTML = ""; pendingPhoto = null;
  setAddType("expense");
  setTimeout(()=>{ try{ $("fAmount").focus(); }catch(e){} }, 60);
}
function closeModal(){
  $("addModal").classList.remove("open");
  editingTxId = null;
  const title = $("addTitleText"); if(title) title.textContent = "Add Transaction";
  const saveBtn = $("saveTxBtn"); if(saveBtn) saveBtn.textContent = "Save Transaction";
  if(lastFocused && lastFocused.focus && document.contains(lastFocused)){
    try{ lastFocused.focus(); }catch(e){}
  }
  lastFocused = null;
}
function setAddType(t){
  addType = t;
  document.querySelectorAll("#typeSeg button").forEach(b=>b.classList.toggle("on", b.dataset.type === t));
}
function useTemplate(i){
  const t = TEMPLATES[i]; if(!t) return;
  $("fAmount").value = t.a; $("fCategory").value = t.c; $("fNote").value = t.n;
}

/* Receipt photos are resized and re-encoded before storage: no metadata
   (EXIF/GPS), no original file, and a hard size cap so the vault stays small. */
function compressImage(file, cb){
  if(!file || !/^image\//.test(file.type)){ toast("Please choose an image"); return; }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const max = 420; let w = img.width, h = img.height;
      if(w > h && w > max){ h = h * max / w; w = max; }
      else if(h > max){ w = w * max / h; h = max; }
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(w));
      cv.height = Math.max(1, Math.round(h));
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      cb(cv.toDataURL("image/jpeg", 0.55));
    };
    img.onerror = ()=>toast("Could not read that image");
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function saveTransaction(){
  if(!state) return;
  const amount = parseFloat($("fAmount").value);
  if(!amount || amount <= 0 || amount > 1e9){ toast("Enter a valid amount"); return; }
  const date = $("fDate").value;
  const tx = {
    id: uid(), type: addType, amount,
    category: CATS.indexOf($("fCategory").value) >= 0 ? $("fCategory").value : "Other",
    wallet: WALLETS.indexOf($("fWallet").value) >= 0 ? $("fWallet").value : "Bank",
    note: String($("fNote").value || "").trim().slice(0, 120),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayKey(),
    mood: $("fMood").value || "",
    planned: $("fPlanned").value === "impulse" ? "impulse" : "planned",
    worth: Math.min(5, Math.max(0, parseInt($("fWorth").value) || 0)),
    tags: String($("fTags").value || "").trim().slice(0, 60),
    photo: pendingPhoto || ""
  };
  const editing = !!editingTxId;
  const dup = state.txns.find(t=>t.id !== editingTxId &&
    t.type === tx.type &&
    Math.abs(t.amount - tx.amount) < 0.005 &&
    t.category === tx.category &&
    t.date === tx.date &&
    String(t.note || "") === tx.note);
  if(dup){
    /* Do not silently block a real second purchase (two identical coffees).
       Ask, then save only if the user confirms. */
    askConfirm("A transaction with the same amount, category, date and note already exists. Add it again?", ()=>commitTransaction(tx, editing));
    return;
  }
  commitTransaction(tx, editing);
}
function commitTransaction(tx, editing){
  if(!state) return;
  if(editing){
    const i = state.txns.findIndex(t=>t.id === editingTxId);
    if(i >= 0){ tx.id = editingTxId; state.txns[i] = tx; }
    else state.txns.push(tx);
  } else {
    state.txns.push(tx);
  }
  save();
  $("fAmount").value = ""; $("fNote").value = "";
  closeModal(); toast(editing ? "Updated" : "Saved"); renderAll();
}

/* ---------- dialogs ---------- */
function askConfirm(msg, cb){
  const prev = document.activeElement;
  const m = document.createElement("div");
  m.className = "modal open dyn";
  m.setAttribute("role","dialog");
  m.setAttribute("aria-modal","true");
  m.setAttribute("aria-label","Please confirm");
  m.style.alignItems = "center";
  m.innerHTML = '<div class="sheet" style="max-width:360px;border-radius:18px;padding:22px">' +
    '<h3 style="margin-bottom:10px">Please confirm</h3>' +
    '<p style="font-size:14px;line-height:1.5">' + msg + '</p>' +
    '<div class="row2" style="margin-top:18px">' +
      '<button class="btn ghost" style="margin:0" data-no>Cancel</button>' +
      '<button class="btn danger" style="margin:0" data-yes>Yes</button>' +
    '</div></div>';
  document.body.appendChild(m);
  const nativeRemove = m.remove.bind(m);
  m.remove = function(){
    nativeRemove();
    if(prev && prev.focus && document.contains(prev)){ try{ prev.focus(); }catch(e){} }
  };
  const no = m.querySelector("[data-no]");
  m.querySelector("[data-yes]").onclick = ()=>{ m.remove(); cb(); };
  no.onclick = ()=>m.remove();
  setTimeout(()=>no.focus(), 50);
}

function openTx(id){
  if(!state) return;
  const t = state.txns.find(x=>x.id === id); if(!t) return;
  const prev = document.activeElement;
  const mood = MOODS.find(m=>m.k === t.mood);
  const photo = cleanPhoto(t.photo);
  const m = document.createElement("div");
  m.className = "modal open dyn"; m.style.alignItems = "center";
  m.setAttribute("role","dialog");
  m.setAttribute("aria-modal","true");
  m.setAttribute("aria-label", t.note || t.category);
  m.innerHTML = '<div class="sheet" style="max-width:380px;border-radius:18px">' +
    '<h3>' + esc(t.note || t.category) + ' <button class="x" data-close aria-label="Close">✕</button></h3>' +
    '<div style="font-size:30px;font-weight:900;color:' + (t.type === 'income' ? 'var(--success)' : 'var(--danger)') + '">' +
      (t.type === 'income' ? '+' : '−') + fmt(t.amount) + '</div>' +
    (photo ? '<img src="' + photo + '" style="width:100%;border-radius:12px;margin-top:12px" alt="receipt" />' : '') +
    '<div class="divider"></div>' +
    '<div class="muted" style="line-height:1.9;font-size:13px">' +
      'Category: <b>' + esc(t.category) + '</b><br>' +
      'Wallet: <b>' + esc(t.wallet || "Bank") + '</b><br>' +
      'Date: <b>' + esc(t.date) + '</b><br>' +
      'Type: <b>' + (t.planned === "impulse" ? "Impulse" : "Planned") + '</b><br>' +
      (mood ? 'Mood: <b>' + mood.e + " " + mood.l + '</b><br>' : '') +
      (t.worth ? 'Worth it: <b>' + "⭐".repeat(Math.min(5, t.worth)) + '</b><br>' : '') +
      (t.tags ? 'Tags: <b>' + esc(t.tags) + '</b><br>' : '') +
    '</div>' +
    '<div class="row2" style="margin-top:16px">' +
      '<button class="btn ghost" style="margin:0" data-close>Close</button>' +
      '<button class="btn ghost" style="margin:0" data-edit>Edit</button>' +
    '</div>' +
    '<button class="btn danger" data-del style="margin-top:8px">Delete</button>' +
    '</div>';
  document.body.appendChild(m);
  const nativeRemove = m.remove.bind(m);
  m.remove = function(){
    nativeRemove();
    if(prev && prev.focus && document.contains(prev)){ try{ prev.focus(); }catch(e){} }
  };
  m.querySelectorAll("[data-close]").forEach(b=>b.onclick = ()=>m.remove());
  m.querySelector("[data-edit]").onclick = ()=>{ m.remove(); openEditTx(id); };
  m.querySelector("[data-del]").onclick = ()=>{
    m.remove();
    askConfirm("Delete this transaction?", ()=>{
      state.txns = state.txns.filter(x=>x.id !== id);
      save(); toast("Deleted"); renderAll();
    });
  };
  setTimeout(()=>{ const c = m.querySelector("[data-close]"); if(c) c.focus(); }, 50);
}

/* Edit reuses the add sheet; the save path updates the existing record
   instead of creating a new one (and skips the duplicate guard itself). */
function openEditTx(id){
  if(!state) return;
  const t = state.txns.find(x=>x.id === id); if(!t) return;
  openAdd();
  editingTxId = id;
  const title = $("addTitleText"); if(title) title.textContent = "Edit Transaction";
  const saveBtn = $("saveTxBtn"); if(saveBtn) saveBtn.textContent = "Update Transaction";
  setAddType(t.type);
  $("fAmount").value = String(t.amount);
  $("fCategory").value = t.category;
  $("fWallet").value = t.wallet || "Bank";
  $("fNote").value = t.note || "";
  $("fDate").value = t.date || todayKey();
  $("fMood").value = t.mood || "";
  $("fPlanned").value = t.planned === "impulse" ? "impulse" : "planned";
  $("fWorth").value = String(t.worth || 0);
  $("fTags").value = t.tags || "";
  pendingPhoto = cleanPhoto(t.photo);
  $("photoPreview").innerHTML = pendingPhoto
    ? '<img src="' + pendingPhoto + '" style="width:100%;border-radius:12px;margin-top:8px" alt="receipt" />'
    : "";
}

/* ---------- budgets / goals ---------- */
function setBudget(){
  if(!state) return;
  const cat = $("budgetCat").value;
  const amt = parseFloat($("budgetAmt").value);
  if(CATS.indexOf(cat) < 0){ toast("Choose a category"); return; }
  if(!amt || amt <= 0 || amt > 1e9){ toast("Enter a valid limit"); return; }
  state.budgets[cat] = amt; save(); $("budgetAmt").value = "";
  toast("Budget set for " + cat); renderBudgets();
}
function removeBudget(cat){
  if(!state || !state.budgets || !Object.prototype.hasOwnProperty.call(state.budgets, cat)) return;
  askConfirm("Remove the " + cat + " budget? Transactions are not affected.", ()=>{
    delete state.budgets[cat]; save(); toast("Budget removed"); renderBudgets();
  });
}
function addGoal(){
  if(!state) return;
  const name = String($("goalName").value || "").replace(/[\u0000-\u001F\u007F]/g," ").replace(/\s+/g," ").trim().slice(0, 40);
  const rawTarget = parseFloat($("goalTarget").value);
  const rawSaved = parseFloat($("goalSaved").value) || 0;
  if(!name || !rawTarget || rawTarget <= 0 || rawTarget > 1e9){ toast("Name and a valid target are required"); return; }
  const target = Math.min(1e9, rawTarget);
  state.goals.push({ id:uid(), name, target, saved: Math.min(target, Math.max(0, rawSaved)) });
  save();
  $("goalName").value = ""; $("goalTarget").value = ""; $("goalSaved").value = "";
  toast("Goal added"); renderGoals();
}
function contributeGoal(id, amt){
  if(!state) return;
  const g = state.goals.find(x=>x.id === id); if(!g) return;
  const add = Number(amt);
  if(!isFinite(add) || add <= 0) return;
  g.saved = Math.min(g.target, Math.max(0, g.saved + add)); save(); renderGoals();
}
function deleteGoal(id){
  askConfirm("Delete this goal?", ()=>{
    state.goals = state.goals.filter(g=>g.id !== id); save(); renderGoals();
  });
}
function completeChallenge(){
  if(state.challengeDone === todayKey()){ toast("Already completed"); return; }
  state.challengeDone = todayKey(); save(); toast("+25 XP 🎉"); renderHome();
}

/* ---------- filters ---------- */
function wireFilters(){
  $("typeChips").addEventListener("click", e=>{
    const b = e.target.closest(".chip"); if(!b) return;
    filter.type = b.dataset.type || "all"; filter.limit = 100; renderTransactions();
  });
  $("catChips").addEventListener("click", e=>{
    const b = e.target.closest(".chip"); if(!b) return;
    filter.cat = b.dataset.cat || "all"; filter.limit = 100; renderTransactions();
  });
  $("rangeChips").addEventListener("click", e=>{
    const b = e.target.closest(".chip"); if(!b) return;
    filter.month = b.dataset.range || "all"; filter.limit = 100; renderTransactions();
  });
  $("searchInput").addEventListener("input", e=>{
    filter.q = e.target.value; filter.limit = 100; renderTransactions();
  });
}

/* ---------- export ---------- */
function toB64Utf8(str){
  const bytes = new TextEncoder().encode(String(str));
  let bin = "";
  for(let i=0;i<bytes.length;i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function download(filename, content, mime){
  /* Android wrapper: hand the file to the native save dialog (SAF). */
  if(window.FinPilotBridge && typeof window.FinPilotBridge.saveFile === "function"){
    try{
      const ok = window.FinPilotBridge.saveFile(filename, mime, toB64Utf8(content));
      toast(ok ? "Choose where to save the file" : "Could not save the file");
      if(ok) return;
    }catch(e){}
  }
  const blob = new Blob([content], { type:mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}
/* CSV is plain text, so it is opt-in and warned about. Cells that start with
   = + - @ are prefixed to stop spreadsheet formula injection. */
function csvCell(v){
  let s = String(v == null ? "" : v);
  if(/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
function exportCSV(){
  askConfirm("CSV is a plain, unencrypted text file. Anyone with it can read every amount. Use the encrypted backup for real backups. Continue?", ()=>{
    let csv = "Date,Type,Category,Wallet,Note,Mood,Planned,Worth,Tags,Amount\n";
    [...state.txns].sort((a,b)=>a.date.localeCompare(b.date)).forEach(t=>{
      csv += [
        csvCell(t.date), csvCell(t.type), csvCell(t.category), csvCell(t.wallet || "Bank"),
        csvCell(t.note), csvCell(t.mood), csvCell(t.planned), csvCell(t.worth || 0),
        csvCell(t.tags), csvCell(t.amount)
      ].join(",") + "\n";
    });
    download("finpilot-transactions.csv", csv, "text/csv");
    toast("CSV exported");
  });
}

/* ---------- settings ---------- */
function toggleDark(force){
  if(!state) return;
  const dark = typeof force === "boolean" ? force : !state.settings.dark;
  state.settings.dark = dark;
  prefs.dark = dark;
  savePrefs();
  document.body.classList.toggle("dark", dark);
  syncNativeTheme();
  if(typeof syncThemeControls === "function") syncThemeControls();
  $("setDark").checked = dark;
  save(); renderAll();
}
function setAccent(color){
  if(ACCENTS.indexOf(color) < 0) return;
  state.settings.accent = color;
  prefs.accent = color;
  savePrefs(); applyPrefsTheme(); save(); renderMore();
}
function shade(hex, pct){
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + pct, g = ((n >> 8) & 255) + pct, b = (n & 255) + pct;
  r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function setWalletStart(w, val){
  if(WALLETS.indexOf(w) < 0) return;
  state.wallets[w] = Math.max(-1e9, Math.min(1e9, parseFloat(val) || 0));
  save(); renderMore(); renderHome();
}

/* ---------- recurring bills ---------- */
function applyRecurring(){
  if(!state) return;
  const now = new Date();
  const mk = thisMonth();
  const day = now.getDate();
  let changed = false;
  state.recurring.forEach(r=>{
    const key = mk + ":" + r.id;
    if(day >= r.day && !state.applied[key]){
      const exists = state.txns.some(t=>monthKey(t.date) === mk && t.type === r.type &&
        t.category === r.category && Math.abs(t.amount - r.amount) < 0.01);
      if(!exists){
        state.txns.push({
          id: uid(), type: r.type, amount: r.amount, category: r.category,
          wallet: "Bank", note: r.name + " (auto)",
          /* Date it on the bill's scheduled day, not whenever the app opened. */
          date: mk + "-" + String(r.day).padStart(2,"0"),
          mood: "", planned: "planned", worth: 0, tags: "", photo: ""
        });
        changed = true;
      }
      state.applied[key] = true;
    }
  });
  if(changed) save();
}
function addRecurring(){
  if(!state) return;
  const name = String($("recName").value || "").replace(/[\u0000-\u001F\u007F]/g," ").replace(/\s+/g," ").trim().slice(0, 40);
  const amount = parseFloat($("recAmount").value);
  const category = $("recCat").value;
  const type = $("recType").value === "income" ? "income" : "expense";
  const day = Math.round(Number($("recDay").value));
  if(!name){ toast("Give the bill a name"); return; }
  if(!amount || amount <= 0 || amount > 1e9){ toast("Enter a valid amount"); return; }
  if(CATS.indexOf(category) < 0){ toast("Choose a category"); return; }
  if(!isFinite(day) || day < 1 || day > 28){ toast("Choose a day from 1 to 28"); return; }
  state.recurring.push({ id:uid(), name, amount, category, type, day });
  save();
  $("recName").value = ""; $("recAmount").value = "";
  toast("Recurring bill added"); renderRecurring();
  /* If the chosen day has already passed this month, add it now (once). */
  applyRecurring();
}
function deleteRecurring(id){
  if(!state) return;
  const r = state.recurring.find(x=>x.id === id); if(!r) return;
  askConfirm("Delete the recurring bill “" + r.name + "”? Past transactions stay.", ()=>{
    state.recurring = state.recurring.filter(x=>x.id !== id);
    Object.keys(state.applied).forEach(k=>{ if(k.endsWith(":" + id)) delete state.applied[k]; });
    save(); toast("Recurring bill deleted"); renderRecurring(); renderHome();
  });
}
