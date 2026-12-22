/* ================= render: home ================= */
function renderHome(){
  const mk = thisMonth();
  const mTx = monthTxns(mk);
  const inc = sum(mTx,"income"), exp = sum(mTx,"expense");
  const allInc = sum(state.txns,"income"), allExp = sum(state.txns,"expense");
  $("balanceAmt").textContent = fmt(allInc-allExp);
  $("incomeMonth").textContent = fmtShort(inc);
  $("expenseMonth").textContent = fmtShort(exp);
  const rate = inc>0 ? Math.round((inc-exp)/inc*100) : 0;
  $("savingsRate").textContent = rate+"%";

  const s = safeToSpend();
  $("safeToSpend").textContent = fmtShort(Math.max(0, s.perDay));
  const hasPlan = s.totalBudget > 0 || sum(mTx,"income") > 0;
  $("safeSub").textContent = s.pool < 0
    ? `Over budget by ${fmtShort(-s.pool)}`
    : hasPlan
      ? `${fmtShort(s.pool)} left • ${s.daysLeft} day(s)`
      : "Add income or a budget to start planning";

  const today = todayKey();
  const todayExp = state.txns.filter(t=>t.date===today && t.type==="expense").reduce((a,t)=>a+t.amount,0);
  $("kpiToday").textContent = fmtShort(todayExp);
  const dayOfMonth = new Date().getDate();
  $("kpiAvg").textContent = fmtShort(exp/Math.max(1,dayOfMonth));
  const cats = spendByCat(mk);
  const top = Object.entries(cats).sort((a,b)=>b[1]-a[1])[0];
  $("kpiTop").textContent = top ? top[0] : "—";
  $("kpiCount").textContent = mTx.length;

  const score = healthScore();
  $("gradeText").textContent = gradeOf(score);
  $("scoreText").textContent = score+"/100";
  $("gradeMsg").textContent = gradeMsg(score);
  drawGauge(score);
  renderBreakdown();

  $("walletRow").innerHTML = WALLETS.map(w=>`
    <div class="wallet"><div class="n">${w}</div><div class="v ${walletBalance(w)<0?'neg':''}">${fmtShort(walletBalance(w))}</div></div>`).join("");

  const xp = computeXP();
  $("levelText").textContent = "Level "+(Math.floor(xp/100)+1);
  $("xpText").textContent = xp+" XP";
  $("xpFill").style.width = (xp%100)+"%";
  const streak = noSpendStreak();
  $("streakPill").textContent = "🔥 "+streak+" day"+(streak===1?"":"s");
  renderBadges();
  renderChallenge();

  const bills = upcomingBills();
  $("upcomingList").innerHTML = bills.length ? bills.map(b=>`
    <div class="tx">
      <div class="l"><div class="ico">${catIcon(b.category)}</div>
        <div class="info"><div class="name">${esc(b.name)}</div><div class="sub">${b.days===0?"Due today":b.days===1?"Due tomorrow":"In "+b.days+" days"} • ${esc(b.next)}</div></div>
      </div>
      <div class="amt ${b.type==='income'?'pos':'neg'}">${b.type==='income'?'+':'−'}${fmt(b.amount)}</div>
    </div>`).join("") : '<div class="empty">No upcoming bills. Add recurring bills from More.</div>';

  const recent = [...state.txns].sort((a,b)=> new Date(b.date)-new Date(a.date)).slice(0,5);
  $("recentList").innerHTML = recent.length ? recent.map(txHTML).join("") : '<div class="empty">No transactions yet. Tap + to add your first.</div>';

  $("dailyQuote").textContent = QUOTES[Math.floor(Date.now()/86400000)%QUOTES.length];

  drawTrend();
}

function txHTML(t){
  const sign = t.type==="income" ? "+" : "−";
  const cls = t.type==="income" ? "pos" : "neg";
  const mood = MOODS.find(m=>m.k===t.mood);
  const photo = cleanPhoto(t.photo);
  const ico = photo ? `<img src="${photo}" alt="">` : catIcon(t.category);
  const tags = String(t.tags||"").split(",").filter(Boolean).slice(0,4)
    .map(x=>`<span class="tag">${esc(x.trim())}</span>`).join("");
  return `<div class="tx" data-txid="${esc(t.id)}" role="button" tabindex="0">
    <div class="l"><div class="ico">${ico}</div>
      <div class="info">
        <div class="name">${esc(t.note||t.category)}</div>
        <div class="sub">${esc(t.category)} • ${esc(t.wallet||"Bank")} • ${esc(t.date)} ${mood?mood.e:""}</div>
        ${tags?`<div style="margin-top:3px">${tags}</div>`:""}
      </div>
    </div>
    <div style="text-align:right">
      <div class="amt ${cls}">${sign}${fmt(t.amount)}</div>
      ${t.planned==="impulse"?'<span class="tag" style="color:var(--warn)">impulse</span>':''}
    </div>
  </div>`;
}

