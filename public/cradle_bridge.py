"""Cradle local bridge. Python 3.9+. No external Python packages."""
import hashlib, os, time, re, webbrowser, sys
import getpass, json, secrets, shutil, struct, subprocess, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, build_opener, ProxyHandler, HTTPRedirectHandler
from urllib.parse import quote
from pathlib import Path

HOST = '127.0.0.1:18763'
SITES = ('https://www.cradle.art', 'https://cradle.art')
PIN = secrets.token_hex(8)
KEY = ''
ROOT=Path(__file__).resolve().parent
def tool(name):
    for folder in [ROOT/'mirror', *ROOT.glob('mirror/scrcpy-win64-*'), *ROOT.glob('scrcpy-win64-*'), ROOT/'platform-tools']:
        path=folder/(name+'.exe')
        if path.is_file():
            return str(path)
    return shutil.which(name)
SCRCPY=tool('scrcpy')
ADB = tool('adb') or next((str(p) for p in Path(__file__).resolve().parent.glob('platform-tools/adb*') if p.name in ('adb','adb.exe')), None)
devices = {}
slots={}
state=Path(os.getenv('LOCALAPPDATA',str(Path.home())))/'CradleHub'/'slots.json'
try:
    slots={int(i):v for i,v in json.loads(state.read_text()).items() if 1<=int(i)<=6}
except (ValueError,OSError,AttributeError):
    pass
mirrors={}
def open_preview(serial,slot):
    if not SCRCPY: raise ValueError()
    with lock:
        existing=mirrors.get(serial)
        if existing and existing.poll() is None: return
        cmd=[SCRCPY,'--serial='+serial,'--window-title=CRADLE %02d'%slot,
             '--no-audio','--max-size=1280','--max-fps=30','--video-bit-rate=4M',
             '--window-borderless','--window-height=640','--window-x='+str(25+(slot-1)*48),
             '--window-y='+str(20+(slot-1)*15)]
        env=dict(os.environ,ADB=ADB)
        child=subprocess.Popen(cmd,env=env,stdin=subprocess.DEVNULL)
        mirrors[serial]=child
    time.sleep(.35)
    if child.poll() is not None: raise ValueError()

frames = {}
lock = threading.Lock()

