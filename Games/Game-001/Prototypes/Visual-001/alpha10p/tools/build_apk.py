import os,struct,hashlib,zlib,zipfile,io,datetime
from pathlib import Path
from struct import pack
def u(*a):return pack('<'+'I'*len(a),*a)
def h(*a):return pack('<'+'H'*len(a),*a)
def pad(b):return b+b'\0'*(-len(b)%4)
def leb(n):return bytes([n]) if n<128 else bytes([128|n%128])+leb(n>>7)
pkg='de.endlessfactory.alpha'
name=pkg+'.MainActivity'
N=0xffffffff
def manifest():
 ns='http://schemas.android.com/apk/res/android'
 attrs={'label':1,'name':3,'exported':16,'minSdkVersion':0x20c,'targetSdkVersion':0x270,'versionCode':0x21b,'versionName':0x21c,'allowBackup':0x280,'hardwareAccelerated':0x2d3,'screenOrientation':0x1e}
 strings=list(attrs)
 def idx(a):
  if a not in strings:strings.append(a)
  return strings.index(a)
 def chunk(t,x,data):return h(t,8+len(x))+u(8+len(x)+len(data))+x+data
 def node(t,d):return chunk(t,u(1,N),d)
 def tag(k,values={},children=b''):
  data=b''
  for a,v in sorted(values.items(), key=lambda p:attrs.get(p[0],0)):
   typ,val=(3,idx(v)) if isinstance(v,str) else (18,N if v else 0) if isinstance(v,bool) else (16,v)
   data+=u(idx(ns) if a in attrs else N,idx(a),val if typ==3 else N,8+(typ<<24),val)
  return node(0x102,u(N,idx(k))+h(20,20,len(values),0,0,0)+data)+children+node(0x103,u(N,idx(k)))
 space=u(idx('android'),idx(ns))
 intent=tag('intent-filter',{},tag('action',{'name':'android.intent.action.MAIN'})+tag('category',{'name':'android.intent.category.LAUNCHER'}))
 activity=tag('activity',{'name':name,'exported':True,'screenOrientation':1},intent)
 app=tag('application',{'label':'Endless Factory Alpha','allowBackup':False,'hardwareAccelerated':True},activity)
 xml=tag('manifest',{'package':pkg,'versionCode':6,'versionName':'10G.1-3.3'},tag('uses-sdk',{'minSdkVersion':26,'targetSdkVersion':34})+tag('uses-permission',{'name':'android.permission.INTERNET'})+app)
 offsets=[];s=b''
 for a in strings:offsets.append(len(s));s+=h(len(a))+a.encode('utf-16le')+h(0)
 pool=chunk(1,u(len(strings),0,0,28+4*len(strings),0),u(*offsets)+pad(s))
 return chunk(3,b'',pool+chunk(0x180,b'',u(*[0x1010000+i for i in attrs.values()]))+node(0x100,space)+xml+node(0x101,space))
