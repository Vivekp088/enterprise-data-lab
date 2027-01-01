'use strict';
const el = id => document.getElementById(id);
const usd = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const tickets = ServiceDesk.parse(globalThis.SERVICE_DESK_CSV);
const sum = key => ledger.reduce((total,o)=>total+o[key],0);
const money = (label,key)=>'<div>'+label+'<b>'+usd(sum(key))+'</b></div>';
el('metrics').innerHTML=money('Ordered','committed_usd')+money('Received','recorded_usd')+
  money('Invoiced','invoice_usd')+money('Needs review','unsupported_usd');

let selectedPO;
function inspect(o) {
  selectedPO=o.order_id;
  for(const b of el('rows').children)b.setAttribute('aria-pressed',b.value==o.order_id);
  const field = (name,k,total)=>'<div><dt>'+name+'</dt><dd>'+usd(o[total])+'<span>'+o[k]+' boxes</span></dd></div>';
  const ticket=liveRows().find(t=>t.id===o.ticket_id);
  const reason={
    Receiving:'Ask receiving to verify the delivery before finance releases the invoice. The billed quantity exceeds the recorded receipt.',
    Purchasing:'Ask purchasing to confirm an approved order amendment or request a corrected invoice. The invoice exceeds the authorized quantity.',
    Matched:'The invoice fits both the authorized and received quantities. It can proceed to routine payment checks.'
  };
  el('detail').innerHTML=`<small>PO ${o.order_id} &nbsp; / &nbsp; ${o.supplier}</small>
    <h3>${o.product} · ${usd(o.unit_usd)} per box</h3>
    <dl>${field('Ordered','ordered','committed_usd')}${field('Received','received','recorded_usd')}${field('Invoiced','billed','invoice_usd')}</dl>
    <p class="tip ${o.unsupported_usd?'':'good'}">${o.unsupported_usd?o.unsupported_usd/o.unit_usd+' boxes need verification. '+usd(o.unsupported_usd)+' exceeds the matched amount.':'All billed boxes match the order and receipt.'}</p>
    ${ticket?'<p><a href="#support" data-case="'+ticket.id+'">Service desk</a> · Related ticket #'+ticket.id+' · '+ticket.queue+' · '+ticket.priority+' · '+ticket.status+'. See the case for current evidence.</p>':''}
    <h3>${ticket&&state.verified.includes(ticket.id)?'Verified by '+o.next_review:'Who verifies the original documents?'}</h3><div class="choices"></div><p id="feedback" role="status"></p>`;
  if(ticket&&state.verified.includes(ticket.id)){
    el('feedback').innerHTML=caseLink(ticket.id,ticket.hours===null?'Continue ticket #'+ticket.id:'Review resolved ticket #'+ticket.id);
    return;
  }
  for (const [key,title] of Object.entries({Receiving:'Receiving',Purchasing:'Purchasing',Matched:'Finance'})){
    const b=document.createElement('button');
    b.textContent=title;
    b.onclick=()=>{
      for(const option of b.parentNode.children)option.setAttribute('aria-pressed',option===b);
      if(ticket&&key===o.next_review&&Sim.act(state,'verify',ticket.id)){
        refresh();
        el('feedback').textContent='Verified. ';
        const a=document.createElement('a');a.href='#support';a.dataset.case=ticket.id;
        a.textContent='Continue ticket #'+ticket.id+' →';el('feedback').append(a);return;
      }
      el('feedback').textContent=(key===o.next_review?'Correct. ':'Reconsider. ')+reason[o.next_review];
    };
    el('detail').querySelector('.choices').append(b);
  }
}
function orders(){
  const mode=el('scope').value;
  const shown=ledger.filter(o=>mode==='all'||(mode==='held')===Boolean(o.unsupported_usd));
  el('rows').replaceChildren(...shown.map(o=>{
    const b=document.createElement('button');
    b.className='row';b.value=o.order_id;
    b.innerHTML='<div>'+o.supplier+'<span>PO '+o.order_id+'</span></div><strong class="'+(o.unsupported_usd?'warn':'')+'">'+(o.unsupported_usd?usd(o.unsupported_usd):'Matched')+'</strong>';
    b.onclick=()=>inspect(o);
    return b;
  }));
  el('rows').scrollLeft=0;
  inspect(shown.find(o=>o.order_id===selectedPO)||shown[0]);
}
el('scope').onchange=orders;

