/* ================= charts ================= */
function primaryRgb(){
  const hex = String((typeof cssVar === "function" ? cssVar("--primary") : "") || "#4f46e5").trim();
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  const n = m ? parseInt(m[1],16) : 0x4f46e5;
  return { r:(n>>16)&255, g:(n>>8)&255, b:n&255 };
}
function rgbaPrimary(a){
  const c = primaryRgb();
  return "rgba(" + c.r + "," + c.g + "," + c.b + "," + a + ")";
}
function setup(canvas){
  /* Cap the backing-store scale: a 3.5x-4x DPR screen otherwise allocates
     huge canvases for charts that are only a few hundred CSS pixels wide. */
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  /* Capture the logical height once: canvas.height is overwritten with h*dpr below,
     so re-reading the height attribute would compound the chart height on every render. */
  if(!canvas.dataset.baseH) canvas.dataset.baseH = String(parseInt(canvas.getAttribute("height"))||150);
  const h = parseInt(canvas.dataset.baseH)||150;
  const w = canvas.clientWidth;
  canvas.width = w*dpr; canvas.height = h*dpr;
  canvas.style.height = h + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr,0,0,dpr,0,0);
  return {ctx,w,h};
}

function drawGauge(score){
  const c = $("gauge"); if(!c || !c.clientWidth) return;
  const {ctx,w,h} = setup(c);
  ctx.clearRect(0,0,w,h);
  const cx = w/2, cy = h-8, R = Math.min(w/2, h)-10;
  ctx.lineWidth = 10; ctx.lineCap = "round";
  ctx.strokeStyle = cssVar("--border");
  ctx.beginPath(); ctx.arc(cx,cy,R,Math.PI,2*Math.PI); ctx.stroke();
  const frac = Math.max(0, Math.min(1, score/100));
  ctx.strokeStyle = score>=70 ? cssVar("--success") : score>=50 ? cssVar("--warn") : cssVar("--danger");
  ctx.beginPath(); ctx.arc(cx,cy,R,Math.PI, Math.PI+Math.PI*frac); ctx.stroke();
  ctx.fillStyle = cssVar("--text"); ctx.font = "800 20px system-ui"; ctx.textAlign="center";
  ctx.fillText(score, cx, cy-8);
}

