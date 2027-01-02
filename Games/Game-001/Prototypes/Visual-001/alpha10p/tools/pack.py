"""Bundle the baseline or sign a reviewed game update from an immutable Git revision."""
import argparse, base64, json, hashlib, re
from pathlib import Path
from cryptography.hazmat.primitives import serialization as ser, hashes
from cryptography.hazmat.primitives.asymmetric import padding

p=argparse.ArgumentParser()
p.add_argument('game',type=Path)
p.add_argument('--key',type=Path)
p.add_argument('--commit',default='28102279e33e47c0884e174e98ecd71cc572996a')
p.add_argument('--path',default='alpha10/EF-Alpha10G.html')
p.add_argument('--build',type=int,default=1)
p.add_argument('--label',default='10G.1')
p.add_argument('--notes',default='Erste Android-Testversion mit Dorf und Handel.')
args=p.parse_args()
raw=args.game.read_bytes()
html=raw.decode()
if not 0<len(raw)<=16000000 or not re.fullmatch('[a-f0-9]{40}',args.commit) or not re.fullmatch(r'alpha[0-9]+/EF-[a-zA-Z0-9._-]+\.html',args.path):
    p.error('Check path, commit or size')
if args.build<1 or (args.build>1 and not args.key):
    p.error('Check build and signing key')
pub=ser.load_pem_public_key(Path('update-public.pem').read_bytes())
def b64(b):return base64.b64encode(b).decode()
if args.build==1:
    if hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()!='262bfd05330754b2424c1419fdf7698f0c5301a5':
        p.error('Wrong baseline')
    from clarity import improve
    html=improve(html)
    from optimize import optimize
    html=optimize(html)
    key=b64(pub.public_bytes(ser.Encoding.DER,ser.PublicFormat.SubjectPublicKeyInfo))
    host=Path('shell.html').read_text().replace('/*MAP*/',Path('tools/localmap.js').read_text()).replace('/*CHANNEL*/',Path('channel.js').read_text()).replace('/*KEY*/',json.dumps(key))
    Path('out').mkdir(exist_ok=True)
    Path('out/index.html').write_text(host.replace('/*BUNDLE*/',json.dumps(html,ensure_ascii=False).replace('<',r'\u003c')))
if args.key:
    key=ser.load_pem_private_key(args.key.read_bytes(),None)
    payload=json.dumps(dict(channel='ef-alpha',shell=1,build=args.build,label=args.label,notes=args.notes,
        size=len(raw),sha256=hashlib.sha256(raw).hexdigest(),commit=args.commit,path=args.path),separators=(',',':'))
    sig=key.sign(payload.encode(),padding.PKCS1v15(),hashes.SHA256())
    pub.verify(sig,payload.encode(),padding.PKCS1v15(),hashes.SHA256())
    Path('channel/latest.json').write_text(json.dumps(dict(payload=payload,signature=b64(sig)))+'\n')