let page=0;
const filtered=()=>ServiceDesk.filter(liveRows(),{priority:el('priority').value});
function list(){
  const rows=filtered();
  el('tickets').innerHTML=rows.slice(page*8,page*8+8).map(t=>`<div class="ticket"><b>#${t.id} · ${t.queue}</b><span>${t.priority} · ${t.month}</span><span>${t.hours===null?'Open':t.hours+'h / '+t.target+'h target'}</span></div>`).join('');
  el('prev').disabled=page===0;
  el('next').disabled=(page+1)*8>=rows.length;
  el('page').textContent=(page+1)+' / '+Math.ceil(rows.length/8);
}
el('prev').onclick=()=>{page--;list()};
el('next').onclick=()=>{page++;list()};
function support(){
  const rows=filtered(),m=ServiceDesk.metrics(rows);
  el('chart').innerHTML=`<strong>${m.within} of ${m.resolved} resolved tickets met the deadline · ${m.open} open</strong>`+
    ServiceDesk.groups(rows,'queue').sort((a,b)=>a.sla-b.sla).map(q=>`
    <div class="bar"><b>${q.name}</b><span class="track"><i style="width:${q.sla}%"></i></span>
    <b>${q.sla.toFixed(1)}%</b><span>${q.misses} missed of ${q.resolved}</span></div>`).join('');
  page=0;list();
}
el('priority').onchange=support;

function model(){
  const resolved=tickets.filter(t=>t.status==='Resolved');
  const train=resolved.filter(t=>t.month<'2026-05'),test=resolved.filter(t=>t.month>='2026-05');
  const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
  const x=mean(train.map(t=>t.target)),y=mean(train.map(t=>t.hours));
  const slope=mean(train.map(t=>(t.target-x)*(t.hours-y)))/mean(train.map(t=>(t.target-x)**2));
  const predictions={
    base:()=>y,
    line:t=>y+slope*(t.target-x),
    group:t=>{
      const bucket=train.filter(u=>u.priority===t.priority&&u.queue===t.queue);
      return bucket.length?mean(bucket.map(u=>u.hours)):y;
    }
  };
  const key=el('method').value, predict=predictions[key];
  const error=f=>mean(test.map(t=>Math.abs(t.hours-f(t))));
  const score=error(predict),delta=score-error(predictions.base);
  const description={line:'A straight line estimates hours from the priority deadline.',group:'Each queue and priority pair uses its own average. Unseen pairs use the overall average.',base:'Every ticket receives the same training average.'};
  el('result').innerHTML=`<h3>${score.toFixed(2)} hours average absolute error</h3>
    <p>${description[key]} ${delta?Math.abs(delta).toFixed(2)+' hours '+(delta<0?'lower':'higher')+' error than the overall mean.':''} ${train.length} training tickets · ${test.length} test tickets.</p>`;
  const subset=test.slice(0,24),max=Math.ceil(Math.max(...subset.map(t=>Math.max(t.hours,...Object.values(predictions).map(f=>f(t)))))/8)*8;
  const px=i=>45+i*25.2,py=v=>203-180*v/max;
  const points=f=>subset.map((t,i)=>px(i)+','+py(f(t))).join(' ');
  el('plot').innerHTML=Array.from({length:5},(_,i)=>`<path stroke="#d7dfed" d="M45 ${py(max*i/4)}H625"/><text x="3" y="${py(max*i/4)+5}">${max*i/4}</text>`).join('')+
    `<polyline points="${points(t=>t.hours)}" stroke="#174bcc" stroke-width="3" fill="none"/>
    <polyline points="${points(predict)}" stroke="#af500b" stroke-width="3" stroke-dasharray="7 4" fill="none"/>`+
    subset.map((t,i)=>`<circle cx="${px(i)}" cy="${py(t.hours)}" r="4" fill="#174bcc"><title>Ticket #${t.id} · ${t.hours}h actual · ${predict(t).toFixed(1)}h estimated</title></circle>`).join('');
  el('caption').textContent='First 24 test tickets in ID order. Solid blue shows actual hours. Dashed orange shows estimates. The score uses the full test set.';
  el('forecast').innerHTML='<h3>Supplier case estimates</h3>'+caseOrders.map(o=>{
    const t=liveRows().find(t=>t.id===o.ticket_id);
    return entry('#'+t.id+' · '+t.queue,predict(t).toFixed(1)+'h estimated · '+(t.hours===null?'Open':t.hours+'h actual'),caseLink(t.id));
  }).join('');
}
el('method').onchange=model;
