import { assert, mockHost, mountWorker, test } from 'orca/testing'
import * as plugin from './worker.mjs'

test('connect, expand, refresh and disconnect through the same APIs as the sidebar', async () => {
    const host = mockHost({ capabilities: ['secrets:own'], results: { 'statusBar.update': { ok: true } } })
    const originalFetch = globalThis.fetch
    const window = { usedPercent: 40, windowEnd: null }
    const secret = 'example-test-only'
    let requests = 0
    globalThis.fetch = async () => {
        requests++
        return Response.json({ limits: { standard: { fiveHour: window, weekly: window, monthly: window } } })
    }
    const local = async () => ({ label: 'Standard usage', rows: [{ label: '5h', remaining: 90, reset: null }], message: '' })
    const worker = await mountWorker({ ...plugin, default: orca => plugin.default(orca, local) }, { host })
    try {
        assert.equal((await worker.request('usage.refresh')).source, 'Droid CLI')
        assert.equal(requests, 0)
        const connected = await worker.request('usage.connect', { key: secret })
        assert.equal(connected.rows.length, 3)
        assert.equal(connected.connected, true)
        assert.equal(requests, 1)
        await worker.command('usage.details')
        assert.equal(host.callsOf('statusBar.update').at(-1).text, 'Droid · 5h 60% left · 7d 60% left · 30d 60% left')
        await worker.request('usage.refresh')
        assert.equal(requests, 2)
        assert.equal((await worker.request('usage.disconnect')).connected, false)
        assert.equal((await worker.request('usage.get')).rows[0].remaining, 90)
        assert.equal(JSON.stringify(worker.posts).includes(secret), false)
        assert.deepEqual(worker.refusals, [])
    } finally {
        globalThis.fetch = originalFetch
        await worker.deactivate()
    }
})