class LocalOnly(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

def ios(path, body=None, token=None, release=False):
    headers = {'X-API-Key':KEY,'Content-Type':'application/json'}
    if token:
        headers['X-Control-Session'] = token
    req = Request('http://127.0.0.1:17890/api/v1/devices'+path,
                  data=json.dumps(body).encode() if body is not None else None,
                  headers=headers, method='POST' if release else None)
    with build_opener(ProxyHandler({}),LocalOnly()).open(req,timeout=9) as r:
        data = r.read()
        if path.endswith('/screenshot'):
            return data,int(r.headers['X-Screenshot-Geometry-Version'])
        return json.loads(data) if data else {}

def adb(*args):
    return subprocess.check_output([ADB,*args],timeout=10,stderr=subprocess.DEVNULL)

def scan(reset=False):
    found,notes = [],[]
    if KEY:
        try:
            for d in ios('')['devices']:
                if d.get('online') is not False:
                    found.append(('iOS',d['id'],str(d.get('displayName') or d.get('name') or 'iPhone')+' '+str(d.get('connection') or '')))
        except Exception:
            notes.append('请检查 iPhoneMirror 的 API 密钥、端口和读取权限')
    if ADB:
        try:
            for line in adb('devices','-l').decode().splitlines()[1:]:
                fields=line.split()
                if len(fields)<2: continue
                if fields[1]!='device':
                    notes.append('安卓设备离线或尚未允许 USB 调试')
                    continue
                model=next((v[6:] for v in fields if v.startswith('model:')),'Android')
                found.append(('Android',fields[0],model))
        except Exception:
            notes.append('ADB 未能列出设备')
    elif not KEY:
        notes.append('未找到 adb，也未配置 iPhoneMirror')
    if len(found)>6: notes.append('仅显示前六路，请断开多余连接')
    result=[]
    with lock:
        if reset:
            slots.clear()
        devices.clear()
        frames.clear()
        hashes={hashlib.sha256((system+':'+serial).encode()).hexdigest():(system,serial,name) for system,serial,name in found[:6]}
        used={n for n,v in slots.items() if v in hashes}
        available=[i for i in range(1,7) if i not in used]
        available.sort(key=lambda i:i in slots)
        for digest,(system,serial,name) in hashes.items():
            n=next((i for i,v in slots.items() if v==digest),None)
            if n is None:
                n=available.pop(0)
                slots[n]=digest
            ident=secrets.token_hex(12)
            devices[ident]=(system,serial,n)
            result.append(dict(id=ident,slot=n,system=system,name=name,preview=system=='iOS' or bool(SCRCPY)))
        try:
            state.parent.mkdir(exist_ok=True,parents=True)
            tmp=state.with_suffix('.tmp')
            tmp.write_text(json.dumps(slots))
            tmp.replace(state)
        except OSError:
            notes.append('无法在电脑上保存机位编号')
    return dict(version=2,notes=notes,phones=sorted(result,key=lambda p:p['slot']))

def operate(q):
    if q['op']=='scan': return scan(q.get('reset') is True)
    ident=q['id']
    system,serial,slot=devices[ident]
    apple=system=='iOS'
    path='/'+quote(serial,safe='')
    if q['op']=='preview':
        if apple:
            ios(path+'/window/open',release=True)
        else:
            open_preview(serial,slot)
        return {'opened':True}
    if q['op']=='frame':
        data,version=ios(path+'/screenshot') if apple else (adb('-s',serial,'exec-out','screencap','-p'),0)
        if not data.startswith(b'\x89PNG\r\n\x1a\n'): raise ValueError()
        width,height=struct.unpack('>II',data[16:24])
        frames[ident]=(width,height,version)
        return data
    if q['op']!='input': raise ValueError()
    w,h,version=frames[ident]
    if q['size']!=[w,h,version]: raise ValueError()
    act=q['action']
    def point(x,y):
        if not (0<=x<=1 and 0<=y<=1): raise ValueError()
        return round((w-1)*x),round((h-1)*y)
    if act=='tap':
        x,y=point(*q['point'])
        endpoint,body,args='tap',dict(x=x,y=y),['tap',str(x),str(y)]
    elif act=='drag':
        x,y=point(*q['point'])
        a,b=point(*q['end'])
        ms=min(1500,max(90,int(q['ms'])))
        endpoint,body,args='swipe',dict(x1=x,y1=y,x2=a,y2=b,duration=ms/1000),['swipe',*map(str,[x,y,a,b,ms])]
    elif act=='text':
        t=q['text']
        if not isinstance(t,str) or not 1<=len(t)<=180 or not t.isprintable(): raise ValueError()
        if not apple and not re.fullmatch(r'[a-zA-Z0-9 ._@+,-]+',t): raise ValueError()
        endpoint,body,args='text',dict(text=t),['text',t.replace(' ','%s')]
    elif act in ('up','down','left','right'):
        dx,dy={'up':(0,-.25),'down':(0,.25),'left':(-.25,0),'right':(.25,0)}[act]
        x,y=point(.5-dx,.5-dy)
        a,b=point(.5+dx,.5+dy)
        endpoint,body,args='swipe',dict(x1=x,y1=y,x2=a,y2=b,duration=.38),['swipe',*map(str,[x,y,a,b,380])]
    elif act=='home' and not apple:
        args=['keyevent','3']
    elif act=='back' and not apple:
        args=['keyevent','4']
    else: raise ValueError()
    if apple:
        token=ios(path+'/control/acquire',{'durationSeconds':15})['sessionToken']
        try:
            ios(path+'/input/'+endpoint,body if endpoint=='text' else dict(body,geometryVersion=version),token)
        finally:
            ios(path+'/control/release',token=token,release=True)
    else:
        adb('-s',serial,'shell','input',*args)
    return {'sent':True}

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def allowed(self):
        return self.headers.get('Host')==HOST and self.headers.get('Origin') in SITES and self.path=='/'
    def reply(self,status,data=b'',version=0):
        self.send_response(status)
        if self.allowed():
            self.send_header('Access-Control-Allow-Origin',self.headers['Origin'])
            self.send_header('Access-Control-Allow-Methods','POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers','Content-Type,X-Cradle')
            self.send_header('Access-Control-Allow-Private-Network','true')
            self.send_header('Access-Control-Expose-Headers','X-Version')
        self.send_header('X-Version',str(version))
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Type','image/png' if data.startswith(b'\x89PNG') else 'application/json')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_OPTIONS(self):
        self.reply(204 if self.allowed() else 403)
    def do_POST(self):
        if not self.allowed() or not secrets.compare_digest(self.headers.get('X-Cradle','').encode(),PIN.encode()):
            return self.reply(403)
        try:
            length=int(self.headers['Content-Length'])
            if not 0<length<2048: raise ValueError()
            q=json.loads(self.rfile.read(length))
            data=operate(q)
            if isinstance(data,bytes):
                return self.reply(200,data,frames[q['id']][2])
            self.reply(200,json.dumps(data).encode())
        except Exception:
            self.reply(409)

if __name__=='__main__':
    print('CRADLE Mobile Hub 2 | Windows 11 | keep this terminal open.')
    print('Android ADB:',bool(ADB),' / scrcpy:',bool(SCRCPY))
    KEY=getpass.getpass('iPhoneMirror API key (press Enter for Android only): ')
    with ThreadingHTTPServer(('127.0.0.1',18763),Handler) as server:
        print('https://www.cradle.art/qunkong   Pairing code:',PIN,flush=True)
        print('Keep this window open. Ctrl+C to stop.')
        if '--open' in sys.argv:
            webbrowser.open('https://www.cradle.art/qunkong')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            for child in mirrors.values():
                if child.poll() is None:
                    child.terminate()
