import pages from './content.js'
const $=id=>document.getElementById(id)
const stage=$('stage'), panel=$('panel'), total=pages.length
const part=n=>n===1?'年度回望':n<5?'人类与科学':n<9?'技术与生活':n<14?'创作与探索':n<18?'手艺与职业':'写给自己'
const pad=n=>String(n).padStart(2,'0')
const title=n=>pages[n-1].title
const fromHash=()=>Math.max(1,Math.min(total,Number(location.hash.slice(1))|0))
let current=0, interval, startTouch, audio
const cache=new Map()
function element(tag,text,cls){
 const node=document.createElement(tag)
 if(text!=null)node.textContent=text
 if(cls)node.className=cls
 return node
}
function action(text,fn,cls=''){
 const btn=element('button',text,cls)
 btn.type='button';btn.onclick=fn;return btn
}
function feedback(box){
 const f=element('div','','feedback')
 f.setAttribute('role','status');box.append(f);return f
}
const topics={
 4:[['看原句','今天，教室里有一束光。'],['换一个字','今天，教室里有一束花。一个字改变了画面。DNA 的变化是否起作用，还要结合实验判断。']],
 6:[['摄影棚','请它沿同一条轨迹移动相机，人来安排每一件道具的位置。'],['陶艺室','让它重复转动展示台，和同学一起给作品拍一圈定格照片。']],
 7:[['听一座城','过桥时播放江上的声音。你会把哪一句南昌话留到最后？'],['看一座城','在车窗边选一个固定角度，拍下城市从黄昏亮到夜晚。']],
 8:[['送给室友','记得他总在熄灯前看几页书。试着描述一盏不会打扰别人的灯。'],['送给家人','找一件能让人想起某次旅行的小东西。你会用什么关键词？']],
 11:[['想听老街的声音','路线灵感　从小巷里的早餐店出发，收集叫卖声和锅铲声，再走到江边听风。'],['想拍一场日落','路线灵感　先找一个能看见桥的地方，再沿赣江慢走，等第一盏路灯亮起。']],
 12:[['英语','What was your favorite food growing up?'],['日语','子どもの頃、どんな食べ物が一番好きでしたか？'],['法语','Quel était votre plat préféré quand vous étiez enfant ?']],
 13:[['找旋臂','从明亮的中心往外看，能不能沿着蓝色星带，用手指画出一条弧线？'],['找颜色','中心偏金黄，外侧偏蓝。记下最先注意到的两种颜色，和同桌比较。']],
 14:[['手上的功夫','折一张餐巾，调一次焦，或者给自行车补胎。把熟练的动作放慢一次。'],['和人打交道','把一道熟悉的家乡菜，介绍给从没听过它的人。']],
 17:[['旅行策划','和一位导游走一段老街，做一份从清晨到午后的步行地图。'],['影像与设计','和摄影师选同一个街角，拍三种光线，排成一页小型摄影展。'],['商贸与服务','和店主聊一件商品的来历，做一段 30 秒的故事介绍。'],['技术与开发','请同学试用你做的街区导览页，根据他们第一次点击的位置调整布局。']]
}
function options(box,items){
 const row=element('div',null,'buttons');box.append(row)
 const note=feedback(box)
 for(const [name,content] of items){
  const btn=action(name,()=>{
   for(const b of row.children)b.setAttribute('aria-pressed',String(b===btn))
   note.textContent=content
   if(note.getBoundingClientRect().bottom>stage.getBoundingClientRect().bottom)note.scrollIntoView({block:'nearest'})
  })
  btn.setAttribute('aria-pressed','false');row.append(btn)
 }
}
function zoom(fig,box,n){
 const img=fig.querySelector('img'),btn=action('放大细节',()=>toggle(.65,.35))
 function toggle(x,y){
  const big=fig.classList.toggle('zoomed')
  img.style.transformOrigin=x*100+'% '+y*100+'%'
  btn.textContent=big?'回到全图':'放大细节'
 }
 fig.classList.add('zoomable')
 fig.onclick=e=>{const r=fig.getBoundingClientRect();toggle((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}
 const row=element('div',null,'buttons');row.append(btn);box.append(row)
}
function race(box){
 const value=element('output',null,'big'), info=element('p'),range=element('input',null,'range')
 range.id='minutes';range.type='range';range.min=35;range.max=155;range.value=90;range.setAttribute('aria-label','半马用时估计，单位为分钟')
 const slider=()=>{value.textContent=range.value+' 分钟';info.textContent='按这个速度，跑 400 米约需 '+Math.round(range.value*60*.4/21.1)+' 秒。'}
 range.oninput=slider;slider()
 const row=element('div',null,'buttons')
 const btn=action('揭晓完赛时间',()=>{
  range.hidden=!range.hidden
  if(range.hidden){value.textContent='50 分 26 秒';info.textContent='约每 57 秒跑完一个 400 米的操场。';btn.textContent='再试一次'}
  else{slider();btn.textContent='揭晓完赛时间'}
 })
 row.append(btn);box.append(element('p','拖动滑杆，猜猜冠军的用时。','fine'),value,range,info,row)
}
function stopAudio(){if(audio){audio.close().catch(()=>{});audio=null}}
function music(box){
 const row=element('div',null,'buttons');box.append(row)
 const status=feedback(box)
 async function play(fast){
  stopAudio()
  try{
   const ctx=audio=new AudioContext();await ctx.resume()
   if(ctx!==audio)return
   const beat=fast ? .27 : .49,base=ctx.currentTime+.06
   function tone(note,start,vol,duration){
    const osc=ctx.createOscillator(),gain=ctx.createGain()
    osc.type=fast?'triangle':'sine';osc.frequency.value=440*2**((note-69)/12)
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(vol,start+.035)
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
    osc.connect(gain).connect(ctx.destination);osc.start(start);osc.stop(start+duration+.03)
   }
   ;[64,67,71,72,71,67,64,62,60,64,67,69,67,64,62,60].forEach((v,i)=>tone(v+(fast?12:0),base+i*beat,.16,beat*2.6))
   ;[[48,55,59],[45,52,55],[41,48,57],[43,50,59]].forEach((ch,i)=>ch.forEach(v=>tone(v,base+4*i*beat,.068,beat*4)))
   status.textContent=fast?'正在播放轻快版':'正在播放舒缓版'
   setTimeout(()=>{if(audio===ctx){status.textContent='听完了。你想给这段旋律配上什么画面？';stopAudio()}},beat*18500+120)
  }catch{status.textContent='这个浏览器暂时无法播放，请换用系统浏览器。'}
 }
 row.append(action('▷ 舒缓版',()=>play(false)),action('▷ 轻快版',()=>play(true)),action('停止',()=>{stopAudio();status.textContent=''}))
 box.append(element('p','课堂试听为网页合成的原创旋律，仅演示节奏和音色变化。','fine'))
}
function album(box){
 const grid=element('div',null,'strip')
 const pics=[[2,'04.07'],[1,'04.06'],[20,'04.10']]
 function draw(list){
  grid.replaceChildren()
  for(const [id,date] of list){
   const fig=element('div'),img=element('img');img.src='y26/'+id+'.webp';img.alt=pages[id-1].alt
   fig.append(img,element('span',date));grid.append(fig)
  }
 }
 draw(pics);const row=element('div',null,'buttons')
 row.append(action('按日期整理照片',()=>draw([...pics].sort((a,b)=>a[1].localeCompare(b[1])))),action('还原',()=>draw(pics)))
 box.append(grid,row,element('p','本地模拟演示，只整理这三张课堂照片。','fine'))
}
function hotel(box){
 const row=element('div',null,'buttons'), count=action('开始排练 60 秒',()=>{
  if(interval){clearInterval(interval);interval=null;count.textContent='重新排练 60 秒';return}
  const end=Date.now()+60000
  count.textContent='停止计时 · 60 秒'
  interval=setInterval(()=>{const s=Math.ceil((end-Date.now())/1000);if(s>0){count.textContent='停止计时 · '+s+' 秒';return}clearInterval(interval);interval=null;count.textContent='再来 60 秒';msg.textContent='现在，请客人说说最喜欢的那个细节。'},250)
 })
 count.id='timer'
 const prefs=['“我想寄一张有当地风景的明信片。”','“我最喜欢热闹的小吃店。”','“想在江边拍一张有纪念意义的照片。”']
 let i=0
 row.append(action('听听客人的心愿',()=>{msg.textContent=prefs[i++%prefs.length]}),count)
 box.append(row);const msg=feedback(box)
}
function discuss(box){
 const selector=element('select')
 selector.setAttribute('aria-label','选择一个讨论主题')
 for(let i=1;i<=16;i++)selector.add(new Option(pad(i)+'　'+pages[i].topic.split('　').at(-1),String(i)))
 const prompt=element('h2',null,'prompt'),tip=element('p')
 const change=()=>{const x=pages[selector.value];prompt.textContent=x.question;tip.textContent=x.tryit;tip.hidden=true;more.textContent='找点灵感'}
 const row=element('div',null,'buttons')
 const more=action('找点灵感',()=>{tip.hidden=!tip.hidden;more.textContent=tip.hidden?'找点灵感':'收起灵感'})
 row.append(selector,action('随机抽一题',()=>{selector.selectedIndex=(selector.selectedIndex+1+Math.floor(Math.random()*15))%16;change()},'solid'),more)
 selector.onchange=change;change();box.append(row,prompt,tip)
}
function write(box){
 const field=element('textarea'),group=element('div',null,'buttons')
 field.placeholder='那天，我看见……\n今天再看，我想起……'
 field.setAttribute('aria-label','我的年度回顾');field.rows=3;field.maxLength=1200
 const save=action('保存到本机',()=>{
  const url=URL.createObjectURL(new Blob([field.value],{type:'text/plain;charset=utf-8'}))
  const a=element('a');a.download='我的2026.txt';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)
 })
 save.disabled=true;field.oninput=()=>save.disabled=!field.value.trim()
 group.append(save);box.append(field,group,element('p','文字只留在本页，刷新或关闭前请自行保存。','fine'))
}
function make(n){
 const page=pages[n-1],{topic,title,alt,desc,question}=page
 const article=element('article',null,'slide s'+n),box=element('div',null,'copy')
 article.append(box)
 const fig=element('figure')
 if(alt){
  const img=element('img');img.alt=alt;img.src='y26/'+n+'.webp'
  if([7,8,15,16,20].includes(n))fig.className='trim'
  fig.append(img);article.append(fig)
 }
 if(n===1){
  article.classList.add('cover')
  box.append(element('div',topic,'byline'),element('h1',title),action('开始放映　→',()=>go(2),'do open'))
  article.append(element('small','NASA 摄影　地落　2026 年 4 月 6 日'))
  return article
 }
 if(n===3)article.classList.add('sky')
 if(!alt)article.classList.add('wide')
 if([4,6,9,12,14,16,17].includes(n))article.classList.add('reverse')
 box.append(element('div',topic,'meta'),element('h1',title))
 if(n===2){const distance=element('strong','40.7','big');distance.append(element('em',' 万公里'));box.append(distance)}
 box.append(element('p',desc))
 if(n===18){discuss(box);return article}
 if(n===5)race(box)
 if(n===10)album(box)
 if(n===12)box.append(element('p','“小时候，你最喜欢吃什么？”','fine'))
 if(n===13||n===16)zoom(fig,box,n)
 if(n===9)music(box)
 if(topics[n])options(box,topics[n])
 if(n===15)hotel(box)
 box.append(element('p',question,'ask'))
 if(n>1&&n<18){const d=element('details'),sum=element('summary','试试这个想法');d.append(sum,element('p',page.tryit));box.append(d);d.ontoggle=()=>{if(d.open&&d.isConnected)d.scrollIntoView({block:'nearest'})}}
 if(n===19)write(box)
 else if(n===20)box.append(element('p',page.tryit,'fine'))
 return article
}
function go(n,update=true){
 if(n===current||n<1||n>total)return
 if(panel.open)panel.close()
 if(interval){clearInterval(interval);interval=null;$('timer').textContent='重新排练 60 秒'}
 stopAudio();current=n
 if(!cache.has(n))cache.set(n,make(n))
 stage.className=[1,3,6,9,13,14,16,20].includes(n)?'dark':''
 stage.replaceChildren(cache.get(n));stage.scrollTop=0
 $('prev').disabled=n===1
 $('count').textContent=pad(n)+' / '+total
 $('next').textContent=n===total?'回到开场':'下一幕　→'
 $('next').setAttribute('aria-label',n===total?'回到开场':'下一幕')
 $('section').textContent=part(n)
 Array.from($('track').children).forEach((b,i)=>{b.classList.toggle('seen',i<n-1);b.setAttribute('aria-current',String(i===n-1))})
 if(update)history.replaceState(null,'','#'+n)
 if(pages[n]?.alt){const img=new Image();img.src='y26/'+(n+1)+'.webp'}
}
function openPanel(name){
 const inside=$('inside');inside.replaceChildren();$('paneltitle').textContent=name
 if(name==='课堂目录'){
  let heading=''
  pages.forEach((page,i)=>{
   if(heading!==part(i+1)){heading=part(i+1);inside.append(element('h3',heading))}
   const btn=action('',()=>{panel.close();go(i+1)},'jump')
   btn.append(element('span',pad(i+1)),title(i+1),element('small',page.mins+' 分钟'))
   btn.setAttribute('aria-current',String(i+1===current));inside.append(btn)
  })
 }else if(name==='扫码打开课件'){
  const img=element('img');img.src='y26/join.svg';img.alt='小信年度课件二维码'
  inside.append(img,element('p','用手机扫码，从第一幕开始。每台设备独立操作，答案不会上传。'))
 }else{
  const page=pages[current-1]
  inside.append(element('p',page.mins+' 分钟。'+page.note),element('h3','可以试试'),element('p',page.tryit))
  inside.append(element('h3','资料与图像出处'))
  for(const src of page.s){
   const idx=src.indexOf('https://')
   if(idx<0){inside.append(element('p',src));continue}
   const link=element('a',src.slice(0,idx)+' ↗');link.href=src.slice(idx);link.target='_blank';link.rel='noopener noreferrer';inside.append(link)
  }
 }
 panel.showModal();panel.scrollTop=0
}
$('close').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel)panel.close()}
$('contents').onclick=()=>openPanel('课堂目录')
$('guide').onclick=()=>openPanel('第 '+pad(current)+' 幕 · 讲解与出处')
$('join').onclick=()=>openPanel('扫码打开课件')
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').textContent='全屏不可用'}}
if(!document.fullscreenEnabled)$('full').hidden=true
document.onfullscreenchange=()=>{$('full').textContent=document.fullscreenElement?'退出全屏':'全屏'}
$('next').onclick=()=>go(current===total?1:current+1)
$('prev').onclick=()=>go(current-1)
pages.forEach((_,i)=>{const btn=action('',()=>go(i+1));btn.title=pad(i+1)+' '+title(i+1);btn.setAttribute('aria-label',btn.title);$('track').append(btn)})
if(self!==top){
 $('back').textContent='小信年度课堂';$('back').removeAttribute('href')
 window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data?.type==='xiaoxin:year2026'&&[1,-1].includes(e.data.step)&&!panel.open)go(current+e.data.step)})
}
window.addEventListener('hashchange',()=>go(fromHash(),false))
document.addEventListener('keydown',e=>{
 if(panel.open||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable]'))return
 const k=e.key
 if(k===' '&&e.target.closest('button,a'))return
 if(['PageDown','ArrowRight',' ','PageUp','ArrowLeft','Home','End'].includes(k)){
  e.preventDefault();go(k==='Home'?1:k==='End'?total:current+(['PageUp','ArrowLeft'].includes(k)?-1:1))
 }
})
stage.addEventListener('touchstart',e=>{startTouch=e.touches.length===1&&!e.target.closest('input,textarea,button,a')?e.touches[0]:null},{passive:true})
stage.addEventListener('touchend',e=>{
 if(!startTouch)return
 const dx=e.changedTouches[0].clientX-startTouch.clientX,dy=e.changedTouches[0].clientY-startTouch.clientY
 if(Math.abs(dx)>65&&Math.abs(dx)>1.5*Math.abs(dy))go(current+(dx>0?-1:1));startTouch=null
},{passive:true})
go(fromHash(),false)
