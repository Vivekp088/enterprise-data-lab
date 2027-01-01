'use strict';
let state=Sim.create();
const days=['Monday','Tuesday','Wednesday','Thursday','Friday'];
const total=(a,f=x=>x)=>a.reduce((v,x)=>v+f(x),0);
const action=(type,id,label,disabled=false)=>`<button class="do" data-act="${type}" data-id="${id}" ${disabled?'disabled':''}>${label}</button>`;
const link=(key,text)=>`<a class="more" href="#${key}">${text} →</a>`;
const entry=(title,desc,right)=>`<div class="entry"><div><b>${title}</b><span>${desc}</span></div>${right}</div>`;
const openTasks=()=>ledger.filter((o,i)=>Sim.locked(state,i));
const heading=(title,subtitle)=>`<h2>${title}</h2><p>${subtitle}</p>`;
const activity=(n)=>state.log.slice(-n).reverse().map(e=>entry(e.note,days[e.day-1],e.delta?'<b>'+usd(e.delta)+'</b>':'')).join('')||'<p>No transactions yet. Ship a sales order to record your first payment.</p>';
function cashChart(){
  // Five illustrative opening balances provide context before Monday.
  const values=[71000,68000,75500,74000,82000];
  const labels=['Mon','Tue','Wed','Thu','Fri'];
  let balance=82000;
  for(let day=1;day<=state.day;day++){
    balance+=total(state.log.filter(e=>e.day===day),e=>e.delta);
    values.push(balance);labels.push(days[day-1].slice(0,3));
  }
  const min=Math.max(0,Math.floor(Math.min(...values)/10000)*10000-10000);
  const step=Math.ceil((Math.max(...values)-min+1000)/20000)*5000;
  const x=i=>63+i*498/(values.length-1),y=v=>207-(v-min)*43/step;
  const points=values.map((v,i)=>x(i)+','+y(v)).join(' ');
  const grid=Array.from({length:5},(_,i)=>`<path d="M63 ${207-i*43}H570" stroke="#dfe5ed" stroke-dasharray="4 4"/><text x="2" y="${212-i*43}">$${(min+i*step)/1000}k</text>`).join('');
  return `<svg class="cash" role="img" aria-label="Cash balances in dollars, from last Monday to today: ${values.join(', ')}" viewBox="0 0 590 250">
    <defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#5b53e8" stop-opacity=".25"/><stop offset="1" stop-color="#5b53e8" stop-opacity=".01"/></linearGradient></defs>
    ${grid}<polygon points="63,207 ${points} 561,207" fill="url(#shade)"/>
    <polyline points="${points}" fill="none" stroke="#6054d8" stroke-width="4" stroke-linejoin="round"/>
    ${values.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="5" fill="#6054d8" stroke="white" stroke-width="2"><title>${labels[i]} · ${usd(v)}</title></circle><text x="${x(i)}" text-anchor="middle" y="239">${i===values.length-1?'Today':labels[i]}</text>`).join('')}
  </svg>`;
}
function refresh(){
  const s=state,work=Sim.pending(s),tasks=openTasks();
  const outstanding=total(s.due),revenue=total(s.sales,o=>o.amount);
  const priority=tasks.length?['support',tasks.length+(tasks.length===1?' supplier ticket':' supplier tickets'),'Check delivery records before paying bills.']:
    work.length?['sales','Ship open orders','Collect customer payments.']:
    outstanding?['finance','Settle supplier invoices','Review the matched balances.']:null;
  const card=(key,name,value,note)=>`<a class="stat" href="#${key}"><span>${name} <i>→</i></span><b>${value}</b><span>${note}</span></a>`;
  const done=s.closed;
  el('home').innerHTML=`<div class="heading"><div><small>${done?'Week complete':days[s.day-1]+' · Day '+s.day+' of 5'}</small>
    <h1>${done?'Weekly report':'Business overview'}</h1></div>
    ${done?link('finance','Export ledger'):action('close',0,s.day===5?'Finish week':'End day →')}</div>
    <div class="stats">
    ${card('finance','Cash available',usd(s.cash),'Started with $82,000')}
    ${card('sales','Sales collected',usd(revenue),s.sales.length+' of '+s.day*3+' orders shipped')}
    ${card('finance','Supplier balances',usd(outstanding),6-s.paid.length+' unpaid invoices')}
    ${card('support','Open cases',tasks.length,'Linked to purchase orders')}</div>
    <div class="split"><article><div class="between"><h3>Cash balance</h3>${link('finance','Finance')}</div>
    <span class="muted">Last week and this week · USD</span>${cashChart()}</article>
    <article class="focus"><small>${done?'Friday close':'Your next move'}</small>
    <h3>${done?(work.length||outstanding?'Work left open':'All settled'):priority?priority[1]:'All caught up'}</h3>
    <p>${done?work.length+' unshipped orders. '+usd(outstanding)+' still owed. Cash changed by '+usd(s.cash-82000)+' this week.':priority?priority[2]:'End the day to move forward.'}</p>
    ${!done&&priority?link(priority[0],'Open '+({support:'service desk',sales:'sales orders',finance:'finance'})[priority[0]]):link('finance','Review ledger')}
    <div class="progress">Invoices settled <b>${s.paid.length} / 6</b></div><progress value="${s.paid.length}" max="6" aria-label="Invoices settled"></progress></article></div>
    <article><div class="between"><h3>Orders to ship</h3>${link('sales','View orders')}</div>
    ${work.slice(0,3).map(o=>entry(o.client,ledger[o.sku].product+' · '+o.units+' boxes','<b>'+usd(o.amount)+'</b>')).join('')||'<p>All current orders have shipped.</p>'}</article>`;
  el('sales').innerHTML=heading('Sales orders','Ship from available stock. Customers pay immediately in this simulation.')+link('stock','Replenish short stock')+
    '<article><h3>Awaiting shipment</h3>'+ (work.map(o=>entry(o.client+' · SO '+o.id,days[o.day-1]+' · '+ledger[o.sku].product+' · '+o.units+' boxes · '+usd(o.amount),action('ship',o.id,s.stock[o.sku]<o.units?'Short stock':'Ship order',done||s.stock[o.sku]<o.units))).join('')||'No orders waiting.')+'</article><article><h3>Shipped this week</h3>'+ (s.sales.map(o=>entry(o.client+' · SO '+o.id,days[o.shipped-1]+' · '+o.units+' boxes',usd(o.amount))).join('')||'No sales yet.')+'</article>';
  el('stock').innerHTML=heading('Inventory','Buy only the shortage at the original price. Restocks arrive immediately and debit cash.')+
    '<article>'+ledger.map((o,i)=>{
      const need=total(work.filter(w=>w.sku===i),w=>w.units);
      const cost=(need-s.stock[i])*o.unit_usd;
      return entry(o.product,o.supplier+' · '+need+' requested · '+s.stock[i]+' in stock',
        cost>0?action('restock',o.order_id,'Buy '+(need-s.stock[i])+' · '+usd(cost),done||cost>s.cash):'<b>Covered</b>');
    }).join('')+link('sales','Ship orders')+'</article>';
  el('finance').innerHTML=heading('Finance',usd(s.cash)+' available · '+usd(outstanding)+' outstanding. Simulated payments cannot overdraw the account.')+
    '<article><div class="between"><h3>Accounts payable</h3>'+link('orders','Original documents')+'</div>'+ledger.map((o,i)=>entry(o.supplier+' · PO '+o.order_id,usd(s.due[i])+' due',
    Sim.locked(s,i)?link('support','Ticket #'+o.ticket_id):action('pay',o.order_id,!s.due[i]?'Paid':s.cash<s.due[i]?'Low cash':'Pay invoice',done||!s.due[i]||s.cash<s.due[i]))).join('')+
    '</article><article><div class="between"><h3>Activity ledger</h3>'+action('export',0,'Export CSV')+'</div>'+activity(100)+'</article>';
  el('desk').innerHTML=heading('Service desk','These three cases determine which invoices you can pay. Resolve each case to apply the verified correction.')+
    '<article>'+ledger.filter(o=>o.ticket_id).map(o=>{
      const [title,step,outcome]=Sim.tasks[o.ticket_id],fixed=s.resolved.includes(o.ticket_id);
      return entry('#'+o.ticket_id+' · '+title+' · '+o.priority,'PO '+o.order_id+' · '+(fixed?outcome:step+' '+outcome),action('resolve',o.ticket_id,fixed?'Resolved':'Apply fix',done||fixed));
    }).join('')+link('finance','Review balances')+'</article>';
}
function navigate(){
  const id=location.hash.slice(1);
  const active=Array.from(document.querySelectorAll('main>section')).find(n=>n.id===id)||el('home');
  for(const section of document.querySelectorAll('main>section'))section.hidden=section!==active;
  for(const a of document.querySelectorAll('nav a')){
    if(a.hash==='#'+active.id){a.setAttribute('aria-current','page');a.scrollIntoView({block:'nearest',inline:'nearest'})}
    else a.removeAttribute('aria-current');
  }
  document.title=active.querySelector('h1,h2').innerText+' · Enterprise Data Lab';
  el('status').textContent='';
  window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(!b)return;
  const type=b.dataset.act;
  if(type==='export'){
    const rows=state.log.map(l=>[l.day,'"'+l.note.replaceAll('"','""')+'"',l.delta,l.balance].join(','));
    const url=URL.createObjectURL(new Blob([['Day,Action,ChangeUSD,BalanceUSD','1,Opening balance,0,82000',...rows].join('\r\n')],{type:'text/csv'}));
    const a=document.createElement('a');a.download='asteron-ledger.csv';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
  }
  if(Sim.act(state,type,Number(b.dataset.id))){
    refresh();el('status').textContent=state.log.at(-1).note+' · Cash '+usd(state.cash);
    el('status').tabIndex=-1;el('status').focus();
  }
});
el('guide').onclick=()=>el('help').showModal();
el('reset').onclick=()=>{el('confirm').returnValue='';el('confirm').showModal()};
el('confirm').onclose=()=>{if(el('confirm').returnValue==='yes'){state=Sim.create();refresh();location.hash='home';navigate()}};
window.addEventListener('hashchange',navigate);
refresh();navigate();
