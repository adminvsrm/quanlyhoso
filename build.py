from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import hashlib,base64
root=Path(__file__).parent
ext=root/'extension'
def read(n):return (ext/n).read_text(encoding='utf8')
js=read('app.js')
sha=base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
html=read('index.html').replace("script-src 'self'",f"script-src 'sha256-{sha}'").replace('<link rel="stylesheet" href="ui.css">','<style>'+read('ui.css')+'</style>').replace('<script src="app.js"></script>','<script>'+js+'</script>')
(root/'HoSo.html').write_bytes(html.encode())
(root/"index.html").write_bytes(html.encode())
with ZipFile(root/'HoSo-Chrome.zip','w',ZIP_DEFLATED) as z:
 for p in ext.iterdir():z.write(p,p.name)
with ZipFile(root/'HoSo-Windows.zip','w',ZIP_DEFLATED) as z:
 for p in [root/'HoSo.html',root/'README.md',*(root/'windows').iterdir()]:
  if p.is_file():z.write(p,p.name)