/* ================= render: transactions ================= */
function renderTransactions(){
  const catChips = $("catChips");
  if(!catChips.dataset.built){
    catChips.innerHTML = `<button class="chip on" data-cat="all">All categories</button>` +
      CATS.map(c=>`<button class="chip" data-cat="${c}">${catIcon(c)} ${c}</button>`).join("");
    catChips.dataset.built = "1";
  }
  /* One place keeps the visual state and ARIA state of every filter chip. */
  const sync = (sel, key, value) => document.querySelectorAll(sel + " .chip").forEach(c=>{
    const on = c.dataset[key] === value;
    c.classList.toggle("on", on);
    c.setAttribute("aria-pressed", on ? "true" : "false");
  });
  sync("#typeChips", "type", filter.type);
  sync("#catChips", "cat", filter.cat);
  sync("#rangeChips", "range", filter.month);

  let rows = [...state.txns].sort((a,b)=>String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
  if(filter.type!=="all") rows = rows.filter(t=>t.type===filter.type);
  if(filter.cat!=="all") rows = rows.filter(t=>t.category===filter.cat);
  if(filter.month==="this") rows = rows.filter(t=>monthKey(t.date)===thisMonth());
  else if(filter.month==="last") rows = rows.filter(t=>monthKey(t.date)===lastMonthKey());
  if(filter.q){
    const q=filter.q.toLowerCase();
    rows = rows.filter(t=>(t.note||"").toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || (t.tags||"").toLowerCase().includes(q));
  }

  const total = rows.length;
  const limit = Math.max(50, Number(filter.limit) || 100);
  const shown = rows.slice(0, limit);
  const inc = sum(rows,"income"), exp = sum(rows,"expense");
  $("txCount").textContent = `(${total})`;
  const summary = $("txSummary");
  if(summary){
    if(total){
      summary.innerHTML = `<b>${total}</b> transaction${total===1?"":"s"} · <span class="neg">−${fmtShort(exp)}</span> spent · <span class="pos">+${fmtShort(inc)}</span> received` +
        (total > shown.length ? ` · showing first ${shown.length}` : "");
    } else {
      summary.textContent = state.txns.length ? "No transactions match these filters." : "Your transactions will appear here.";
    }
  }
  $("txList").innerHTML = shown.length ? shown.map(txHTML).join("") :
    (state.txns.length
      ? `<div class="empty">No matching transactions.<br><button class="btn ghost sm" style="max-width:220px;margin:12px auto 0" onclick="clearTxFilters()">Clear filters</button></div>`
      : '<div class="empty">No transactions yet.<br><button class="btn sm" style="max-width:220px;margin:12px auto 0" onclick="openAdd()">Add transaction</button></div>');
  const more = $("txMore");
  if(more){
    more.style.display = total > shown.length ? "" : "none";
    more.textContent = `Show more (${total - shown.length} left)`;
  }
}
function showMoreTx(){ filter.limit = (Number(filter.limit) || 100) + 100; renderTransactions(); }
function clearTxFilters(){
  filter = { type:"all", cat:"all", q:"", month:"all", limit:100 };
  const s = $("searchInput"); if(s) s.value = "";
  renderTransactions();
}

/* ================= render: budgets ================= */
function renderBudgets(){
  const mk = thisMonth();
  const spend = spendByCat(mk);
  const entries = Object.entries(state.budgets);
  $("budgetList").innerHTML = entries.length ? entries.map(([cat,limit])=>{
    const used = spend[cat]||0;
    const pct = Math.min(100, Math.round(used/limit*100));
    const over = used>limit;
    return `<div class="goal-row">
      <div class="goal-top"><span>${catIcon(cat)} ${esc(cat)} ${over?'<span class="badge over">OVER</span>':''}</span>
      <span class="muted">${fmtShort(used)} / ${fmtShort(limit)}
        <button class="mini-x" data-budget="${esc(cat)}" aria-label="Remove ${esc(cat)} budget" title="Remove budget">✕</button>
      </span></div>
      <div class="progress"><i class="${over?'over':(pct<80?'':'ok')}" style="width:${pct}%"></i></div>
    </div>`;
  }).join("") : '<div class="empty">No budgets set yet. Add one below.</div>';

  const totalBudget = entries.reduce((a,[,v])=>a+v,0);
  const totalSpent = Object.entries(spend).filter(([c])=>state.budgets[c]).reduce((a,[,v])=>a+v,0);
  const left = totalBudget - totalSpent;
  $("budgetHealth").innerHTML = totalBudget ? `
    <div class="kpi ${left<0?'bad':'good'}" style="margin-bottom:8px">
      <div class="v">${fmtShort(Math.abs(left))}</div>
      <div class="l">${left<0?'Over budget':'Left this month'}</div>
    </div>
    <p class="muted">${Math.round(totalSpent/totalBudget*100)}% of your monthly budget used.</p>` :
    '<p class="muted">No budgets set yet. Add a monthly limit to see how your spending tracks.</p>';

  const sel = $("budgetCat");
  if(!sel.dataset.built){ sel.innerHTML = CATS.map(c=>`<option>${c}</option>`).join(""); sel.dataset.built="1"; }

  renderRule503020();
}

function renderRule503020(){
  const mk = thisMonth();
  const inc = sum(monthTxns(mk),"income");
  const spend = spendByCat(mk);
  if(inc <= 0){
    $("rule503020").innerHTML = '<p class="muted">Add income this month to compare needs, wants and savings against the 50 / 30 / 20 rule.</p>';
    return;
  }
  let needs=0, wants=0;
  Object.entries(spend).forEach(([c,v])=>{ if(NEEDS.includes(c)) needs+=v; else if(WANTS.includes(c)) wants+=v; });
  const savings = Math.max(0, inc-needs-wants);
  const pct = x => inc>0 ? Math.round(x/inc*100) : 0;
  const row = (label, val, target, cls) => {
    const p = pct(val);
    return `<div class="goal-row">
      <div class="goal-top"><span>${label}</span><span class="muted">${p}% / ${target}%</span></div>
      <div class="progress"><i class="${p>target+5?'over':'ok'}" style="width:${Math.min(100,p)}%"></i></div>
    </div>`;
  };
  $("rule503020").innerHTML = row("Needs", needs, 50) + row("Wants", wants, 30) + row("Savings", savings, 20)
    + `<p class="muted" style="margin-top:6px">Income this month: <b>${fmtShort(inc)}</b></p>`;
}

/* ================= render: goals ================= */
function renderGoals(){
  const monthlySave = estimateMonthlySavings();
  $("goalList").innerHTML = state.goals.length ? state.goals.map(g=>{
    const pct = Math.min(100, Math.round(g.saved/g.target*100));
    const remaining = Math.max(0, g.target-g.saved);
    const months = monthlySave>0 ? Math.ceil(remaining/monthlySave) : 0;
    const eta = pct>=100 ? "Completed 🎉" : (monthlySave>0 ? `~${months} month(s) to go` : "Add income to see ETA");
    return `<div class="goal-row">
      <div class="goal-top"><span>${esc(g.name)} ${pct>=100?'<span class="badge good">DONE</span>':''}</span><span class="muted">${fmtShort(g.saved)} / ${fmtShort(g.target)}</span></div>
      <div class="progress"><i class="${pct>=100?'ok':''}" style="width:${pct}%"></i></div>
      <div class="muted" style="margin-top:4px">${eta}</div>
      <div class="goal-actions">
        <button class="btn sm ghost" style="margin:0" data-goal-action="add" data-goal-id="${esc(g.id)}" data-amt="500">+₹500</button>
        <button class="btn sm ghost" style="margin:0" data-goal-action="add" data-goal-id="${esc(g.id)}" data-amt="1000">+₹1,000</button>
        <button class="btn sm danger" style="margin:0" data-goal-action="delete" data-goal-id="${esc(g.id)}">Delete</button>
      </div>
    </div>`;
  }).join("") : '<div class="empty">No goals yet. Add your first savings goal below.</div>';
  renderRoundup();
}

function estimateMonthlySavings(){
  const mk = thisMonth();
  const inc = sum(monthTxns(mk),"income");
  const exp = sum(monthTxns(mk),"expense");
  return Math.max(0, inc-exp);
}

function roundupTotal(){
  return state.txns.filter(t=>t.type==="expense").reduce((a,t)=>{
    return a + (Math.ceil(t.amount/10)*10 - t.amount);
  },0);
}
function roundupJar(){
  const base = state.roundup.base || 0;
  return Math.max(0, roundupTotal() - base);
}
function renderRoundup(){
  const on = !!state.roundup.enabled;
  $("roundupToggle").checked = on;
  $("roundupState").textContent = on ? "On — spare change tracked" : "Off";
  $("roundupJar").innerHTML = `<div class="big">${fmt(roundupJar())}</div><div class="sub">spare change in your jar</div>`;
}
function saveRoundup(){
  const jar = roundupJar();
  if(jar<=0){ toast("Jar is empty"); return; }
  if(!state.goals.length){ toast("Add a goal first"); return; }
  state.goals[0].saved = Math.min(state.goals[0].target, state.goals[0].saved + jar);
  state.roundup.base = roundupTotal();
  state.roundup.saved = (state.roundup.saved||0) + jar;
  save(); toast("Moved to "+state.goals[0].name); renderGoals();
}

/* ================= render: more ================= */
function renderMore(){
  $("setDark").checked = state.settings.dark;
  $("setCurrency").value = state.settings.currency;
  $("walletEdit").innerHTML = WALLETS.map(w=>`
    <div class="setting-row">
      <div><div class="t">${w}</div><div class="s">Current: ${fmtShort(walletBalance(w))}</div></div>
      <input type="number" style="width:110px" value="${state.wallets[w]||0}" onchange="setWalletStart('${w}', this.value)" />
    </div>`).join("");
  $("swatches").innerHTML = ACCENTS.map(a=>`<div class="sw ${a===state.settings.accent?'on':''}" style="background:${a}" onclick="setAccent('${a}')"></div>`).join("");
  renderRecurring();
  renderAccountCard();
}

/* Recurring bills are stored in the vault and materialised once per month.
   The list is fully editable: add or remove a bill at any time. */
function renderRecurring(){
  const list = $("recurringList"); if(!list) return;
  list.innerHTML = state.recurring.length ? state.recurring.map(r=>`
    <div class="setting-row">
      <div><div class="t">${catIcon(r.category)} ${esc(r.name)}</div>
        <div class="s">${esc(r.category)} · day ${r.day} · ${r.type==="income"?"income":"expense"}</div></div>
      <div style="display:flex;align-items:center;gap:8px">
        <b class="${r.type==="income"?"pos":"neg"}" style="font-size:13px">${r.type==="income"?"+":"−"}${fmtShort(r.amount)}</b>
        <button class="mini-x" data-rec-id="${esc(r.id)}" aria-label="Delete recurring ${esc(r.name)}" title="Delete">✕</button>
      </div>
    </div>`).join("") : '<div class="empty">No recurring bills.</div>';
  const cat = $("recCat");
  if(cat && !cat.dataset.built){ cat.innerHTML = CATS.map(c=>`<option>${c}</option>`).join(""); cat.dataset.built = "1"; }
  const day = $("recDay");
  if(day && !day.dataset.built){ day.innerHTML = Array.from({length:28},(_,i)=>`<option value="${i+1}">Day ${i+1}</option>`).join(""); day.dataset.built = "1"; }
}

/* ================= health ================= */
function healthScore(){
  const mk = thisMonth();
  const mTx = monthTxns(mk);
  const inc = sum(mTx,"income"), exp = sum(mTx,"expense");
  if(!state.txns.length && !Object.keys(state.budgets).length && !state.goals.length) return 0;
  const rate = inc>0 ? Math.max(0, Math.min(1,(inc-exp)/inc)) : 0;
  const savingsPart = Math.min(40, rate/0.3*40);
  const budgetCats = Object.keys(state.budgets);
  let budgetPart = 30;
  if(budgetCats.length){
    const spend = spendByCat(mk);
    const under = budgetCats.filter(c=>(spend[c]||0) <= state.budgets[c]).length;
    budgetPart = under/budgetCats.length*30;
  }
  let goalsPart = 10;
  if(state.goals.length){
    const avg = state.goals.reduce((a,g)=>a+Math.min(1,g.saved/g.target),0)/state.goals.length;
    goalsPart = avg*20;
  }
  const streakPart = Math.min(10, noSpendStreak()*2);
  return Math.round(Math.min(100, Math.max(0, savingsPart+budgetPart+goalsPart+streakPart)));
}
function gradeOf(s){
  if(!s) return "—";
  if(s>=90) return "A+"; if(s>=80) return "A"; if(s>=70) return "B";
  if(s>=60) return "C"; if(s>=50) return "D"; return "E";
}
function gradeMsg(s){
  if(!s) return "Add transactions, a budget or a goal to see your score.";
  if(s>=85) return "Excellent! You're a money pro. 🎉";
  if(s>=70) return "Good job — keep building the habit.";
  if(s>=55) return "Decent. Cut one big expense to improve.";
  if(s>=40) return "Needs work. Set budgets and save more.";
  return "Let's start small — track every expense.";
}
function renderBreakdown(){
  const mk = thisMonth();
  const mTx = monthTxns(mk);
  const inc = sum(mTx,"income"), exp = sum(mTx,"expense");
  const rate = inc>0 ? Math.round((inc-exp)/inc*100) : 0;
  const spend = spendByCat(mk);
  const cats = Object.keys(state.budgets);
  const under = cats.filter(c=>(spend[c]||0)<=state.budgets[c]).length;
  const goalAvg = state.goals.length ? Math.round(state.goals.reduce((a,g)=>a+Math.min(1,g.saved/g.target),0)/state.goals.length*100) : 0;
  $("breakdown").innerHTML = `
    <div class="bd">Savings rate<b>${rate}%</b></div>
    <div class="bd">Budgets on track<b>${under}/${cats.length||0}</b></div>
    <div class="bd">Goals progress<b>${goalAvg}%</b></div>
    <div class="bd">No-spend streak<b>${noSpendStreak()} d</b></div>`;
}

/* ================= safe to spend ================= */
function safeToSpend(){
  const now = new Date();
  const mk = thisMonth();
  const day = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth-day+1);
  const totalBudget = Object.values(state.budgets).reduce((a,v)=>a+v,0);
  const spent = sum(monthTxns(mk),"expense");
  let pool;
  if(totalBudget>0) pool = totalBudget - spent;
  else pool = sum(monthTxns(mk),"income") - spent;
  return { perDay: pool/daysLeft, pool, daysLeft, spent, totalBudget };
}

