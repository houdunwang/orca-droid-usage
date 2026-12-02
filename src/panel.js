import { allowance, resetTime } from './usage.mjs'

const $ = id => document.getElementById(id)


function render(state) {
    $('message').textContent = state.message
    $('message').hidden = !state.message
    $('rows').replaceChildren(...state.rows.map(row => {
        const article = document.createElement('article')
        const line = document.createElement('div')
        line.className = 'amount'
        const label = document.createElement('strong')
        label.textContent = row.label
        const value = document.createElement('span')
        value.textContent = allowance(row)
        line.append(label, value)
        article.append(line)
        if (row.remaining !== null) {
            const bar = document.createElement('progress')
            bar.max = 100
            bar.value = row.remaining
            bar.setAttribute('aria-label', row.label + '剩余额度')
            article.append(bar)
        }
        const reset = document.createElement('small')
        reset.textContent = resetTime(row)
        article.append(reset)
        return article
    }))
    $('forget').hidden = !state.connected
    $('updated').textContent = state.checkedAt
        ? state.source + ' · 上次刷新 ' + new Date(state.checkedAt).toLocaleTimeString('zh-CN', { hour12: false })
        : ''
}

async function run(name, input) {
    const controls = document.querySelectorAll('button, input')
    controls.forEach(control => { control.disabled = true })
    $('feedback').textContent = ''
    try {
        render(await window.orca.plugin.request(name, input, { timeoutMs: 55000 }))
    } catch {
        $('feedback').textContent = name === 'usage.connect'
            ? '密钥保存失败。请检查输入内容，并确认系统密钥库已解锁。'
            : '请求失败，请点击「刷新」重试。'
    } finally {
        controls.forEach(control => { control.disabled = false })
    }
}

$('connect').addEventListener('submit', async event => {
    event.preventDefault()
    const key = $('key').value.trim()
    if (!key) return
    $('key').value = ''
    await run('usage.connect', { key })
})
$('forget').addEventListener('click', () => run('usage.disconnect'))
$('refresh').addEventListener('click', () => run('usage.refresh'))
window.orca.plugin.on('usage.changed', render)
void run('usage.get')
