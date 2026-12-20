// Salamander Grand Piano by Alexander Holm (CC BY 3.0).
// Samples served from the same origin, not synthesized oscillators.
const FILES=[]
for(let n=21;n<=108;n+=3){
  const name=['C','Cs','D','Ds','E','F','Fs','G','Gs','A','As','B'][n%12]+(Math.floor(n/12)-1)
  FILES.push({n,file:name+'.mp3'})
}
const prioritized=[...FILES].sort((a,b)=>Math.abs(a.n-60)-Math.abs(b.n-60))
export const SAMPLE_COUNT=FILES.length
export class CampPianoAudio {
  constructor(onStatus,options={}){
    this.onStatus=onStatus
    const AC=window.AudioContext||window.webkitAudioContext
    if(!AC)throw Error('Web Audio unavailable')
    this.context=new AC({latencyHint:'interactive'})
    this.samples=new Map()
    this.active=new Map()
    this.voices=new Set()
    this.pedal=false
    this.closed=false
    this.loading=false
    this.abort=new AbortController()
    const ctx=this.context
    this.master=ctx.createGain()
    this.master.gain.value=options.volume??.75
    this.compressor=ctx.createDynamicsCompressor()
    this.compressor.threshold.value=-13
    this.compressor.knee.value=18
    this.compressor.ratio.value=3
    this.compressor.attack.value=.003
    this.compressor.release.value=.22
    this.master.connect(this.compressor)
    this.compressor.connect(ctx.destination)
    this.dry=ctx.createGain()
    this.dry.gain.value=.92
    this.dry.connect(this.master)
    this.reverb=ctx.createConvolver()
    const length=Math.ceil(ctx.sampleRate*1.65)
    const impulse=ctx.createBuffer(2,length,ctx.sampleRate)
    for(let c=0;c<2;c++){
      const channel=impulse.getChannelData(c)
      for(let i=0;i<length;i++)channel[i]=(Math.random()*2-1)*Math.pow(1-i/length,3.7)
    }
    this.reverb.buffer=impulse
    this.wet=ctx.createGain()
    this.wet.gain.value=options.reverb??.10
    this.reverb.connect(this.wet)
    this.wet.connect(this.master)
  }
  publish(){
    if(!this.closed)this.onStatus?.({loaded:this.samples.size,total:SAMPLE_COUNT,loading:this.loading,failed:!this.loading&&this.samples.size<SAMPLE_COUNT,state:this.context.state})
  }
  async load(){
    if(this.loading||this.closed)return
    this.loading=true;this.publish()
    const ctx=this.context
    const remaining=prioritized.filter(x=>!this.samples.has(x.n))
    // Core register first, then the rest of all 88 keys. Bounded parallel downloads.
    for(let i=0;i<remaining.length&&!this.closed;i+=6){
      await Promise.all(remaining.slice(i,i+6).map(async ({n,file})=>{
        try{
          const response=await fetch('/audio/piano/'+file,{signal:this.abort.signal,cache:'force-cache'})
          if(!response.ok)throw Error('Sample '+response.status)
          const buffer=await ctx.decodeAudioData(await response.arrayBuffer())
          if(this.closed)return
          this.samples.set(n,buffer)
          for(const entry of this.active.values())if(!entry.voice)this.startVoice(entry)
          this.publish()
        }catch(error){if(error.name!=='AbortError'&&!this.closed)console.warn('Piano sample unavailable:',file)}
      }))
    }
    this.loading=false;this.publish()
  }
  resume(){
    if(this.closed)return
    if(this.context.state==='suspended'||this.context.state==='interrupted')this.context.resume().then(()=>this.publish()).catch(()=>this.publish())
  }
  setVolume(value){if(!this.closed)this.master.gain.setTargetAtTime(value,this.context.currentTime,.025)}
  setReverb(value){if(!this.closed)this.wet.gain.setTargetAtTime(value,this.context.currentTime,.03)}
  press(id,note,velocity=.78){
    if(this.closed||this.active.has(id)||note<21||note>108)return
    this.resume()
    const entry={id,note,velocity:Math.max(.05,Math.min(1,velocity)),voice:null}
    this.active.set(id,entry)
    this.startVoice(entry)
  }
  startVoice(entry){
    if(this.closed||entry.voice||!this.active.has(entry.id))return
    let nearest=null
    for(const n of this.samples.keys())if(nearest===null||Math.abs(n-entry.note)<Math.abs(nearest-entry.note))nearest=n
    // Don't substitute an obviously wrong high/low sample while the first batch is loading.
    if(nearest===null||Math.abs(nearest-entry.note)>(this.loading?2:6))return
    if(this.voices.size>=64){
      const eldest=[...this.voices].find(v=>v.released)||this.voices.values().next().value
      if(eldest)this.stop(eldest,.018)
    }
    const ctx=this.context
    const src=ctx.createBufferSource(), gain=ctx.createGain()
    src.buffer=this.samples.get(nearest)
    src.playbackRate.value=Math.pow(2,(entry.note-nearest)/12)
    // Velocity changes amplitude and brightness without inventing sample layers.
    const filter=ctx.createBiquadFilter()
    filter.type='lowpass'
    filter.frequency.value=2500+entry.velocity*13000
    filter.Q.value=.22
    gain.gain.value=.36*Math.pow(entry.velocity,1.55)
    src.connect(filter);filter.connect(gain);gain.connect(this.dry);gain.connect(this.reverb)
    const voice={src,gain,filter,released:false,stopping:false,note:entry.note}
    entry.voice=voice;this.voices.add(voice)
    src.onended=()=>{
      this.voices.delete(voice)
      try{src.disconnect();gain.disconnect();filter.disconnect()}catch{}
    }
    try{src.start()}catch{this.voices.delete(voice);entry.voice=null}
  }
  release(id){
    const entry=this.active.get(id)
    if(!entry)return
    this.active.delete(id)
    if(!entry.voice)return
    entry.voice.released=true
    if(!this.pedal)this.stop(entry.voice)
  }
  stop(voice,decay=.060){
    if(voice.stopping)return
    voice.stopping=true
    // Remove it from the scheduling pool immediately; onended owns node cleanup.
    this.voices.delete(voice)
    const t=this.context.currentTime
    try{
      voice.gain.gain.cancelScheduledValues(t)
      voice.gain.gain.setTargetAtTime(.00001,t,decay)
      voice.src.stop(t+decay*7+.025)
    }catch{}
  }
  setPedal(down){
    if(this.closed)return
    this.pedal=Boolean(down)
    if(!this.pedal)for(const voice of this.voices)if(voice.released)this.stop(voice,.095)
  }
  panic(){
    for(const voice of this.voices)this.stop(voice,.018)
    this.active.clear();this.pedal=false
  }
  dispose(){
    if(this.closed)return
    this.panic();this.closed=true;this.abort.abort()
    this.samples.clear()
    this.context.close().catch(()=>{})
  }
}
