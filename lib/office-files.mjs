// Large documents travel in bounded requests. Keep the existing wire format for small ones.
export const MAX_WORD_BYTES=8*1024*1024
export const PART_BYTES=2*1024*1024
export function checkWord(file,label){
 if(!file?.size||!file.name?.toLowerCase().endsWith('.docx'))throw Error(label+'请选择非空的 .docx 文件')
 if(file.size>MAX_WORD_BYTES)throw Error(label+'为 '+(file.size/1048576).toFixed(2)+' MB，单份上限 8 MB。请在 Word 中压缩图片后另存。')
}
export async function uploadWord(api,file,label,scope={},progress=()=>{}){
 checkWord(file,label)
 const id=crypto.randomUUID()
 const parts=Math.ceil(file.size/PART_BYTES)
 for(let i=0;i<parts;i++){
  progress('正在上传'+label+'（'+(i+1)+'/'+parts+'）…')
  const blob=file.slice(i*PART_BYTES,(i+1)*PART_BYTES)
  const chunk=await new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onerror=()=>reject(Error('无法读取'+label+'，请重新选择文件'))
   reader.onload=()=>resolve(reader.result.split(',')[1])
   reader.readAsDataURL(blob)
  })
  await api('officePart',{...scope,id,i,size:file.size,chunk})
 }
 return {name:file.name,upload:id,size:file.size}
}
