/* Original background score; separate channel from event sounds. */
const Music=(()=>{
 const key='micropoly-music-v1';
 let enabled=true,volume=.22,ctx=null,gain=null,buffer=null,source=null,loading=null,activated=false;
 try{const v=JSON.parse(localStorage.getItem(key));if(v){enabled=v.enabled!==false;volume=Number.isFinite(v.volume)?Math.max(0,Math.min(1,v.volume)):.22;}}catch{}
 function persist(){try{localStorage.setItem(key,JSON.stringify({enabled,volume}));}catch{}}
 function syncGain(){if(gain)gain.gain.setTargetAtTime(enabled&&!document.hidden?volume:0,ctx.currentTime,.045);}
 function start(){if(!ctx||!buffer||source||!enabled)return;source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.loopStart=0;source.loopEnd=buffer.duration;source.connect(gain);source.start();syncGain();}
 function unlock(){if(!enabled)return Promise.resolve(false);try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return Promise.resolve(false);
  if(!ctx){ctx=new AC();gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination);}
  activated=true;
  // Resume synchronously from a user gesture, before asynchronous decoding.
  const resumed=ctx.resume().catch(()=>{});
  if(!loading){const bytes=Uint8Array.from(atob(MUSIC_BASE64),c=>c.charCodeAt(0));loading=ctx.decodeAudioData(bytes.buffer).then(b=>{buffer=b;return b;}).catch(e=>{loading=null;return null;});}
  return Promise.all([resumed,loading]).then(()=>{if(enabled){start();syncGain();}return !!source&&ctx.state==='running';});
 }catch{return Promise.resolve(false);}}
 function setEnabled(v){enabled=!!v;persist();syncGain();if(enabled)return unlock();return Promise.resolve(false);}
 function setVolume(v){volume=Math.max(0,Math.min(1,Number(v)||0));persist();syncGain();}
 document.addEventListener('visibilitychange',()=>{syncGain();if(!document.hidden&&activated&&enabled&&ctx?.state!=='running')ctx?.resume().catch(()=>{});});
 return {unlock,setEnabled,setVolume,get enabled(){return enabled},get volume(){return volume},get state(){return ctx?.state||'uninitialized'},get playing(){return !!source&&enabled&&ctx?.state==='running'&&!document.hidden&&volume>0},get duration(){return buffer?.duration||0},get looping(){return !!source?.loop},get effectiveGain(){return gain?.gain.value||0}};
})();
