const windows = { fiveHour: '5 小时', weekly: '7 天', monthly: '30 天' }

export function notice(label, message) {
    return { label, message, rows: [] }
}

export function readLimits(data) {
    if (data?.usesTokenRateLimitsBilling === false && !data.limits) {
        return notice('无滚动额度', '此账号没有滚动额度。')
    }
    const rows = Object.entries(windows).map(([key, label]) => {
        const entry = data?.limits?.standard?.[key]
        if (!Number.isInteger(entry?.usedPercent) || entry.usedPercent < 0 || entry.usedPercent > 100 ||
            (entry.windowEnd !== null && !Number.isFinite(Date.parse(entry.windowEnd)))) {
            throw new Error('额度数据格式异常')
        }
        return { label, remaining: entry.unlimited === true ? null : 100 - entry.usedPercent, reset: entry.windowEnd }
    })
    return { label: '标准额度', message: '', rows }
}

export async function fetchUsage(key, request = fetch) {
    try {
        const response = await request('https://api.factory.ai/api/billing/limits', {
            headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' },
            redirect: 'error',
            signal: AbortSignal.timeout(10000)
        })
        if (response.status === 401 || response.status === 403) {
            return notice('检查密钥', 'Factory 拒绝了访问请求。请在「Droid 额度」侧栏检查密钥和账号权限。')
        }
        if (response.status === 429) return notice('请求过于频繁', 'Factory 暂时限制了请求，请稍后刷新。')
        if (!response.ok) return notice('暂时不可用', `Factory 返回 HTTP 错误 ${response.status}。`)
        try {
            return readLimits(await response.json())
        } catch {
            return notice('暂时不可用', '无法识别 Factory 返回的额度数据。')
        }
    } catch {
        return notice('连接失败', '暂时无法连接 Factory，下次刷新时会重试。')
    }
}

export function allowance(row) {
    return row.remaining === null ? '无上限' : `剩余 ${row.remaining}%`
}

export function resetTime(row) {
    if (row.remaining === null) return '无需重置'
    if (row.resetHint) return `约 ${row.resetHint}后重置`
    if (!row.reset) return '本周期尚未开始'
    return new Date(row.reset).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) + ' 重置'
}

export function statusItem(state, expanded) {
    const item = { id: 'quota', text: 'Droid · ' + state.label, tooltip: state.message, tone: 'neutral' }
    if (!state.rows.length) return item
    const capped = state.rows.filter(row => row.remaining !== null)
    const lowest = capped.reduce((best, row) => best.remaining <= row.remaining ? best : row, capped[0])
    const short = row => row.label + ' ' + allowance(row)
    item.text = 'Droid · ' + (expanded ? state.rows.map(short).join(' · ') : lowest ? short(lowest) : '无上限')
    item.tooltip = ['标准额度', ...state.rows.map(row => short(row) + ' · ' + resetTime(row))].join('\n')
    if (lowest?.remaining <= 20) item.tone = lowest.remaining === 0 ? 'danger' : 'warning'
    return item
}
