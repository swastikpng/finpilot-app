/* ================= FinPilot core ================= */
const CATS = ["Food","Transport","Shopping","Bills","Rent","Entertainment","Health","Education","Salary","Other"];
const WALLETS = ["Cash","Bank","UPI","Card"];
const COLORS = ["#4f46e5","#8b5cf6","#ec4899","#f59e0b","#10b981","#3b82f6","#ef4444","#14b8a6","#f97316","#64748b"];
const ACCENTS = ["#4f46e5","#0ea5e9","#10b981","#f59e0b","#ef4444","#ec4899","#8b5cf6","#14b8a6"];
const NEEDS = ["Food","Transport","Bills","Rent","Health","Education"];
const WANTS = ["Shopping","Entertainment","Other"];
const MOODS = [
  {k:"happy",e:"😊",l:"Happy"},
  {k:"neutral",e:"😐",l:"Neutral"},
  {k:"stressed",e:"😰",l:"Stressed"},
  {k:"bored",e:"😴",l:"Bored"},
  {k:"excited",e:"🎉",l:"Excited"}
];
const KEYWORDS = {
  Food:["pizza","burger","coffee","tea","lunch","dinner","restaurant","grocery","groceries","snack","food","cafe","breakfast","biryani","swiggy","zomato"],
  Transport:["fuel","petrol","diesel","uber","ola","bus","train","taxi","auto","metro","parking","cab","rapido"],
  Shopping:["shirt","clothes","shoes","amazon","flipkart","shopping","mall","dress","watch","myntra"],
  Bills:["electricity","water","internet","wifi","phone","recharge","bill","gas","dth","broadband","jio","airtel"],
  Rent:["rent","landlord","maintenance","society"],
  Entertainment:["movie","netflix","spotify","game","concert","party","prime","youtube","hotstar"],
  Health:["medicine","doctor","hospital","pharmacy","gym","health","dental","apollo"],
  Education:["book","course","tuition","school","college","education","exam","udemy"],
  Salary:["salary","income","pay","bonus","refund","cashback","credited"]
};
const TEMPLATES = [
  {l:"☕ Coffee",a:100,c:"Food",n:"Coffee"},
  {l:"⛽ Fuel",a:500,c:"Transport",n:"Fuel"},
  {l:"🛒 Groceries",a:1000,c:"Food",n:"Groceries"},
  {l:"🎬 Movie",a:300,c:"Entertainment",n:"Movie"},
  {l:"💡 Bill",a:1500,c:"Bills",n:"Electricity bill"}
];
const BADGES = [
  {id:"first",e:"🌱",n:"First Step"},
  {id:"tracker",e:"📊",n:"Tracker"},
  {id:"saver",e:"💎",n:"Saver"},
  {id:"boss",e:"👑",n:"Budget Boss"},
  {id:"streak",e:"🔥",n:"Streak 3"},
  {id:"planner",e:"🗓️",n:"Planner"},
  {id:"mood",e:"🧠",n:"Self Aware"},
  {id:"sharer",e:"🎁",n:"Sharer"}
];
const CHALLENGES = [
  "Skip one takeaway meal today and save the money.",
  "Review one subscription and cancel it if unused.",
  "Cook at home for one meal today.",
  "Do a no-spend day — buy only essentials.",
  "Move ₹100 into your savings goal today.",
  "Compare prices before buying anything today.",
  "Clear one small pending bill today.",
  "Log every expense you make today.",
  "Rate the last purchase you made — was it worth it?",
  "Check one budget and try to stay under it today."
];
const QUOTES = [
  "Do not save what is left after spending; spend what is left after saving.",
  "A budget is telling your money where to go instead of wondering where it went.",
  "Small savings grow into big fortunes.",
  "Wealth is not about having a lot of money; it's about having a lot of options.",
  "Pay yourself first — every single month.",
  "Beware of little expenses; a small leak will sink a great ship.",
  "The best time to start saving was yesterday. The next best is today.",
  "Money grows on the tree of patience.",
  "It's not your salary that makes you rich, it's your spending habits.",
  "An investment in knowledge pays the best interest."
];
const TAGS = ["work","family","friends","health","travel","emergency"];

