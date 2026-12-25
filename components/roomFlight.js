import * as T from 'three'
import {GroundedSkybox} from 'three/addons/objects/GroundedSkybox.js'

// Demo panorama: Glasshouse Interior, Dario Barresi / Poly Haven, CC0.
// https://polyhaven.com/a/glasshouse_interior
const demo='/garden/glasshouse.webp'
const {sin,cos,PI,hypot,abs,min,max,atan2}=Math
const {clamp,damp}=T.MathUtils
const V=(x,y,z)=>new T.Vector3(x,y,z)
const TAU=PI*2
const delta=(a,b)=>atan2(sin(b-a),cos(b-a))
const waveTime=[15,14,13,12,11,10]

export function startFlight(canvas,room,onHud,aim,lock){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  const world=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.014,25)
  world.background=new T.Color(0x364a42)
  const owned=new Set(),cache=new Map(),inputs=new Map()
  const own=x=>{owned.add(x);return x}
  const eventScope=new AbortController()
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:eventScope.signal})
  const cube=own(new T.BoxGeometry()),ball=own(new T.SphereGeometry(1,20,14))
  const cyl=own(new T.CylinderGeometry(1,1,1,20)),plane=own(new T.PlaneGeometry())
  function color(value){
    if(value.isMaterial)return value
    if(!cache.has(value))cache.set(value,own(new T.MeshPhongMaterial({color:value,specular:0x464540,shininess:44})))
    return cache.get(value)
  }
  function add(g,obj,x=0,y=0,z=0){
    g.add(obj);obj.position.set(x,y,z);return obj
  }
  const group=(g,...p)=>add(g,new T.Group(),...p)
  function mesh(g,shape,c,x=0,y=0,z=0,a=1,b=1,d=1){
    const o=add(g,new T.Mesh(shape,color(c)),x,y,z)
    o.scale.set(a,b,d);return o
  }
  const box=(g,c,...p)=>mesh(g,cube,c,...p)
  const oval=(g,c,...p)=>mesh(g,ball,c,...p)
  function rod(g,c,x,y,z,r,h,axis){
    const m=mesh(g,cyl,c,x,y,z,r,h,r)
    if(axis)m.rotation[axis]=PI/2
    return m
  }
  function makeMap(n,paint){
    const el=document.createElement('canvas');el.width=el.height=n
    paint(el.getContext('2d'),n)
    const tx=own(new T.CanvasTexture(el));tx.colorSpace=T.SRGBColorSpace;return tx
  }
  const warm=0xffe9b7,red=0xe2302b,blue=0x1763c4,metal=0x3d4140,gold=0xffb328,ink=0x202729
  const glass=own(new T.MeshPhongMaterial({color:0x285560,specular:0xe2fbff,shininess:11}))
  const bright=own(new T.MeshBasicMaterial({color:0xffed91}))
  const brass=own(new T.MeshPhongMaterial({color:0xf8a731,specular:0xffdfa3,shininess:21}))
  const shade=own(new T.MeshBasicMaterial({map:makeMap(96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48)
    g.addColorStop(0,'#140f0bbe');g.addColorStop(.56,'#23180765');g.addColorStop(1,'#1a0d0000')
    c.fillStyle=g;c.fillRect(0,0,96,96)
  }),transparent:true,depthWrite:false}))
  function shadow(g,x,z,w,h){
    const o=mesh(g,plane,shade,x,.007,z,w,h,1)
    o.rotation.x=-PI/2;return o
  }
  world.add(new T.HemisphereLight(0xfff8eb,0xe8ceb9,1.8))
  const sun=add(world,new T.DirectionalLight(0xfff8e7,2.04),-3,6,-4)
  add(world,new T.DirectionalLight(0xc3e4ff,.63),5,2,3)
  let phase='loading',t=0,trainAngle=0,frame=0,last=0,disposed=false,editing=false
  let w=1,h=1,portrait=false,dirty=true,stickX=0,stickY=0
  let yaw=0,pitch=0,bank=0,speed=0,clock=0,health=3,hits=0,wave=0,enemyHp=3
  let gap=0,cooldown=0,flash=0,message='',messageTTL=0,prevHud=''
  const loader=new T.TextureLoader()
  async function load(src){
    const tx=await loader.loadAsync(src)
    if(disposed){tx.dispose();return null}
    tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
    return own(tx)
  }
  async function buildRoom(){
    if(!room||room.pano){
      const map=await load(room?room.slots.find(Boolean).src:demo)
      if(!map)return
      const shell=new GroundedSkybox(map,1.42,5.8,72)
      own(shell.geometry);own(shell.material)
      shell.position.y=1.42;shell.rotation.y=room?PI/2:2.15
      shell.renderOrder=-10;world.add(shell)
    }else{
      const photos=await Promise.all(room.slots.map(p=>p?load(p.src):null))
      if(disposed)return
      // Treat each ordinary photo as a 90-degree rectilinear view.
      // A gently curved lower lip carries its last rows into the floor.
      const r=3.45,mid=1.9,ceil=3.8
      for(let i=0;i<4;i++){
        const map=photos[i]||photos[(i+2)%4]||photos[(i+3)%4]||photos[(i+1)%4]
        const holder=group(world);holder.rotation.y=-i*PI/2
        const geo=own(new T.PlaneGeometry(1,1,20,20))
        const pos=geo.attributes.position,uv=geo.attributes.uv
        const ar=map.image.width/map.image.height
        for(let k=0;k<pos.count;k++){
          const a=uv.getX(k),b=uv.getY(k)
          const inset=.32*max(0,1-b*8)**2
          pos.setXYZ(k,(2*a-1)*(r-inset),b*ceil,-r+inset)
          const crop=min(1,ar/1.55)
          uv.setXY(k,.5+(a-.5)*min(1,1.85/ar),.5+(b-.5)*crop+b*(1-crop)*.09)
        }
        pos.needsUpdate=true;uv.needsUpdate=true
        mesh(holder,geo,own(new T.MeshBasicMaterial({map})))
        box(holder,0x614b36,-r+.015,mid,-r+.015,.044,ceil,.044)
      }
      const wood=makeMap(768,(c,n)=>{
        c.fillStyle='#8a603c';c.fillRect(0,0,n,n)
        for(let y=0;y<n;y+=48){
          c.fillStyle=['#ab7849','#ae7d50','#b88556','#b78860'][y/48%4]
          c.fillRect(0,y,n,47)
          for(let j=0;j<130;j++){
            c.fillStyle=j%2?'#3c220f12':'#ffe5a710'
            c.fillRect(Math.random()*n-150,y+Math.random()*46,Math.random()*370,1)
          }
          c.fillStyle='#573d2c77';c.fillRect((y*7)%n,y,2,48)
        }
      })
      wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.repeat.set(3,3)
      mesh(world,plane,own(new T.MeshLambertMaterial({map:wood})),0,0,0,7,7).rotation.x=-PI/2
      mesh(world,plane,0xfff3d5,0,ceil,0,7,7).rotation.x=PI/2
    }
  }
  // Thin, cambered wooden wings with rounded outer ends and painted stripes.
  function wing(parent,side,paint){
    const g=group(parent,0,0,-.05)
    g.rotation.z=side*.075
    const border=[0,.22,.36,.397,.415,.57,.66,.73,.78,.799]
    for(let i=1;i<border.length;i++){
      const verts=[],idx=[]
      for(const d of [border[i-1],border[i]]){
        const r=Math.sqrt(max(.001,1-(d/.8)**4))
        for(let j=0;j<16;j++){
          const a=j*TAU/16
          verts.push(d*side,.034*sin(a)*r,.069*d+.146*r*cos(a))
        }
      }
      for(let j=0;j<16;j++){
        const k=(j+1)%16
        idx.push(j,k,16+k,j,16+k,16+j)
      }
      const geo=own(new T.BufferGeometry())
      geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
      geo.setIndex(side===1?idx.reverse():idx);geo.computeVertexNormals()
      mesh(g,geo,(i===3||i===5||i===8)?warm:paint)
    }
  }
  function airplane(paint,accent,size){
    const g=group(world),body=group(g)
    const profile=[[.008,-.56],[.065,-.55],[.094,-.48],[.106,-.37],[.104,-.19],[.094,-.06],[.074,.18],[.039,.47],[.022,.65],[.002,.69]]
    const hull=own(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),28))
    mesh(body,hull,paint).rotation.x=PI/2
    rod(body,accent,0,0,-.39,.109,.09,'x')
    rod(body,metal,0,0,-.465,.102,.05,'x')
    rod(body,warm,0,0,.335,.061,.051,'x')
    rod(body,warm,0,0,.408,.051,.029,'x')
    oval(body,metal,0,.061,.012,.088,.091,.184)
    oval(body,glass,0,.077,.012,.079,.089,.171)
    oval(body,accent,0,.082,.047,.085,.092,.016)
    oval(body,paint,0,.01,.537,.279,.017,.101)
    oval(body,paint,0,.092,.571,.021,.151,.095).rotation.x=.37
    oval(body,accent,0,.165,.595,.023,.021,.093).rotation.x=.35
    const prop=group(body,0,0,-.56)
    oval(prop,brass,0,0,-.026,.067,.067,.087)
    for(const side of [-1,1]){
      wing(body,side,paint)
      oval(prop,ink,0,.148*side,0,.026,.158,.013)
      oval(prop,accent,0,.282*side,0,.021,.028,.014)
      const leg=rod(body,metal,side*.14,-.105,-.171,.011,.177)
      leg.rotation.z=side*.38
      rod(body,ink,side*.176,-.189,-.17,.059,.042,'z')
      rod(body,brass,side*.201,-.189,-.17,.029,.014,'z')
      rod(body,accent,side*.485,.062,-.021,.064,.009)
      rod(body,paint,side*.485,.069,-.021,.036,.008)
    }
    g.scale.setScalar(size)
    const sh=shadow(world,0,0,size*1.7,size*.93)
    return {g,prop,sh}
  }
  const pilot=airplane(red,0xffc247,.345),bandit=airplane(blue,warm,.328)
  const pos=pilot.g.position,enemy=bandit.g.position,enemyV=V()
  const radius=1.64
  const rail=group(world)
  for(const offset of [-.063,.063]){
    const geo=own(new T.TorusGeometry(radius+offset,.012,6,160))
    mesh(rail,geo,metal,0,.034,0).rotation.x=PI/2
  }
  const ties=own(new T.InstancedMesh(cube,color(0x69442e),96)),matrix=new T.Matrix4()
  for(let i=0;i<96;i++){
    const a=i*TAU/96
    matrix.makeRotationY(-a).scale(V(.213,.023,.057)).setPosition(radius*cos(a),.014,radius*sin(a))
    ties.setMatrixAt(i,matrix)
  }
  rail.add(ties)
  const train=[]
  for(let i=0;i<4;i++){
    const g=group(world),paint=[0x195449,0xf49a2a,0xa33427,0x187488][i]
    shadow(g,0,0,.42,.66)
    box(g,0x45352b,0,.115,0,.206,.066,.45)
    if(!i){
      rod(g,paint,0,.213,-.091,.1,.264,'x')
      rod(g,brass,0,.213,-.22,.082,.032,'x')
      rod(g,ink,0,.356,-.155,.04,.133)
      rod(g,red,0,.423,-.155,.057,.034)
      box(g,red,0,.262,.117,.217,.24,.165)
      box(g,metal,0,.393,.117,.252,.043,.207)
      oval(g,bright,0,.245,-.25,.035,.035,.021)
    }else{
      box(g,paint,0,.218,0,.216,.168,.404)
      box(g,warm,0,.32,0,.232,.043,.42)
    }
    for(let sign of [-1,1]){
      for(let n=0;n<(i?3:1);n++)box(g,bright,.11*sign,i?.241:.301,i?(n-1)*.123:.11,.009,.073,.079)
      for(const z of [-.143,.143]){
        rod(g,ink,sign*.099,.094,z,.055,.036,'z')
        rod(g,brass,sign*.121,.094,z,.029,.012,'z')
      }
    }
    train.push(g)
  }
  const shots=Array.from({length:20},()=>{
    const m=oval(world,bright,0,0,0,.011,.011,.088);m.visible=false
    return {m,v:V(),life:0}
  })
  const bits=Array.from({length:46},(_,i)=>{
    const m=box(world,i%3===0?bright:i%2===0?gold:blue,0,0,0,.022,.011,.04);m.visible=false
    return {m,v:V(),life:0}
  })
  function burst(p,num){
    for(let i=0;i<num;i++){
      const b=bits[i];b.m.visible=true;b.m.position.copy(p)
      b.v.set(Math.random()-.5,Math.random()-.28,Math.random()-.5).multiplyScalar(2.6)
      b.life=.31+Math.random()*.48
    }
  }
  function trainPos(a,p){
    p.set(radius*cos(a),0,radius*sin(a))
  }
  function moveTrain(){
    train.forEach((g,i)=>{
      const a=trainAngle-i*.301
      trainPos(a,g.position);g.rotation.y=PI-a
    })
  }
  function placeEnemy(dt){
    const prev=enemy.clone()
    const a=wave*1.9+clock*(.57+.029*wave)
    enemy.set(1.62*sin(a),1.46+.44*sin(a*1.65+wave),-1.61*cos(a))
    const dive=clamp(1-(waveTime[wave]-clock)/3.45,0,1)
    if(dive>0){
      const target=train[3].position.clone();target.y=.29
      enemy.lerp(target,dive*dive*(3-2*dive))
    }
    if(!dt){enemyV.set(0,0,0);return}
    enemyV.copy(enemy).sub(prev).multiplyScalar(1/dt)
    bandit.g.rotation.set(atan2(enemyV.y,hypot(enemyV.x,enemyV.z)), -atan2(enemyV.x,-enemyV.z),-.48*cos(a),'YXZ')
  }
  function tell(s,duration){message=s;messageTTL=duration}
  function hud(){
    const seconds=Math.max(0,Math.ceil(waveTime[wave]-clock))
    const alert=messageTTL>0?message:seconds<=4?'藍機俯衝中，保護車尾！':wave===0&&clock<5?'按住追擊，再按住開火':''
    const out={phase,hits,lives:health,seconds,wave:wave+1,alert}
    const key=JSON.stringify(out)
    if(prevHud!==key){prevHud=key;onHud(out)}
  }
  function clearKeys(){inputs.clear();stickX=stickY=0}
  function change(next){phase=next;clearKeys();dirty=true;last=0;hud()}
  function reset(){
    wave=hits=clock=cooldown=gap=messageTTL=flash=0
    yaw=pitch=bank=0;health=enemyHp=3;speed=1
    trainAngle=-.6;moveTrain();pos.set(0,1.29,1.19)
    bandit.g.visible=bandit.sh.visible=true
    for(const b of [...shots,...bits]){b.m.visible=false;b.life=0}
    placeEnemy(0)
  }
  function start(){
    if(phase!=='pause')reset()
    change('run')
  }
  function pause(){if(phase==='run')change('pause')}
  function home(){reset();change('intro')}
  function press(key,down,id){
    if(phase!=='run')return
    if(down)inputs.set(id,key);else inputs.delete(id)
  }
  function finishAttack(hit){
    if(hit){
      hits++;burst(enemy,46);tell('攔截成功　＋1',1.18)
    }else{
      health--;burst(enemy,35);tell('車尾受損，失去一顆心',1.18)
    }
    gap=1.23;bandit.g.visible=bandit.sh.visible=false
    for(const shot of shots){shot.life=0;shot.m.visible=false}
  }
  const facing=V(),lead=V(),q=V(),r=V()
  function forward(){return facing.set(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch))}
  function update(dt){
    trainAngle+=.37*dt;moveTrain()
    messageTTL-=dt;flash-=dt
    if(gap>0){
      gap-=dt
      if(gap<=0){
        if(health<=0||wave===5){change(health>0?'win':'lose');return}
        wave++;clock=0;enemyHp=3;bandit.g.visible=bandit.sh.visible=true;placeEnemy(0)
      }
    }else{
      clock+=dt;placeEnemy(dt)
      if(clock>=waveTime[wave])finishAttack(false)
    }
    const state=new Set(inputs.values())
    const steering=clamp(stickX+Number(state.has('right'))-Number(state.has('left')),-1,1)
    const climb=clamp(stickY+Number(state.has('up'))-Number(state.has('down')),-1,1)
    const pursuing=state.has('pursue')&&gap<=0
    const dist=pos.distanceTo(enemy)
    lead.copy(enemy).addScaledVector(enemyV,min(.45,dist/8.7)).sub(pos).normalize()
    let turn=steering*2.32,targetPitch=climb*.88,throttle=1.05
    if(pursuing){
      turn=clamp(delta(yaw,atan2(lead.x,-lead.z))*5.8,-3.7,3.7)
      targetPitch=clamp(Math.asin(lead.y),-1.09,1.09)
      throttle=clamp((dist-.83)*1.04,.28,1.53)
    }
    const radial=hypot(pos.x,pos.z)
    if(radial>2.12){
      const inward=delta(yaw,atan2(-pos.x,pos.z))
      const blend=clamp((radial-2.12)/.36,0,1)
      turn+=(clamp(inward*3.6,-3.35,3.35)-turn)*blend
    }
    speed=damp(speed,throttle,4.6,dt)
    yaw+=turn*dt;pitch=damp(pitch,targetPitch,6.2,dt)
    bank=damp(bank,clamp(-turn*.38,-1,1),5,dt)
    if(pos.y<.47&&pitch<0||pos.y>2.37&&pitch>0)pitch*=.78
    pos.addScaledVector(forward(),speed*dt)
    pos.y=clamp(pos.y,.37,2.49)
    const len=hypot(pos.x,pos.z)
    if(len>2.49){pos.x*=2.49/len;pos.z*=2.49/len}
    pilot.g.rotation.set(pitch,-yaw,bank,'YXZ')
    cooldown-=dt
    if(state.has('shot')&&cooldown<=0&&gap<=0){
      cooldown=.135
      const bullet=shots.find(b=>b.life<=0)
      if(bullet){
        const dir=facing.clone()
        if(dir.dot(lead)>(pursuing?.953:.986))dir.copy(lead)
        bullet.m.position.copy(pos).addScaledVector(dir,.18)
        bullet.m.quaternion.setFromUnitVectors(q.set(0,0,1),dir)
        bullet.v.copy(dir).multiplyScalar(9.2);bullet.life=.74;bullet.m.visible=true
      }
    }
    for(const b of shots){
      if(b.life<=0)continue
      b.life-=dt;b.m.position.addScaledVector(b.v,dt)
      if(gap<=0&&b.m.position.distanceToSquared(enemy)<.046){
        b.life=0;enemyHp--;flash=.12
        if(enemyHp===0)finishAttack(true)
        else burst(b.m.position,7)
      }
      if(b.life<=0)b.m.visible=false
    }
    for(const b of bits){
      if(b.life<=0)continue
      b.life-=dt;b.v.y-=2.1*dt;b.m.position.addScaledVector(b.v,dt)
      b.m.rotation.x+=dt*9;b.m.rotation.y+=dt*13
      if(b.life<=0)b.m.visible=false
    }
    hud()
  }
  function intro(){
    const a=t*.23
    pilot.g.rotation.set(.1,-.57+.09*sin(a),-.44+.09*cos(a),'YXZ')
    pos.set(portrait?0:.43,portrait?1.19:1.26+.05*sin(t),.37)
    enemy.set(portrait?-.42:1.22,1.49+.12*sin(1.5*t),-1.55+.37*cos(a))
    bandit.g.rotation.set(.08,1.14+.22*sin(a),.53,'YXZ')
    trainAngle=t*.2-1.3;moveTrain()
    camera.position.set(.04*cos(a),portrait?1.51:1.56,portrait?1.56:1.48)
    camera.lookAt(portrait?0:.18,portrait?1.6:1.14,0)
  }
  function draw(){
    if(phase==='intro')intro()
    else{
      // Keep the chase camera inside the walls even during tight turns.
      forward()
      const back=portrait?1.13:.91
      camera.position.copy(pos).addScaledVector(facing,-back)
      camera.position.y+=.238
      const len=hypot(camera.position.x,camera.position.z)
      if(len>3.02){camera.position.x*=3.02/len;camera.position.z*=3.02/len}
      camera.position.y=clamp(camera.position.y,.17,3.29)
      camera.lookAt(q.copy(pos).addScaledVector(facing,2.75))
      camera.updateMatrixWorld()
      if(phase==='run'){
        const p=q.copy(pos).addScaledVector(facing,2.75).project(camera)
        aim.style.transform='translate(-50%,-50%) translate('+(1+p.x)*w*.5+'px,'+(1-p.y)*h*.5+'px)'
        aim.style.background=flash>0?'#ffe183aa':'transparent'
        const v=r.copy(enemy).project(camera)
        const behind=v.z>1
        let x=v.x*w*.5,y=-v.y*h*.5
        if(behind){x=-x;y=-y;if(abs(x)<1)x=w}
        const factor=max(abs(x)/max(15,w*.5-42),abs(y)/max(15,h*.5-88),.001)
        if(behind||factor>1){x/=factor;y/=factor}
        lock.classList.toggle('off',behind||factor>1)
        lock.style.visibility=gap>0?'hidden':'visible'
        lock.style.setProperty('--angle',atan2(y,x)+'rad')
        lock.style.transform='translate(-50%,-50%) translate('+(w*.5+x)+'px,'+(h*.5+y)+'px)'
        lock.firstChild.textContent=enemy.distanceTo(pos).toFixed(1)+' m  '+'●'.repeat(enemyHp)
      }
    }
    for(const a of [pilot,bandit]){
      a.prop.rotation.z=t*44
      a.sh.position.x=a.g.position.x;a.sh.position.z=a.g.position.z
    }
    renderer.render(world,camera);dirty=false
  }
  function resize(){
    w=max(1,canvas.clientWidth);h=max(1,canvas.clientHeight);portrait=w<=h
    camera.aspect=w/h
    camera.fov=portrait?max(65,2*Math.atan(.314/camera.aspect)*180/PI):55
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(min(1.85,devicePixelRatio||1,Math.sqrt(1700000/(w*h))))
    renderer.setSize(w,h,false);dirty=true
  }
  function tick(now){
    if(disposed||phase==='error')return
    frame=requestAnimationFrame(tick)
    if(document.hidden||editing||phase==='loading')return
    if(!dirty&&phase!=='run'&&phase!=='intro')return
    if(!dirty&&phase==='intro'&&now-last<38)return
    const dt=last?min(.1,(now-last)/1000):.016
    last=now;t+=dt
    if(phase==='run'){
      const n=Math.ceil(dt*100)
      for(let i=0;i<n&&phase==='run';i++)update(dt/n)
    }
    draw()
  }
  const keyMap={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'shot',KeyF:'pursue'}
  on(window,'keydown',e=>{
    if(editing||e.altKey||e.metaKey||e.ctrlKey)return
    if(e.code==='Escape'||e.code==='KeyP'){
      if(!e.repeat){if(phase==='pause')start();else pause()}
    }else if(keyMap[e.code]&&phase==='run'){
      e.preventDefault();press(keyMap[e.code],true,e.code)
    }
  })
  on(window,'keyup',e=>press(keyMap[e.code],false,e.code))
  on(window,'blur',pause)
  on(document,'visibilitychange',()=>{if(document.hidden)pause();last=0})
  on(canvas,'webglcontextlost',e=>{e.preventDefault();change('error')})
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
  buildRoom().then(()=>{
    if(disposed)return
    home();draw();frame=requestAnimationFrame(tick)
  }).catch(()=>{if(!disposed)change('error')})
  return {start,home,pause,press,move(x,y){stickX=x;stickY=y},editing(value){editing=value;last=0},
    dispose(){
      disposed=true;cancelAnimationFrame(frame);observer.disconnect();eventScope.abort()
      owned.forEach(obj=>obj.dispose())
      // React keeps this canvas when swapping photo sets. Reset unpack state
      // before Three initializes its placeholder 3D textures on the next mount.
      const gl=renderer.getContext()
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
      renderer.dispose()
    }}
}