function drawTrend(){
  const c = $("trendChart"); if(!c || !c.clientWidth) return;
  const {ctx,w,h} = setup(c);
  const days = 30, data = [];
  const now = new Date();
  for(let i=days-1;i>=0;i--){
    const d = new Date(now); d.setDate(now.getDate()-i);
    const key = dateKey(d);
    data.push(state.txns.filter(t=>t.date===key && t.type==="expense").reduce((a,t)=>a+t.amount,0));
  }
  const max = Math.max(...data,1), pad = 10;
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle = cssVar("--border"); ctx.lineWidth = 1;
  for(let i=0;i<=4;i++){ const y = pad + (h-pad*2)*i/4; ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke(); }
  const step = (w-pad*2)/(days-1);
  const pts = data.map((v,i)=>[pad+i*step, h-pad-(v/max)*(h-pad*2)]);
  const grad = ctx.createLinearGradient(0,0,0,h);
  grad.addColorStop(0, rgbaPrimary(.35)); grad.addColorStop(1, rgbaPrimary(0));
  ctx.beginPath(); ctx.moveTo(pts[0][0],h-pad);
  pts.forEach(p=>ctx.lineTo(p[0],p[1]));
  ctx.lineTo(pts[pts.length-1][0],h-pad); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
  ctx.beginPath(); pts.forEach((p,i)=> i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
  ctx.strokeStyle = cssVar("--primary"); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = cssVar("--muted"); ctx.font = "10px system-ui"; ctx.textAlign="left";
  ctx.fillText(fmtShort(max), 4, 12);
}

function drawDonut(){
  const c = $("donutChart"); if(!c || !c.clientWidth) return;
  const {ctx,w,h} = setup(c);
  const cats = spendByCat(thisMonth());
  const entries = Object.entries(cats).sort((a,b)=>b[1]-a[1]);
  const total = entries.reduce((a,[,v])=>a+v,0);
  const cx = w/2, cy = h/2, R = Math.min(w,h)/2 - 14, r = R*0.6;
  ctx.clearRect(0,0,w,h);
  if(!total){ ctx.fillStyle=cssVar("--muted"); ctx.font="13px system-ui"; ctx.textAlign="center"; ctx.fillText("No expenses this month",cx,cy); $("donutLegend").innerHTML=""; return; }
  let start = -Math.PI/2;
  entries.forEach(([cat,val],i)=>{
    const ang = val/total*Math.PI*2;
    ctx.beginPath(); ctx.arc(cx,cy,R,start,start+ang); ctx.arc(cx,cy,r,start+ang,start,true); ctx.closePath();
    ctx.fillStyle = COLORS[i%COLORS.length]; ctx.fill();
    start += ang;
  });
  ctx.fillStyle = cssVar("--text"); ctx.font = "800 15px system-ui"; ctx.textAlign="center";
  ctx.fillText(fmtShort(total), cx, cy+1);
  ctx.fillStyle = cssVar("--muted"); ctx.font = "10px system-ui"; ctx.fillText("this month", cx, cy+15);
  $("donutLegend").innerHTML = entries.map(([cat,val],i)=>
    `<span class="chip" style="border-color:${COLORS[i%COLORS.length]}"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${COLORS[i%COLORS.length]};margin-right:6px"></span>${esc(cat)}</span>`).join("");
}

function drawBars(){
  const c = $("barChart"); if(!c || !c.clientWidth) return;
  const {ctx,w,h} = setup(c);
  const now = new Date(), months = [];
  for(let i=5;i>=0;i--){
    const d = new Date(now.getFullYear(), now.getMonth()-i, 1);
    months.push({key: d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"), label: d.toLocaleString("en",{month:"short"})});
  }
  const data = months.map(m=>{
    const tx = state.txns.filter(t=>monthKey(t.date)===m.key);
    return {label:m.label, inc:sum(tx,"income"), exp:sum(tx,"expense")};
  });
  const max = Math.max(...data.flatMap(d=>[d.inc,d.exp]),1), pad = 26;
  ctx.clearRect(0,0,w,h);
  const groupW = (w-pad*2)/data.length;
  data.forEach((d,i)=>{
    const bw = groupW*0.28, x0 = pad + i*groupW + groupW/2;
    const incH = (d.inc/max)*(h-pad-10), expH = (d.exp/max)*(h-pad-10);
    ctx.fillStyle = cssVar("--success"); ctx.fillRect(x0-bw-2, h-pad-incH, bw, incH);
    ctx.fillStyle = cssVar("--danger"); ctx.fillRect(x0+2, h-pad-expH, bw, expH);
    ctx.fillStyle = cssVar("--muted"); ctx.font="10px system-ui"; ctx.textAlign="center"; ctx.fillText(d.label, x0, h-8);
  });
  ctx.textAlign="left"; ctx.font="10px system-ui";
  ctx.fillStyle=cssVar("--success"); ctx.fillText("Income",4,10);
  ctx.fillStyle=cssVar("--danger"); ctx.fillText("Expense",58,10);
}

function drawWeekday(){
  const c = $("weekdayChart"); if(!c || !c.clientWidth) return;
  const {ctx,w,h} = setup(c);
  const totals = [0,0,0,0,0,0,0], counts = [0,0,0,0,0,0,0];
  state.txns.filter(t=>t.type==="expense").forEach(t=>{
    const d = new Date(t.date); if(isNaN(d)) return;
    totals[d.getDay()] += t.amount; counts[d.getDay()]++;
  });
  const avg = totals.map((v,i)=> counts[i]? v/counts[i] : 0);
  const max = Math.max(...avg,1), pad = 24;
  const labels = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  ctx.clearRect(0,0,w,h);
  const bw = (w-pad*2)/7*0.6;
  avg.forEach((v,i)=>{
    const bh = (v/max)*(h-pad-10);
    const x = pad + i*((w-pad*2)/7) + ((w-pad*2)/7 - bw)/2;
    ctx.fillStyle = i===1||i===5 ? cssVar("--warn") : cssVar("--primary");
    ctx.fillRect(x, h-pad-bh, bw, bh);
    ctx.fillStyle = cssVar("--muted"); ctx.font="9px system-ui"; ctx.textAlign="center";
    ctx.fillText(labels[i], x+bw/2, h-8);
  });
  ctx.fillStyle = cssVar("--muted"); ctx.font="10px system-ui"; ctx.textAlign="left";
  ctx.fillText("Avg spend per day of week", 4, 10);
}

/* ================= insights page ================= */
function renderInsights(){
  renderPersonality();
  renderMood();
  renderImpulse();
  drawWeekday();
  renderMoM();
  renderWeekly();
  renderAnomalies();
  drawDonut();
  drawBars();
  renderCalendar();
  renderForecast();
  renderSmartInsights();
}

function lastNDates(n){
  const out = [];
  const now = new Date();
  for(let i=n-1;i>=0;i--){
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()-i);
    out.push(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"));
  }
  return out;
}

function renderWeekly(){
  const box = $("weeklyBox"); if(!box) return;
  const dates = new Set(lastNDates(7));
  const tx = state.txns.filter(t=>dates.has(t.date));
  if(!tx.length){ box.innerHTML = '<div class="empty">No transactions in the last 7 days.</div>'; return; }
  const inc = sum(tx,"income"), exp = sum(tx,"expense");
  const cats = {};
  tx.filter(t=>t.type==="expense").forEach(t=>{ cats[t.category] = (cats[t.category]||0) + t.amount; });
  const top = Object.entries(cats).sort((a,b)=>b[1]-a[1])[0];
  box.innerHTML =
    '<div class="kpis">' +
      '<div class="kpi good"><div class="v">' + fmtShort(inc) + '</div><div class="l">Income</div></div>' +
      '<div class="kpi bad"><div class="v">' + fmtShort(exp) + '</div><div class="l">Expense</div></div>' +
      '<div class="kpi ' + (inc-exp >= 0 ? 'good' : 'bad') + '"><div class="v">' + fmtShort(Math.abs(inc-exp)) + '</div><div class="l">' + (inc-exp >= 0 ? 'Saved' : 'Overspent') + '</div></div>' +
      '<div class="kpi"><div class="v">' + fmtShort(exp/7) + '</div><div class="l">Avg / day</div></div>' +
    '</div>' +
    '<p class="muted" style="margin-top:8px">Top category: <b>' + (top ? esc(top[0]) + " · " + fmtShort(top[1]) : "—") + '</b> · ' + tx.length + ' transactions</p>';
}

function personalityOf(){
  if(!state.txns.length) return {e:"🌱", n:"Just Getting Started", d:"Add a few transactions to reveal your money personality."};
  const mk = thisMonth();
  const mTx = monthTxns(mk);
  const inc = sum(mTx,"income"), exp = sum(mTx,"expense");
  const rate = inc>0 ? (inc-exp)/inc : 0;
  const expenses = mTx.filter(t=>t.type==="expense");
  const impulse = expenses.filter(t=>t.planned==="impulse").length;
  const impulseRatio = expenses.length ? impulse/expenses.length : 0;
  const spend = spendByCat(mk);
  const cats = Object.keys(state.budgets);
  const under = cats.length ? cats.filter(c=>(spend[c]||0)<=state.budgets[c]).length/cats.length : 0;

  if(rate>=0.3 && impulseRatio<0.3) return {e:"🦸", n:"Super Saver", d:"You save a big chunk of income and rarely spend on impulse. Keep it up!"};
  if(rate>=0.15 && under>=0.7) return {e:"🧭", n:"Balanced Planner", d:"You balance saving and spending well. Small tweaks can push you to the next level."};
  if(impulseRatio>=0.5) return {e:"🎢", n:"Impulse Spender", d:"Most of your purchases are unplanned. Try the 24-hour rule before buying."};
  if(rate<0) return {e:"🎉", n:"YOLO Spender", d:"You're spending more than you earn this month. Time to slow down."};
  if(under>=0.9) return {e:"👑", n:"Budget Boss", d:"You stay within almost every budget. Impressive discipline!"};
  return {e:"🌱", n:"Steady Spender", d:"You're consistent. Build a budget and savings goal to level up."};
}
function renderPersonality(){
  const p = personalityOf();
  $("personality").innerHTML = `
    <div style="font-size:34px">${p.e}</div>
    <div class="persona-big">${p.n}</div>
    <div class="persona-desc">${p.d}</div>`;
}

function renderMood(){
  const mTx = monthTxns(thisMonth()).filter(t=>t.type==="expense");
  if(!mTx.length){ $("moodInsight").innerHTML = '<div class="empty">Add expenses with a mood to see this.</div>'; return; }
  const map = {};
  mTx.forEach(t=>{ const k=t.mood||"neutral"; map[k]=(map[k]||0)+t.amount; });
  const entries = Object.entries(map).sort((a,b)=>b[1]-a[1]);
  const top = entries[0];
  const mood = MOODS.find(m=>m.k===top[0]);
  const total = entries.reduce((a,[,v])=>a+v,0);
  $("moodInsight").innerHTML = `
    <p class="muted" style="margin-bottom:8px">You spend the most when <b>${mood?mood.e+" "+mood.l:top[0]}</b> — ${fmtShort(top[1])} (${Math.round(top[1]/total*100)}%).</p>
    ${entries.map(([k,v])=>{
      const m = MOODS.find(x=>x.k===k);
      return `<div class="mood-row"><span>${m?m.e+" "+m.l:k}</span><b>${fmtShort(v)}</b></div>`;
    }).join("")}`;
}

function renderImpulse(){
  const mTx = monthTxns(thisMonth()).filter(t=>t.type==="expense");
  if(!mTx.length){ $("impulseBox").innerHTML = '<div class="empty">No expenses this month.</div>'; return; }
  const impulse = mTx.filter(t=>t.planned==="impulse");
  const ratio = Math.round(impulse.length/mTx.length*100);
  const rated = mTx.filter(t=>t.worth>0);
  const avgWorth = rated.length ? (rated.reduce((a,t)=>a+t.worth,0)/rated.length) : 0;
  const regrets = rated.filter(t=>t.worth<=2).length;
  const regretRate = rated.length ? Math.round(regrets/rated.length*100) : 0;
  $("impulseBox").innerHTML = `
    <div class="row3">
      <div class="kpi"><div class="v">${ratio}%</div><div class="l">Impulse</div></div>
      <div class="kpi"><div class="v">${avgWorth?avgWorth.toFixed(1):"—"}</div><div class="l">Avg worth</div></div>
      <div class="kpi"><div class="v">${regretRate}%</div><div class="l">Regret rate</div></div>
    </div>
    <p class="muted">${ratio>=50?"⚠️ Over half your purchases are impulse. Try waiting a day.":"✅ Most purchases are planned — great control."}</p>`;
}

function renderMoM(){
  const now = new Date();
  const cur = thisMonth();
  const prev = new Date(now.getFullYear(), now.getMonth()-1, 1);
  const prevKey = prev.getFullYear()+"-"+String(prev.getMonth()+1).padStart(2,"0");
  const curExp = sum(monthTxns(cur),"expense"), prevExp = sum(monthTxns(prevKey),"expense");
  const curInc = sum(monthTxns(cur),"income"), prevInc = sum(monthTxns(prevKey),"income");
  if(!curExp && !prevExp && !curInc && !prevInc){
    $("momBox").innerHTML = '<div class="empty">No income or spending recorded this month or last month yet.</div>';
    return;
  }
  const change = prevExp>0 ? Math.round((curExp-prevExp)/prevExp*100) : 0;
  const cls = change>0 ? "red" : "green";
  $("momBox").innerHTML = `
    <div class="row2">
      <div class="kpi"><div class="v">${fmtShort(curExp)}</div><div class="l">This month spend</div></div>
      <div class="kpi"><div class="v">${fmtShort(prevExp)}</div><div class="l">Last month spend</div></div>
    </div>
    <p class="muted" style="margin-top:8px">Spending is <span class="pill ${cls}">${change>0?"+":""}${change}%</span> vs last month.
    Income: ${fmtShort(curInc)} vs ${fmtShort(prevInc)}.</p>`;
}

function renderAnomalies(){
  const mTx = monthTxns(thisMonth()).filter(t=>t.type==="expense");
  if(mTx.length<4){ $("anomalyBox").innerHTML = '<div class="empty">Add a few more expenses to detect unusual ones.</div>'; return; }
  const amounts = mTx.map(t=>t.amount);
  const mean = amounts.reduce((a,b)=>a+b,0)/amounts.length;
  const sd = Math.sqrt(amounts.reduce((a,b)=>a+(b-mean)*(b-mean),0)/amounts.length);
  const flagged = mTx.filter(t=>t.amount > mean + 2*sd && t.amount > mean*1.8).sort((a,b)=>b.amount-a.amount);
  if(!flagged.length){ $("anomalyBox").innerHTML = '<p class="muted">✅ No unusual expenses this month.</p>'; return; }
  $("anomalyBox").innerHTML = flagged.slice(0,4).map(t=>`
    <div class="insight"><div class="b">🚨</div><div><div class="t">${esc(t.note||t.category)} — ${fmt(t.amount)}</div>
    <div class="s">Unusually large • ${esc(t.date)}</div></div></div>`).join("");
}

function renderCalendar(){
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const first = new Date(y,m,1).getDay();
  const daysInMonth = new Date(y,m+1,0).getDate();
  const spends = {};
  state.txns.filter(t=>t.type==="expense" && monthKey(t.date)===thisMonth())
    .forEach(t=>spends[t.date]=(spends[t.date]||0)+t.amount);
  const max = Math.max(...Object.values(spends),1);
  const pr = primaryRgb();
  const lightAccent = (0.299*pr.r + 0.587*pr.g + 0.114*pr.b) > 165;
  const labels = ["S","M","T","W","T","F","S"];
  let html = labels.map(l=>`<div class="lbl">${l}</div>`).join("");
  for(let i=0;i<first;i++) html += `<div class="d" style="background:transparent"></div>`;
  for(let d=1; d<=daysInMonth; d++){
    const key = `${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    const amt = spends[key]||0;
    const alpha = amt ? 0.15 + (amt/max)*0.85 : 0;
    html += `<div class="d ${key===todayKey()?'today':''}" style="background:${amt?`rgba(${pr.r},${pr.g},${pr.b},${alpha})`:'var(--bg)'};color:${alpha>0.5?(lightAccent?'#1f2937':'#fff'):'var(--muted)'}" title="${key}: ${fmtShort(amt)}">${d}</div>`;
  }
  $("calendar").innerHTML = `<div class="heat">${html}</div>`;
}

function renderForecast(){
  const now = new Date(), day = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate();
  const exp = sum(monthTxns(thisMonth()),"expense");
  if(!exp){
    $("forecast").innerHTML = '<div class="empty">No expenses this month yet. Add a few to see a month-end forecast.</div>';
    return;
  }
  const projected = day>0 ? exp/day*daysInMonth : 0;
  const totalBudget = Object.values(state.budgets).reduce((a,v)=>a+v,0);
  const over = totalBudget>0 && projected>totalBudget;
  $("forecast").innerHTML = `
    <div class="kpi ${over?'bad':'good'}" style="margin-bottom:8px">
      <div class="v">${fmtShort(projected)}</div><div class="l">Projected total spend this month</div>
    </div>
    <p class="muted">At your current pace you'll spend about <b>${fmtShort(projected)}</b> by month-end.
    ${totalBudget?`Your budgets total <b>${fmtShort(totalBudget)}</b>. ${over?'⚠️ You may go over.':'✅ You are on track.'}`:''}</p>`;
}

function renderSmartInsights(){
  if(!state.txns.length){
    $("insights").innerHTML = '<div class="empty">No insights yet. Add transactions to see your spending patterns here.</div>';
    return;
  }
  const mk = thisMonth();
  const mTx = monthTxns(mk);
  const exp = sum(mTx,"expense"), inc = sum(mTx,"income");
  const cats = spendByCat(mk);
  const top = Object.entries(cats).sort((a,b)=>b[1]-a[1])[0];
  const day = new Date().getDate();
  const avg = exp/Math.max(1,day);
  const biggest = [...mTx].filter(t=>t.type==="expense").sort((a,b)=>b.amount-a.amount)[0];
  const rate = inc>0?Math.round((inc-exp)/inc*100):0;
  const items = [];
  if(top) items.push({i:"🏆",t:`Top category: ${esc(top[0])}`,s:`${fmtShort(top[1])} spent (${Math.round(top[1]/exp*100)}% of expenses)`});
  items.push({i:"📅",t:`Average daily spend: ${fmtShort(avg)}`,s:`Based on ${day} day(s) this month`});
  if(biggest) items.push({i:"💥",t:`Biggest expense: ${fmtShort(biggest.amount)}`,s:`${esc(biggest.note||biggest.category)} on ${esc(biggest.date)}`});
  items.push({i: rate>=20?"🎉":"⚠️", t:`Savings rate: ${rate}%`, s: rate>=20?"Great! You are saving well.":"Try to keep at least 20%."});
  const over = Object.entries(state.budgets).filter(([c,l])=>(cats[c]||0)>l).map(([c])=>esc(c));
  if(over.length) items.push({i:"🚨",t:`Over budget: ${over.join(", ")}`,s:"Reduce spending in these categories."});
  const streak = noSpendStreak();
  if(streak>=1) items.push({i:"🔥",t:`No-spend streak: ${streak} day(s)`,s:"Keep it going for bonus XP."});
  $("insights").innerHTML = items.map(x=>`
    <div class="insight"><div class="b">${x.i}</div><div><div class="t">${x.t}</div><div class="s">${x.s}</div></div></div>`).join("");
}

/* ================= share card ================= */
function shareMonthCard(){
  askConfirm("This card shows your real totals and is saved as an unencrypted PNG. Share it only with people you trust. Continue?", ()=>buildMonthCard());
}
function buildMonthCard(){
  const mk = thisMonth();
  const mTx = monthTxns(mk);
  const inc = sum(mTx,"income"), exp = sum(mTx,"expense");
  const rate = inc>0?Math.round((inc-exp)/inc*100):0;
  const cats = spendByCat(mk);
  const top = Object.entries(cats).sort((a,b)=>b[1]-a[1])[0];
  const p = personalityOf();
  const c = document.createElement("canvas"); c.width = 640; c.height = 800;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0,0,640,800);
  g.addColorStop(0,"#4f46e5"); g.addColorStop(1,"#8b5cf6");
  ctx.fillStyle = g; ctx.fillRect(0,0,640,800);
  ctx.fillStyle = "rgba(255,255,255,.12)";
  ctx.beginPath(); ctx.arc(560,90,150,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "800 34px system-ui"; ctx.fillText("FinPilot", 40, 80);
  ctx.font = "500 18px system-ui"; ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.fillText(new Date().toLocaleString("en",{month:"long", year:"numeric"}), 40, 112);
  ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.font = "800 64px system-ui";
  ctx.fillText((exp>=0?"":"")+state.settings.currency+Math.round(exp).toLocaleString("en-IN"), 40, 250);
  ctx.font = "500 20px system-ui"; ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.fillText("total spent this month", 40, 285);
  ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(40, 330, 560, 2);
  const row = (label, val, y) => {
    ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.font = "500 20px system-ui"; ctx.fillText(label, 40, y);
    ctx.fillStyle = "#fff"; ctx.font = "800 26px system-ui"; ctx.textAlign = "right"; ctx.fillText(val, 600, y); ctx.textAlign = "left";
  };
  row("Income", state.settings.currency+Math.round(inc).toLocaleString("en-IN"), 390);
  row("Savings rate", rate+"%", 450);
  row("Top category", top?top[0]:"—", 510);
  row("Personality", p.e+" "+p.n, 570);
  ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.font = "800 22px system-ui";
  ctx.fillText("Track. Save. Grow.", 40, 700);
  ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.font = "500 16px system-ui";
  ctx.fillText("Made with FinPilot", 40, 735);

  const done = (url) => {
    const a = document.createElement("a"); a.href = url; a.download = "finpilot-month.png"; a.click();
    setTimeout(()=>URL.revokeObjectURL(url), 1500);
  };
  if(c.toBlob){
    c.toBlob(blob=>{ const url = URL.createObjectURL(blob); done(url); }, "image/png");
  } else {
    done(c.toDataURL("image/png"));
  }
  state.shared = (state.shared||0)+1; save();
  toast("Month card downloaded 🎁");
  renderBadges();
}