def dex():
 A='Landroid/app/Activity;';W='Landroid/webkit/WebView;';S='Landroid/webkit/WebSettings;';M='L'+name.replace('.','/')+';'
 C='Landroid/content/Context;';B='Landroid/os/Bundle;';V='Landroid/view/View;';T='Ljava/lang/String;'
 url='https://alpha.endlessfactory.invalid/'
 R='Landroid/content/res/AssetManager;'; F='Ljava/io/InputStream;'; D='Ljava/io/DataInputStream;'
 methods=[(M,'<init>','V',()),(M,'onCreate','V',(B,)),(A,'<init>','V',()),(A,'onCreate','V',(B,)),(A,'requestWindowFeature','Z',('I',)),(W,'<init>','V',(C,)),(W,'getSettings',S,()),(S,'setJavaScriptEnabled','V',('Z',)),(S,'setDomStorageEnabled','V',('Z',)),(A,'setContentView','V',(V,)),
 (C,'getAssets',R,()),(R,'open',F,(T,)),(D,'<init>','V',(F,)),(D,'readFully','V',('[B',)),(D,'close','V',()),(T,'<init>','V',('[B',T)),(W,'loadDataWithBaseURL','V',(T,T,T,T,T)),(S,'setAllowFileAccess','V',('Z',)),(S,'setAllowContentAccess','V',('Z',))]
 types=sorted({x for a,b,c,d in methods for x in (a,c,*d)})
 short=lambda r,args:''.join('L' if t[0]=='[' else t[0] for t in (r,*args))
 protos=sorted({(c,d) for a,b,c,d in methods})
 strings=sorted(set(types+[url,'index.html','UTF-8','text/html']+[b for a,b,c,d in methods]+[short(*p) for p in protos]))
 si=strings.index;ti=types.index;pi=protos.index
 mids=sorted(methods,key=lambda t:(ti(t[0]),si(t[1]),pi(t[2:])))
 mi=lambda i:mids.index(methods[i])
 so=112;to=so+4*len(strings);po=to+4*len(types);mo=po+12*len(protos);co=mo+8*len(mids);base=co+32
 data=bytearray();off=lambda:base+len(data)
 maps=[(0,1,0),(1,len(strings),so),(2,len(types),to),(3,len(protos),po),(5,len(mids),mo),(6,1,co),(0x2002,len(strings),base)]
 ids=b''
 for x in strings:ids+=u(off());data.extend(leb(len(x))+x.encode()+b'\0')
 data=bytearray(pad(data));args=sorted(set(d for r,d in protos if d));maps.append((0x1001,len(args),off()));ao={():0}
 for d in args:ao[d]=off();data.extend(pad(u(len(d))+h(*map(ti,d))))
 ids+=u(*map(si,types))+b''.join(u(si(short(r,d)),ti(r),ao[d]) for r,d in protos)+b''.join(h(ti(a),pi((r,d)))+u(si(b)) for a,b,r,d in mids)
 def invoke(op,i,*regs):return h(op+(len(regs)<<12),mi(i),sum(r<<(4*k) for k,r in enumerate(regs)))
 def code(n,ins,ops):return h(n,ins,1 if n==1 else 6,0)+u(0,len(ops)//2)+ops
 maps.append((0x2001,2,off()));init=off()
 data.extend(pad(code(1,1,invoke(0x70,2,0)+h(14))))
 create=off()
 def const(reg,string):return h(0x1a+(reg<<8),si(string))
 ops=invoke(0x6f,3,6,7)+h(0x1212)+invoke(0x6e,4,6,2)
 ops+=h(0x22,ti(W))+invoke(0x70,5,0,6)+invoke(0x6e,6,0)+h(0x010c)
 ops+=invoke(0x6e,7,1,2)+invoke(0x6e,8,1,2)+h(0x0212)+invoke(0x6e,17,1,2)+invoke(0x6e,18,1,2)+invoke(0x6e,9,6,0)
 ops+=invoke(0x6e,10,6)+h(0x010c)+const(2,'index.html')+invoke(0x6e,11,1,2)+h(0x010c)
 ops+=h(0x0222,ti(D))+invoke(0x70,12,2,1)+h(0x0314)+u(len(page))+h(0x3323,ti('[B'))
 ops+=invoke(0x6e,13,2,3)+invoke(0x6e,14,2)+h(0x0222,ti(T))+const(4,'UTF-8')+invoke(0x70,15,2,3,4)
 ops+=const(1,url)+const(3,'text/html')+const(5,url)+h(0x0674,mi(16),0,14)
 data.extend(code(8,2,ops));cd=off();maps.append((0x2000,1,cd))
 data.extend(b'\0\0\1\1'+leb(mi(0))+leb(65537)+leb(init)+leb(mi(1))+leb(4)+leb(create))
 ids+=u(ti(M),1,ti(A),0,N,0,cd,0)
 data=bytearray(pad(data));mp=off();maps.append((0x1000,1,mp));data.extend(u(len(maps))+b''.join(u(*m) for m in maps))
 body=u(off(),112,0x12345678,0,0,mp,len(strings),so,len(types),to,len(protos),po,0,0,len(mids),mo,1,co,len(data),base)+ids+data
 assert len(body)+32==off()
 body=hashlib.sha1(body).digest()+body
 return b'dex\n035\0'+u(zlib.adler32(body))+body
from cryptography import x509
from cryptography.hazmat.primitives import serialization as ser,hashes
from cryptography.hazmat.primitives.asymmetric import padding,rsa
def packet(s):return u(len(s))+s
def sha(x):return hashlib.sha256(x).digest()
def build():
 os.umask(0o077)
 import sys
 private=Path(sys.argv[1])
 global page
 page=Path('out/index.html').read_bytes()
 key=ser.load_pem_private_key(private.read_bytes(),None)
 cn=x509.Name([x509.NameAttribute(x509.NameOID.COMMON_NAME,'Endless Factory Alpha Test')])
 crt=x509.CertificateBuilder().subject_name(cn).issuer_name(cn).public_key(key.public_key()).serial_number(1001).not_valid_before(datetime.datetime(2025,1,1)).not_valid_after(datetime.datetime(2055,1,1)).sign(key,hashes.SHA256())
 cert=crt.public_bytes(ser.Encoding.DER)
 pub=key.public_key().public_bytes(ser.Encoding.DER,ser.PublicFormat.SubjectPublicKeyInfo)
 f=io.BytesIO()
 with zipfile.ZipFile(f,'w',zipfile.ZIP_DEFLATED) as z:
  z.writestr('AndroidManifest.xml',manifest())
  z.writestr('classes.dex',dex())
  z.writestr('assets/index.html',page)
 raw=f.getvalue();start=int.from_bytes(raw[-6:-2],'little')
 first,second,third=raw[:start],raw[start:-22],raw[-22:]
 chunks=[sha(b'\xa5'+packet(part[i:i+1048576])) for part in (first,second,third) for i in range(0,len(part),1048576)]
 digest=sha(b'\x5a'+u(len(chunks))+b''.join(chunks))
 alg=u(0x103)
 signed=packet(packet(alg+packet(digest)))+packet(packet(cert))+packet(b'')
 sig=key.sign(signed,padding.PKCS1v15(),hashes.SHA256())
 signer=packet(signed)+packet(packet(alg+packet(sig)))+packet(pub)
 pair=u(0x7109871a)+packet(packet(signer))
 pair=pack('<Q',len(pair))+pair
 length=pack('<Q',len(pair)+24)
 block=length+pair+length+b'APK Sig Block 42'
 apk=first+block+second+third[:16]+u(start+len(block))+third[-2:]
 Path('out/EndlessFactory-Alpha.apk').write_bytes(apk)
 print(len(apk),sha(apk).hex())
if __name__=='__main__':build()
