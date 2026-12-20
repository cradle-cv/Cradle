import test from 'node:test'
import assert from 'node:assert/strict'
import { amdTestState, runAmdTest } from '../app/api/ai-hub/amd-test.mjs'
const secret = 'rc-' + 'f'.repeat(48)
const env = { VERCEL_ENV:'preview', AMD_TOKEN_FACTORY_TEST_KEY:secret }
test('disabled in Production and when credentials are missing', async () => {
  assert.equal(amdTestState({ ...env, VERCEL_ENV:'production' }).enabled, false)
  assert.equal((await runAmdTest({...env,VERCEL_ENV:'production'}, ()=>assert.fail('must not call'))).status,403)
  assert.equal((await runAmdTest({VERCEL_ENV:'preview'}, ()=>assert.fail('must not call'))).status,503)
})
test('Preview sends exactly one synthetic prompt to the approved endpoint', async () => {
  let count=0
  const result=await runAmdTest(env,async (url, opts)=>{
    count++
    assert.equal(url,'https://developer.amd.com.cn/radeon/api/v1/chat/completions')
    assert.equal(opts.headers.Authorization,'Bearer '+secret)
    assert.equal(opts.redirect,'error')
    const data=JSON.parse(opts.body)
    assert.equal(data.model,'DeepSeek-V4.1-Flash')
    assert.equal(data.messages.length,1)
    return Response.json({choices:[{message:{content:'OK'}}]})
  })
  assert.equal(result.status,200)
  assert.equal(count,1)
  assert.ok(!JSON.stringify(result).includes(secret))
})
test('a 429 is not retried and the response is not leaked',async()=>{
  let count=0
  const result=await runAmdTest(env,async()=>{count++;return new Response(secret,{status:429})})
  assert.equal(result.status,429)
  assert.equal(count,1)
  assert.ok(!JSON.stringify(result).includes(secret))
})
