const assert=require('node:assert/strict'),Game=require('./engine.js'),C=require('./config.json');
const make=()=>{const g=new Game(C,null,()=>0);g.start();return g;};
let count=0;
function scenario(cash,dues,hold,expectedBank,expectedAlive){const g=make(),p=g.p,others=g.s.players.filter(q=>q.id!==p.id),before=others.map(q=>q.cash);p.cash=cash;if(hold!==null)p.hold[hold]=1;const amounts=dues.map((amount,i)=>({id:others[i].id,amount}));g.charge(dues.reduce((a,b)=>a+b,0),amounts,'競爭資源','end');if(hold!==null){assert.equal(g.s.phase,'debt');assert.equal(others.reduce((n,q)=>n+q.bankIn,0),0);g.sell(hold);}assert.equal(p.alive,expectedAlive);assert.equal(g.s.debt,null);for(let i=0;i<dues.length;i++)assert.equal(others[i].cash-before[i],dues[i]);assert.equal(others.reduce((n,q)=>n+q.bankIn,0),expectedBank);assert.equal(others.reduce((n,q)=>n+q.rentIn,0),p.rentOut);const saved=JSON.stringify(g.s);g.pay();assert.equal(JSON.stringify(g.s),saved);count++;}
scenario(50,[140],null,90,false);
scenario(30,[40,60],null,70,false);
scenario(0,[30,100],null,130,false);
scenario(150,[140],null,0,true);
scenario(0,[90],0,0,true);
scenario(0,[140,60],0,80,false);
{const g=make();g.p.cash=10;g.charge(70,[],'消毒','end');assert(!g.p.alive);assert.equal(g.s.players.reduce((n,q)=>n+q.bankIn,0),0);count++;}
{const g=make();const p=g.p,others=g.s.players.filter(q=>q.id!==p.id);p.cash=0;others.slice(1).forEach(q=>{q.cash=0;q.alive=false});g.charge(140,[{id:others[0].id,amount:140}],'競爭資源','end');assert.equal(g.s.phase,'finished');assert.deepEqual(g.s.winners,[others[0].id]);assert.equal(others[0].bankIn,140);count++;}
{const g=make();for(const q of g.s.players)delete q.bankIn;const p=g.p,q=g.s.players.find(q=>q!==p);p.cash=10;g.charge(40,[{id:q.id,amount:40}],'競爭資源','end');assert.equal(q.bankIn,30);count++;}
console.log('PASS bank:',count,'scenarios');
