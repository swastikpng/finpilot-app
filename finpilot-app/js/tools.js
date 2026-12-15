/* ================= tools ================= */
const TOOLS = [
  {id:"split", label:"Split Bill"},
  {id:"emi", label:"EMI"},
  {id:"sip", label:"SIP"},
  {id:"lumpsum", label:"Lumpsum"},
  {id:"fd", label:"FD"},
  {id:"currency", label:"Currency"},
  {id:"salary", label:"Salary In-Hand"},
  {id:"tax", label:"80C Tax"},
  {id:"fuel", label:"Fuel Cost"},
  {id:"discount", label:"Discount"},
  {id:"unit", label:"Unit Price"},
  {id:"emergency", label:"Emergency Fund"},
  {id:"networth", label:"Net Worth"},
  {id:"upi", label:"UPI Link"},
  {id:"subs", label:"Subscriptions"}
];

function renderTools(){
  if(!$("toolTabs").dataset.built){
    $("toolTabs").innerHTML = TOOLS.map(t=>`<button class="tt" data-tool="${t.id}">${t.label}</button>`).join("");
    $("toolTabs").dataset.built = "1";
    $("toolContainer").innerHTML = TOOLS.map(t=>`<div class="tool" id="tool-${t.id}">${toolHTML(t.id)}</div>`).join("");
    $("toolTabs").addEventListener("click", e=>{
      const b = e.target.closest(".tt"); if(!b) return;
      setTool(b.dataset.tool);
    });
  }
  setTool(activeTool);
}
function setTool(id){
  activeTool = id;
  document.querySelectorAll(".tt").forEach(b=>b.classList.toggle("on", b.dataset.tool===id));
  document.querySelectorAll(".tool").forEach(d=>d.classList.toggle("on", d.id==="tool-"+id));
  if(id==="subs") renderSubs();
}

