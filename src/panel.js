import { allowance, resetTime } from './usage.mjs'

const $ = id => document.getElementById(id)
let firstRender = true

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
            bar.setAttribute('aria-label', row.label + ' remaining quota')
            article.append(bar)
        }
        const reset = document.createElement('small')
        reset.textContent = resetTime(row)
        article.append(reset)
        return article
    }))
    $('forget').hidden = !state.connected
    if (firstRender || !state.connected) $('account').open = !state.connected
    firstRender = false
    $('updated').textContent = state.checkedAt && state.connected
        ? 'Last checked ' + new Date(state.checkedAt).toLocaleTimeString()
        : ''
}

async function run(name, input) {
    const controls = document.querySelectorAll('button, input')
    controls.forEach(control => { control.disabled = true })
    $('feedback').textContent = ''
    try {
        render(await window.orca.plugin.request(name, input))
    } catch {
        $('feedback').textContent = name === 'usage.connect'
            ? 'Could not save this key. Check the input and unlock the system key store.'
            : 'Could not complete the request. Refresh to try again.'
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
