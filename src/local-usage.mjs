import { execFile } from 'node:child_process'
import { access, readFile, stat } from 'node:fs/promises'
import { constants } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { notice } from './usage.mjs'

const execute = promisify(execFile)
const helper = fileURLToPath(new URL('./read-limits.exp', import.meta.url))
const settings = fileURLToPath(new URL('./probe-settings.json', import.meta.url))
const labels = { '5-hour': '5h', Weekly: '7d', Monthly: '30d' }

export function parseLocalUsage(output) {
    if (output.trim() === 'DASHBOARD') return notice('Dashboard', 'Factory manages usage for this plan in the organization dashboard.')
    if (output.trim() === 'LOGIN') return notice('Sign in', 'Open Droid and finish signing in, then refresh.')
    const rows = []
    for (const line of output.trimEnd().split('\n')) {
        const [label, used, reset = ''] = line.split('\t')
        if (!Object.hasOwn(labels, label) || !/^\d{1,3}$/.test(used) || Number(used) > 100) continue
        // Droid shows relative reset times rounded down to minutes or whole days.
        if (reset && !/^(?:\d+ days?|(?:\d+h )?\d+min)$/.test(reset)) continue
        rows.push({ label: labels[label], remaining: 100 - Number(used), reset: null, resetHint: reset })
    }
    if (!rows.length) return notice('Check Droid', 'Open /limits in your signed-in Droid CLI, then refresh the sidebar.')
    return { label: 'Standard usage', message: '', rows }
}

async function executable(paths) {
    for (const path of paths) {
        if (!isAbsolute(path)) continue
        try {
            await access(path, constants.X_OK)
            if ((await stat(path)).isFile()) return path
        } catch { /* Try the next install location. */ }
    }
}

export async function readLocalUsage() {
    if (process.platform === 'win32') return notice('Connect', 'On Windows, connect a Factory API key in the sidebar.')
    const home = homedir()
    const search = (process.env.PATH || '').split(delimiter).filter(isAbsolute)
    const droid = await executable([join(home, '.local/bin/droid'), ...search.map(dir => join(dir, 'droid'))])
    const expect = await executable(['/usr/bin/expect', '/opt/homebrew/bin/expect', '/usr/local/bin/expect'])
    if (!droid || !expect) return notice('CLI unavailable', 'Install Droid CLI and Expect, then refresh. A Factory API key can also be used.')
    try {
        const config = JSON.parse(await readFile(join(home, '.factory/settings.json'), 'utf8'))
        // Only use folders the person already trusted in Droid; never accept a trust dialog.
        for (const [folder, trust] of Object.entries(config.trustedFolders ?? {})) {
            if (!isAbsolute(folder) || !trust?.trustedAt || !(await stat(folder).catch(() => null))?.isDirectory()) continue
            // Skip repos with local Droid configuration, including hooks or MCP servers.
            if (await stat(join(folder, '.factory')).catch(() => null)) continue
            // Use the first eligible workspace only. The child exits after reading the dialog.
            const result = await execute(expect, ['-N', '-n', '-f', helper, droid, settings], {
                cwd: folder, timeout: 42000, maxBuffer: 8192, encoding: 'utf8'
            })
            return parseLocalUsage(result.stdout)
        }
        return notice('Open Droid', 'Open Droid once in a trusted folder without project-level Droid configuration, then refresh.')
    } catch {
        return notice('Check Droid', 'Open Droid, check /limits, and refresh the sidebar.')
    }
}
