// Deliberately independent of the grading provider registry and student data.
const ENDPOINT = 'https://developer.amd.com.cn/radeon/api/v1/chat/completions'
export const AMD_TEST_MODEL = 'DeepSeek-V4.1-Flash'

export function amdTestState(env = process.env) {
  const enabled = env.VERCEL_ENV === 'preview'
    || (!env.VERCEL && !env.VERCEL_ENV && env.NODE_ENV === 'development')
  return { enabled, configured: enabled && /^rc-[0-9a-f]{48}$/i.test(env.AMD_TOKEN_FACTORY_TEST_KEY?.trim() || '') }
}

export async function runAmdTest(env = process.env, request = fetch) {
  const state = amdTestState(env)
  if (!state.enabled) return { status: 403, error: 'AMD 测试仅在预览或本地开发环境可用。' }
  if (!state.configured) return { status: 503, error: '尚未在测试环境配置 AMD_TOKEN_FACTORY_TEST_KEY。' }
  const started = Date.now()
  try {
    const result = await request(ENDPOINT, {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
      headers: { Authorization: 'Bearer ' + env.AMD_TOKEN_FACTORY_TEST_KEY.trim(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: AMD_TEST_MODEL, max_tokens: 128, temperature: 0,
        messages: [{ role: 'user', content: '连接测试：请只返回两个大写英文字母 OK。' }],
      }),
    })
    if (result.status === 429) return { status: 429, error: 'AMD 当前限流或今日试用点数已用完，请稍后手动重试。' }
    if (result.status === 401 || result.status === 403) return { status: 502, error: 'AMD 未接受测试凭据，请在后台核对。' }
    if (!result.ok) return { status: 502, error: 'AMD 未成功返回（HTTP ' + result.status + '）。' }
    const data = await result.json()
    if (data.choices?.[0]?.message?.content?.trim() !== 'OK') {
      return { status: 422, error: '已连通 AMD，但未得到预期的测试文本。' }
    }
    return { status: 200, durationMs: Date.now() - started }
  } catch (e) {
    if (e?.name === 'TimeoutError' || e?.name === 'AbortError') return { status: 504, error: 'AMD 测试超过 15 秒，未自动重试。' }
    return { status: 502, error: 'AMD 测试连接失败。' }
  }
}
