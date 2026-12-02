import { fetchUsage, notice, statusItem } from './usage.mjs'

const keyName = 'factory-api-key'
let timer

export default function activate(orca) {
    let state = notice('Loading', 'Checking Factory usage…')
    let expanded = false
    let pending
    let queue = Promise.resolve()

    function publish() {
        orca.panels.post('usage.changed', state)
        return orca.host.call('statusBar.update', statusItem(state, expanded))
    }

    // Serialize key changes and reads so a slower reply cannot restore an old account.
    function enqueue(task) {
        const result = queue.then(task)
        queue = result.catch(() => {})
        return result
    }

    async function load() {
        let key
        try {
            key = await orca.secrets.get(keyName)
            state = key ? await fetchUsage(key) : notice('Connect', 'Open Droid Usage in the right sidebar to connect your Factory API key.')
        } catch {
            state = notice('Key unavailable', 'Unlock your system key store and refresh.')
        }
        state = { ...state, connected: Boolean(key), checkedAt: Date.now() }
        await publish()
        return state
    }

    function refresh() {
        if (!pending) pending = enqueue(load).finally(() => { pending = undefined })
        return pending
    }

    orca.commands.register('usage.details', async () => {
        expanded = !expanded
        await publish()
        return statusItem(state, expanded).tooltip
    })
    orca.panels.handle('usage.get', async () => { await queue; return state })
    orca.panels.handle('usage.refresh', refresh)
    orca.panels.handle('usage.connect', input => enqueue(async () => {
        const key = input?.key?.trim()
        if (!key || key.length > 4096 || /\s/.test(key)) throw new Error('Invalid API key')
        await orca.secrets.set(keyName, key)
        return load()
    }))
    orca.panels.handle('usage.disconnect', () => enqueue(async () => {
        await orca.secrets.delete(keyName)
        return load()
    }))
    function backgroundRefresh() {
        refresh().catch(() => orca.log('Unable to update the Droid status item.'))
    }
    backgroundRefresh()
    timer = setInterval(backgroundRefresh, 5 * 60 * 1000)
    timer.unref?.()
}

export function deactivate() {
    clearInterval(timer)
}
