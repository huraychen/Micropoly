/* Micropoly alpha — pure turn-based rules, independent of the UI. */
class MicrobeGame {
  constructor(config,state=null,rng=Math.random){this.c=config;this.rng=rng;this.s=state;}
  shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(this.rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  deck(){return this.shuffle(Array.from({length:20},(_,i)=>i%10));}
  start(mode='hotseat',human=0){const board=this.c.board.slice();this.s={schema:1,version:this.c.version,mode,human,board,order:this.shuffle([0,1,2,3]),players:this.c.roles.map((_,i)=>({id:i,cash:this.c.start,pos:0,laps:0,alive:true,choose:false,skip:false,hold:Array(24).fill(0),rentIn:0,rentOut:0,bankIn:0,builds:0,upgrades:0,sales:0})),decks:{O:this.deck(),D:this.deck()},round:1,seat:0,phase:'move',trigger:null,reason:null,debt:null,event:null,last:null,log:[],turns:0};this.log('遊戲開始，行動順序：'+this.s.order.map(i=>this.c.roles[i].short).join(' → '));this.begin();return this.s;}
  get p(){return this.s.players[this.s.order[this.s.seat]];}
  get tile(){return this.s.board[this.p.pos];}
  get ai(){return this.s.mode==='solo'&&this.p.id!==this.s.human;}
  name(p){return this.c.roles[typeof p==='number'?p:p.id].short;}
  log(text){this.s.log.push({round:this.s.round,text});}
  cost(t,k){return k?this.c.env[t].build+(k>=2?this.c.up[0]:0)+(k===3?this.c.up[1]:0):0;}
  rent(t,k){return k===0?0:this.c.env[t].small+(k>=2?this.c.rentIncrement[0]:0)+(k>=3?this.c.rentIncrement[1]:0);}
  asset(p){return p.cash+p.hold.reduce((sum,k,t)=>sum+this.cost(t,k),0);}
  cap(t){return this.s.players.reduce((sum,p)=>sum+p.hold[t],0);}
  opposing(p,t){return t>=24?0:this.s.players.reduce((n,q)=>n+(q.id!==p.id&&q.alive?this.rent(t,q.hold[t]):0),0);}
  label(t){return t<24?this.c.env[t].name:t<28?'機會':t<32?'命運':t<34?'消毒處理區':t<36?'乾旱格':({36:'起點',37:'傳播驛站',38:'冷凍櫃',39:'水流返回'})[t];}
  begin(){if(this.s.phase==='finished')return;this.s.turns++;this.s.event=null;this.s.last=null;this.s.debt=null;if(this.p.skip){this.p.skip=false;this.s.phase='skipped';this.log(`${this.name(this.p)} 因冷凍櫃跳過本次行動。`);}else this.s.phase='move';}
  move(step){if(this.s.phase!=='move')return false;const p=this.p;const chosen=p.choose;if(chosen&&(!Number.isInteger(step)||step<1||step>6))return false;const d=chosen?step:Math.floor(this.rng()*6)+1;p.choose=false;const from=p.pos;const crossed=from+d>=40;this.s.last={d,from,to:(from+d)%40,chosen};if(crossed){p.laps++;p.cash+=this.c.lap;this.log(`${this.name(p)} 完成第 ${p.laps} 圈，+${this.c.lap}R。`);if(p.laps===this.c.targetLaps&&this.s.trigger===null){this.s.trigger=p.id;this.log('五圈終局觸發：本輪剩餘玩家完成行動，不再建設或升級。');}}p.pos=(from+d)%40;const t=this.tile;this.log(`${this.name(p)} ${chosen?'選擇':'擲出'} ${d}，抵達${this.label(t)}。`);
    let e={tile:t,title:this.label(t),delta:0,kind:'special',body:''};
    if(t<24){e.kind='env';e.delta=this.c.env[t].effects[p.id];e.body='先結算環境效果，再支付競爭資源。';}
    else if(t<32){const kind=t<28?'O':'D';if(!this.s.decks[kind].length)this.s.decks[kind]=this.deck();const ix=this.s.decks[kind].shift();const card=this.c.cards[kind][ix];e={...e,kind,card:card.id,title:card.title,delta:card.effects[p.id],positive:card.positive,effects:card.effects};}
    else if(t<34){e.delta=-this.c.penalty[0];e.body='消毒造成資源損失。';}
    else if(t<36){e.delta=-this.c.penalty[1];e.body='乾旱造成資源損失。';}
    else if(t===37)e.body='下一次移動可直接選擇 1～6 格。';
    else if(t===38)e.body='跳過下一次自己的行動。';
    else if(t===39)e.body='直接回到起點，不增加圈數、不發放起點獎勵。';
    else e.body='已抵達起點；正常完成一圈的獎勵已結算。';
    this.s.event=e;this.s.phase='resolve';return true;
  }
  resolve(){if(this.s.phase!=='resolve')return false;const e=this.s.event,p=this.p;let next=e.kind==='env'?'rent':'end';if(e.tile===37)p.choose=true;if(e.tile===38)p.skip=true;if(e.tile===39){p.pos=0;this.log(`${this.name(p)} 水流返回起點（無獎勵、不計圈）。`);}if(e.delta>0){p.cash+=e.delta;this.log(`${this.name(p)} ${e.title} +${e.delta}R。`);}if(e.delta<0){this.charge(-e.delta,[],e.title,next);return true;}this.after(next);return true;}
  charge(amount,dues,cause,next){if(!amount){this.after(next);return;}this.s.debt={amount,dues,cause,next};if(this.p.cash<amount&&this.p.hold.some(Boolean)){this.s.phase='debt';return;}this.pay();}
  pay(){const debt=this.s.debt,p=this.p;if(!debt)return;const pay=Math.min(p.cash,debt.amount);if(pay<debt.amount&&p.hold.some(Boolean))throw Error('must liquidate');if(debt.dues.length){const amounts=debt.dues.map(q=>Math.floor(pay*q.amount/debt.amount/10)*10);let left=pay-amounts.reduce((a,b)=>a+b,0);const order=debt.dues.map((_,i)=>i).sort((a,b)=>this.s.order.indexOf(debt.dues[a].id)-this.s.order.indexOf(debt.dues[b].id));for(const i of order){if(left>=10&&amounts[i]<debt.dues[i].amount){amounts[i]+=10;left-=10;}}for(let i=0;i<amounts.length;i++){const q=this.s.players[debt.dues[i].id],a=amounts[i];const shortfall=debt.dues[i].amount-a;q.cash+=a;q.rentIn+=a;p.rentOut+=a;this.log(`${this.name(p)} → ${this.name(q)} 競爭資源 ${a}R。`);if(shortfall>0){q.cash+=shortfall;q.bankIn=(q.bankIn||0)+shortfall;this.log(`資源銀行 → ${this.name(q)} 破產欠款補償 ${shortfall}R。`);}}}
    else this.log(`${this.name(p)} ${debt.cause} −${pay}R。`);p.cash-=pay;this.s.debt=null;if(pay<debt.amount){if(p.hold.some(Boolean))throw Error('must liquidate');p.alive=false;this.log(`${this.name(p)} 資源不足，破產淘汰。`);if(this.s.players.filter(q=>q.alive).length<=1){this.finish('last');return;}this.s.phase='end';return;}this.after(debt.next);}
  // A living owner may release a whole holding between atomic actions, even out of turn.
  abandon(id,t){if(!this.s||this.s.phase==='finished'||!Number.isInteger(id)||id<0||id>=4||!Number.isInteger(t)||t<0||t>=24)return false;const p=this.s.players[id];if(!p.alive||!p.hold[t])return false;const forced=this.s.phase==='debt'&&p.id===this.p.id,k=p.hold[t],amount=this.cost(t,k)-this.c.sale;p.hold[t]=0;p.cash+=amount;p.sales++;this.log(`${this.name(p)} ${forced?'出售':'主動放棄'} ${this.c.env[t].name}（族群數 ${k}），取得 ${amount}R。`);if(forced&&(p.cash>=this.s.debt.amount||!p.hold.some(Boolean)))this.pay();return true;}
  sell(t){if(this.s.phase!=='debt')return false;return this.abandon(this.p.id,t);}
  after(next){if(next==='rent'){const t=this.s.event.tile;const dues=this.s.players.filter(q=>q.id!==this.p.id&&q.alive&&q.hold[t]).map(q=>({id:q.id,amount:this.rent(t,q.hold[t])}));this.charge(dues.reduce((a,q)=>a+q.amount,0),dues,'競爭資源','build');return;}if(next==='build'&&this.buildOption())this.s.phase='build';else this.s.phase='end';}
  buildOption(){const t=this.tile,p=this.p;if(t>=24||!p.alive||this.s.trigger!==null||this.cap(t)>=3||p.hold[t]>=3)return null;const k=p.hold[t],fee=this.cost(t,k+1)-this.cost(t,k);return{t,k,fee,affordable:p.cash>=fee};}
  build(){if(this.s.phase!=='build')return false;const o=this.buildOption();if(!o||!o.affordable)return false;const p=this.p;p.cash-=o.fee;p.hold[o.t]++;if(o.k)p.upgrades++;else p.builds++;this.log(`${this.name(p)} ${o.k?'升級':'建立'} ${this.c.env[o.t].name} 至族群數 ${o.k+1}，−${o.fee}R。`);this.s.phase='end';return true;}
  pass(){if(this.s.phase==='build'){this.s.phase='end';return true;}return false;}
  end(){if(!['end','skipped'].includes(this.s.phase))return false;let i=this.s.seat+1;while(i<4&&!this.s.players[this.s.order[i]].alive)i++;if(i>=4){if(this.s.trigger!==null){this.finish('laps');return true;}this.s.round++;i=0;while(i<4&&!this.s.players[this.s.order[i]].alive)i++;}this.s.seat=i;this.begin();return true;}
  finish(reason){this.s.reason=reason;this.s.phase='finished';const alive=this.s.players.filter(p=>p.alive),best=Math.max(...alive.map(p=>this.asset(p)));this.s.winners=alive.filter(p=>this.asset(p)===best).map(p=>p.id);this.log('遊戲結束：'+this.s.winners.map(i=>this.name(i)).join('、')+' 獲勝。');}
  reserve(p){const risk=[];for(let d=1;d<=6;d++){let t=this.s.board[(p.pos+d)%40],r=0;if(t<24)r=this.opposing(p,t)+Math.max(0,-this.c.env[t].effects[p.id]);else if(t>=32&&t<34)r=this.c.penalty[0];else if(t>=34&&t<36)r=this.c.penalty[1];else if(t>=28&&t<32)r=Math.max(0,-Math.min(...this.c.D.map(a=>a[p.id])));risk.push(r);}return Math.min(360,Math.max(180,180+10*Math.round((risk.reduce((a,b)=>a+b,0)/6+Math.max(...risk)/2)/10)));}
  opportunity(p,t){if(t>=24||this.cap(t)>=3)return null;const k=p.hold[t],fee=this.cost(t,k+1)-this.cost(t,k),alive=this.s.players.filter(q=>q.alive),visits=Math.max(0,5-Math.max(...alive.map(q=>q.laps)))/3.5*(alive.length-1);return{fee,gain:(this.rent(t,k+1)-this.rent(t,k))*visits,k};}
  chooseStep(p){let best=-Infinity,step=1;const buf=this.reserve(p);for(let d=1;d<=6;d++){const n=(p.pos+d)%40,t=this.s.board[n],bonus=p.pos+d>=40?this.c.lap:0;let score=2*d+bonus;if(t<24){score+=this.c.env[t].effects[p.id]-this.opposing(p,t);const o=this.opportunity(p,t);if(o&&p.cash+bonus-o.fee>=buf)score+=Math.min(50,o.gain*.18);}else if(t<32){const a=t<28?this.c.O:this.c.D;score+=a.reduce((v,row)=>v+row[p.id],0)/10;}else if(t<34)score-=this.c.penalty[0];else if(t<36)score-=this.c.penalty[1];else if(t===38)score-=50;else if(t===39)score-=140+2*n;else if(t===37)score+=25;score=Math.round(score*10)/10;if(score>=best){best=score;step=d;}}return step;}
  chooseSale(p){const candidates=p.hold.map((k,t)=>({k,t})).filter(o=>o.k);const near=t=>Math.min(...this.s.players.filter(q=>q.alive&&q.id!==p.id).map(q=>(this.s.board.indexOf(t)-q.pos+40)%40),40);candidates.sort((a,b)=>this.rent(a.t,a.k)/(this.cost(a.t,a.k)-this.c.sale)-this.rent(b.t,b.k)/(this.cost(b.t,b.k)-this.c.sale)||near(b.t)-near(a.t)||a.t-b.t);return candidates[0]?.t;}
  bot(){switch(this.s.phase){case'move':return this.move(this.p.choose?this.chooseStep(this.p):undefined);case'resolve':return this.resolve();case'debt':return this.sell(this.chooseSale(this.p));case'build':{const o=this.opportunity(this.p,this.tile),threshold=o.k?60:Math.min(60,.35*o.fee);return o.gain>=threshold&&this.p.cash-o.fee>=this.reserve(this.p)?this.build():this.pass();}case'end':case'skipped':return this.end();default:return false;}}
}
if(typeof module!=='undefined')module.exports=MicrobeGame;
