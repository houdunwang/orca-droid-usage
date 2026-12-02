const windows = { fiveHour: '5h', weekly: '7d', monthly: '30d' }

export function notice(label, message) {
    return { label, message, rows: [] }
}

export function readLimits(data) {
    if (data?.usesTokenRateLimitsBilling === false && !data.limits) {
        return notice('No quota', 'Factory reports no rolling quota for this account.')
    }
    const rows = Object.entries(windows).map(([key, label]) => {
        const entry = data?.limits?.standard?.[key]
        if (!Number.isInteger(entry?.usedPercent) || entry.usedPercent < 0 || entry.usedPercent > 100 ||
            (entry.windowEnd !== null && !Number.isFinite(Date.parse(entry.windowEnd)))) {
            throw new Error('Unexpected quota format')
        }
        return { label, remaining: entry.unlimited === true ? null : 100 - entry.usedPercent, reset: entry.windowEnd }
    })
    return { label: 'Standard usage', message: '', rows }
}

export async function fetchUsage(key, request = fetch) {
    try {
        const response = await request('https://api.factory.ai/api/billing/limits', {
            headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' },
            redirect: 'error',
            signal: AbortSignal.timeout(10000)
        })
        if (response.status === 401 || response.status === 403) {
            return notice('Check key', 'Factory denied access. Check the key and its account permissions in the Droid Usage sidebar.')
        }
        if (response.status === 429) return notice('Rate limited', 'Factory is limiting requests. Try again later.')
        if (!response.ok) return notice('Unavailable', 'Factory returned HTTP ' + response.status + '.')
        try {
            return readLimits(await response.json())
        } catch {
            return notice('Unavailable', 'Factory returned an unrecognized quota response.')
        }
    } catch {
        return notice('Offline', 'Could not reach Factory. The next refresh will retry.')
    }
}

export function allowance(row) {
    return row.remaining === null ? 'Unlimited' : row.remaining + '% left'
}

export function resetTime(row) {
    if (row.remaining === null) return 'No cap'
    if (row.resetHint) return 'Resets in about ' + row.resetHint
    if (!row.reset) return 'No active window'
    return 'Resets ' + new Date(row.reset).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function statusItem(state, expanded) {
    const item = { id: 'quota', text: 'Droid · ' + state.label, tooltip: state.message, tone: 'neutral' }
    if (!state.rows.length) return item
    const capped = state.rows.filter(row => row.remaining !== null)
    const lowest = capped.reduce((best, row) => best.remaining <= row.remaining ? best : row, capped[0])
    const short = row => row.label + ' ' + allowance(row)
    item.text = 'Droid · ' + (expanded ? state.rows.map(short).join(' · ') : lowest ? short(lowest) : 'Unlimited')
    item.tooltip = ['Standard usage', ...state.rows.map(row => short(row) + ' · ' + resetTime(row))].join('\n')
    if (lowest?.remaining <= 20) item.tone = lowest.remaining === 0 ? 'danger' : 'warning'
    return item
}