let state = null;
let filter = { type:"all", cat:"all", q:"", month:"all", limit:100 };
let addType = "expense";
let editingTxId = null;
let activeTool = "split";
let pendingPhoto = null;
let lastFocused = null;

/* Local calendar date. Never use toISOString().slice(0,10) for a user's day:
   in India (UTC+5:30) that returns yesterday between 00:00 and 05:30 local. */
function dateKey(d){
  const x = d || new Date();
  return x.getFullYear() + "-" + String(x.getMonth()+1).padStart(2,"0") + "-" + String(x.getDate()).padStart(2,"0");
}
function uid(){
  try{
    const b = crypto.getRandomValues(new Uint8Array(8));
    return Array.from(b, x=>x.toString(16).padStart(2,"0")).join("");
  }catch(e){
    return Math.random().toString(36).slice(2,10) + Date.now().toString(36).slice(-4);
  }
}

/* Escape everything that came from a human or a file before it touches innerHTML.
   This is the single most important defence in a local-first app. */
function esc(v){
  return String(v == null ? "" : v).replace(/[&<>"'`]/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;","`":"&#96;"}[c];
  });
}

function seed(){
  const now = new Date();
  const d = (day, mo=now.getMonth(), yy=now.getFullYear()) => dateKey(new Date(yy, mo, day));
  return {
    txns: [
      {id:uid(), type:"income", amount:35000, category:"Salary", note:"Monthly salary", date:d(1), wallet:"Bank", mood:"happy", planned:"planned", worth:5, tags:"work"},
      {id:uid(), type:"expense", amount:1200, category:"Food", note:"Groceries", date:d(3), wallet:"UPI", mood:"neutral", planned:"planned", worth:4, tags:"family"},
      {id:uid(), type:"expense", amount:450, category:"Transport", note:"Fuel", date:d(4), wallet:"Cash", mood:"neutral", planned:"planned", worth:3, tags:""},
      {id:uid(), type:"expense", amount:2000, category:"Bills", note:"Electricity", date:d(6), wallet:"Bank", mood:"stressed", planned:"planned", worth:2, tags:""},
      {id:uid(), type:"expense", amount:800, category:"Entertainment", note:"Movie night", date:d(8), wallet:"Card", mood:"happy", planned:"impulse", worth:5, tags:"friends"},
      {id:uid(), type:"expense", amount:1500, category:"Shopping", note:"Clothes", date:d(10), wallet:"Card", mood:"excited", planned:"impulse", worth:3, tags:""},
      {id:uid(), type:"expense", amount:300, category:"Food", note:"Snacks", date:d(11), wallet:"Cash", mood:"bored", planned:"impulse", worth:2, tags:""},
      {id:uid(), type:"income", amount:35000, category:"Salary", note:"Monthly salary", date:d(1, now.getMonth()-1), wallet:"Bank", mood:"happy", planned:"planned", worth:5, tags:"work"},
      {id:uid(), type:"expense", amount:12000, category:"Rent", note:"Rent", date:d(2, now.getMonth()-1), wallet:"Bank", mood:"neutral", planned:"planned", worth:4, tags:""},
      {id:uid(), type:"expense", amount:3200, category:"Food", note:"Groceries", date:d(5, now.getMonth()-1), wallet:"UPI", mood:"neutral", planned:"planned", worth:4, tags:"family"},
      {id:uid(), type:"expense", amount:1800, category:"Bills", note:"Internet", date:d(7, now.getMonth()-1), wallet:"Bank", mood:"stressed", planned:"planned", worth:2, tags:""},
      {id:uid(), type:"expense", amount:2400, category:"Shopping", note:"Shoes", date:d(9, now.getMonth()-1), wallet:"Card", mood:"excited", planned:"impulse", worth:3, tags:""}
    ],
    budgets: {Food:4000, Transport:1500, Bills:3000, Entertainment:2000, Shopping:3000, Rent:12000},
    goals: [
      {id:uid(), name:"Emergency Fund", target:100000, saved:35000},
      {id:uid(), name:"New Phone", target:30000, saved:12000}
    ],
    recurring: [
      {id:uid(), name:"Rent", amount:12000, category:"Rent", type:"expense", day:2},
      {id:uid(), name:"Internet", amount:1800, category:"Bills", type:"expense", day:7},
      {id:uid(), name:"Salary", amount:35000, category:"Salary", type:"income", day:1}
    ],
    subscriptions: [
      {id:uid(), name:"Netflix", amount:649, cycle:"monthly"},
      {id:uid(), name:"Spotify", amount:119, cycle:"monthly"},
      {id:uid(), name:"Cloud Storage", amount:1300, cycle:"yearly"}
    ],
    wallets: {Cash:2000, Bank:50000, UPI:5000, Card:0},
    settings: {currency:"₹", dark:false, accent:"#4f46e5"},
    applied: {},
    challengeDone: "",
    roundup: {enabled:false, saved:0, base:0},
    shared: 0
  };
}

