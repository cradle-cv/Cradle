import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MAX_WORD_BYTES,PART_BYTES,checkWord} from '../lib/office-files.mjs'
import {putPart,readUpload,keepWork,loadWork} from '../app/api/lulu-smart/large-files.mjs'

function fixture(){
 const files=new Map()
 const store={
  async list(){return {data:[]}},
  async upload(key,bytes){files.set(key,new Blob([bytes]));return {}},
  async download(key){return {data:files.get(key)}},
  async remove(keys){for(const key of keys)files.delete(key)}
 }
 const storage={async getBucket(){return {data:{public:false}}},from:()=>store}
 return {storage,files}
}

test('4 MiB plus one byte survives three requests, scope checks and download',async()=>{
 const db=fixture(),id=randomUUID(),size=2*PART_BYTES+1,doc={name:'完成稿.docx',size,upload:id}
 const bytes=Buffer.alloc(size,1)
 bytes.writeUInt32LE(0x04034b50)
 for(const i of [0,1,2]){
  const chunk=bytes.subarray(i*PART_BYTES,(i+1)*PART_BYTES).toString('base64')
  await putPart(db,'teacher:A',{id,i,size,chunk})
 }
 await assert.rejects(readUpload(db,'teacher:B',doc))
 await assert.rejects(readUpload(db,'task:A',doc))
 const {file}=await readUpload(db,'teacher:A',doc)
 assert.deepEqual(Buffer.from(file,'base64'),bytes)
 assert.equal(db.files.size,0)
 const ref=await keepWork(db,file)
 assert.notEqual(ref,file)
 assert.equal(await loadWork(db,ref),file)
 assert.equal(await loadWork(db,'small'),'small')
})
test('reject invalid sizes, public storage and incomplete uploads',async()=>{
 const db=fixture(),id=randomUUID()
 assert.throws(()=>checkWord({size:MAX_WORD_BYTES+1,name:'x.docx'},'完成版'),/8 MB/)
 await assert.rejects(putPart(db,'a',{id,i:1,size:12,chunk:''}))
 await assert.rejects(readUpload(db,'a',{upload:id,size:12,name:'file.docx'}))
 db.storage.getBucket=async()=>({data:{public:true}})
 await assert.rejects(putPart(db,'a',{id,i:0,size:4,chunk:'UEsDBA=='}),/隐私/)
 assert.equal(db.files.size,0)
})
