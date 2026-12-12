const tau=2*Math.PI,{sin,cos,sqrt,abs}=Math
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const tint=(h,l=68,a=1)=>'hsla('+h+',76%,'+l+'%,'+a+')'
function glow(c,x,y,r,h,a){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,tint(h,74,a));g.addColorStop(.42,tint(h,55,a*.34));g.addColorStop(1,tint(h,40,0))
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
// A luminous dust plate in the same orbital plane as the worlds.
function spiral(){
 const el=canvas(2048,2048),c=el.getContext('2d'),rand=random(287)
 c.globalCompositeOperation='lighter'
 const scatter=()=>rand()+rand()+rand()-1.5
 for(let i=0;i<36000;i++){
  const d=rand(),arm=i%5,a=arm*tau/5+3.75*d+.08*sin(d*14+arm)
  const spread=(37+72*d)*(i%6?1:2.4)
  const x=1024+cos(a)*d*855+scatter()*spread,y=1024+sin(a)*d*855+scatter()*spread
  const hue=d<.17?27+rand()*24:239+sin(d*13+arm)*47+rand()*42
  const fade=Math.min(1,(1-d)*5)*(.72+.28*sin(d*38+arm))
  if(i<3600)glow(c,x,y,28+rand()*130,hue,.032*fade)
  if(i%7===0)glow(c,x,y,4+rand()*23,hue,.16*fade)
  const s=.4+rand()**5*3.6
  c.fillStyle=tint(rand()<.23?37:hue,85,(.13+rand()*.63)*fade)
  c.beginPath();c.arc(x,y,s,0,tau);c.fill()
 }
 glow(c,1024,1024,420,26,.53)
 return el
}
function relief(c,p,r,turn){
 if(r<20)return
 const rand=random(p.seed+44),items=[]
 for(let i=0;i<68;i++){
  const a=(rand()-turn)*tau,b=(rand()-.5)*2.56,s=(.058+rand()**3*.19)*r
  const x=sin(a)*cos(b),y=sin(b),z=cos(a)*cos(b)
  if(z>0)items.push({x,y,z,s,i})
 }
 items.sort((a,b)=>a.z-b.z)
 for(const {x,y,z,s,i} of items){
  const ice=p.terrain===2,lava=p.terrain===3,cloud=p.terrain===1
  const hue=p.hue+([151,34,8,18,-19][p.terrain])+12*sin(i)
  const light=clamp(.52*z-.64*x-.48*y+.25,.13,1)
  c.save();c.translate(x*r,y*r);c.rotate(Math.atan2(x,-y))
  const height=s*sqrt(1-z*z)*(ice?1.6:cloud?.38:1.1)
  c.globalAlpha=clamp((r-20)/44,0,1)
  const oval=(dy,size,color)=>{
   c.fillStyle=color;c.beginPath();c.ellipse(0,dy,size,size*(.12+.78*z),0,0,tau);c.fill()
  }
  oval(s*.08,s*1.23,'#100b225d')
  if(ice){
   for(const side of [-1,1]){
    c.fillStyle=tint(hue,(side===1?96:62)*light)
    c.beginPath();c.moveTo(0,-height-s*.46);c.lineTo(side*s*.65,0);c.lineTo(0,s*.62*z);c.fill()
   }
  }else{
   for(let j=0;j<=12;j++){
    const f=j/12,rad=s*(1-f*(cloud?.58:.76))
    oval(-height*f,rad,tint(hue+f*22,(40+f*26+(j%4===0?22:0))*light))
   }
   if(lava||i%4===0){glow(c,0,-height,s*.95,hue,.7);oval(-height,s*.21,'#ffefbf')}
   if(!cloud&&!lava){
    c.beginPath()
    for(let k=0;k<70;k++){
     const f=k/70,rr=s*(1-.83*f)
     c.lineTo(cos(f*16)*rr,-height*f+sin(f*16)*rr*z*.86)
    }
    c.strokeStyle=tint(hue+30,92,light*.85);c.lineWidth=s*.063;c.stroke()
   }
  }
  c.restore()
 }
}
function sky(){
 const el=canvas(1800,1100),c=el.getContext('2d'),rand=random(71)
 c.fillStyle='#030711';c.fillRect(0,0,1800,1100)
 c.globalCompositeOperation='lighter'
 for(let i=0;i<330;i++){
  const x=rand()*1900,y=940-x*.47+sin(x/220)*82+(rand()+rand()+rand()-1.5)*270
  glow(c,x,y,18+rand()*195,195+70*rand()+30*sin(x/140),.008+rand()*.028)
 }
 for(let i=0;i<13200;i++){
  let x=rand()*1800,y=i<7400?rand()*1100:940-x*.47+sin(x/220)*82+(rand()+rand()+rand()-1.5)*220
  let r=rand()**6*1.55+.28
  c.fillStyle=tint(rand()>.8?38:210,86,.18+.75*rand());c.fillRect(x,y,r,r)
  if(i%110===0)glow(c,x,y,rand()*11+2,202,.48)
 }
 return el
}
// Tileable longitude map, sampled through the visible hemisphere.
function surface(p){
 const rand=random(p.seed+12),grid=Float32Array.from({length:65536},rand)
 function noise(x,y,n){
  x*=n;y*=n;let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
  a*=a*(3-2*a);b*=b*(3-2*b)
  const at=(u,v)=>grid[(u&(n-1))+256*(v&255)]
  return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b
 }
 let map=canvas(768,384),c=map.getContext('2d'),im=c.createImageData(768,384)
 const palette=Array.from({length:256},(_,i)=>{
  let v=i/255,h=p.hue,l=19+73*v,s=75;h-=22
  if(p.terrain===0){if(v>.463){h+=105;l=30+47*v;s=60}if(v>.71){s=10;l=91}}
  if(p.terrain===1){l=32+55*v;s=52;h+=v*31}
  if(p.terrain===2){l=45+50*v;s=44}
  if(p.terrain===3){l=v>.57?60:8+28*v;h+=v>.57?18:0;s=v>.57?99:26}
  if(p.terrain===4){l=26+56*v;s=62;h+=22*v}
  c.fillStyle='hsl('+h+','+s+'%,'+l+'%)';c.fillRect(0,0,1,1);return c.getImageData(0,0,1,1).data
 })
 for(let y=0;y<384;y++)for(let x=0;x<768;x++){
  let u=x/768,v=y/384,f=0
  for(let n=4,k=.51;n<=256;n*=2,k*=.51)f+=k*noise(u,v*.55,n)
  if(p.terrain===1)f=.5+.19*sin(v*85+f*7)+.12*sin(v*186+f*11)+.18*(f-.5)
  if(p.terrain===0&&abs(v-.5)>.41+f*.06)f=.83
  if(p.terrain===3)f=.64-abs(f-.49)*3
  if(p.terrain===4)f+=.08*sin(65*f+v*20)
  im.data.set(palette[clamp(Math.floor(f*255),0,255)],(y*768+x)*4)
 }
 c.putImageData(im,0,0);return map
}
function globe(c,p,map,r,t){
 const h=p.hue
 c.rotate(-.26+.29*sin(p.seed))
 glow(c,0,0,r*1.6,h,.62);glow(c,-r*.75,-r*.48,r*.72,h+85,.6)
 function ring(front){
  if(!p.rings)return
  for(let i=0;i<47;i++){
   if(i===15||i===16||i===38)continue
   let d=r*(1.24+i*.014)
   c.beginPath();c.ellipse(0,0,d,d*.235,0,front?0:Math.PI,front?Math.PI:tau)
   c.lineWidth=Math.max(.45,r*.015);c.strokeStyle=tint(h+25,80,.23+.32*(1+sin(i*1.3))*.5);c.stroke()
  }
 }
 ring(false);c.save();c.beginPath();c.arc(0,0,r,0,tau);c.clip()
 const size=Math.ceil(r*2),shift=(t*.012+p.seed*.037)%1
 for(let i=0;i<size;i++){
  const v=(i+.5)/size*2-1,dx=r*sqrt(1-v*v),sy=clamp(191+Math.asin(v)*121,0,382)
  const start=shift*768,first=Math.min(384,768-start)
  c.drawImage(map,start,sy,first,2,-dx-1,i-r,2*(dx+1)*first/384,1.6)
  if(first<384)c.drawImage(map,0,sy,384-first,2,-dx-1+2*(dx+1)*first/384,i-r,2*(dx+1)*(384-first)/384,1.6)
 }
 const shade=c.createRadialGradient(-.52*r,-.53*r,.04*r,-.42*r,-.44*r,1.56*r)
 ;['#ffffed55','#fff8df08','#080e2022','#020719e6','#010514fc'].forEach((v,i)=>shade.addColorStop([0,.34,.54,.82,1][i],v))
 c.fillStyle=shade;c.fillRect(-r,-r,2*r,2*r)
 const air=c.createRadialGradient(0,0,.82*r,0,0,r)
 air.addColorStop(0,'transparent');air.addColorStop(.86,tint(h,72,.15));air.addColorStop(1,tint(h,88,.65));c.fillStyle=air;c.fillRect(-r,-r,2*r,2*r);c.restore()
 relief(c,p,r,shift+.25);ring(true)
 for(let j=0;j<p.moons;j++){
  let a=t*.23+j*2.3+p.seed,rho=r*(2.12+j*.31)
  if(sin(a)<0&&abs(cos(a)*rho)<r)continue
  c.beginPath();c.arc(cos(a)*rho,sin(a)*rho*.32,r*.083,0,tau);const moon=c.createRadialGradient(cos(a)*rho-r*.04,sin(a)*rho*.32-r*.04,0,cos(a)*rho,sin(a)*rho*.32,r*.089)
  moon.addColorStop(0,'#fff8dc');moon.addColorStop(1,'#382748');c.fillStyle=moon;c.fill()
 }
}
export function fly(canvasEl,state,choose){
 const c=canvasEl.getContext('2d'),bg=sky(),dust=spiral()
 const maps=new Map(),pointers=new Map()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let w,h,yaw=-.28,pitch=.72,dist=64,zoom=64,hits=[],raf,last=0,previous='',drag=false
 let plate,plateAngle=0;let center=[0,0,0],goal=center,hover='',spin=0,focus=0
 function resize(){w=canvasEl.clientWidth;h=canvasEl.clientHeight;const d=Math.min(devicePixelRatio,1.8);canvasEl.width=w*d;canvasEl.height=h*d;c.setTransform(d,0,0,d,0,0);previous=''}
 const ro=new ResizeObserver(resize);ro.observe(canvasEl);resize()
 const pos=i=>{
  if(!i)return [0,0,0]
  const f=i<=12?.32+(i-1)*.046:.36+((i*.618)%1)*.56
  const a=i*tau/5+3.75*f+.08*sin(f*14+i%5)
  return [cos(a)*f*26,sin(i*4)*.68,sin(a)*f*26]
 }
 function draw(ms){
  raf=requestAnimationFrame(draw);if(ms-last<30||!w||!h)return
  const dt=Math.min(.1,(ms-last)/1000);last=ms
  const {list,selected,editing}=state.current,ix=list.findIndex(p=>p.id===selected),key=selected+':'+editing+':'+ix
  if(previous!==key){
   previous=key;goal=pos(Math.max(0,ix))
   zoom=ix<0?Math.max(46,53*h/w):Math.max(5.3,7.5*h/w)*(ix===0?1.14:1)
   pitch=ix<0?.72:.11
  }
  const ease=reduced?1:1-Math.exp(-dt*3.5)
  center=center.map((v,i)=>v+(goal[i]-v)*ease);dist+=(zoom-dist)*ease
  focus+=((ix>=0?1:0)-focus)*ease
  if(!pointers.size&&!reduced)yaw+=dt*(ix<0?.024:.004)
  const t=reduced?0:ms*.001
  c.drawImage(bg,-w*.06+w*.05*sin(yaw),-h*.07+h*.05*sin(pitch),w*1.12,h*1.14)
  const ox=w*(editing&&(w>740||h<=510)?.33:.5),oy=h*(editing&&w<=740&&h>510?.265:.48)
  // Camera basis: rotate around the vertical axis, tilt, then perspective divide.
  const focal=h*1.123,sp=sin(pitch),cp=cos(pitch),cy=cos(yaw),sy=sin(yaw)
  function project([x,y,z]){
   x-=center[0];y-=center[1];z-=center[2]
   const q=x*sy+z*cy,depth=dist-q*cp-y*sp
   return {x:ox+focal*(x*cy-z*sy)/depth,y:oy+focal*(q*sp-y*cp)/depth,z:depth}
  }
  // Project the spiral in thin strips, fading into a distant milky way on approach.
  c.save();c.globalCompositeOperation='lighter'
  if(focus<.99){
   c.globalAlpha=(1-focus)*.84
   const unit=31.14/1024
   if(!plate||abs(plateAngle-yaw)>.002){
    if(!plate)plate=canvas(2048,2048)
    const g=plate.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,2048,2048)
    g.translate(1024,1024);g.rotate(yaw);g.drawImage(dust,-1024,-1024);plateAngle=yaw
   }
   const layer=v=>project([v*sy,0,v*cy])
   for(let j=0;j<2048;j+=8){
    const a=layer((j-1024)*unit),b=layer((j-1016)*unit)
    if(a.z<1||b.z<1||a.y>h||b.y<0)continue
    const half=focal*31.14/a.z
    const ratio=canvasEl.width/w,top=Math.round(a.y*ratio)/ratio,bot=Math.round(b.y*ratio)/ratio
    if(bot>top)c.drawImage(plate,0,j,2048,8,a.x-half,top,half*2,bot-top)
   }
  }
  if(focus>.01){
   c.globalAlpha=focus*.87;c.translate(w*.5,h*.53);c.rotate(-.16+.075*sin(yaw))
   c.drawImage(dust,-w*1.05,-h*.27,w*2.1,h*.54)
  }
  c.restore()
  hits=[]
  list.map((p,i)=>({...project(pos(i)),p,i})).sort((a,b)=>b.z-a.z).forEach(({p,x,y,z,i})=>{
   if(z<.3||(i!==ix&&focus>.99))return
   const r=focal*(i===0?1.64:1.27+.22*cos(i))/z
   if(x<-3*r||x>w+3*r||y<-3*r||y>h+3*r||r>h*1.2)return
   const id=[p.seed,p.hue,p.terrain].join(':')
   if(!maps.has(id)){if(maps.size>=40)maps.delete(maps.keys().next().value);maps.set(id,surface(p))}
   c.save();c.globalAlpha=i===ix?1:1-focus;c.translate(x,y);glow(c,0,0,r*2.6,p.hue,.52);globe(c,p,maps.get(id),r,t+spin);c.restore()
   if(ix<0||i===ix)hits.push({id:p.id,x,y,r:Math.max(19,r*1.25)})
   if(ix<0&&hover===p.id){c.textAlign='center';c.font='13px Georgia,serif';c.fillStyle=i?'#e0ecf6':'#ffdc99';c.shadowBlur=5;c.shadowColor='#000';c.fillText(p.name,x,y+r+19,110);c.shadowBlur=0}
  })
 }
 const pinch=()=>{let [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 const down=e=>{canvasEl.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});drag=pointers.size>1}
 const move=e=>{const p=pointers.get(e.pointerId);if(!p){
   hover=hits.slice().reverse().find(v=>Math.hypot(v.x-e.offsetX,v.y-e.offsetY)<v.r)?.id||''
   canvasEl.style.cursor=hover?'pointer':'grab';return
  }
  let dx=e.clientX-p.x,dy=e.clientY-p.y
  if(pointers.size>1){let len=pinch();p.x=e.clientX;p.y=e.clientY;zoom=clamp(zoom*len/Math.max(1,pinch()),3,180);return}
  if(!drag&&Math.hypot(dx,dy)<4)return
  drag=true;if(state.current.selected)spin=(spin-dx*.13+250)%250;yaw-=dx*.007;pitch=clamp(pitch+dy*.006,.065,1.48);p.x=e.clientX;p.y=e.clientY
 }
 const up=e=>{if(!pointers.delete(e.pointerId)||drag||e.type!=='pointerup')return
  const b=canvasEl.getBoundingClientRect(),hit=hits.slice().reverse().find(v=>Math.hypot(v.x-e.clientX+b.left,v.y-e.clientY+b.top)<v.r)
  if(hit&&!state.current.editing)choose(hit.id)
 }
 const wheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),3,180)}
 const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,wheel}
 for(const [k,v] of Object.entries(events))canvasEl.addEventListener(k,v,{passive:false})
 raf=requestAnimationFrame(draw)
 return ()=>{cancelAnimationFrame(raf);ro.disconnect();for(const [k,v] of Object.entries(events))canvasEl.removeEventListener(k,v);maps.clear()}
}
