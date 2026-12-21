import {createHash,randomUUID} from 'node:crypto'
import {MAX_WORD_BYTES,PART_BYTES,checkWord} from '../../../lib/office-files.mjs'

const bucket='lulu-office-private'
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
const prefix='office-blob:'
const invalid=()=>Error('Word 分片无效，请重新上传')
const count=size=>Math.ceil(size/PART_BYTES)
const path=(scope,id,i)=>'tmp/'+createHash('sha256').update(JSON.stringify([scope,id])).digest('hex')+'-'+i
function validate(id,size){
 if(typeof id!=='string'||!uuid.test(id)||!Number.isSafeInteger(size)||size<1||size>MAX_WORD_BYTES)throw invalid()
}
async function prepare(storage){
 const info=await storage.getBucket(bucket)
 if(!info.data){
  const made=await storage.createBucket(bucket,{public:false,fileSizeLimit:MAX_WORD_BYTES,allowedMimeTypes:['application/octet-stream']})
  if(made.error){
   const retry=await storage.getBucket(bucket)
   if(!retry.data||retry.data.public)throw Error('文档临时存储未就绪，请稍后重试')
  }
 }else if(info.data.public)throw Error('文档存储隐私设置异常，已停止上传')
}
export async function putPart(db,scope,{id,i,size,chunk}){
 validate(id,size)
 if(!Number.isInteger(i)||i<0||i>=count(size)||typeof chunk!=='string'||chunk.length>2800000)throw invalid()
 const bytes=Buffer.from(chunk,'base64')
 if(bytes.length!==Math.min(PART_BYTES,size-i*PART_BYTES))throw invalid()
 if(i===0){
  if(bytes.length<4||bytes.readUInt32LE(0)!==0x04034b50)throw Error('无法识别 Word 文件，请在 Word 中另存为未加密的 .docx')
 }
 await prepare(db.storage)
 const store=db.storage.from(bucket)
 const {error}=await store.upload(path(scope,id,i),bytes,{contentType:'application/octet-stream',upsert:false})
 if(error)throw Error('第 '+(i+1)+' 个文件分片上传失败，请重试')
 // Completed requests remove their chunks immediately. Sweep interrupted uploads as well.
 if(i===0){
  const {data}=await Promise.resolve(store.list('tmp',{limit:50,sortBy:{column:'created_at',order:'asc'}})).catch(()=>({}))
  const expired=data?.filter(f=>Date.parse(f.created_at)<Date.now()-3600000).map(f=>'tmp/'+f.name)
  if(expired?.length)await store.remove(expired).catch(()=>{})
 }
 return true
}
export async function readUpload(db,scope,doc){
 if(!doc?.upload)return doc
 const {upload,size,name}=doc
 validate(upload,size)
 if(typeof name!=='string'||name.length>255)throw invalid()
 checkWord(doc,'文档')
 const store=db.storage.from(bucket)
 const paths=Array.from({length:count(size)},(_,i)=>path(scope,upload,i))
 const chunks=await Promise.all(paths.map(async key=>{
  const {data,error}=await store.download(key)
  if(error||!data)throw Error('文件上传未完成或已过期，请重新上传')
  return Buffer.from(await data.arrayBuffer())
 }))
 const bytes=Buffer.concat(chunks)
 if(bytes.length!==size)throw invalid()
 await store.remove(paths).catch(()=>{})
 return {name,file:bytes.toString('base64')}
}
export async function keepWork(db,file){
 if(file.length<=2800000)return file
 const key=randomUUID()
 const {error}=await db.storage.from(bucket).upload('work/'+key,Buffer.from(file,'base64'),{contentType:'application/octet-stream',upsert:false})
 if(error)throw Error('大文件答卷未能保存，请重新提交')
 return prefix+key
}
export async function loadWork(db,value){
 if(!value?.startsWith(prefix))return value
 const key=value.slice(prefix.length)
 if(!uuid.test(key))throw Error('答卷标识无效')
 const {data,error}=await db.storage.from(bucket).download('work/'+key)
 if(error||!data)throw Error('答卷暂时无法读取，请重试')
 return Buffer.from(await data.arrayBuffer()).toString('base64')
}
export async function discardWork(db,value){
 if(value?.startsWith(prefix))await db.storage.from(bucket).remove(['work/'+value.slice(prefix.length)]).catch(()=>{})
}
