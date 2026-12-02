import { assert, test } from 'orca/testing'
import { fetchUsage, readLimits, statusItem } from './usage.mjs'

const sample = (usedPercent: number, unlimited = false) => ({ usedPercent, unlimited, windowEnd: null })
const response = (fiveHour: object, weekly: object, monthly: object) => ({ limits: { standard: { fiveHour, weekly, monthly } } })

test('status selects the tightest window and expands all three', () => {
    const data = readLimits(response(sample(1), sample(92), sample(30)))
    assert.equal(statusItem(data, false).text, 'Droid · 7 天 剩余 8%')
    assert.equal(statusItem(data, false).tone, 'warning')
    assert.equal(statusItem(data, true).text, 'Droid · 5 小时 剩余 99% · 7 天 剩余 8% · 30 天 剩余 70%')
})

test('uncapped and exhausted windows are distinct', () => {
    const data = readLimits(response(sample(0, true), sample(100), sample(0)))
    assert.equal(statusItem(data, false).tone, 'danger')
    const unlimited = sample(0, true)
    assert.equal(statusItem(readLimits(response(unlimited, unlimited, unlimited)), false).text, 'Droid · 无上限')
})

test('failure states never invent quota and never expose response text', async () => {
    for (const [status, label] of [[401, '检查密钥'], [403, '检查密钥'], [429, '请求过于频繁'], [503, '暂时不可用']] as const) {
        const result = await fetchUsage('test', async (_url, options) => {
            assert.equal(options.redirect, 'error')
            return new Response('sensitive diagnostic', { status })
        })
        assert.equal(result.label, label)
        assert.deepEqual(result.rows, [])
    }
    assert.equal((await fetchUsage('test', () => Promise.reject())).label, '连接失败')
    assert.equal((await fetchUsage('test', async () => Response.json(response(sample(-2), {}, {})))).label, '暂时不可用')
    assert.equal(readLimits({ usesTokenRateLimitsBilling: false }).label, '无滚动额度')
})

test('a successful read sends the key only to the Factory billing endpoint and preserves reset times', async () => {
    const end = '2030-10-18T22:00:00Z'
    const result = await fetchUsage('sample', async (url, options) => {
        assert.equal(url, 'https://api.factory.ai/api/billing/limits')
        assert.equal(options.headers.Authorization, 'Bearer sample')
        return Response.json(response({ usedPercent: 23, windowEnd: end }, sample(0), sample(0)))
    })
    assert.equal(result.rows[0].reset, end)
    assert.equal(result.rows[0].remaining, 77)
})
