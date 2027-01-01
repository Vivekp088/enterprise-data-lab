const assert = require('node:assert/strict');
const fs = require('node:fs');
const {Sim, ledger} = require('node:vm').runInNewContext(
  ['ledger','simulation'].map(name => fs.readFileSync('site/enterprise/'+name+'.js','utf8')).join('\n')+
  '\n;({Sim,ledger})'
);
const s = Sim.create();
function blocked(type,id){
  const before = JSON.stringify(s);
  assert.equal(Sim.act(s,type,id),false);
  assert.equal(JSON.stringify(s),before);
}
blocked('pay',4108);
blocked('ship',7050);
blocked('restock',4108);
blocked('resolve',999);
for (const id of [109,123,160]){
  blocked('resolve',id);assert(Sim.act(s,'verify',id));blocked('verify',id);
  assert(Sim.act(s,'resolve',id));
  blocked('resolve',id);
}
assert.equal(s.stock[2],320);
assert.equal(s.due[0],45000);
assert.equal(s.due[4],20000);
for(let day=1;day<=5;day++){
  if(day===2||day===4){assert(Sim.act(s,'staff',day));blocked('staff',day)}
  for(const o of ledger) Sim.act(s,'restock',o.order_id);
  for(const o of Sim.pending(s)){
    assert(Sim.act(s,'ship',o.id));
    blocked('ship',o.id);
  }
  for(const o of ledger) if(Sim.act(s,'pay',o.order_id)) blocked('pay',o.order_id);
  assert(s.stock.every(v=>v>=0));
  assert(Sim.act(s,'close'));
}
assert(s.closed);
blocked('close');
assert.equal(s.sales.length,15);
assert.equal(s.paid.length,6);
assert.equal(s.cash,123163);
let cash=82000;
for(const e of s.log){
  cash+=e.delta;
  assert.equal(cash,e.balance);
  assert(cash>=0);
}
const idle=Sim.create();
for(let i=0;i<5;i++) Sim.act(idle,'close');
assert.equal(Sim.pending(idle).length,15);
assert(!Sim.act(idle,'ship',7010));
const broke=Sim.create();
broke.cash=0;
assert(!Sim.act(broke,'pay',4109));
console.log('Full week, incomplete week, duplicate actions, stock and cash checks passed.');
const desk=require('../site/engine.js');
const source=desk.parse(fs.readFileSync('site/files/tickets.csv','utf8'));
const before=desk.metrics(source),after=desk.metrics(Sim.snapshot(s,source));
assert.equal(after.open,before.open-3);
assert.equal(after.resolved,before.resolved+3);
assert.equal(after.misses,before.misses+1);
assert.equal(desk.metrics(source).open,before.open);
assert.equal(s.finished[160],6);
const next=Sim.create();
Sim.act(next,'close');
Sim.act(next,'verify',160);
Sim.act(next,'resolve',160);
assert.equal(next.finished[160],10);
assert.equal(desk.metrics(Sim.snapshot(next,source)).misses,before.misses+1);
console.log('Ticket changes, deadlines and snapshot isolation passed.');
const fit=require('../site/enterprise/science')(source);
assert.deepEqual([fit.train.length,fit.test.length],[371,174]);
assert.equal(fit.score(fit.test,'ridge').mae.toFixed(5),'5.71057');
const risk=fit.classification(fit.test,0.25);
assert.deepEqual([risk.tp,risk.fp,risk.fn,risk.tn],[23,38,20,93]);
assert.equal(risk.auc.toFixed(5),'0.66270');
const jobs=source.filter(t=>t.hours===null);
assert.equal(fit.simulate(jobs,0).counts.length,2000);
assert(fit.simulate(jobs,4).avg<fit.simulate(jobs,0).avg);
const shift=Sim.create();
assert.equal(Sim.capacity(shift).limit,2);
assert(Sim.act(shift,'staff',1));
assert(!Sim.act(shift,'staff',1));
assert.equal(Sim.capacity(shift).limit,4);
assert.equal(Sim.income(shift).profit,-720);
assert.equal(Sim.income(s).fixed,2400);
assert.equal(Sim.income(s).extra,480);
console.log('Model metrics, simulation, staffing and income checks passed.');

