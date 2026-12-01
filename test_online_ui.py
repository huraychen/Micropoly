from pathlib import Path
import json, subprocess, urllib.request, urllib.error, time, os
from playwright.sync_api import sync_playwright
p=Path(__file__).parent
server=subprocess.Popen(['node','server.js'],cwd=p,env={**os.environ,'PORT':'38971'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
try:
 print(server.stdout.readline().strip(),flush=True)
 base='http://127.0.0.1:38971'; html=(p/'index.html').read_text(); errors=[]
 def bridge(url, method, headers, data):
  req=urllib.request.Request(url,data=data.encode() if data is not None else None,headers=headers,method=method)
  try: resp=urllib.request.urlopen(req,timeout=5)
  except urllib.error.HTTPError as e: resp=e
  return {'status':resp.status,'data':json.loads(resp.read())}
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']); pages=[]
  def page_new(saved=None):
   c=b.new_context(viewport={'width':1366,'height':768},reduced_motion='reduce');pg=c.new_page();pg.on('pageerror',lambda e: errors.append(str(e)));pg.expose_function('httpBridge',bridge)
   prefix='<script>window.kv='+json.dumps(saved or {})+";Object.defineProperty(window,'localStorage',{value:{getItem:k=>window.kv[k]??null,setItem:(k,v)=>window.kv[k]=String(v),removeItem:k=>delete window.kv[k]}});window.fetch=async(u,o={})=>{let x=await window.httpBridge(u,o.method||'GET',o.headers||{},o.body??null);return {ok:x.status>=200&&x.status<300,status:x.status,json:async()=>x.data};};</script>"
   pg.set_content(prefix+html,wait_until='domcontentloaded');pg.wait_for_selector('#setup[open]',timeout=7000);pg.check('input[value=online]');pg.click('#startBtn');pg.wait_for_selector('#roomDialog[open]');pg.locator('.room-server summary').click();pg.fill('#roomServer',base);return pg
  for i in range(4):pages.append(page_new())
  a=pages[0];a.click('#roomCreate');a.wait_for_selector('#roomLobby:visible',timeout=7000);code=a.locator('#roomLobbyCode').inner_text();print('room',code,flush=True)
  for pg in pages[1:]:
   pg.fill('#roomCode',code);pg.click('#roomJoin');pg.wait_for_selector('#roomLobby:visible',timeout=7000)
  a.wait_for_function("document.querySelector('#roomStart').disabled===false",timeout=8000);a.screenshot(path='/mnt/data/Micropoly_Alpha071_lobby.png');a.click('#roomStart');
  for pg in pages: pg.wait_for_function("game?.s?.mode==='online' && online?.rev===0 && !online.busy",timeout=8000)
  actor=a.evaluate('game.p.id');current=pages[actor];assert current.locator('[data-action=roll]').is_enabled();assert pages[(actor+1)%4].locator('[data-action=roll]').is_disabled();current.click('[data-action=roll]');
  for pg in pages: pg.wait_for_function('online.rev===1 && !online.busy && !animating',timeout=10000)
  state=a.evaluate('JSON.stringify(game.s)');assert all(pg.evaluate('JSON.stringify(game.s)')==state for pg in pages);current.click('[data-action=resolve]');
  for pg in pages: pg.wait_for_function('online.rev===2 && !online.busy && !animating',timeout=10000)
  assert all(pg.evaluate('game.s.phase')==a.evaluate('game.s.phase') for pg in pages);a.screenshot(path='/mnt/data/Micropoly_Alpha071_preview.png');
  # Reload one browser; its locally stored room token resumes its original role.
  saved=pages[1].evaluate('window.kv');pages[1].close();re=page_new(saved);re.click('#roomResume');re.wait_for_function('game?.s?.mode==="online" && online.rev===2 && online.role===1 && !online.busy',timeout=10000)
  assert re.evaluate('JSON.stringify(game.s)')==a.evaluate('JSON.stringify(game.s)');assert not errors,errors
  print('PASS: four browser contexts, lobby, role controls, move and resolve synchronization, reload/reconnect, no page errors.',flush=True);b.close()
finally:
 server.terminate();server.wait(timeout=5)
