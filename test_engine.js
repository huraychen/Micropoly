const assert=require('node:assert/strict');const Game=require('./engine.js'),C=require('./config.json');let checks=0;
const game=()=>{let g=new Game(C,null,()=>0);g.start();return g;};
function target(g,t){const i=g.s.board.indexOf(t);g.p.pos=(i+39)%40;g.p.choose=false;g.s.phase='move';g.move();}
function inv(g){let s=g.s;for(const p of s.players){assert(p.cash>=0&&p.cash%10===0);assert(p.hold.every(k=>Number.isInteger(k)&&k>=0&&k<=3));if(!p.alive){assert.equal(p.cash,0);assert(!p.hold.some(Boolean));}}for(let t=0;t<24;t++)assert(g.cap(t)<=3);assert.equal(s.players.reduce((n,p)=>n+p.rentIn-p.rentOut,0),0);assert.equal(new Set(s.board).size,40);}
let g=game();target(g,39);let cash=g.p.cash,laps=g.p.laps;g.resolve();assert.equal(g.p.pos,0);assert.equal(g.p.cash,cash);assert.equal(g.p.laps,laps);checks++;
g=game();target(g,37);g.resolve();assert(g.p.choose);g.s.phase='move';let old=g.p.pos;assert(!g.move(0));g.move(6);assert.equal(g.p.pos,(old+6)%40);checks++;
g=game();target(g,38);g.resolve();assert(g.p.skip);g.s.phase='move';g.begin();assert.equal(g.s.phase,'skipped');assert(!g.p.skip);checks++;
g=game();let t=0;target(g,t);g.resolve();assert.equal(g.s.phase,'build');cash=g.p.cash;g.build();assert.equal(g.p.cash,cash-C.env[t].build);assert.equal(g.p.hold[t],1);assert(!g.build());checks++;
g=game();let q=g.s.players.find(p=>p.id!==g.p.id);q.hold[0]=2;target(g,0);cash=q.cash;g.resolve();assert.equal(q.cash,cash+g.rent(0,2));g.build();assert.equal(g.cap(0),3);assert(!g.buildOption());checks++;
g=game();g.p.hold[1]=1;g.p.cash=0;g.charge(50,[],'測試','end');assert.equal(g.s.phase,'debt');let v=g.cost(1,1)-C.sale;g.sell(1);assert.equal(g.p.cash,v-50);assert.equal(g.p.hold[1],0);checks++;
g=game();let a=g.s.players.filter(p=>p.id!==g.p.id);g.p.cash=30;g.charge(100,[{id:a[0].id,amount:40},{id:a[1].id,amount:60}],'rent','end');assert(!g.p.alive);assert.equal(a[0].rentIn+a[1].rentIn,30);inv(g);checks++;
g=game();g.p.pos=39;g.p.laps=4;cash=g.p.cash;g.move();assert.equal(g.p.laps,5);assert.equal(g.p.cash,cash+160);assert.equal(g.s.trigger,g.p.id);g.resolve();while(g.s.phase!=='finished')g.bot();assert.equal(g.s.round,1);assert.equal(g.s.reason,'laps');checks++;
g=game();g.p.cash=0;const others=g.s.players.filter(p=>p.id!==g.p.id);others.slice(1).forEach(p=>{p.alive=false;p.cash=0;});g.charge(10,[],'test','end');assert.equal(g.s.reason,'last');assert.deepEqual(g.s.winners,[others[0].id]);checks++;
for(let t of [24,28]){g=game();target(g,t);const kind=t===24?'O':'D';const e=g.s.event;assert.equal(e.delta,C.cards[kind].find(c=>c.id===e.card).effects[g.p.id]);assert.equal(g.s.decks[kind].length,19);checks++;}
g=game();for(let t=0;t<24;t++){let small=C.env[t].small;assert.deepEqual([0,1,2,3].map(k=>g.rent(t,k)),[0,small,small+80,small+130]);}checks++;
for(let b of C.build){for(let k of [2,3]){g=game();let t=C.env.findIndex(e=>e.build===b);let q=g.s.players.find(p=>p.id!==g.p.id);q.hold[t]=k;target(g,t);let before=q.cash;g.resolve();assert.equal(q.cash-before,g.rent(t,k));inv(g);checks++;}}
let count=0,rounds=0;for(let n=0;n<300;n++){g=new Game(C);g.start('solo',0);let k=0;while(g.s.phase!=='finished'){assert(g.bot());inv(g);if(++k>3000)throw Error('loop');}rounds+=g.s.round;count+=g.s.turns;assert(g.s.winners.length>0);}
console.log(JSON.stringify({scenarioTests:checks,completeBotGames:300,totalTurns:count,averageRounds:rounds/300},null,2));
