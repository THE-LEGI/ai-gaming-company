"""Offline cross-version test. Pass build 3 APK and the candidate HTML. Never publishes."""
import base64, hashlib, json, os, re, sys, zipfile
from pathlib import Path
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import padding,rsa
from playwright.sync_api import sync_playwright
apk,game=sys.argv[1:]
host=zipfile.ZipFile(apk).read('assets/index.html').decode()
data=Path(game).read_bytes()
key=rsa.generate_private_key(public_exponent=65537,key_size=2048)
pub=base64.b64encode(key.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
host,count=re.subn(',pub="[a-zA-Z0-9+/=]+",C=AlphaChannel;',',pub="'+pub+'",C=AlphaChannel;',host)
assert count==1
payload=json.dumps(dict(channel='ef-alpha',shell=1,build=2,label='offline-test',notes='Test',size=len(data),sha256=hashlib.sha256(data).hexdigest(),commit='a'*40,path='alpha10/EF-Alpha10G.html'))
sig=key.sign(payload.encode(),padding.PKCS1v15(),hashes.SHA256())
feed=json.dumps(dict(payload=payload,signature=base64.b64encode(sig).decode()))
origin='https://alpha.endlessfactory.invalid/'
offline=False
def serve(r):
 url=r.request.url
 if url==origin:return r.fulfill(body=host,content_type='text/html')
 if not offline and url.startswith('https://raw.githubusercontent.com/THE-LEGI/ai-gaming-company/'):
  if url.endswith('latest.json'):body=feed
  elif url.endswith('EF-Alpha10G.html'):body=data
  else:return r.abort()
  return r.fulfill(body=body,headers={'Access-Control-Allow-Origin':'*'})
 return r.abort()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
 errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.route('**/*',serve)
 page.add_init_script("if(window===top)localStorage.setItem('ef-platform-last',String(Date.now()))")
 page.set_default_timeout(90000)
 page.goto(origin,wait_until='commit')
 f=page.frame_locator('#play')
 f.locator('[data-v="build:sawmill"]').first.tap()
 f.get_by_text('Baufortschritt',exact=True).first.wait_for()
 print('Build 3 sawmill project started')
 page.evaluate('check(false)')
 print(page.locator('#modal').inner_text()[:180])
 page.get_by_text('Jetzt aktualisieren',exact=True).click()
 def saved():
  page.wait_for_function("""()=>{const f=document.querySelector('#play').contentWindow;return f.saveForAlphaUpdate && f.saveForAlphaUpdate() && JSON.parse(localStorage.getItem(current.slot+'-save'))?.g10?.identity}""",polling=1000)
  return page.evaluate("JSON.parse(localStorage.getItem(current.slot+'-save'))")
 page.wait_for_function("()=>current.build===2")
 f.locator('[data-v^="house:"]').first.wait_for(state='attached')
 new=saved()
 old=page.evaluate("JSON.parse(localStorage.getItem('ef-alpha10-save'))")
 assert old['g10']['world']==new['g10']['world']
 for k,v in old['g10']['places'].items():assert new['g10']['places'][k]==v
 assert 'sawmill' in json.dumps(new['economy']) and new['g10']['clock']
 print('Upgrade, world, places, sawmill, clock, household controls and identity present')
 offline=True
 page.reload(wait_until='commit')
 f.locator('[data-v^="house:"]').first.wait_for(state='attached')
 again=saved()
 assert again['g10']['identity']==new['g10']['identity']
 assert again['g10']['clock']['founded']==new['g10']['clock']['founded']
 print('Offline reload retained identity and world origin')
 page.evaluate('confirmBack()')
 page.get_by_text('Vorherigen Stand öffnen',exact=True).click()
 f.locator('#vnav').wait_for()
 assert page.evaluate('current.build===1 && current.slot==="ef-alpha10"')
 assert not errors,errors
 print('Previous shell game and save slot restored, no page errors')
 b.close()
