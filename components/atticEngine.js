import {PerspectiveCamera,Vector3} from 'three'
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
function sky(){
 const el=canvas(1800,1100),c=el.getContext('2d'),rand=random(71)
 c.fillStyle='#030711';c.fillRect(0,0,1800,1100)
 c.globalCompositeOperation='lighter'
 for(let i=0;i<560;i++){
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
  let v=i/255,h=p.hue,l=22+56*v,s=70
  if(p.terrain===0){if(v>.51){h-=64;l=33+48*v;s=40}if(v>.71){s=10;l=91}}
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
 glow(c,0,0,r*1.48,h,.44)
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
 ring(true)
 for(let j=0;j<p.moons;j++){
  let a=t*.23+j*2.3+p.seed,rho=r*(2.12+j*.31)
  if(sin(a)<0&&abs(cos(a)*rho)<r)continue
  c.beginPath();c.arc(cos(a)*rho,sin(a)*rho*.32,r*.083,0,tau);c.fillStyle='#bfcedd';c.fill()
 }
}
export function fly(canvasEl,state,choose){
 const c=canvasEl.getContext('2d'),bg=sky(),cam=new PerspectiveCamera(48,1,.1,600)
 const center=new Vector3(),eye=new Vector3(),goal=new Vector3(),maps=new Map(),pointers=new Map()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let w,h,yaw=0,pitch=.45,dist=48,zoom=48,hits=[],raf,last=0,previous='',drag=false
 function resize(){w=canvasEl.clientWidth;h=canvasEl.clientHeight;const d=Math.min(devicePixelRatio,1.8);canvasEl.width=w*d;canvasEl.height=h*d;c.setTransform(d,0,0,d,0,0);cam.aspect=w/h;cam.updateProjectionMatrix()}
 const ro=new ResizeObserver(resize);ro.observe(canvasEl);resize()
 const pos=i=>{if(!i)return new Vector3();let angle=i*2.4,r=7+Math.sqrt(i)*4.3;return new Vector3(cos(angle)*r,sin(i*4)*2.8,sin(angle)*r)}
 function draw(ms){
  raf=requestAnimationFrame(draw);if(ms-last<30||!w||!h)return
  const dt=Math.min(.1,(ms-last)/1000);last=ms
  const {list,selected,editing}=state.current,ix=list.findIndex(p=>p.id===selected),key=selected+':'+editing
  if(previous!==key){previous=key;goal.copy(pos(Math.max(0,ix)));zoom=ix<0?Math.max(48,42/cam.aspect):Math.max(7,7.7/cam.aspect);pitch=ix<0?.45:.12}
  const ease=reduced?1:1-Math.exp(-dt*4.6)
  center.lerp(goal,ease);dist+=(zoom-dist)*ease
  if(!pointers.size&&!reduced)yaw+=dt*(ix<0?.017:.004)
  eye.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(dist).add(center)
  cam.position.copy(eye);cam.lookAt(center);cam.updateMatrixWorld()
  const t=reduced?0:ms*.001
  c.drawImage(bg,-w*.06+w*.05*sin(yaw),-h*.07+h*.05*sin(pitch),w*1.12,h*1.14)
  const ox=w*(editing&&w>740?.35:.5),oy=h*(editing&&w<=740?.28:.48)
  function project(v){const z=-v.applyMatrix4(cam.matrixWorldInverse).z;v.applyMatrix4(cam.projectionMatrix);return {x:ox+v.x*w/2,y:oy-v.y*h/2,z}}
  if(ix<0){
   c.lineWidth=.7;c.strokeStyle='rgba(177,213,244,.16)'
   for(const radius of [11,16,21,26]){c.beginPath();for(let k=0;k<=120;k++){const a=k/120*tau,b=project(new Vector3(cos(a)*radius,0,sin(a)*radius));if(b.z>0)c.lineTo(b.x,b.y)}c.stroke()}
  }
  hits=[]
  list.map((p,i)=>({...project(pos(i)),p,i})).sort((a,b)=>b.z-a.z).forEach(({p,x,y,z,i})=>{
   if(z<.3)return
   const r=h*1.123*(i===0?1.64:1.1+.36*cos(i))/z
   if(x<-3*r||x>w+3*r||y<-3*r||y>h+3*r||r>h*1.2)return
   const id=[p.seed,p.hue,p.terrain].join(':')
   if(!maps.has(id)){if(maps.size>=40)maps.delete(maps.keys().next().value);maps.set(id,surface(p))}
   c.save();c.translate(x,y);globe(c,p,maps.get(id),r,t);c.restore()
   hits.push({id:p.id,x,y,r:Math.max(19,r*1.25)})
   if(ix<0&&r>7){c.textAlign='center';c.font='13px Georgia,serif';c.fillStyle=i?'#e0ecf6':'#ffdc99';c.shadowBlur=5;c.shadowColor='#000';c.fillText(p.name,x,y+r+19,110);c.shadowBlur=0}
  })
 }
 const pinch=()=>{let [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 const down=e=>{canvasEl.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});drag=pointers.size>1}
 const move=e=>{const p=pointers.get(e.pointerId);if(!p)return
  let dx=e.clientX-p.x,dy=e.clientY-p.y
  if(pointers.size>1){let len=pinch();p.x=e.clientX;p.y=e.clientY;zoom=clamp(zoom*len/Math.max(1,pinch()),3,180);return}
  if(!drag&&Math.hypot(dx,dy)<4)return
  drag=true;yaw-=dx*.007;pitch=clamp(pitch+dy*.006,-1.48,1.48);p.x=e.clientX;p.y=e.clientY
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