/* ================= gamification ================= */
function noSpendStreak(){
  const expenses = state.txns.filter(t=>t.type==="expense");
  if(!expenses.length) return 0;
  const days = new Set(expenses.map(t=>t.date));
  let streak = 0;
  const d = new Date();
  for(let i=0;i<400;i++){
    const key = dateKey(d);
    if(days.has(key)) break;
    streak++;
    d.setDate(d.getDate()-1);
  }
  return streak;
}
function computeXP(){
  let xp = state.txns.length*5;
  xp += state.goals.reduce((a,g)=>a+Math.min(1,g.saved/g.target)*50, 0);
  xp += noSpendStreak()*10;
  if(state.subscriptions.length) xp += 10;
  if(state.challengeDone===todayKey()) xp += 25;
  if(state.shared>0) xp += 15;
  return Math.round(xp);
}
function earnedBadges(){
  const set = new Set();
  if(state.txns.length>=1) set.add("first");
  if(state.txns.length>=10) set.add("tracker");
  if(state.goals.some(g=>g.saved/g.target>=0.5)) set.add("saver");
  const spend = spendByCat(thisMonth());
  const cats = Object.keys(state.budgets);
  if(cats.length && cats.every(c=>(spend[c]||0)<=state.budgets[c])) set.add("boss");
  if(noSpendStreak()>=3) set.add("streak");
  if(state.recurring.length>=1) set.add("planner");
  if(state.txns.some(t=>t.mood)) set.add("mood");
  if(state.shared>0) set.add("sharer");
  return set;
}
function renderBadges(){
  const earned = earnedBadges();
  $("badgeRow").innerHTML = BADGES.map(b=>`
    <div class="bdg ${earned.has(b.id)?'on':''}"><div class="e">${b.e}</div><div class="n">${b.n}</div></div>`).join("");
}
function challengeOfDay(){
  const day = Math.floor(Date.now()/86400000);
  return CHALLENGES[day % CHALLENGES.length];
}
function renderChallenge(){
  const done = state.challengeDone===todayKey();
  $("challengeBox").innerHTML = `
    <div><div class="t">${challengeOfDay()}</div><div class="s">${done?"Completed today 🎉":"Complete it to earn +25 XP"}</div></div>
    <button class="btn sm ${done?'ghost':''}" style="width:auto;margin:0;padding:8px 14px" onclick="completeChallenge()">${done?"Done ✓":"Done"}</button>`;
}

/* ================= upcoming ================= */
function upcomingBills(){
  const today = new Date();
  const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return state.recurring.map(r=>{
    let d = new Date(today.getFullYear(), today.getMonth(), r.day);
    if(d < t0) d = new Date(today.getFullYear(), today.getMonth()+1, r.day);
    const days = Math.round((d - t0)/86400000);
    return {...r, next: dateKey(d), days};
  }).sort((a,b)=>a.days-b.days);
}
