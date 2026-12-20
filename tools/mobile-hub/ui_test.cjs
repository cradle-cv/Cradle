const fs=require('node:fs'),assert=require('node:assert/strict')
const cached={},inp=[]
class Element{
 constructor(){this.children=[];this.style={};this.value='';this.classList={add(){},remove(){},toggle(){}};this.checked=false;this.content={firstElementChild:{cloneNode:()=>new Element}};this.width=120;this.height=240;this.videoWidth=120;this.videoHeight=240;this.parts={}}
 querySelector(s){return this.parts[s]??=new Element}
 append(x){this.children.push(x)}
 replaceChildren(...args){this.children=args}
 showModal(){this.isOpen=true}
 close(){this.isOpen=false}
 setAttribute(){}
 setPointerCapture(){}
 getBoundingClientRect(){return{width:120,height:240,left:50,top:60}}
 getContext(){return {drawImage:()=>{this.n=(this.n||0)+1}}}
 async play(){}
 requestVideoFrameCallback(fn){this.draw=fn}
}
const document={getElementById:id=>cached[id]??=new Element,body:new Element,createElement:()=>new Element,querySelectorAll:()=>[],addEventListener(){}},window={addEventListener(){}}
let title='CRADLE 02',stops=0
const HTMLVideoElement={prototype:{requestVideoFrameCallback(){}}},navigator={mediaDevices:{getDisplayMedia:async()=>({getVideoTracks(){return [{label:title,getSettings(){return {displaySurface:'window'}}}]},active:true,getTracks:()=>[{stop:()=>stops++}]})}}
const createImageBitmap=async()=>({width:240,height:480,close(){}})
const fetch=async(url,opt)=>{
 const q=JSON.parse(opt.body)
 if(q.op==='input')inp.push(q)
 return {ok:true,headers:{get:()=>0},blob:()=>0,json:async()=>({version:2,notes:[],phones:Array.from({length:6},(_,i)=>({id:'p'+i,slot:i+1,system:i<3?'iOS':'Android',name:'test'+i,preview:true}))})}
}
const sleep=()=>new Promise(r=>setImmediate(r))
const app=fs.readFileSync(fs.existsSync('public/qunkong.html')?'public/qunkong.html':'qunkong.html','utf8').split('<script>')[1].split('</script>')[0]
eval(app+';\n('+run.toString()+')().catch(e=>{console.error(e);process.exit(1)})')
async function run(){
 $('pin').value='example'
 await scan();await sleep()
 assert.equal(phones.length,6)
 assert.equal(wall.children.length,6)
 $('cmd').value='第三台向上滑';parse();assert.equal(pending.ps[0].slot,3);assert.equal(inp.length,0);$('cancel').onclick()
 $('cmd').value='放大第二台';parse();assert.equal(focusSlot,2)
 $('cmd').value='返回六宫格';parse();assert.equal(focusSlot,0)
 $('cmd').value='全部向下滑';parse();$('yes').onclick();await sleep()
 assert.equal(inp.length,6);assert.ok(inp.every(q=>q.action==='down'))
 $('cmd').value='不要全部向上滑';parse();assert.equal(pending,null)
 const p=phones[0],c=p.canvas
 await share(p);assert.equal(link,null);assert.equal(stops,1)
 title='CRADLE 01'
 await share(p);await $('okLink').onclick()
 assert.ok(p.live)
 assert.deepEqual(p.live.rect,[0,0,120,240])
 p.live.video.draw(performance.now()+200)
 assert.ok(c.n>=3)
 c.onpointerdown({isPrimary:true,button:0,clientX:110,clientY:240,pointerId:2})
 c.onpointerup({clientX:110,clientY:120,pointerId:2})
 assert.equal(pending.action,'drag');assert.deepEqual(pending.extra.point,[.5,.75]);assert.deepEqual(pending.extra.end,[.5,.25])
 $('yes').onclick();await sleep();assert.equal(inp.length,7)
 $('quick').checked=true;c.onwheel({deltaY:50,preventDefault(){}});await sleep();assert.equal(inp.length,8)
 assert.equal(inp[7].action,'up')
 stopAll();assert.equal(stops,2);assert.equal(phones.length,0);assert.equal(key,'');assert.equal($('quick').checked,false)
 console.log('PASS simulated six screens, speech parser, window mismatch, video frames, drag, wheel, stop')
}
