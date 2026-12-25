// A small, self-contained woodland run. Distances follow the trail along -Z.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {sin,cos,PI,abs,min,max,exp}=Math
const clamp=T.MathUtils.clamp
const path=s=>3*sin(s*.112)+1.45*sin(s*.204+.8)
const elev=s=>.57*sin(s*.157)-.32*cos(s*.233)
const slope=s=>Math.atan((path(s+.1)-path(s-.1))*5)
const ground=(x,s)=>elev(s)+max(0,abs(x)-2.65)*(.21+.105*sin(s*1.14+x)+.055*cos(s*.72-x*1.2))+.025*sin(s*2.1+x)*cos(3*x+s)
const stops=[33,72,114]
const sides=[1,-1,1]
const locations=[[5,0],[10,-1],[15,-1.65],[21,.3],[27,1.55],[40,1],[46,0],[52,-1.5],[59,0],[66,1.5],[78,-1.5],[85,1.2],[93,-1],[101,1.6],[108,0]]

export function startForest(canvas,notify){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.setClearColor(0xffedbe)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.06,65)
  scene.fog=new T.FogExp2(0xffebbc,.042)
  const hemi=new T.HemisphereLight(0xfff9df,0xb79982,1.54)
  const sun=new T.DirectionalLight(0xffe2b2,2.34)
  sun.castShadow=true
  const mobile=matchMedia('(pointer:coarse)').matches
  sun.shadow.mapSize.setScalar(mobile?768:1280)
  Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:68})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.028;sun.shadow.bias=-.00025;sun.shadow.radius=3
  scene.add(hemi,sun,sun.target)
  let seed=338433
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const rand=(a,b)=>a+(b-a)*rnd()
  const pick=a=>a[Math.floor(rnd()*a.length)]
  const assets=new Set()
  const own=x=>{assets.add(x);return x}
  const vector=(...v)=>new T.Vector3(...v)
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
  }
  const cube=own(new T.BoxGeometry()), orb=own(new T.SphereGeometry(1,12,8))
  const rock=own(new T.DodecahedronGeometry(1,0)),bud=own(new T.IcosahedronGeometry(1,0))
  const tube=own(new T.CylinderGeometry(1,1,1,16)), cone=own(new T.CylinderGeometry(.05,1,1,8)), trunk=own(new T.CylinderGeometry(.61,1,1,8,1,true))
  const plane=own(new T.PlaneGeometry())
  const materials=new Map()
  function mat(c){
    if(c.isMaterial)return c
    if(!materials.has(c))materials.set(c,own(new T.MeshLambertMaterial({color:c})))
    return materials.get(c)
  }
  function obj(g,geo,c,x,y,z,a=1,b=1,d=1){
    const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(a,b,d)
    m.castShadow=!m.material.transparent;m.receiveShadow=true;g.add(m);return m
  }
  const oval=(g,c,...args)=>obj(g,orb,c,...args)
  const box=(g,c,...args)=>obj(g,cube,c,...args)
  const round=(g,c,x,y,z,w,h,d,r)=>obj(g,own(new RoundedBoxGeometry(w,h,d,1,r)),c,x,y,z)
  function cylinder(g,c,x,y,z,r,h,axis){
    const m=obj(g,tube,c,x,y,z,r,h,r)
    if(axis)m.rotation[axis]=PI/2
    return m
  }
  function texture(size,draw){
    const cv=document.createElement('canvas');cv.width=cv.height=size;draw(cv.getContext('2d'),size)
    const tx=own(new T.CanvasTexture(cv));tx.colorSpace=T.SRGBColorSpace;return tx
  }
  const shade=own(new T.MeshBasicMaterial({map:texture(64,(ctx,n)=>{
    const g=ctx.createRadialGradient(32,32,1,32,32,32)
    g.addColorStop(0,'#170e09e8');g.addColorStop(.46,'#1b130d90');g.addColorStop(1,'#160e0900')
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n)
  }),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
  const shadow=(g,x,y,z,w,d)=>{const m=obj(g,plane,shade,x,y,z,w,d,1);m.rotation.x=-PI/2;return m}
  // Chunked instancing lets the renderer discard whole unseen stretches of forest.
  const groves=[]
  const instMat=own(new T.MeshLambertMaterial({color:0xffffff}))
  function batch(g,start){
    const sets=new Map()
    g.updateWorldMatrix(true,true)
    g.traverse(m=>{
      if(!m.isMesh||m.material.transparent)return
      if(!sets.has(m.geometry))sets.set(m.geometry,[])
      sets.get(m.geometry).push(m)
    })
    for(const [geo,list] of sets){
      const inst=own(new T.InstancedMesh(geo,instMat,list.length))
      list.forEach((m,i)=>{inst.setMatrixAt(i,m.matrixWorld);inst.setColorAt(i,m.material.color)})
      inst.castShadow=geo!==blade;inst.receiveShadow=true;scene.add(inst);groves.push({inst,start})
    }
    g.removeFromParent()
  }
  // Layered earth, moss, wheel ruts and sun flecks painted into one reusable surface.
  const soil=texture(1024,(c,n)=>{
    const gradient=c.createLinearGradient(0,0,n,0)
    for(const [x,col] of [[0,'#324634'],[.3,'#708036'],[.36,'#95a043'],[.397,'#aa9049'],[.409,'#ad7c45'],[.44,'#c29256'],[.464,'#a77342'],[.5,'#c39357'],[.536,'#a77342'],[.56,'#c29256'],[.591,'#ad7c45'],[.603,'#aa9049'],[.64,'#95a043'],[.7,'#708036'],[1,'#324634']])gradient.addColorStop(x,col)
    c.fillStyle=gradient;c.fillRect(0,0,n,n)
    for(let i=0;i<19500;i++){
      let x=rnd()*n,y=rnd()*n,r=rand(1,13)
      c.fillStyle=pick(['#583a211c','#f9ecaa19','#ffca761c','#1b2c2418'])
      c.beginPath();c.ellipse(x,y,r,r*.62,rnd()*3,0,2*PI);c.fill()
    }
    for(let i=0;i<2800;i++){
      let x=512+pick([-1,1])*(103+rand(-21,23)),y=rnd()*n
      c.fillStyle=pick(['#91a93a99','#67682a94','#64472845','#4a5b1d69'])
      c.fillRect(x,y,rand(1,7),rand(1,5))
    }
    const img=c.getImageData(0,0,n,n)
    for(let i=0;i<img.data.length;i+=4){
      let v=rand(-11,11);for(let k=0;k<3;k++)img.data[i+k]+=v
    }
    c.putImageData(img,0,0)
  })
  soil.wrapT=T.RepeatWrapping;soil.anisotropy=4
  const groundMat=own(new T.MeshLambertMaterial({map:soil,vertexColors:true}))
  let trail
  function terrain(){
    const nx=60,nz=435,geo=own(new T.PlaneGeometry(26,153,nx,nz))
    const {position,uv}=geo.attributes,colors=[]
    for(let j=0;j<=nz;j++){
      const s=j*153/nz-12
      for(let i=0;i<=nx;i++){
        let x=i*26/nx-13,k=j*(nx+1)+i
        position.setXYZ(k,path(s)+x,ground(x,s),-s)
        uv.setXY(k,i/nx+.002*sin(s*2+x*3)+.002*sin(s*4),s/18)
        let v=.84+.11*cos(s*1.1+x*.9)+.08*sin(2.1*s-x*1.4)
        colors.push(v,v,v)
      }
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));const indices=geo.index.array;for(let i=0;i<indices.length;i+=3){const a=indices[i];indices[i]=indices[i+2];indices[i+2]=a}
    geo.computeVertexNormals();trail=geo
    obj(scene,geo,groundMat,0,0,0).castShadow=false
  }
  terrain()
  const blade=own(new T.TetrahedronGeometry(1,0))
  const green=[0x386236,0x4c782b,0x678937,0x8e9c39,0x597a32,0xa9b834]
  const cream=0xffecc1,red=0xda4029,gold=0xffaf30,bark=0x694126
  function tree(g,x,y,z,r,h){
    const stem=group(g,x,y-.28,z)
    stem.rotation.z=rand(-.09,.09)
    const color=pick([0x573623,0x694831,0x624130,0x795135])
    obj(stem,trunk,color,0,h*.5,0,r,h,r)
    for(let i=0;i<7;i++){
      const root=group(stem);root.rotation.y=i*2.4
      obj(root,trunk,color,r*.98,.32,0,r*.34,r*1.98,r*.38).rotation.z=.98
      obj(root,bud,pick(green),r*.94,.38,.07,r*.56,.27,r*.59)
      obj(root,trunk,0x4e3223,r*.8,h*.46,0,.1*r,h*.85,.12*r)
    }
    for(const sign of [-1,1]){
      const br=group(stem,0,h*.47,0);br.rotation.z=sign*rand(.7,1.25)
      obj(br,trunk,color,0,h*.18,0,r*.52,h*.44,r*.54)
    }
    for(let i=0;i<9;i++)obj(stem,bud,pick(green),rand(-2.6,2.6),h+rand(-1.3,1.1),rand(-2.5,2.5),rand(1.6,3.3),rand(1.1,2.15),rand(1.7,3.1))
  }
  const lowOrb=own(new T.SphereGeometry(1,10,5))
  function mushroom(g,x,y,z,h){
    const m=group(g,x,y,z);m.scale.setScalar(h);m.rotation.z=rand(-.2,.2)
    obj(m,trunk,cream,0,.39,0,.22,.9,.22)
    obj(m,rock,cream,0,.74,0,.57,.13,.57)
    obj(m,lowOrb,pick([red,0xe0592b,0xcc3721]),0,.84,0,.6,.37,.6)
    for(let i=0;i<8;i++){
      const a=i*2.4,r=i*.065
      obj(m,bud,0xfff1c8,r*cos(a),.84+.37*Math.sqrt(1-r*r/.36),r*sin(a),.078,.048,.078)
    }
  }
  function flower(g,x,y,z){
    const h=rand(.21,.48)
    obj(g,cone,0x739833,x,y+h*.5,z,.023,h,.023)
    const d=group(g,x,y+h,z);d.rotation.x=-.65;d.rotation.y=rand(-.7,.7)
    const color=pick([0xfffbea,0xfffbea,0xffbb26,0xff9e75])
    for(let n=0;n<5;n++)obj(d,blade,color,.083*cos(n*1.257),.083*sin(n*1.257),0,.07,.07,.035)
    obj(d,bud,0xff9320,0,0,.025,.063,.063,.042)
  }
  for(let start=-10;start<133;start+=14){
    const g=group(scene)
    for(const side of [-1,1]){
      for(let k=0;k<15;k++){
        const s=start+rand(0,14),x=side*rand(4.9,15)
        if(stops.some(d=>abs(s-d)<4.8&&abs(x)<7))continue
        tree(g,path(s)+x,ground(x,s),-s,rand(.42,1.29),rand(6.3,11.6))
      }
      for(let k=0;k<160;k++){
        const s=start+rand(0,14),dx=side*rand(2.55,6.6),x=path(s)+dx,y=ground(dx,s)
        const r=rand(.19,.85)
        obj(g,bud,pick(green),x,y-.05,-s,r,r*rand(.29,.88),r*.84)
      }
      for(let k=0;k<420;k++){
        const s=start+rand(0,14),dx=side*rand(2.33,4.05),x=path(s)+dx,y=ground(dx,s)
        let h=rand(.105,.52)
        obj(g,blade,pick(green),x,y+.29*h,-s,.046,h*.63,.05).rotation.z=rand(-.75,.75)
        if(k<33)flower(g,x,y+.02,-s)
        if(k<6)mushroom(g,x,y,-s,rand(.31,1.18))
        if(k<48){
          const b=side*rand(1.92,2.72),r=rand(.045,.26)
          obj(g,rock,pick([0x967d5d,0x907457,0x796a51,0xd8b681]),path(s)+b,ground(b,s),-s,r,r*.63,r*.86)
        }
      }
      for(let i=0;i<115;i++){
        const s=start+rand(0,14),x=side*rand(0,2.42)
        const m=obj(g,blade,pick([0xe4aa58,0xe4b66d,0x996737,0xe0aa51,0x805737]),path(s)+x,ground(x,s)+.012,-s,rand(.018,.09),.013,rand(.035,.16))
        m.rotation.y=rand(-1.4,1.4)
      }
    }
    batch(g,start)
  }
  const glass=own(new T.MeshPhongMaterial({color:0x213b40,specular:0x9bafaa,shininess:45}))
  const paint=own(new T.MeshPhongMaterial({color:0xdc3620,specular:0xbd6643,shininess:24}))
  const brass=own(new T.MeshPhongMaterial({color:0xf5a832,specular:0xffdd77,shininess:12}))
  const dark=0x282423
  const light=own(new T.MeshBasicMaterial({color:0xffec92}))
  const van=group(scene),cab=group(van),wheels=[],parcels=[]
  const wet=own(new T.MeshPhongMaterial({color:0x6f9993,specular:0xffedca,shininess:20}))
  shadow(van,0,.063,0,2.95,3.96)
  round(cab,0x482f22,0,.32,0,1.29,.23,2.17,.09)
  round(cab,paint,0,.61,0,1.46,.67,2.36,.19)
  round(cab,cream,0,1.114,.13,1.405,.8,2.06,.19)
  round(cab,cream,0,1.511,.14,1.46,.15,2.12,.073)
  round(cab,paint,0,1.467,.14,1.473,.035,2.12,.017)
  round(cab,glass,0,1.18,-.894,1.19,.4,.054,.026)
  round(cab,cream,0,.422,0,1.53,.119,2.46,.055)
  const sticker=texture(256,(c,n)=>{
    c.fillStyle='#ffedbc';c.beginPath();c.arc(128,128,126,0,PI*2);c.fill()
    c.strokeStyle='#ae3926';c.lineWidth=7;c.beginPath();c.arc(128,128,113,0,PI*2);c.stroke()
    c.translate(128,128);c.rotate(-.38);c.fillStyle='#c0341c'
    for(let i=0;i<2;i++){c.rotate(PI);c.beginPath();c.moveTo(30,0);c.lineTo(84,-32);c.lineTo(84,32);c.fill()}
    c.beginPath();c.arc(0,0,45,0,PI*2);c.fill()
    c.strokeStyle='#fff6cb';c.lineWidth=10;c.beginPath();c.moveTo(-7,-40);c.quadraticCurveTo(35,0,-8,40);c.stroke()
  })
  const emblem=own(new T.MeshLambertMaterial({map:sticker,transparent:true,alphaTest:.5}))
  obj(cab,plane,emblem,0,.691,1.193,.39,.39)
  round(cab,0x563222,0,.395,1.239,.46,.147,.047,.023)
  const plate=texture(256,c=>{
    c.fillStyle='#332a20';c.fillRect(0,0,256,256);c.fillStyle='#fff4cf';c.font='bold 64px sans-serif';c.textAlign='center';c.scale(1,3.1);c.fillText('CR  01',128,64)
  })
  obj(cab,plane,own(new T.MeshLambertMaterial({map:plate})),0,.396,1.265,.424,.116)
  for(const side of [-1,1]){
    round(cab,dark,.303*side,1.16,1.156,.542,.407,.05,.024)
    round(cab,glass,.303*side,1.16,1.18,.486,.342,.03,.014)
    const glint=box(cab,0x55706d,.315*side,1.24,1.198,.39,.018,.005);glint.rotation.z=.07
    for(const z of [-.404,.451]){
      round(cab,glass,.7*side,1.17,z,.045,.416,.73,.022)
    }
    obj(cab,plane,emblem,.734*side,.657,.36,.43,.43).rotation.y=side*PI/2
    box(cab,brass,.742*side,.807,-.19,.03,.044,.14)
    cylinder(cab,brass,.781*side,1.008,-.74,.025,.24,'z')
    oval(cab,paint,.902*side,1.031,-.736,.098,.129,.064)
    cylinder(cab,brass,.563*side,.698,1.173,.095,.06,'x')
    oval(cab,0xff2912,.563*side,.698,1.21,.071,.071,.042)
    oval(cab,light,.563*side,.535,1.193,.058,.037,.024)
    cylinder(cab,light,.5*side,.672,-1.18,.121,.065,'x')
    box(cab,brass,.554*side,1.693,.15,.035,.052,1.62)
    for(const z of [-.55,.85])box(cab,brass,.554*side,1.62,z,.043,.153,.043)
    for(const z of [-.724,.736]){
      const w=group(van,.692*side,.295,z);wheels.push(w)
      cylinder(w,dark,0,0,0,.295,.193,'z')
      cylinder(w,cream,side*.102,0,0,.192,.024,'z')
      cylinder(w,paint,side*.122,0,0,.13,.021,'z')
      oval(w,brass,side*.14,0,0,.034,.079,.079)
      box(w,brass,.137*side,.09,0,.025,.016,.032)
    }
  }
  for(let j=0;j<6;j++)box(cab,0x935028,0,1.611,-.54+.277*j,1.15,.072,.18)
  function parcel(p,x,y,z,color){
    const g=group(p,x,y,z)
    round(g,color,0,0,0,.47,.333,.514,.041)
    box(g,cream,0,0,0,.092,.345,.526);box(g,cream,0,0,0,.481,.348,.08)
    for(const sign of [-1,1])oval(g,cream,.075*sign,.209,0,.103,.044,.049).rotation.z=.32*sign
    return g
  }
  parcels.push(parcel(cab,.24,1.827,.52,0x188f81),parcel(cab,-.247,1.827,.52,red),parcel(cab,0,1.827,-.143,gold))
  const animals=[],houses=[],cottages=[]
  function cottage(index,s,side){
    const root=group(scene,path(s+1)+side*4.45,elev(s+1),-s-1)
    cottages.push(root)
    root.rotation.y=-side*.89
    const color=[0xde5831,0x208f81,0xd78825][index]
    cylinder(root,0xf4ce89,0,1.31,0,1.66,3.12)
    cylinder(root,bark,0,.29,0,1.72,.38)
    obj(root,cone,color,0,3.62,0,2.36,2.32,2.36)
    for(let j=0;j<17;j++){
      const a=j*2*PI/17
      oval(root,color,2.13*cos(a),2.52,2.13*sin(a),.46,.24,.46)
    }
    oval(root,gold,0,4.79,0,.17,.17,.17)
    box(root,bark,.78,4,-.58,.45,1.47,.45)
    box(root,cream,.78,4.77,-.58,.6,.19,.6)
    round(root,bark,0,1.053,1.626,1.31,2.14,.295,.14)
    round(root,color,0,1.03,1.792,1.053,1.92,.135,.066)
    cylinder(root,brass,0,1.48,1.875,.321,.06,'x')
    cylinder(root,light,0,1.48,1.918,.267,.03,'x')
    oval(root,gold,.35,.93,1.92,.069,.069,.069)
    for(const sign of [-1,1]){
      const frame=group(root);frame.rotation.y=.88*sign
      cylinder(frame,bark,0,1.41,1.65,.48,.21,'x')
      cylinder(frame,light,0,1.41,1.766,.396,.05,'x')
      box(frame,bark,0,1.41,1.8,.06,.82,.06);box(frame,bark,0,1.41,1.8,.82,.06,.06)
    }
    const a=group(scene,path(s+1.4)+side*2.05,elev(s+1.4)+.04,-s-1.4)
    a.rotation.y=-side*.46
    const fur=[0xffeed3,0xe47728,0x895234][index]
    oval(a,fur,0,.42,0,.384,.43,.32)
    oval(a,cream,0,.4,.142,.28,.34,.21)
    cylinder(a,color,0,.686,0,.4,.112)
    oval(a,fur,0,1.03,0,.52,.451,.45)
    oval(a,cream,0,.941,.35,.272,.172,.131)
    for(const sign of [-1,1]){
      const ear=group(a,sign*.312,1.356,0);ear.rotation.z=-sign*.22
      if(index===1){obj(ear,cone,fur,0,.124,0,.182,.502,.189);obj(ear,cone,0xffb395,0,.124,.067,.117,.347,.116)}
      else{
        const h=index===0?.44:.184
        oval(ear,fur,0,h*.5,0,.173,h,.134);oval(ear,0xf5a181,0,h*.5,.066,.092,h*.74,.081)
      }
      oval(a,dark,sign*.211,1.074,.417,.045,.063,.035)
      oval(a,0xffffff,sign*.213,1.095,.448,.016,.017,.009)
      oval(a,fur,sign*.352,.484,.123,.126,.193,.14).rotation.z=sign*.6
      oval(a,fur,sign*.211,.113,.172,.156,.12,.19)
    }
    oval(a,0x492e21,0,.992,.49,.073,.055,.048)
    shadow(a,0,.035,0,1.6,1.2)
    animals.push([a,a.position.y])
    const gift=parcel(a,0,.55,.49,color);gift.visible=false;houses.push(gift)
  }
  stops.forEach((s,i)=>cottage(i,s,sides[i]))
  const candies=locations.map(([s,x],i)=>{
    const g=group(scene,path(s)+x,elev(s)+.68,-s)
    const sweet=group(g)
    sweet.rotation.z=.33
    const c=[0xff4e36,0xffad15,0x15ab8a][i%3]
    oval(sweet,c,0,0,0,.282,.239,.232)
    for(const side of [-1,1]){
      obj(sweet,cone,gold,.342*side,0,0,.201,.26,.201).rotation.z=side*PI/2
      oval(sweet,cream,.08*side,0,0,.054,.241,.234).rotation.z=-.17
    }
    const ring=obj(g,own(new T.TorusGeometry(.51,.014,5,36)),light,0,0,0)
    const sh=shadow(scene,g.position.x,elev(s)+.059,-s,1.04,.8)
    return {s,x,g,sweet,ring,sh}
  })
  // Moving objects use contact shadows; the cached sunlight only contains stationary geometry.
  const movable=[van,...animals.map(([a])=>a),...candies.map(c=>c.g)]
  for(const node of movable)node.traverse(m=>{if(m.isMesh)m.castShadow=false})
  const puddles=[[12,1.2],[25,-1.2],[42,-1],[54,1.6],[81,.36],[96,-1.3],[105,1]]
  for(const [s,x] of puddles){
    const g=group(scene,path(s)+x,ground(x,s),-s)
    g.rotation.x=Math.atan(elev(s+.5)-elev(s-.5))
    oval(g,0x805330,0,.022,0,.96,.049,.864)
    oval(g,wet,0,.064,0,.878,.036,.76)
    for(let i=0;i<4;i++)oval(g,0xd2debb,rand(-.42,.42),.101,rand(-.29,.29),rand(.06,.28),.003,.018)
  }
  const glow=texture(32,c=>{
    const g=c.createRadialGradient(16,16,0,16,16,16)
    g.addColorStop(0,'#ffffff');g.addColorStop(.23,'#ffedb7');g.addColorStop(1,'#ffd65b00')
    c.fillStyle=g;c.fillRect(0,0,32,32)
  })
  const flecks=own(new T.BufferGeometry())
  const dots=[]
  for(let i=0;i<680;i++)dots.push(rand(-10,10),rand(.18,7),rand(-18,18))
  flecks.setAttribute('position',new T.Float32BufferAttribute(dots,3))
  const dust=new T.Points(flecks,own(new T.PointsMaterial({map:glow,size:.071,color:0xffec94,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending})))
  scene.add(dust)
  // Use separate pointer and keyboard sources so lifting a thumb never releases another key.
  const keys=new Map()
  let phase='intro',s=0,x=0,v=0,dx=0,t=0,stage=0,score=0,best=0,arrived=0
  let frame=0,last=0,lightAt=-100,lastMeter=-1,disposed=false,portrait=false
  const events=new AbortController()
  const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal})
  const keyMap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'go',KeyW:'go',ArrowDown:'brake',KeyS:'brake'}
  try{best=Number(localStorage.getItem('cradle.sugar.best'))||0}catch{}
  function publish(){
    lastMeter=Math.ceil(stops[stage]-s)
    notify({phase,stage,meters:lastMeter,score,best,dirty:s>.1})
  }
  function setPhase(next){
    phase=next;keys.clear()
    canvas.parentElement.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))
    publish()
  }
  function reset(){
    s=x=v=dx=stage=score=0;lightAt=-100
    for(const item of candies)item.taken=false
    parcels.forEach(p=>p.visible=true);houses.forEach(p=>p.visible=false)
    setPhase('intro')
  }
  function play(){
    if(phase==='stop'){
      if(stage===2){
        best=max(score,best);try{localStorage.setItem('cradle.sugar.best',String(best))}catch{}
        setPhase('end');return
      }
      stage++;x=0
    }else if(phase==='end')reset()
    setPhase('run')
  }
  const pause=()=>{if(phase==='run')setPhase('pause')}
  function press(key,on,id){
    if(phase!=='run')return
    if(on)keys.set(id,key);else keys.delete(id)
    canvas.parentElement.querySelector('.drive.'+key)?.classList.toggle('held',Array.from(keys.values()).includes(key))
  }
  listen(window,'keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    if(e.code==='Escape'){pause();return}
    if(e.code==='Space'||e.code==='Enter'){
      if(e.target.closest?.('button,a')&&(e.code==='Enter'||e.target.closest('a,.garden-mode')))return
      e.preventDefault()
      if(!e.repeat){if(phase==='run')pause();else play()}
    }else if(keyMap[e.code]){
      e.preventDefault()
      if(phase==='intro'&&keyMap[e.code]==='go')play()
      press(keyMap[e.code],true,e.code)
    }
  })
  listen(window,'keyup',e=>{if(keyMap[e.code])press(keyMap[e.code],false,e.code)})
  listen(window,'blur',pause)
  listen(document,'visibilitychange',()=>{if(document.hidden)pause();last=0})
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();setPhase('error');cancelAnimationFrame(frame)})
  const resize=()=>{
    const w=max(1,canvas.clientWidth),h=max(1,canvas.clientHeight)
    camera.aspect=w/h;portrait=camera.aspect<.94
    camera.fov=portrait?66:49
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(min(window.devicePixelRatio||1,Math.sqrt((mobile?850000:1650000)/(w*h)),1.7))
    renderer.setSize(w,h,false)
    lightAt=-100
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
  function update(dt){
    const held=Array.from(keys.values())
    const steer=Number(held.includes('right'))-Number(held.includes('left'))
    const mud=puddles.some(([d,l])=>abs(s-d)<.94&&abs(x-l)<1)
    const target=held.includes('brake')?0:held.includes('go')?(mud?1.6:abs(x)>1.83?2.25:4.5):0
    v=T.MathUtils.damp(v,target,held.includes('brake')?10:target>v?1.85:3.18,dt)
    dx=T.MathUtils.damp(dx,steer*min(2.98,v*1.12),8,dt)
    x=clamp(x+dx*dt,-2.04,2.04)
    const old=s
    s=min(stops[stage],s+v*dt)
    if(s>stops[stage]-6)x=T.MathUtils.damp(x,0,1.6,dt)
    for(const item of candies){
      if(!item.taken&&abs(item.s-s)<.76&&abs(item.x-x)<.97){
        item.taken=true;score++;publish()
      }
    }
    if(s===stops[stage]){
      v=dx=0;arrived=t;parcels[stage].visible=false;houses[stage].visible=true
      setPhase('stop')
    }else if(lastMeter!==Math.ceil(stops[stage]-s)||(old<=.1&&s>.1))publish()
  }
  const aim=vector()
  function draw(){
    const row=360,first=max(0,Math.floor((s+1)*435/153))
    trail.setDrawRange(first*row,min(435-first,156)*row)
    for(const {inst,start} of groves)inst.visible=start+14>=s-9&&start<s+(inst.geometry===blade||inst.geometry===orb?23:35)
    const waiting=phase==='intro'
    const atHouse=phase==='stop'||phase==='end'
    const pullingAway=stage>0&&s<stops[stage-1]+5
    const sign=sides[pullingAway?stage-1:stage]
    const progress=pullingAway?1-(s-stops[stage-1])/5:clamp((s-stops[stage]+6)/6,0,1)
    const y=elev(s),lane=x*(pullingAway?1:1-progress),wx=path(s)+lane
    const yaw=-slope(s)
    van.position.set(wx,y+.018,-s)
    van.rotation.order='YXZ'
    van.rotation.set(Math.atan(elev(s+.5)-elev(s-.5)),yaw-.125*dx,0)
    cab.position.y=.015*sin(t*3.4)+.009*v*sin(s*5)
    cab.rotation.z=-dx*.021+.004*v*cos(s*3.1)
    wheels.forEach(w=>w.rotation.x=-s/.295)
    // Orbit at the depot, trail the van on turns, then frame both the vehicle and the recipient.
    const back=waiting?(portrait?6.45:5.4):(portrait?6.55+progress*2.4:5.9+.9*progress)
    const side=waiting?(portrait?1.34:2.34)+.25*sin(.37*t):-.74*sign*progress
    const angle=yaw*.72
    const fx=wx-lane*.30
    const cx=fx+sin(angle)*back+cos(angle)*side
    const cz=-s+cos(angle)*back-sin(angle)*side
    const height=waiting?(portrait?3.06:2.59):3.18
    camera.position.set(cx,max(y+height,elev(-cz)+1.39),cz)
    const center=waiting?(portrait?-.16:-1.42):0
    const ahead=waiting?1.18:2.24
    const lookY=waiting?(portrait?2.14:1.46):portrait?1.81:1.39
    aim.set(wx-(cx-wx)*ahead/(cz+s)+center-lane*(portrait?.24:.43)+sign*progress*1.09,y+lookY+.25*(elev(s+ahead)-y),-s-ahead)
    camera.lookAt(aim)
    if(abs(s-lightAt)>3.6){
      lightAt=s;sun.position.set(path(s)-5.3,y+21,-s-9)
      sun.target.position.set(path(s),y,-s-4)
      renderer.shadowMap.needsUpdate=true
    }
    for(const [i,item] of candies.entries()){
      item.g.visible=item.sh.visible=!item.taken&&item.s>s-3&&item.s<s+28
      item.g.position.y=elev(item.s)+.71+.079*sin(2.8*t+i)
      item.sweet.rotation.y=.72*sin(t*1.8+i)
      item.ring.rotation.y=-slope(item.s)
    }
    animals.forEach(([a,base],i)=>{
      a.visible=cottages[i].visible=stops[i]>s-9&&stops[i]<s+40
      const jump=i===stage&&atHouse?abs(sin((t-arrived)*5))*max(0,1-(t-arrived)/2.7)*.7:0
      a.position.y=base+jump+.024*sin(4*t+i)
      a.rotation.z=.064*sin(t*2+i)
    })
    dust.position.set(sin(t*.23)*1.6,.35*sin(.64*t),-s-5+cos(.24*t))
    renderer.render(scene,camera)
  }
  function tick(now){
    if(disposed)return
    frame=requestAnimationFrame(tick)
    if(document.hidden)return
    if((phase==='pause'||phase==='end')&&lightAt!==-100)return
    if((phase==='intro'||phase==='stop'||mobile)&&now-last<30)return
    const dt=last?min(.12,(now-last)/1000):.016;last=now;t+=dt
    if(phase==='run'){
      const n=Math.ceil(dt*60)
      for(let i=0;i<n&&phase==='run';i++)update(dt/n)
    }
    draw()
  }
  publish();draw();frame=requestAnimationFrame(tick)
  return {play,press,pause,reset,dispose(){
    disposed=true;cancelAnimationFrame(frame);observer.disconnect();events.abort()
    assets.forEach(asset=>asset.dispose());sun.shadow.dispose();renderer.dispose()
  }}
}
