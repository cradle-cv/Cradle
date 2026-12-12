// Mono PCM at 11025 Hz. Each slot is an eighth of a second.
const N=4096, sr=11025, hop=.125
const re=new Float32Array(N), im=re.slice(), win=re.slice(), cos=re.slice(), sin=re.slice(), rev=new Uint16Array(N)
for(let i=0;i<N;i++){
  cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=-Math.sin(2*Math.PI*i/N)
  win[i]=.5-.5*cos[i]
  rev[i]=(rev[i>>1]>>1)|((i&1)<<11)
}
function frame(data,mid){
  im.fill(0)
  for(let i=0;i<N;i++)re[rev[i]]=(data[mid+i-N/2]||0)*win[i]
  for(let h=1;h<N;h*=2){
    for(let j=0;j<N;j+=2*h)for(let i=j,k=0;i<j+h;i++,k+=N/(2*h)){
      const v=i+h,x=re[v]*cos[k]-im[v]*sin[k],y=re[v]*sin[k]+im[v]*cos[k]
      re[v]=re[i]-x;im[v]=im[i]-y;re[i]+=x;im[i]+=y
    }
  }
  const p=new Float32Array(96),chroma=new Float32Array(12)
  for(let i=20;i<700;i++)re[i]=Math.hypot(re[i],im[i])
  let peak=0,note=null
  for(let i=25;i<650;i++){
    const a=re[i-1],b=re[i],c=re[i+1]
    if(b<1||a>=b||c>b)continue
    const f=(i+.5*(a-c)/(a-2*b+c))*sr/N
    const n=Math.round(69+12*Math.log2(f/440))
    if(n<36||n>94)continue
    p[n]=Math.max(p[n],b)
    if(b>peak){peak=b;note=n}
  }
  for(let n=36;n<90;n++)if(p[n]>peak*.115){
    chroma[n%12]+=Math.sqrt(p[n]/peak)*(n>78?.45:1)
  }
  return {note,chroma}
}
const names='C C# D D# E F F# G G# A A# B'.split(' ')
function harmony(frames,i){
  const weights=new Float32Array(12)
  for(let j=Math.max(0,i-3);j<Math.min(i+5,frames.length);j++)
    frames[j].chroma.forEach((x,k)=>weights[k]+=x)
  const total=weights.reduce((x,y)=>x+y,0)
  let best=0,chord=''
  for(let r=0;r<12;r++)for(const t of [3,4]){
    const a=weights[r],b=weights[(r+t)%12],c=weights[(r+7)%12]
    const score=a*1.08+b+c*.96
    if(score>best&&a+b+c>total*.57&&Math.min(a,b,c)>total*.065){
      best=score;chord=names[r]+(t===3?'m':'')
    }
  }
  return chord
}
self.onmessage=({data})=>{
  const frames=[]
  for(let i=0;i<data.length/(sr*hop);i++){
    frames.push(frame(data,Math.round((i+.5)*sr*hop)))
    if(i%64===0)self.postMessage({progress:Math.floor(i*sr*hop/data.length*100)})
  }
  const slots=frames.map(({note},i)=>({
    note:i>0&&i+1<frames.length&&frames[i-1].note===frames[i+1].note?frames[i-1].note:note,
    chord:harmony(frames,i)
  }))
  self.postMessage({slots})
}