function toolHTML(id){
  const box = (inner) => `<div class="card"><h3>${inner}</h3>`;
  switch(id){
    case "split": return `${box("Split Bill")}
      <label>Total bill</label><input id="splitTotal" type="number" placeholder="0.00" />
      <div class="row2" style="margin-top:10px">
        <div><label>People</label><input id="splitPeople" type="number" value="2" min="2" /></div>
        <div><label>Tip %</label><input id="splitTip" type="number" value="0" /></div>
      </div>
      <button class="btn" onclick="calcSplit()">Split</button><div id="splitResult"></div></div>`;
    case "emi": return `${box("EMI Calculator")}
      <label>Loan amount</label><input id="emiP" type="number" placeholder="e.g. 500000" />
      <div class="row2" style="margin-top:10px">
        <div><label>Interest % p.a.</label><input id="emiR" type="number" placeholder="e.g. 9.5" /></div>
        <div><label>Tenure (months)</label><input id="emiN" type="number" placeholder="e.g. 60" /></div>
      </div>
      <button class="btn" onclick="calcEMI()">Calculate EMI</button><div id="emiResult"></div></div>`;
    case "sip": return `${box("SIP Growth")}
      <label>Monthly investment</label><input id="sipP" type="number" placeholder="e.g. 5000" />
      <div class="row2" style="margin-top:10px">
        <div><label>Return % p.a.</label><input id="sipR" type="number" placeholder="e.g. 12" /></div>
        <div><label>Years</label><input id="sipY" type="number" placeholder="e.g. 10" /></div>
      </div>
      <button class="btn" onclick="calcSIP()">Calculate</button><div id="sipResult"></div></div>`;
    case "lumpsum": return `${box("Lumpsum Growth")}
      <label>One-time investment</label><input id="lsP" type="number" placeholder="e.g. 100000" />
      <div class="row2" style="margin-top:10px">
        <div><label>Return % p.a.</label><input id="lsR" type="number" placeholder="e.g. 12" /></div>
        <div><label>Years</label><input id="lsY" type="number" placeholder="e.g. 10" /></div>
      </div>
      <button class="btn" onclick="calcLumpsum()">Calculate</button><div id="lsResult"></div></div>`;
    case "fd": return `${box("FD Calculator")}
      <label>Deposit amount</label><input id="fdP" type="number" placeholder="e.g. 100000" />
      <div class="row2" style="margin-top:10px">
        <div><label>Interest % p.a.</label><input id="fdR" type="number" placeholder="e.g. 7" /></div>
        <div><label>Years</label><input id="fdY" type="number" placeholder="e.g. 3" /></div>
      </div>
      <button class="btn" onclick="calcFD()">Calculate</button><div id="fdResult"></div></div>`;
    case "currency": return `${box("Currency Converter")}
      <p class="muted">Offline approximate rates.</p>
      <label>Amount</label><input id="cvAmount" type="number" value="100" />
      <div class="row2" style="margin-top:10px">
        <div><label>From</label><select id="cvFrom"><option>INR</option><option>USD</option><option>EUR</option><option>GBP</option><option>AED</option></select></div>
        <div><label>To</label><select id="cvTo"><option>USD</option><option>INR</option><option>EUR</option><option>GBP</option><option>AED</option></select></div>
      </div>
      <button class="btn" onclick="calcCurrency()">Convert</button><div id="cvResult"></div></div>`;
    case "salary": return `${box("Salary In-Hand")}
      <label>Monthly gross salary</label><input id="salGross" type="number" placeholder="e.g. 50000" />
      <div class="row3" style="margin-top:10px">
        <div><label>PF %</label><input id="salPf" type="number" value="12" /></div>
        <div><label>Tax %</label><input id="salTax" type="number" value="10" /></div>
        <div><label>Prof. tax</label><input id="salPt" type="number" value="200" /></div>
      </div>
      <button class="btn" onclick="calcSalary()">Calculate</button><div id="salResult"></div></div>`;
    case "tax": return `${box("80C Tax Savings")}
      <label>Amount invested under 80C</label><input id="taxInv" type="number" placeholder="e.g. 100000" />
      <p class="muted">Limit ₹1,50,000 per year. Tax saved shown at 30% slab.</p>
      <button class="btn" onclick="calcTax80C()">Calculate</button><div id="taxResult"></div></div>`;
    case "fuel": return `${box("Fuel Cost")}
      <label>Distance (km)</label><input id="fuelDist" type="number" placeholder="e.g. 300" />
      <div class="row2" style="margin-top:10px">
        <div><label>Mileage (km/l)</label><input id="fuelMileage" type="number" placeholder="e.g. 15" /></div>
        <div><label>Price / litre</label><input id="fuelPrice" type="number" placeholder="e.g. 105" /></div>
      </div>
      <button class="btn" onclick="calcFuel()">Calculate</button><div id="fuelResult"></div></div>`;
    case "discount": return `${box("Discount Calculator")}
      <label>MRP</label><input id="discMrp" type="number" placeholder="e.g. 2000" />
      <div class="row2" style="margin-top:10px">
        <div><label>Discount %</label><input id="discPct" type="number" placeholder="e.g. 25" /></div>
        <div><label>Extra flat off</label><input id="discFlat" type="number" placeholder="e.g. 100" /></div>
      </div>
      <button class="btn" onclick="calcDiscount()">Calculate</button><div id="discResult"></div></div>`;
    case "unit": return `${box("Unit Price Compare")}
      <p class="muted">Which pack is cheaper per unit?</p>
      <div class="row2" style="margin-top:10px">
        <div><label>Pack 1 price</label><input id="upP1" type="number" placeholder="₹" /></div>
        <div><label>Pack 1 qty</label><input id="upQ1" type="number" placeholder="e.g. 500g" /></div>
      </div>
      <div class="row2" style="margin-top:10px">
        <div><label>Pack 2 price</label><input id="upP2" type="number" placeholder="₹" /></div>
        <div><label>Pack 2 qty</label><input id="upQ2" type="number" placeholder="e.g. 750g" /></div>
      </div>
      <button class="btn" onclick="calcUnitPrice()">Compare</button><div id="upResult"></div></div>`;
    case "emergency": return `${box("Emergency Fund")}
      <label>Monthly essential expenses</label><input id="efMonthly" type="number" placeholder="e.g. 25000" />
      <div class="row2" style="margin-top:10px">
        <div><label>Months to cover</label><input id="efMonths" type="number" value="6" /></div>
        <div><label>Already saved</label><input id="efSaved" type="number" placeholder="0" /></div>
      </div>
      <button class="btn" onclick="calcEmergency()">Calculate</button><div id="efResult"></div></div>`;
    case "networth": return `${box("Net Worth")}
      <label>Total assets (cash, investments, property)</label><input id="nwAssets" type="number" placeholder="₹" />
      <label>Total liabilities (loans, credit card)</label><input id="nwLiab" type="number" placeholder="₹" />
      <button class="btn" onclick="calcNetWorth()">Calculate</button><div id="nwResult"></div></div>`;
    case "upi": return `${box("UPI Payment Link")}
      <p class="muted">Generate a UPI deep link you can share or open.</p>
      <label>Payee VPA</label><input id="upiVpa" placeholder="name@bank" />
      <label>Payee name</label><input id="upiName" placeholder="e.g. Ramesh" />
      <label>Amount</label><input id="upiAmt" type="number" placeholder="0.00" />
      <button class="btn" onclick="genUPI()">Generate Link</button><div id="upiResult"></div></div>`;
    case "subs": return `${box("Subscription Tracker")}
      <p class="muted">See what your subscriptions really cost per year.</p>
      <div class="divider"></div>
      <div id="subsList"></div>
      <div class="row2" style="margin-top:10px">
        <input id="subName" placeholder="Name (e.g. Netflix)" />
        <input id="subAmt" type="number" placeholder="Amount ₹" />
      </div>
      <div class="row2" style="margin-top:10px">
        <select id="subCycle"><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select>
        <button class="btn sm" style="margin:0" onclick="addSub()">Add</button>
      </div>
      <div id="subsTotal" style="margin-top:12px"></div></div>`;
  }
  return "";
}

