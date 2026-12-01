const assert=require('node:assert/strict'),Game=require('./engine.js'),C=require('./config.json');
const make=()=>{const g=new Game(C,null,()=>0);g.start();return g;};let checks=0;
for(const phase of ['move','resolve','build','end','skipped']){const g=make(),p=g.p,other=g.s.players.find(q=>q.id!==p.id);p.hold[0]=1;other.hold[0]=2;g.s.phase=phase;let before=g.asset(other),cash=other.cash,seat=g.s.seat;assert(g.abandon(other.id,0));assert.equal(other.cash,cash+g.cost(0,2)-C.sale);assert.equal(g.asset(other),before-C.sale);assert.equal(g.cap(0),1);assert.equal(g.s.phase,phase);assert.equal(g.s.seat,seat);assert(!g.abandon(other.id,0));checks++;}
{const g=make(),p=g.p;p.hold[4]=1;p.cash=0;g.charge(30,[],'test','end');assert(g.abandon(p.id,4));assert.equal(p.cash,10);assert.equal(g.s.phase,'end');assert.equal(g.s.debt,null);checks++;}
{const g=make(),p=g.p,q=g.s.players.find(x=>x.id!==p.id);p.hold[0]=1;p.cash=0;q.hold[1]=1;g.charge(90,[{id:q.id,amount:90}],'競爭資源','end');let cash=q.cash;assert(g.abandon(q.id,1));assert.equal(g.s.debt.amount,90);assert(g.abandon(p.id,0));assert.equal(q.cash,cash+120+90);assert.equal(p.cash,30);assert.equal(g.s.phase,'end');checks++;}
{const g=make(),p=g.p;p.hold[0]=1;g.s.trigger=p.id;assert(g.abandon(p.id,0));p.hold[0]=1;g.s.phase='finished';assert(!g.abandon(p.id,0));checks++;}
{const g=make(),p=g.p;p.hold[0]=1;p.alive=false;assert(!g.abandon(p.id,0));assert(!g.abandon(-1,0));assert(!g.abandon(0,40));checks++;}
{const g=make(),p=g.p;p.hold[4]=1;p.cash=0;g.charge(100,[],'test','end');assert(g.abandon(p.id,4));assert(!p.alive);assert.equal(p.cash,0);checks++;}
console.log('PASS voluntary abandonment:',checks,'scenarios');
