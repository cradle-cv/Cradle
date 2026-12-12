export const labels=['W','WD','D','SD','S','AS','A','WA']
export function direction(code,held){
  const key=code.slice(3)
  const other=[...held].reverse().find(c=>c!==code&&'WASD'.includes(c.slice(3)))
  const pair=labels.findIndex(l=>l===key+other?.[3]||l===other?.[3]+key)
  return pair<0?labels.indexOf(key):pair
}
const names='C C# D D# E F F# G G# A A# B'.split(' ')
export const pitch=n=>names[n%12]+(Math.floor(n/12)-1)
export const tuning=[40,45,50,55,59,64]
export function voicing(name){
  const shapes6={G6:'320000',D6:'xx0202',Fmaj7:'xx3210'}
  if(Object.hasOwn(shapes6,name)){
    const shape=shapes6[name]
    return {shape,notes:[...shape].map((x,i)=>x==='x'?null:pitch(tuning[i]+Number(x)))}
  }
  const m=/^([A-G])([#b]?)(m|5|6|7|m7|maj7|m7b5)?$/.exec(name)
  if(!m)return null
  const root=(names.indexOf(m[1])+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12
  const e=(root+8)%12,a=(root+3)%12, base=Math.min(e,a)
  const shapes={'6':['022120','x02222'],'5':['022xxx','x022xx'],m7b5:['0x0333','x0101x'],maj:['022100','x02220'],m:['022000','x02210'],7:['020100','x02020'],m7:['020000','x02010'],maj7:['021100','x02120']}
  const frets=shapes[m[3]||'maj'][e<a?0:1].split('').map(x=>x==='x'?null:Number(x)+base)
  return {shape:frets.map(f=>f??'x').join(''),notes:frets.map((f,i)=>f===null?null:pitch(tuning[i]+f))}
}

export const bankKeys={KeyQ:'live',KeyE:'G',KeyZ:'D',KeyC:'A'}
export function stringIndex(key, notes, assist){
  // 单拨 0 时跟随最低有效音；扫弦和谱架指定的旋律保留原弦位。
  return key===0 && assist!==0 ? Math.max(0,notes.findIndex(Boolean)) : key
}
