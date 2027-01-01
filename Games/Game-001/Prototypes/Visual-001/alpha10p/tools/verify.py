import glob, zipfile, struct, hashlib, io,zlib
from cryptography import x509
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import padding
p="out/EndlessFactory-Alpha.apk"
a=open(p,'rb').read()
def num(a):return int.from_bytes(a,'little')
def unwrap(a):
 l=num(a[:4]);assert len(a)>=4+l
 return a[4:l+4],a[4+l:]
def read(a):
 v,tail=unwrap(a);assert not tail;return v
cd=num(a[-6:-2]);assert a[cd:cd+4]==b'PK\3\4'[:2]+b'\1\2'
assert a[cd-16:cd]==b'APK Sig Block 42'
size=num(a[cd-24:cd-16]);st=cd-size-8
assert num(a[st:st+8])==size and num(a[st+8:st+16])==size-32 and num(a[st+16:st+20])==0x7109871a
data,rest=unwrap(read(read(a[st+20:cd-24])))
sigs,pub=unwrap(rest);sig=read(sigs)
dg,items=unwrap(data);cert,att=unwrap(items)
k=x509.load_der_x509_certificate(read(cert)).public_key()
assert k.public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)==read(pub)
assert num(sig[:4])==num(read(dg)[:4])==259
k.verify(read(sig[4:]),data,padding.PKCS1v15(),hashes.SHA256())
parts=[]
for q in (a[:st],a[cd:-22],a[-22:-6]+st.to_bytes(4,'little')+a[-2:]):
 b=io.BytesIO(q)
 while chunk:=b.read(2**20):parts.append(hashlib.sha256(struct.pack('<BI',165,len(chunk))+chunk).digest())
assert hashlib.sha256(struct.pack('<BI',90,len(parts))+b''.join(parts)).digest()==read(read(dg)[4:])
z=zipfile.ZipFile(p);d=z.read('classes.dex')
assert num(d[8:12])==zlib.adler32(d[12:]) and d[12:32]==hashlib.sha1(d[32:]).digest() and num(d[32:36])==len(d)
assert z.read('assets/index.html')==open('out/index.html','rb').read()
m=z.read('AndroidManifest.xml');assert num(m[4:8])==len(m)
print("APK v2 RSA signature and content digest, DEX checksum, manifest size, bundled HTML match")
# Check each code_item including the activity constructor, even in a signed APK.
index=num(d[52:56])
items=[struct.unpack_from('<HHII',d,index+4+12*i) for i in range(num(d[index:index+4]))]
_,_,count,pos=next(item for item in items if item[0]==0x2001)
assert count==2
for i in range(count):
 pos=(pos+3)&~3
 registers,ins,outs,tries,debug,length=struct.unpack_from('<HHHHII',d,pos)
 assert ins<=registers and (outs<=5 or outs<=registers), (i,registers,ins,outs)
 assert tries==0 and length>0
 pos+=16+2*length
print("DEX method register bounds OK")
