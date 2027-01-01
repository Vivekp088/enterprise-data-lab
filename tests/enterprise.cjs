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
assert.equal(s.cash,123643);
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
