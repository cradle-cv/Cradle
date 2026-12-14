import {supabase} from '@/lib/supabase'
import {voicing,labels} from './campKeys'
export const rice="{title: 米店}\n{artist: 张玮玮}\n{key: C}\n{capo: 2}\n{time: 3/4}\n{tempo: 122}\n{comment: 吉他秀吧 阿辉 编配 · 和弦导读，按原谱编号，非逐音谱}\n\n{comment: 前奏 · 1}\n| [C] | [C] | [Em] | [Em] |\n| [Am7] | [Am7] | [G6] | [G6] |\n| [Fmaj7] | [Fmaj7] | [Am] | [Am] |\n| [D6] | [D6] | [G] | [G] |\n\n{comment: 主歌 · 17}\n| [C] | [C] | [Em] | [Em] |\n| [Am7] | [Am7] | [G6] | [G6] |\n| [Fmaj7] | [Fmaj7] | [Am] | [Am] |\n| [D6] | [D6] | [G] |\n\n{comment: 第一房 · 返回 17 · 32}\n| [G] |\n\n{comment: 第二房 · 33}\n| [G] |\n\n{comment: 副歌 · 34}\n| [C] | [C] | [Em] | [Em] |\n| [Am7] | [Am7] | [G6] | [G6] |\n| [Fmaj7] | [Fmaj7] | [Am] | [Am] |\n| [D6] | [D6] | [G] | [G] |\n\n{comment: 间奏 · 50}\n| [G] | [C] | [C] | [Em] |\n| [Em] | [Am7] | [Am7] | [G6] |\n| [G6] | [Fmaj7] | [Fmaj7] | [Fmaj7] [Am] |\n| [Am] | [D6] | [D6] | [G] |\n| [G] | [C] | [C] | [Em] |\n| [Em] | [Am7] | [Am7] | [G6] |\n| [G6] | [Fmaj7] | [Fmaj7] | [Am] |\n| [Am] | [D6] | [D6] | [G] |\n| [G] |\n\n{comment: 主歌 · 83}\n| [C] | [C] | [Em] | [Em] |\n| [Am7] | [Am7] | [G6] | [G6] |\n| [Fmaj7] | [Fmaj7] | [Am] | [Am] |\n| [D6] | [D6] | [G] |\n\n{comment: 第一房 · 返回 83 · 98}\n| [G] |\n\n{comment: 第二房 · 99}\n| [G] |\n\n{comment: 副歌 · 100}\n| [C] | [C] | [Em] | [Em] |\n| [Am7] | [Am7] | [G6] | [G6] |\n| [Fmaj7] | [Fmaj7] | [Am] | [Am] |\n| [D6] | [D6] | [G] | [G] |\n\n{comment: 尾奏 · 116}\n| [G] | [G] | [C] | [C] |\n| [Em] | [Em] | [Am7] | [Am7] |\n| [G6] | [G6] | [Fmaj7] | [Fmaj7] |\n| [Fmaj7] [Am] | [Am] | [D6] | [D6] |\n| [G] | [G] | [C] | [C] |\n| [Em] | [Em] | [Am7] | [Am7] |\n| [G6] | [G6] | [Fmaj7] | [Fmaj7] |\n| [Am] | [Am] | [D6] | [D6] |\n| [G] | [G] |\n"
export const hashes=['c193276f9cd6d85ce20337d984c0634edc39ea88a4303099b09006f65442ef4e','e006e250b77851b5b125b9ae834c98bebc62781192c941dd5fefa975c89ccb77','808911968990e100ccaeba6186b3fa29aacc5b58ada361393e04eec3558bb13a']
export async function pageNumber(f){
 const digest=await crypto.subtle.digest('SHA-256',await f.arrayBuffer())
 return hashes.indexOf(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join(''))
}
export const meta=(text,key)=>text.match(new RegExp('\\{'+key+':\\s*([^}]+)\\}','i'))?.[1]?.trim()
export function parse(chart,layout=[]){
 const steps=[],bad=new Set(),freq=new Map()
 let bar=0,part='',repeat=0
 for(const line of chart.replaceAll('♭','b').replaceAll('♯','#').split(/\r?\n/)){
   const mark=meta(line,'comment')||meta(line,'c')
   if(mark){part=mark;repeat=Number(mark.match(/返回\s*(\d+)/)?.[1])||0;continue}
   const clean=line.replace(/\{[^}]*\}/g,'').trim()
   if(!clean)continue
   const inline=/\[[A-G]/.test(clean)
   if(!inline&&!/^[A-Ga-z0-9#|:\/\s.+°(),%-]+$/.test(clean))continue
   const chunks=clean.includes('|')?clean.split('|'):inline?[clean]:clean.split(/\s+/)
   for(const chunk of chunks){
     const notes=inline?Array.from(chunk.matchAll(/\[([A-G][^\]]*)\]/g),m=>m[1]):chunk.split(/[\s,:]+/).filter(x=>/^[A-G][#b]?(?:[mM\d+°]|sus|dim|aug|add|\/|$)/.test(x))
     if(!notes.length)continue
     bar++
     for(const c of notes){
       if(!voicing(c)&&!['Dsus4','Dsus2','Asus2','Cadd9'].includes(c)){bad.add(c);continue}
       steps.push({c,bar,part})
       freq.set(c,(freq.get(c)||0)+1)
     }
     if(repeat>0&&repeat<bar&&steps.length<5000){
       const again=steps.filter(s=>s.bar>=repeat&&s.bar<bar)
       for(const item of again)steps.push({...item,part:'反复 · '+item.part})
       repeat=0
     }
   }
 }
 const order=[...freq.keys()].sort((a,b)=>freq.get(b)-freq.get(a))
 const wheel=[]
 const prefs=['C B#','Bm Am7','Am','Em','G','Dm D6','F Fmaj7','Cm G6']
 for(let i=0;i<order.length;i+=8){
   const batch=order.slice(i,i+8),row=Array(8).fill('')
   for(const c of batch){
     const at=prefs.findIndex((v,k)=>!row[k]&&v.split(' ').includes(c))
     if(at>=0)row[at]=c
   }
   for(const c of batch)if(!row.includes(c))row[row.indexOf('')]=c
   wheel.push(...row)
 }
 const valid=Array.isArray(layout)&&layout.length===wheel.length&&layout.slice().sort().join('|')===wheel.slice().sort().join('|')
 const keys=valid?layout:wheel
 return {steps,keys,bad:[...bad],order,capo:Math.min(12,Math.max(0,parseInt(meta(chart,'capo'))||0)),shortcut:c=>labels[keys.indexOf(c)%8]}
}
const bucket=supabase.storage.from('campfire-scores')
const table=()=>supabase.from('campfire_songs')
async function check(p){const {error,data}=await p;if(error)throw error;return data}
export async function list(uid,mode='guided'){
 const query=table().select('id,title,favorite,touched').eq('owner_id',uid)
 return check((mode==='free'?query.like('chart','{mode: free}%'):query.not('chart','like','{mode: free}%')).order('touched',{ascending:false}))
}
export async function get(uid,id){

 const row=await check(table().select('*').eq('owner_id',uid).eq('id',id).single())
 const files=await Promise.all(row.pages.map((ext,i)=>check(bucket.download(uid+'/'+id+'/'+i+'.'+ext))))
 return {...row,files}
}
export async function add(uid,row,files){

 const paths=[]
 try{
   for(const [i,file] of files.entries()){
     const path=uid+'/'+row.id+'/'+i+'.'+row.pages[i]
     await check(bucket.upload(path,file,{contentType:row.pages[i]==='pdf'?'application/pdf':'image/'+row.pages[i]}))
     paths.push(path)
   }
   await check(table().insert({...row,owner_id:uid}))
 }catch(err){if(paths.length)await bucket.remove(paths);throw err}
}
export async function update(uid,id,data){
 return check(table().update(data).eq('owner_id',uid).eq('id',id).select('id').single())
}
export async function remove(uid,id){

 const {pages}=await check(table().delete().eq('owner_id',uid).eq('id',id).select('pages').single())
 if(pages.length)await check(bucket.remove(pages.map((ext,i)=>uid+'/'+id+'/'+i+'.'+ext)))
}

// Six-line TAB: 1 is the top treble string. "+" marks a pinch, ":" an explicit fret.
const rolls={C:'543543',Em:'543543',Am7:'542542',G6:'643643',Fmaj7:'432432',Am:'432432',D6:'432432',G:'643643'}
const fills={
 16:'4',50:'6 4 3 6 4 2:1 2',52:'5 4 3 5 4:0 4',
 54:'5 4 3 5 2 2:1',55:'5+2:3 2 4 5 4 2',56:'5 4 3 2 2:0 3:2',
 59:'3 3:0 4 5:3 3:0 3',
 63:'4 4:2 4:3 4:2 4:3 3:0',64:'4+3 2 2:1 2 2:1 2:3',
 66:'4',67:'5+1 4 3 5 4 3',68:'5 4 3 5 1:3 1:1',
 69:'6+1 2:3 1 3 5 4 3',70:'5 4 3 5 2:1 2:3',
 71:'5+1 4 2:3 4 2 4',72:'1 4 2:3 4 2 4',73:'6+2 4 3 6 4 3',
 75:'4+3 3:0 3 2 2:0 3',76:'4:0+3:0 4 4:2',
 79:63,80:64,81:73,82:'4',115:'4',149:'4'
}
export const riceShapes={G6:'302000',Fmaj7:'0x321x',D6:'x00200'}
export function riceTab({bar,c}){
 const n=bar>=117&&bar<=148?bar-67:bar
 let line=n===61?(c==='Fmaj7'?'5:0+3:0 3':'4 3 3:0 4:3 4'):fills[n]
 if(typeof line==='number')line=fills[line]
 return (line?line.split(' '):[...rolls[c]]).map(col=>col.split('+').map(token=>{
   const [string,fret]=token.split(':')
   return {key:6-Number(string),fret:fret==null?null:Number(fret)}
 }))
}

// 所有曲谱通用的自动右手指法。4/4 默认 P-i-m-a-m-i-m-a；同小节多个和弦时平均分配拍数。
export function autoFingerTab({bar,c},index,steps=[],time='4/4'){
 const [top,bottom]=String(time||'4/4').split('/').map(Number)
 const beats=Number.isFinite(top)&&top>0?top:4
 const total=Math.max(2,Math.min(16,beats*(bottom===8?1:2)))
 let start=index,end=index
 while(start>0&&steps[start-1]?.bar===bar)start--
 while(end+1<steps.length&&steps[end+1]?.bar===bar)end++
 const count=end-start+1
 const from=Math.floor((index-start)*total/count)
 const to=Math.floor((index-start+1)*total/count)
 const shape=voicing(c)?.shape
 const bassIndex=shape?shape.split('').findIndex(f=>f!=='x'):-1
 const fallback={C:5,D:4,E:6,F:6,G:6,A:5,B:5}
 const bass=bassIndex>=0?6-bassIndex:(fallback[c[0]]??6)
 const pattern=[bass,3,2,1,2,3,2,1]
 return Array.from({length:Math.max(1,to-from)},(_,i)=>[{key:6-pattern[i%pattern.length],fret:null}])
}