/* No plaintext is ever read from localStorage here any more: the only way a
   state object appears is after the vault is decrypted with the user's PIN. */
function load(){ if(!state) state = seed(); normalizeState(); }

function normalizeState(){
  if(!state || typeof state !== "object") state = seed();
  if(!Array.isArray(state.txns)) state.txns = [];
  if(!Array.isArray(state.goals)) state.goals = [];
  if(!Array.isArray(state.recurring)) state.recurring = [];
  if(!Array.isArray(state.subscriptions)) state.subscriptions = [];
  if(!state.wallets || typeof state.wallets !== "object") state.wallets = {Cash:0,Bank:0,UPI:0,Card:0};
  if(!state.budgets || typeof state.budgets !== "object") state.budgets = {};
  if(!state.applied || typeof state.applied !== "object") state.applied = {};
  if(typeof state.challengeDone !== "string") state.challengeDone = "";
  if(!state.settings || typeof state.settings !== "object") state.settings = {currency:"₹",dark:false,accent:"#4f46e5"};
  if(!state.settings.accent) state.settings.accent = "#4f46e5";
  if(!state.roundup || typeof state.roundup !== "object") state.roundup = {enabled:false, saved:0, base:0};
  if(typeof state.shared !== "number") state.shared = 0;
  if(!state.account || typeof state.account.refreshToken !== "string" || !state.account.refreshToken) state.account = null;
  delete state.settings.pin; /* legacy field: a PIN must never live in the data blob */
}

/* save() is intentionally fire-and-forget: it encrypts on a promise chain so
   every existing call site keeps working, and locking awaits the chain. */
function save(){
  if(!state) return;
  normalizeState();
  mirrorPrefs();
  queueVaultWrite(JSON.stringify(state));
}

