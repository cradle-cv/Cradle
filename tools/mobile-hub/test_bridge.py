import os,sys,tempfile,threading,io
from pathlib import Path
tmp=tempfile.TemporaryDirectory()
os.environ['LOCALAPPDATA']=tmp.name
sys.path.insert(0,str(Path.cwd()/'public'))
import cradle_bridge as b
from PIL import Image

out=io.BytesIO()
Image.new('RGB',(240,480),'navy').save(out,'PNG')
seen=[]
def ios(path,body=None,token=None,release=False):
 if not path:return {'devices':[dict(id=str(i),name='test') for i in range(3)]}
 if path.endswith('screenshot'):return out.getvalue(),15
 if path.endswith('acquire'):return dict(sessionToken='lease')
 assert token=='lease'
 if not release:seen.append((path,body))
 return {}
def adb(*args):
 if args[0]=='devices':return b'List\nA device\nB device\nC device'
 if 'exec-out' in args:return out.getvalue()
 seen.append(args)
b.ios=ios;b.adb=adb;b.KEY=b.ADB='yes'
b.SITES=('http://127.0.0.1:8099',)
srv=b.ThreadingHTTPServer(('127.0.0.1',0),b.Handler)
b.HOST='127.0.0.1:'+str(srv.server_port)
threading.Thread(target=srv.serve_forever,daemon=True).start()
import urllib.request as req, urllib.error, json as j, types
class requests:
 @staticmethod
 def post(url,headers,json):
  try:r=req.urlopen(req.Request(url,data=j.dumps(json).encode(),headers=headers))
  except urllib.error.HTTPError as e:r=e
  data=r.read()
  return types.SimpleNamespace(ok=r.status==200,status_code=r.status,headers=r.headers,content=data,json=lambda:j.loads(data))
url='http://'+b.HOST
h={'Origin':b.SITES[0],'X-Cradle':b.PIN}
def post(**q):return requests.post(url,headers=h,json=q)
assert requests.post(url,headers=dict(h,Origin='https://other.example'),json={}).status_code==403
assert requests.post(url,headers={'Origin':b.SITES[0],'X-Cradle':'wrong'},json={}).status_code==403
ps=post(op='scan').json()['phones']
assert len(ps)==6
for p in ps:
 r=post(op='frame',id=p['id'])
 assert r.content==out.getvalue()
 q=dict(op='input',id=p['id'],size=[240,480,int(r.headers['X-Version'])])
 assert post(**q,action='up').ok
 assert post(**q,action='tap',point=[.2,.5]).ok
 assert not post(**q,action='unknown').ok
assert len(seen)==12
post(op='scan')
assert not post(**q,action='up').ok
print('PASS mixed 6, auth, stale, tap, swipe')
ps2=post(op='scan').json()['phones']
assert [p['slot'] for p in ps2]==[1,2,3,4,5,6]
orig=b.ios
def rev(path,*args,**kw):
 if not path:return {'devices':[dict(id=str(i),name='iPhone'+str(i)) for i in (2,0,1)]}
 return orig(path,*args,**kw)
b.ios=rev
ps=post(op='scan').json()['phones']
assert [p['name'].strip() for p in ps[:3]]==['iPhone0','iPhone1','iPhone2']
from concurrent.futures import ThreadPoolExecutor
def exercise(p):
 r=post(op='frame',id=p['id'])
 q=dict(op='input',id=p['id'],size=[240,480,int(r.headers['X-Version'])])
 assert post(**q,action='drag',point=[.5,1],end=[.4,0],ms=400).ok
 assert not post(**q,action='drag',point=[2,-1],end=[.4,0],ms=400).ok
 assert not post(**dict(q,size=[480,240,0]),action='down').ok
 assert post(**q,action='text',text='Hello World').ok
 if p['system']=='Android':
  assert not post(**q,action='text',text='hello; echo 1').ok
 else:
  assert post(**q,action='text',text='摇篮').ok
with ThreadPoolExecutor(6) as pool:list(pool.map(exercise,ps))
assert ('-s','C','shell','input','swipe','120','479','96','0','400') in seen
assert ('/2/input/swipe',dict(x1=120,y1=479,x2=96,y2=0,duration=.4,geometryVersion=15)) in seen
print('PASS stable slots, parallel mixed drag + text, reject unsafe android text and out-of-bounds')
