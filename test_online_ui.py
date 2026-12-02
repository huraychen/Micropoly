from pathlib import Path
import json, subprocess, urllib.request, urllib.error, os
from playwright.sync_api import sync_playwright
p=Path(__file__).parent
server=subprocess.Popen(['node','server.js'],cwd=p,env={**os.environ,'PORT':'38971','NODE_ENV':'test','MICROPOLY_TEST_DELAY':'0.5'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
try:
 print(server.stdout.readline().strip(),flush=True)
 base='http://127.0.0.1:38971'; html=(p/'index.html').read_text(); errors=[]
 def bridge(url,method,headers,data):
  req=urllib.request.Request(url,data=data.encode() if data is not None else None,headers=headers,method=method)
  try: resp=urllib.request.urlopen(req,timeout=5)
  except urllib.error.HTTPError as e: resp=e
  return {'status':resp.status,'data':json.loads(resp.read())}
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
  def page_new(saved=None,online=True):
   c=browser.new_context(viewport={'width':1366,'height':768},reduced_motion='reduce');pg=c.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.expose_function('httpBridge',bridge)
   prefix='<script>window.kv='+json.dumps(saved or {})+";Object.defineProperty(window,'localStorage',{value:{getItem:k=>window.kv[k]??null,setItem:(k,v)=>window.kv[k]=String(v),removeItem:k=>delete window.kv[k]}});window.fetch=async(u,o={})=>{let x=await window.httpBridge(u,o.method||'GET',o.headers||{},o.body??null);return {ok:x.status>=200&&x.status<300,status:x.status,json:async()=>x.data};};</script>"
   pg.set_content(prefix+html,wait_until='domcontentloaded');pg.wait_for_selector('#setup[open]',timeout=10000)
   if online:
    pg.check('input[value=online]');pg.click('#startBtn');pg.wait_for_selector('#roomDialog[open]');pg.locator('.room-server summary').click();pg.fill('#roomServer',base)
   return pg
  a,b,v=page_new(),page_new(),page_new();a.click('#roomCreate');a.wait_for_selector('#roomLobby:visible');code=a.locator('#roomLobbyCode').inner_text();b.fill('#roomCode',code);b.click('#roomJoin');b.wait_for_selector('#roomLobby:visible');v.fill('#roomCode',code);v.click('#roomWatch');v.wait_for_selector('#roomLobby:visible');a.wait_for_function('online.members.length===2&&online.spectators===1');a.click('#roomFill');a.wait_for_function('online.bots.length===2&&!online.busy');assert '2 電腦' in a.locator('#roomCount').inner_text();assert v.locator('#roomStart').is_hidden();a.screenshot(path='/mnt/data/Micropoly_Alpha072_lobby.png');a.click('#roomStart');
  for pg in [a,b,v]:
   pg.wait_for_function('game?.s?.mode==="online"');pg.locator('[data-speed="4"]').click(timeout=15000)
  # Wait for server bots and automatic skipped/end transitions until a human's move.
  a.wait_for_function('game?.s?.phase==="move" && game.p.id<2 && !online.busy && !animating && online.rev===online.latestRev',timeout=35000)
  actor=a.evaluate('game.p.id');current=[a,b][actor];current.wait_for_function('onlineCanAct()&&game.s.phase==="move"&&!animating',timeout=20000);v.wait_for_function('game.s.phase==="move"&&game.p.id<2&&!animating&&!online.busy',timeout=20000);assert v.locator('[data-action=roll]').is_disabled();assert v.locator('[data-abandon-player]:enabled').count()==0;assert '觀戰' in v.locator('#onlineStatus').inner_text();v.screenshot(path='/mnt/data/Micropoly_Alpha072_spectator.png');before=current.evaluate('online.rev');current.click('[data-action=roll]');current.wait_for_function(f'online.rev>{before}&&!online.busy&&!animating');current.click('[data-action=resolve]');current.wait_for_function('!online.busy&&!animating');
  while current.evaluate('game.p.id===online.role&&["build","debt"].includes(game.s.phase)&&onlineCanAct()'):
   current.locator('[data-action=pass], [data-action=sell]').first.click();current.wait_for_function('!online.busy&&!animating')
  current.wait_for_function('game.p.id!==online.role||game.s.phase==="finished"',timeout=25000);assert current.locator('[data-action=end]').count()==0;assert v.locator('[data-action=end]').count()==0
  # Observe after game starts, then leave explicitly.
  late=page_new();late.fill('#roomCode',code);late.click('#roomWatch');late.wait_for_function('online?.spectator&&game?.s?.mode==="online"');late.click('#onlineExit');late.wait_for_selector('#setup[open]');
  # Local handoff including skipped turn (no visible end button).
  local=page_new(online=False);local.click('#startBtn');local.evaluate('game.s.phase="end";render()');old=local.evaluate('game.p.id');assert local.locator('[data-action=end]').count()==0;local.wait_for_function(f'game.p.id!=={old}');local.evaluate('game.s.phase="skipped";render()');old=local.evaluate('game.p.id');assert local.locator('[data-action=end]').count()==0;local.wait_for_function(f'game.p.id!=={old}');
  assert not errors,errors
  print('PASS browser: 2 human + 2 bots, spectator before and after start, no spectator controls, automatic remote/local handoff, spectator exit; no page errors.',flush=True);browser.close()
finally:
 server.terminate();server.wait(timeout=5)