/* ---------- helpers ---------- */
function $(id){ return document.getElementById(id); }
function currentCurrency(){ return (state && state.settings && state.settings.currency) || prefs.currency || "₹"; }
function fmt(n){
  return currentCurrency() + Math.abs(n).toLocaleString("en-IN",{minimumFractionDigits:2, maximumFractionDigits:2});
}
function fmtShort(n){ return currentCurrency() + Math.abs(Math.round(n)).toLocaleString("en-IN"); }
function toast(msg){
  const t = $("toast"); if(!t) return;
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._t); t._t = setTimeout(()=>t.classList.remove("show"),1800);
}
function monthKey(d){ return String(d||"").slice(0,7); }
function thisMonth(){ const n=new Date(); return n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0"); }
function lastMonthKey(){ const n=new Date(); const m=new Date(n.getFullYear(), n.getMonth()-1, 1); return m.getFullYear()+"-"+String(m.getMonth()+1).padStart(2,"0"); }
function todayKey(){ return dateKey(new Date()); }
function catIcon(c){
  const m = {Food:"🍔",Transport:"🚗",Shopping:"🛍️",Bills:"💡",Rent:"🏠",Entertainment:"🎬",Health:"💊",Education:"📚",Salary:"💰",Other:"📦"};
  return m[c] || "📦";
}
function monthTxns(mk){ return state.txns.filter(t=>monthKey(t.date)===mk); }
function sum(arr, type){ return arr.filter(t=>t.type===type).reduce((s,t)=>s+t.amount,0); }
function spendByCat(mk){
  const out = {};
  monthTxns(mk).filter(t=>t.type==="expense").forEach(t=>out[t.category]=(out[t.category]||0)+t.amount);
  return out;
}
function walletBalance(w){
  let bal = state.wallets[w]||0;
  state.txns.forEach(t=>{
    if((t.wallet||"Bank")!==w) return;
    bal += t.type==="income" ? t.amount : -t.amount;
  });
  return bal;
}
function guessCategory(note){
  const n = (note||"").toLowerCase();
  for(const [cat, words] of Object.entries(KEYWORDS)){
    if(words.some(w=>n.includes(w))) return cat;
  }
  return null;
}
function cssVar(name){ return getComputedStyle(document.body).getPropertyValue(name).trim(); }

/* ---------- nav ---------- */
function go(page){
  document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
  const el = $("page-"+page); if(el) el.classList.add("active");
  /* Secondary sections live in the slide-out menu / More page; keep "More" lit in the bottom bar. */
  const parentMap = { budgets:"more", goals:"more", tools:"more", privacy:"more" };
  const parent = parentMap[page] || page;
  document.querySelectorAll(".tab").forEach(t=>{
    const inDrawer = !!(t.closest && t.closest(".drawer"));
    const on = t.dataset.page === page || (!inDrawer && t.dataset.page === parent);
    t.classList.toggle("active", on);
    if(on && t.dataset.page === page) t.setAttribute("aria-current","page"); else t.removeAttribute("aria-current");
  });
  const m = document.querySelector("main"); if(m) m.scrollTop = 0;
  /* The document itself scrolls (main grows with its content), so reset the page scroll too. */
  if(typeof window !== "undefined" && typeof window.scrollTo === "function"){ try{ window.scrollTo(0, 0); }catch(e){} }
  renderPage(page);
  moveNavInd();
}
/* Slide the active pill in the bottom navigation bar under the selected tab. */
function moveNavInd(){
  const nav = $("nav"), ind = $("navInd");
  if(!nav || !ind) return;
  const act = nav.querySelector ? nav.querySelector(".tab.active") : null;
  if(!act || typeof nav.getBoundingClientRect !== "function"){ ind.style.opacity = "0"; return; }
  const nr = nav.getBoundingClientRect(), ar = act.getBoundingClientRect();
  if(!ar.width){ ind.style.opacity = "0"; return; }
  ind.style.opacity = "1";
  ind.style.width = ar.width + "px";
  ind.style.transform = "translateX(" + (ar.left - nr.left - (nav.clientLeft || 0)) + "px)";
}
/* Keep the header theme button and the drawer Light/Dark switch in sync. */
function syncThemeControls(){
  const dark = document.body.classList.contains("dark");
  const opts = document.querySelectorAll("[data-theme-set]");
  if(opts && opts.forEach) opts.forEach(b=>{
    const on = (b.dataset.themeSet === "dark") === dark;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  const btn = $("darkBtn");
  if(btn){
    const label = dark ? "Switch to light theme" : "Switch to dark theme";
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
  }
}
function renderAll(){
  if(!state) return;
  const active = document.querySelector(".page.active");
  if(active) renderPage(active.id.replace("page-",""));
}
function renderPage(page){
  if(!state) return;
  if(page==="home") renderHome();
  else if(page==="transactions") renderTransactions();
  else if(page==="budgets") renderBudgets();
  else if(page==="goals") renderGoals();
  else if(page==="tools") renderTools();
  else if(page==="insights") renderInsights();
  else if(page==="privacy") renderPrivacyPage();
  else if(page==="more") renderMore();
}

/* Mirror the in-app theme to the Android system bars (no-op on web). */
function syncNativeTheme(){
  try{
    const b = window.FinPilotBridge;
    if(b && typeof b.setDarkMode === "function"){
      b.setDarkMode(document.body.classList.contains("dark"));
    }
  }catch(e){}
}
