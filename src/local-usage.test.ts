import { assert, test } from 'orca/testing'
import { parseLocalUsage } from './local-usage.mjs'
import { resetTime, statusItem } from './usage.mjs'

test('reads the Standard CLI display without inventing exact reset instants', () => {
    const state = parseLocalUsage('5-hour\t0\t\nWeekly\t12\t2 days\nMonthly\t68\t8 days\n')
    assert.equal(statusItem(state, false).text, 'Droid · 30d 32% left')
    assert.equal(resetTime(state.rows[0]), 'No active window')
    assert.equal(resetTime(state.rows[2]), 'Resets in about 8 days')
})

test('recognizes sign-in and ignores malformed quota or unknown terminal output', () => {
    assert.equal(parseLocalUsage('LOGIN').label, 'Sign in')
    assert.equal(parseLocalUsage('DASHBOARD').label, 'Dashboard')
    assert.deepEqual(parseLocalUsage('Monthly\t130\t3 days\nunknown').rows, [])
    assert.equal(parseLocalUsage('5-hour\t100\t1h 2min').rows[0].remaining, 0)
})
