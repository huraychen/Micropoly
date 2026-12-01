from pathlib import Path
import base64
p=Path(__file__).parent
s=(p/'template.html').read_text()
for tag,f in [('CSS','style.css'),('CONFIG','config.js'),('ART','art.js'),('ENGINE','engine.js'),('SOUND','sound.js'),('MUSIC','music.js'),('ONLINE','online.js'),('UI','ui.js')]:s=s.replace('/* '+tag+' */',(p/f).read_text())
s=s.replace('/* MUSIC_DATA */', 'const MUSIC_BASE64='+repr(base64.b64encode((p/'Micropoly_Ecosystem_Exploration.mp3').read_bytes()).decode('ascii'))+';')
(p/'index.html').write_text(s)
