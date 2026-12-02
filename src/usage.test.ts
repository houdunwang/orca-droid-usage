import { assert, test } from 'orca/testing'
import { fetchUsage, readLimits, statusItem } from './usage.mjs'

const sample = (usedPercent: number, unlimited = false) => ({ usedPercent, unlimited, windowEnd: null })
const response = (fiveHour: object, weekly: object, monthly: object) => ({ limits: { standard: { fiveHour, weekly, monthly } } })

test('status selects the tightest window and expands all three', () => {
    const data = readLimits(response(sample(1), sample(92), sample(30)))
    assert.equal(statusItem(data, false).text, 'Droid · 7d 8% left')
    assert.equal(statusItem(data, false).tone, 'warning')
    assert.equal(statusItem(data, true).text, 'Droid · 5h 99% left · 7d 8% left · 30d 70% left')
})

test('uncapped and exhausted windows are distinct', () => {
    const data = readLimits(response(sample(0, true), sample(100), sample(0)))
    assert.equal(statusItem(data, false).tone, 'danger')
    const unlimited = sample(0, true)
    assert.equal(statusItem(readLimits(response(unlimited, unlimited, unlimited)), false).text, 'Droid · Unlimited')
})

test('failure states never invent quota and never expose response text', async () => {
    for (const [status, label] of [[401, 'Check key'], [403, 'Check key'], [429, 'Rate limited'], [503, 'Unavailable']] as const) {
        const result = await fetchUsage('test', async (_url, options) => {
            assert.equal(options.redirect, 'error')
            return new Response('sensitive diagnostic', { status })
        })
        assert.equal(result.label, label)
        assert.deepEqual(result.rows, [])
    }
    assert.equal((await fetchUsage('test', () => Promise.reject())).label, 'Offline')
    assert.equal((await fetchUsage('test', async () => Response.json(response(sample(-2), {}, {})))).label, 'Unavailable')
    assert.equal(readLimits({ usesTokenRateLimitsBilling: false }).label, 'No quota')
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
