const tau=2*Math.PI,{sin,cos,sqrt,abs}=Math
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const tint=(h,l=68,a=1)=>'hsla('+h+',76%,'+l+'%,'+a+')'
function veil(seed,outer){
 const rand=random(seed),n=896,el=canvas(n,n),ctx=el.getContext('2d')
 const grid=Float32Array.from({length:65536},rand),im=ctx.createImageData(n,n)
 function field(x,y){
  const i=Math.floor(x),j=Math.floor(y)
  let a=x-i,b=y-j
  a*=a*(3-2*a);b*=b*(3-2*b)
  const k=(i+j*256)&65535
  return (grid[k]*(1-a)+grid[(k+1)&65535]*a)*(1-b)+(grid[(k+256)&65535]*(1-a)+grid[(k+257)&65535]*a)*b
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i*2/n-1,y=j*2/n-1,d=Math.hypot(x,y)
  if(d>=1)continue
  const bend=field(5*x,5*y)-.5
  let u=x*7+1.4*bend,v=y*7+field(6*y,6*x),f=0
  for(let k=.54;k>.006;k*=.55){f+=k*field(u,v);const z=u;u=1.73*u+v;v=1.73*v-z}
  const angle=Math.atan2(y,x)-5.7*Math.log(1+d*2.7)+.67*bend+.64*(f-.5)
  const arm=.5+.5*cos(angle*(outer?3:2)+.58*sin(5*angle+d*9))
  const gas=Math.max(0,f-.31)*(.16+arm**3)*Math.min(1,(1-d)*3.5)
  const blue=.5+.5*cos(angle*2+d*9+f*4)
  const amber=Math.exp(-d*6)
  const amount=gas*(outer?186:364)*(1+amber)
  const idx=(j*n+i)*4
  im.data[idx]=amount*(.55+.13*blue+amber*.85)
  im.data[idx+1]=amount*(.61+.12*(1-blue)+amber*.56)
  im.data[idx+2]=amount*(.89-.23*amber)
  im.data[idx+3]=255
 }
 ctx.putImageData(im,0,0)
 for(let i=0;i<21500;i++){
  const d=rand(),a=5.7*Math.log(1+d*2.7)+tau*(i%(outer?3:2))/(outer?3:2)+(rand()+rand()-1)*.64
  const size=.24+rand()**7*1.2
  ctx.fillStyle=i%4?'#b6dfff':'#ffdfa6';ctx.globalAlpha=(1-d)*rand()*.68*Math.min(1,d*7)
  ctx.fillRect(n*(.5+.5*d*cos(a)),n*(.5+.5*d*sin(a)),size,size)
 }
 return el
}
function sky(){
 const el=canvas(1800,1100),c=el.getContext('2d'),rand=random(71)
 c.fillStyle='#030310';c.fillRect(0,0,1800,1100)
 for(let i=0;i<7300;i++){
  c.fillStyle=tint(i%3?217:35,82,rand()*.52)
  const size=.35+rand()**6*1.46
  c.fillRect(rand()*1800,rand()*1100,size,size)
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
  let v=i/255,h=p.hue,l=19+73*v,s=44
  if(p.terrain===0){if(v>.463){h-=81;l=18+58*v;s=20}if(v>.71){s=10;l=91}}
  if(p.terrain===1){l=32+55*v;s=29;h+=v*31}
  if(p.terrain===2){l=45+50*v;s=24}
  if(p.terrain===3){l=v>.57?60:8+28*v;h+=v>.57?18:0;s=v>.57?64:12}
  if(p.terrain===4){l=26+56*v;s=33;h+=22*v}
  c.fillStyle='hsl('+h+','+s+'%,'+l+'%)';c.fillRect(0,0,1,1);return c.getImageData(0,0,1,1).data
 })
 for(let y=0;y<384;y++)for(let x=0;x<768;x++){
  let u=x/768,v=y/384,f=0
  for(let n=4,k=.51;n<=256;n*=2,k*=.51)f+=k*noise(u,v*.55,n)
  if(p.terrain===1)f=.5+.19*sin(v*85+f*7)+.12*sin(v*186+f*11)+.18*(f-.5)
  if(p.terrain===0&&abs(v-.5)>.41+f*.06)f=.83
  if(p.terrain===3)f=.64-abs(f-.49)*3
  if(p.terrain===4)f+=.08*sin(65*f+v*20)
  const color=palette[clamp(Math.floor(f*255),0,255)]
  const cloud=p.terrain===0?clamp((noise(u+.04*sin(v*18+f*6),v,16)*.5+noise(u,v,64)*.28+noise(u,v,128)*.22-.53)*2.2,0,.85):0
  const grain=1+(rand()-.5)*.16
  const off=(y*768+x)*4
  for(let k=0;k<3;k++)im.data[off+k]=(color[k]*(1-cloud)+cloud*229)*grain
  im.data[off+3]=255
 }
 c.putImageData(im,0,0);return map
}
function globe(c,p,map,r,t,angle,clock){
 const h=p.hue
 const axis=-.26+.29*sin(p.seed)
 c.rotate(axis)
 const lx=cos(angle-axis),ly=sin(angle-axis)
 function ring(front){
  if(!p.rings)return
  for(let i=0;i<47;i+=r<55?4:1){
   if(i===15||i===16||i===38)continue
   let d=r*(1.24+i*.014)
   c.beginPath();c.ellipse(0,0,d,d*.235,0,front?0:Math.PI,front?Math.PI:tau)
   c.lineWidth=Math.max(.58,r*(r<55?.05:.015));c.strokeStyle=`rgba(216,209,190,${.12+.28*(1+sin(i*1.3))*.5})`;c.stroke()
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
 const shade=c.createRadialGradient(lx*r*.9,ly*r*.9,0,lx*r*.68,ly*r*.68,r*1.52)
 ;['#ffffed6b','#fff2dd28','#10152072','#050913f4','#030316ff'].forEach((v,i)=>shade.addColorStop([0,.34,.54,.82,1][i],v))
 c.fillStyle=shade;c.fillRect(-r,-r,2*r,2*r)
 const air=c.createRadialGradient(0,0,.82*r,0,0,r)
 air.addColorStop(0,'transparent');air.addColorStop(.86,tint(h,72,.06));air.addColorStop(1,tint(h,88,.29));c.fillStyle=air;c.fillRect(-r,-r,2*r,2*r);c.restore()
 ring(true)
 for(let j=0;j<p.moons;j++){
  let a=clock*.045+j*2.3+p.seed,rho=r*(2.12+j*.31)
  if(sin(a)<0&&abs(cos(a)*rho)<r)continue
  c.beginPath();c.arc(cos(a)*rho,sin(a)*rho*.32,r*.083,0,tau);const moon=c.createRadialGradient(cos(a)*rho-r*.04,sin(a)*rho*.32-r*.04,0,cos(a)*rho,sin(a)*rho*.32,r*.089)
  moon.addColorStop(0,'#fff8dc');moon.addColorStop(1,'#382748');c.fillStyle=moon;c.fill()
 }
}
export function fly(canvasEl,state,choose){
 const c=canvasEl.getContext('2d'),bg=sky(),dust=veil(287,false),mist=veil(812,true)
 const maps=new Map(),pointers=new Map()
 const initialReduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let w,h,yaw=-.28,pitch=.72,dist=85,zoom=85,hits=[],raf,last=0,previous='',drag=false
 let time=0;let center=[0,0,0],goal=center,hover='',spin=0,focus=0
 function resize(){w=canvasEl.clientWidth;h=canvasEl.clientHeight;const d=Math.min(devicePixelRatio,1.5,Math.max(1,Math.sqrt(2400000/(w*h))));canvasEl.width=w*d;canvasEl.height=h*d;c.setTransform(d,0,0,d,0,0);previous=''}
 const ro=new ResizeObserver(resize);ro.observe(canvasEl);resize()
 const pos=i=>{
  const phase=time*(.005+.008/(i+1))
  if(!i)return [cos(phase+2.1)*7,1.2,sin(phase+2.1)*7]
  const f=i<=12?.4+(i-1)*.041:.36+((i*.618)%1)*.56
  const a=phase+i*tau/5+3.75*f+.08*sin(f*14+i%5)
  return [cos(a)*f*26,sin(i*4)*1.6,sin(a)*f*26]
 }
 function draw(ms){
  raf=requestAnimationFrame(draw);if(ms-last<30||!w||!h)return
  const reduced=state.current.motion==null?initialReduced:!state.current.motion
  const dt=last&&ms-last<1000?Math.min(.35,(ms-last)/1000):0;last=ms
  if(!reduced)time+=dt
  const {list,selected,editing}=state.current,ix=list.findIndex(p=>p.id===selected),key=selected+':'+editing+':'+ix
  if(previous!==key){
   previous=key;goal=ix<0?[0,0,0]:pos(ix)
   zoom=ix<0?Math.max(47,53*h/w):Math.max(5.3,7.5*h/w)*(ix===0?1.14:1)
   pitch=ix<0?.61:.11
  }
  if(ix>=0)goal=pos(ix)
  const ease=reduced||!dt?1:1-Math.exp(-dt*3.5)
  center=center.map((v,i)=>focus>.999&&ix>=0&&Math.abs(goal[i]-v)<.45?goal[i]:v+(goal[i]-v)*ease);dist+=(zoom-dist)*ease
  focus+=((ix>=0?1:0)-focus)*ease
  const t=time
  c.drawImage(bg,-w*.06+w*.05*sin(yaw),-h*.07+h*.05*sin(pitch),w*1.12,h*1.14)
  const ox=w*(editing&&(w>740||h<=510)?.33:.5),oy=h*(editing&&w<=740&&h>510?.265:.48)
  // Camera basis: rotate around the vertical axis, tilt, then perspective divide.
  const focal=h*1.123,sp=sin(pitch),cp=cos(pitch),cy=cos(yaw),sy=sin(yaw)
  function project([x,y,z]){
   x-=center[0];y-=center[1];z-=center[2]
   const q=x*sy+z*cy,depth=dist-q*cp-y*sp
   return {x:ox+focal*(x*cy-z*sy)/depth,y:oy+focal*(q*sp-y*cp)/depth,z:depth}
  }
  // The galaxy stays still until the visitor moves the camera.
  const scale=focal*31/Math.max(zoom*.4+dist*.6,16)
  const radius=scale*(1-focus)+Math.max(w,h)*1.02*focus
  const tilt=-.23
  const sunX=ox+focus*w*.35,sunY=oy-focus*h*.18
  c.save();c.globalCompositeOperation='lighter'
  c.translate(sunX,sunY);c.rotate(tilt)
  c.scale(1,sp*(1-focus)+.28*focus)
  for(let k=0;k<2;k++){
   c.save();c.rotate(yaw+k*1.3)
   const size=radius*(k?1.62:1.16)
   c.globalAlpha=(k?.26:.43)*(1-focus*.45)
   c.drawImage(k?mist:dust,-size,-size,size*2,size*2);c.restore()
  }
  const core=radius*.22
  const haze=c.createRadialGradient(0,0,0,0,0,core)
  haze.addColorStop(0,'#ffeed1aa');haze.addColorStop(.23,'#ffe1b949');haze.addColorStop(1,'#ffdfb000')
  c.globalAlpha=1-focus*.68;c.fillStyle=haze;c.fillRect(-core,-core,2*core,2*core)
  c.restore()
  hits=[]
  list.map((p,i)=>({...project(pos(i)),p,i})).sort((a,b)=>b.z-a.z).forEach(({p,x,y,z,i})=>{
   if(z<.3||(i!==ix&&focus>.99))return
   const r=focal*(i===0?1.64:1.27+.22*cos(i))/z*(focus+(1-focus)*(i===0?1.12:.48+.31*sin(i*7)**2))
   if(x<-3*r||x>w+3*r||y<-3*r||y>h+3*r||r>h*1.2)return
   const id=[p.seed,p.hue,p.terrain].join(':')
   if(!maps.has(id)){if(maps.size>=40)maps.delete(maps.keys().next().value);maps.set(id,surface(p))}
   c.save();c.globalAlpha=i===ix?1:1-focus;c.translate(x,y)
   const angle=Math.atan2(sunY-y,sunX-x)
   globe(c,p,maps.get(id),r,t*.55+spin,angle,t)
   c.restore()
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
