// The middle C belongs to the thumb, not a global sustain shortcut.
// The left and right hands meet at C4; Z X C are the lower extension.
export const PIANO_MAP = Object.freeze({
  KeyZ:48, Digit1:49, KeyX:50, Digit2:51, KeyC:52,
  KeyA:53, KeyW:54, KeyS:55, KeyE:56, KeyD:57, KeyR:58, KeyF:59,
  Space:60, KeyU:61, KeyJ:62, KeyI:63, KeyK:64, KeyL:65, KeyP:66,
  Semicolon:67, BracketLeft:68, Quote:69, BracketRight:70, Enter:71, Backslash:72
})
const names=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B']
export const pitchName=n=>names[(n%12+12)%12]
export const pianoName=n=>pitchName(n)+(Math.floor(n/12)-1)
export const blackKey=n=>[1,3,6,8,10].includes((n%12+12)%12)
export const keyLabel=code=>({Space:'SPACE',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Enter:'↵',Backslash:'\\'}[code]||code.replace(/^Key|^Digit/,''))
export const KEY_HINTS=Object.fromEntries(Object.entries(PIANO_MAP).map(([code,n])=>[n,keyLabel(code)]))
const shapes=[
  ['', [0,4,7]], ['m',[0,3,7]], ['dim',[0,3,6]], ['aug',[0,4,8]],
  ['sus2',[0,2,7]], ['sus4',[0,5,7]], ['7',[0,4,7,10]], ['maj7',[0,4,7,11]],
  ['m7',[0,3,7,10]], ['mMaj7',[0,3,7,11]], ['m7♭5',[0,3,6,10]], ['dim7',[0,3,6,9]],
  ['6',[0,4,7,9]], ['m6',[0,3,7,9]], ['add9',[0,2,4,7]], ['madd9',[0,2,3,7]],
  ['9',[0,2,4,7,10]], ['maj9',[0,2,4,7,11]], ['m9',[0,2,3,7,10]]
]
export function detectPianoChord(notes){
  if(!notes.length)return ''
  const sorted=[...notes].sort((a,b)=>a-b),bass=sorted[0]%12,pcs=[...new Set(sorted.map(n=>n%12))]
  if(pcs.length<3)return ''
  // Try the lowest note first, then other possible roots. Return slash bass for inversion.
  for(const root of [bass,...pcs.filter(n=>n!==bass)]){
    const intervals=pcs.map(p=>(p-root+12)%12).sort((a,b)=>a-b)
    for(const [suffix,shape] of shapes){
      if(shape.length===intervals.length&&shape.every((n,i)=>n===intervals[i])){
        return pitchName(root)+suffix+(bass===root?'':'/'+pitchName(bass))
      }
    }
  }
  return ''
}
export const PIANO_EXERCISES=[
  {name:'流行 · 1564',steps:[['C',[60,64,67]],['G/B',[59,62,67]],['Am/C',[60,64,69]],['F/C',[60,65,69]]]},
  {name:'民谣 · 1645',steps:[['C',[60,64,67]],['Am/C',[60,64,69]],['F/C',[60,65,69]],['G/B',[59,62,67]]]},
  {name:'爵士 · ii–V–I',steps:[['Dm7',[50,57,60,65]],['G7',[55,59,62,65]],['Cmaj7',[48,59,64,67]]]},
  {name:'C 大调音阶',steps:[60,62,64,65,67,69,71,72].map((n,i)=>[pianoName(n),[n],[1,2,3,1,2,3,4,5][i]])}
]