const historyLab=require('node:vm').runInNewContext(['history','profit'].map(n=>fs.readFileSync('site/enterprise/'+n+'.js','utf8')).join('\n')+';({historyData,Profit})');
const hd=historyLab.historyData;
assert.equal(hd.rows.length,1152);
assert.equal(new Set(hd.rows.map(r=>r.slice(0,3).join())).size,1152);
assert.equal(hd.incidents.reduce((s,r)=>s+r[1],0),25000);
assert.equal(hd.totals[0],1008000);
assert(hd.rows.every(r=>r[9]===r[5]-r[6]-r[7]-r[8]));
hd.totals.forEach((n,i)=>assert.equal(n,hd.rows.reduce((s,r)=>s+r[i+3],0)));
for(const k of [4,5,9])for(const dim of [1,2])for(const width of [3,12]){
 const groups=historyLab.Profit.periods(dim,k,width);
 assert.equal(groups.length,width===3?8:4);
 for(const [i,c] of groups.entries()){
  const from=(width===3?24:0)+i*width;
  assert.equal(c.sum,hd.rows.filter(r=>r[0]>=from&&r[0]<from+width).reduce((s,r)=>s+r[k],0));
  assert(Math.abs(c.bars.reduce((s,b)=>s+b.share,0)-1)<1e-10);
  assert(c.bars.every((b,j)=>!j||b.v<=c.bars[j-1].v));
 }
}

const company=require('node:vm').runInNewContext(['history','company'].map(n=>fs.readFileSync('site/enterprise/'+n+'.js','utf8')).join('\n')+';Company');
assert.equal(company.budgets.length,1921);
for(let y=0;y<4;y++)for(let h=-1;h<4;h++){
 const {year,departments,months}=company.snapshot(y,h);
 assert.equal(departments.length,10);
 assert.equal(departments.reduce((s,r)=>s+r[1],0),year[5]);
 assert.equal(company.plan(year,0,0,0),year[6]);
 assert.equal(company.plan(year,10,0,0),Math.round(year[6]+year[2]*.1));
 assert(company.evaluate(months.map(r=>r[6])).every(m=>Number.isFinite(m.mae)&&m.pred.length===12));
}
assert.equal(company.evaluate(Array.from({length:48},(_,i)=>10+2*i))[1].mae,0);
console.log('20 department budget scopes, scenarios and profit backtests passed.');

const journal=require('../site/enterprise/postings');
for(const week of [s,Sim.create(),shift]){
 const v=journal(week,ledger).totals;
 assert.equal(v.cash,week.cash);
 assert.equal(v.income,Sim.income(week).profit);
 assert.equal(v.inventory,ledger.reduce((n,o,i)=>n+o.unit_usd*week.stock[i],0));
 assert.equal(v.due,week.due.reduce((n,d)=>n+d,0));
 assert.equal(v.variance,week===s?0:6700);
}
const engine=require('../site/enterprise/forest')(fit);
for(const key of Object.keys(engine.models)){
 const m=engine.measure(key,.25);
 assert.equal(m.tp+m.fp+m.fn+m.tn,174);
 assert.equal(engine.measure(key,0).recall,1);
 assert(m.auc>=0&&m.auc<=1&&m.brier>=0&&m.brier<=1);
 assert.equal(engine.models[key](source[0]),engine.models[key]({...source[0],hours:999,target:1}));
 console.log(key,m.auc,m.brier,m.tp,m.fp,m.fn,m.tn);
}
assert.equal(engine.measure('base',.25).auc,.5);
assert.equal(engine.models.tree(source[0]),engine.explain(source[0]).leaf.p);
