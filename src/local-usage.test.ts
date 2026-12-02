import { assert, test } from 'orca/testing'
import { parseLocalUsage } from './local-usage.mjs'
import { resetTime, statusItem } from './usage.mjs'

test('reads the Standard CLI display without inventing exact reset instants', () => {
    const state = parseLocalUsage('5-hour\t0\t\nWeekly\t12\t2 days\nMonthly\t68\t8 days\n')
    assert.equal(statusItem(state, false).text, 'Droid · 30 天 剩余 32%')
    assert.equal(resetTime(state.rows[0]), '本周期尚未开始')
    assert.equal(resetTime(state.rows[2]), '约 8 天后重置')
})

test('recognizes sign-in and ignores malformed quota or unknown terminal output', () => {
    assert.equal(parseLocalUsage('LOGIN').label, '请登录')
    assert.equal(parseLocalUsage('DASHBOARD').label, '组织用量面板')
    assert.deepEqual(parseLocalUsage('Monthly\t130\t3 days\nunknown').rows, [])
    assert.equal(parseLocalUsage('5-hour\t100\t1h 2min').rows[0].remaining, 0)
})
