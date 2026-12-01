/* Original synthesized sound effects. No external assets or network calls. */
const Sound=(()=>{
 let ctx=null,master=null,noise=null,enabled=true,volume=.35;
 const key='micropoly-sound-v1';
 try{const v=JSON.parse(localStorage.getItem(key));if(v){enabled=v.enabled!==false;volume=Number.isFinite(v.volume)?Math.max(0,Math.min(1,v.volume)):.35;}}catch{}
 function persist(){try{localStorage.setItem(key,JSON.stringify({enabled,volume}));}catch{}}
 function unlock(){try{if(!enabled)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!ctx){ctx=new AC();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination);noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.35),ctx.sampleRate);const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}if(ctx.state!=='running')ctx.resume().catch(()=>{});}catch{}}
 function tone(t,f,end,d=.13,a=.15,type='sine'){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end||f,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a,t+Math.min(.015,d/3));g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d+.01);}
 function rustle(t,d=.09,a=.13,f=1700,type='bandpass'){const o=ctx.createBufferSource(),g=ctx.createGain(),b=ctx.createBiquadFilter();o.buffer=noise;b.type=type;b.frequency.value=f;b.Q.value=.7;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(b).connect(g).connect(master);o.start(t);o.stop(t+d+.01);}
 function play(name,quick=false){if(!enabled||!volume||!ctx||ctx.state!=='running')return;try{const t=ctx.currentTime+.005, s=quick?.65:1;const n=(f,end,d,a,type,delay=0)=>tone(t+delay*s,f,end,d*s,a,type);const r=(d,a,f,type,delay=0)=>rustle(t+delay*s,d*s,a,f,type);switch(name){
 case 'click': n(420,300,.055,.09,'sine');break;
 case 'dice': r(.10,.16,1900,'bandpass');n(180,100,.075,.10,'triangle');break;
 case 'diceStop': r(.13,.12,850,'lowpass');n(260,135,.13,.13,'triangle');break;
 case 'step': n(630,330,.085,.10,'sine');break;
 case 'water':r(.30,.15,700,'lowpass');n(520,150,.32,.12,'sine');break;
 case 'freeze':n(1550,1050,.22,.065,'sine');n(1050,850,.22,.06,'sine',.09);break;
 case 'station':n(420,760,.15,.12,'sine');n(760,1050,.16,.08,'sine',.10);break;
 case 'card':r(.20,.16,2400,'bandpass');n(280,500,.12,.07,'triangle',.05);break;
 case 'opportunity':n(523,523,.18,.12,'sine');n(784,784,.24,.10,'sine',.09);break;
 case 'fate':n(350,290,.20,.11,'triangle');n(260,210,.24,.09,'sine',.12);break;
 case 'gain':n(660,660,.16,.13,'sine');n(880,880,.23,.12,'sine',.09);break;
 case 'loss':n(350,260,.17,.13,'triangle');n(220,150,.22,.10,'sine',.10);break;
 case 'transfer':n(440,740,.19,.12,'sine');n(740,540,.17,.10,'triangle',.15);break;
 case 'build':n(330,440,.10,.13,'triangle');n(550,660,.18,.11,'sine',.10);break;
 case 'upgrade':n(392,392,.14,.12,'sine');n(523,523,.14,.12,'sine',.09);n(784,784,.25,.12,'sine',.18);break;
 case 'sell':n(520,340,.13,.12,'triangle');n(340,260,.15,.09,'sine',.09);break;
 case 'rank':n(523,523,.15,.12,'sine');n(659,659,.16,.11,'sine',.12);n(880,880,.29,.12,'sine',.24);break;
 case 'bankrupt':n(220,165,.27,.15,'triangle');n(130,75,.35,.10,'sine',.19);break;
 case 'win':for(const [i,f] of [523,659,784,1047].entries())n(f,f,.33,.10,'sine',i*.16);break;
 }}catch{}}
 function setEnabled(v){enabled=!!v;if(master)master.gain.setTargetAtTime(enabled?volume:0,ctx.currentTime,.015);persist();if(enabled)unlock();}
 function setVolume(v){volume=Math.max(0,Math.min(1,Number(v)||0));if(master)master.gain.setTargetAtTime(enabled?volume:0,ctx.currentTime,.015);persist();}
 return {unlock,play,setEnabled,setVolume,get enabled(){return enabled},get volume(){return volume},get state(){return ctx?.state||'uninitialized'}};
})();