/* ---------- calculators ---------- */
function resultBox(big, sub){ return `<div class="result-box"><div class="big">${big}</div><div class="sub">${sub||""}</div></div>`; }

function calcSplit(){
  const total = parseFloat($("splitTotal").value);
  const people = Math.max(2, parseInt($("splitPeople").value)||2);
  const tip = parseFloat($("splitTip").value)||0;
  if(!total){ toast("Enter bill total"); return; }
  const grand = total*(1+tip/100);
  $("splitResult").innerHTML = resultBox(fmt(grand/people), `each (total ${fmt(grand)} ÷ ${people})`);
}
function calcEMI(){
  const P = parseFloat($("emiP").value), R = parseFloat($("emiR").value), N = parseInt($("emiN").value);
  if(!P||!R||!N){ toast("Fill all fields"); return; }
  const r = R/12/100;
  const emi = r===0 ? P/N : P*r*Math.pow(1+r,N)/(Math.pow(1+r,N)-1);
  const total = emi*N;
  $("emiResult").innerHTML = resultBox(fmt(emi)+" / mo", `Total ${fmt(total)} • Interest ${fmt(total-P)}`);
}
function calcSIP(){
  const P = parseFloat($("sipP").value), R = parseFloat($("sipR").value), Y = parseFloat($("sipY").value);
  if(!P||!R||!Y){ toast("Fill all fields"); return; }
  const r = R/12/100, n = Y*12;
  const fv = r===0 ? P*n : P*((Math.pow(1+r,n)-1)/r)*(1+r);
  $("sipResult").innerHTML = resultBox(fmt(fv), `Invested ${fmt(P*n)} • Gains ${fmt(fv-P*n)}`);
}
function calcLumpsum(){
  const P = parseFloat($("lsP").value), R = parseFloat($("lsR").value), Y = parseFloat($("lsY").value);
  if(!P||!R||!Y){ toast("Fill all fields"); return; }
  const fv = P*Math.pow(1+R/100, Y);
  $("lsResult").innerHTML = resultBox(fmt(fv), `Invested ${fmt(P)} • Gains ${fmt(fv-P)}`);
}
function calcFD(){
  const P = parseFloat($("fdP").value), R = parseFloat($("fdR").value), Y = parseFloat($("fdY").value);
  if(!P||!R||!Y){ toast("Fill all fields"); return; }
  const fv = P*Math.pow(1+R/400, 4*Y);
  $("fdResult").innerHTML = resultBox(fmt(fv), `Interest ${fmt(fv-P)} • quarterly compounding`);
}
const RATES = {INR:1, USD:83, EUR:90, GBP:105, AED:22.6};
function calcCurrency(){
  const amt = parseFloat($("cvAmount").value);
  const from = $("cvFrom").value, to = $("cvTo").value;
  if(!amt){ toast("Enter amount"); return; }
  const out = amt*RATES[from]/RATES[to];
  $("cvResult").innerHTML = resultBox(out.toFixed(2)+" "+to, `${amt} ${from} ≈ ${out.toFixed(2)} ${to}`);
}
function calcSalary(){
  const gross = parseFloat($("salGross").value);
  const pf = parseFloat($("salPf").value)||0;
  const tax = parseFloat($("salTax").value)||0;
  const pt = parseFloat($("salPt").value)||0;
  if(!gross){ toast("Enter gross salary"); return; }
  const inhand = gross - gross*pf/100 - gross*tax/100 - pt;
  $("salResult").innerHTML = resultBox(fmt(inhand)+" / mo", `Annual in-hand ${fmt(inhand*12)} • Deductions ${fmt(gross-inhand)}`);
}
function calcTax80C(){
  const inv = parseFloat($("taxInv").value)||0;
  const limit = 150000;
  const used = Math.min(inv, limit);
  const saved = used*0.30;
  $("taxResult").innerHTML = resultBox(fmt(saved)+" saved", `${fmt(used)} of ${fmt(limit)} used • ${fmt(Math.max(0,limit-inv))} room left`);
}
function calcFuel(){
  const dist = parseFloat($("fuelDist").value);
  const mileage = parseFloat($("fuelMileage").value);
  const price = parseFloat($("fuelPrice").value);
  if(!dist||!mileage||!price){ toast("Fill all fields"); return; }
  const litres = dist/mileage;
  $("fuelResult").innerHTML = resultBox(fmt(litres*price), `${litres.toFixed(2)} litres needed`);
}
function calcDiscount(){
  const mrp = parseFloat($("discMrp").value);
  const pct = parseFloat($("discPct").value)||0;
  const flat = parseFloat($("discFlat").value)||0;
  if(!mrp){ toast("Enter MRP"); return; }
  const final = Math.max(0, mrp - mrp*pct/100 - flat);
  $("discResult").innerHTML = resultBox(fmt(final), `You save ${fmt(mrp-final)}`);
}
function calcUnitPrice(){
  const p1 = parseFloat($("upP1").value), q1 = parseFloat($("upQ1").value);
  const p2 = parseFloat($("upP2").value), q2 = parseFloat($("upQ2").value);
  if(!p1||!q1||!p2||!q2){ toast("Fill all fields"); return; }
  const u1 = p1/q1, u2 = p2/q2;
  const cheaper = u1<u2 ? "Pack 1" : "Pack 2";
  const diff = Math.abs(u1-u2);
  $("upResult").innerHTML = resultBox(cheaper+" is cheaper", `${u1.toFixed(2)} vs ${u2.toFixed(2)} per unit • saves ${diff.toFixed(2)}/unit`);
}
function calcEmergency(){
  const monthly = parseFloat($("efMonthly").value);
  const months = parseInt($("efMonths").value)||6;
  const saved = parseFloat($("efSaved").value)||0;
  if(!monthly){ toast("Enter monthly expenses"); return; }
  const target = monthly*months;
  const pct = Math.min(100, Math.round(saved/target*100));
  $("efResult").innerHTML = resultBox(fmt(target), `Target for ${months} months • ${pct}% funded`);
}
function calcNetWorth(){
  const assets = parseFloat($("nwAssets").value)||0;
  const liab = parseFloat($("nwLiab").value)||0;
  const net = assets-liab;
  $("nwResult").innerHTML = resultBox(fmt(net), net>=0 ? "Positive net worth ✅" : "Liabilities exceed assets ⚠️");
}
function genUPI(){
  const vpa = $("upiVpa").value.trim();
  const name = $("upiName").value.trim() || "Payee";
  const amt = parseFloat($("upiAmt").value)||0;
  if(!vpa){ toast("Enter payee VPA"); return; }
  const link = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(name)}&am=${amt.toFixed(2)}&cu=INR`;
  window._upiLink = link;
  $("upiResult").innerHTML = `<div class="result-box" style="word-break:break-all;text-align:left;font-size:12px">${link}</div>
    <button class="btn ghost" onclick="copyText(window._upiLink)">Copy link</button>
    <a class="btn" style="display:block;text-align:center;text-decoration:none" href="${link}">Open in UPI app</a>`;
}
function copyText(text){
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(()=>toast("Copied"),()=>toast("Copy failed"));
  } else {
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta);
    ta.select(); try{ document.execCommand("copy"); toast("Copied"); }catch(e){ toast("Copy failed"); }
    ta.remove();
  }
}
function addSub(){
  const name = $("subName").value.trim();
  const amount = parseFloat($("subAmt").value);
  const cycle = $("subCycle").value;
  if(!name||!amount){ toast("Name and amount required"); return; }
  state.subscriptions.push({id:uid(), name, amount, cycle}); save();
  $("subName").value=""; $("subAmt").value=""; toast("Subscription added"); renderSubs();
}
function delSub(id){ state.subscriptions = state.subscriptions.filter(s=>s.id!==id); save(); renderSubs(); }
function renderSubs(){
  const list = $("subsList"); if(!list) return;
  if(!state.subscriptions.length){ list.innerHTML = '<div class="empty">No subscriptions tracked.</div>'; $("subsTotal").innerHTML=""; return; }
  list.innerHTML = state.subscriptions.map(s=>`
    <div class="tx">
      <div class="l"><div class="ico">📺</div>
        <div class="info"><div class="name">${esc(s.name)}</div><div class="sub">${s.cycle==="monthly"?"Monthly":"Yearly"}</div></div>
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        <div class="amt neg">${fmt(s.amount)}</div>
        <button class="icon-btn" style="width:30px;height:30px;font-size:12px" onclick="delSub('${s.id}')">✕</button>
      </div>
    </div>`).join("");
  const yearly = state.subscriptions.reduce((a,x)=>a+(x.cycle==="monthly"?x.amount*12:x.amount),0);
  $("subsTotal").innerHTML = resultBox(fmt(yearly)+" / yr", `≈ ${fmt(yearly/12)} per month`);
}

/* ---------- future self / debt ---------- */
function calcFutureSelf(){
  const m = parseFloat($("fsMonthly").value)||0;
  const y = parseFloat($("fsYears").value)||0;
  const r0 = parseFloat($("fsRate").value)||0;
  if(!m||!y){ toast("Enter monthly amount and years"); return; }
  const r = r0/12/100, n = y*12;
  const fv = r===0 ? m*n : m*((Math.pow(1+r,n)-1)/r)*(1+r);
  $("fsResult").innerHTML = resultBox(fmt(fv), `You invest ${fmt(m*n)} • grows by ${fmt(fv-m*n)}`);
}
function calcDebt(){
  const P = parseFloat($("debtAmt").value), R = parseFloat($("debtRate").value), pay = parseFloat($("debtPay").value);
  if(!P||!pay){ toast("Fill debt and monthly payment"); return; }
  const r = (R||0)/12/100;
  let bal = P, months = 0, interest = 0;
  while(bal>0 && months<1200){
    const i = bal*r;
    if(pay<=i && r>0){ $("debtResult").innerHTML = resultBox("⚠️ Never", "Monthly payment is too small to cover interest."); return; }
    bal = bal + i - pay; interest += i; months++;
  }
  $("debtResult").innerHTML = resultBox(months+" months", `≈ ${(months/12).toFixed(1)} years • Interest ${fmt(interest)}`);
}
