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
const labels = { '5-hour': '5 小时', Weekly: '7 天', Monthly: '30 天' }

export function parseLocalUsage(output) {
    if (output.trim() === 'DASHBOARD') return notice('组织用量面板', '此套餐的额度可在 Factory 组织用量面板查看。')
    if (output.trim() === 'LOGIN') return notice('请登录', '请打开 Droid 完成登录，然后刷新。')
    const rows = []
    for (const line of output.trimEnd().split('\n')) {
        const [label, used, reset = ''] = line.split('\t')
        if (!Object.hasOwn(labels, label) || !/^\d{1,3}$/.test(used) || Number(used) > 100) continue
        // Droid shows relative reset times rounded down to minutes or whole days.
        if (reset && !/^(?:\d+ days?|(?:\d+h )?\d+min)$/.test(reset)) continue
        rows.push({ label: labels[label], remaining: 100 - Number(used), reset: null, resetHint: reset.replace(/ days?$/, ' 天').replace('h ', ' 小时 ').replace('min', ' 分钟') })
    }
    if (!rows.length) return notice('检查 Droid', '请在已登录的 Droid 中运行 /limits，再刷新侧栏。')
    return { label: '标准额度', message: '', rows }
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
    if (process.platform === 'win32') return notice('连接账号', '请在侧栏填入 Factory API 密钥以读取 Windows 上的额度。')
    const home = homedir()
    const search = (process.env.PATH || '').split(delimiter).filter(isAbsolute)
    const droid = await executable([join(home, '.local/bin/droid'), ...search.map(dir => join(dir, 'droid'))])
    const expect = await executable(['/usr/bin/expect', '/opt/homebrew/bin/expect', '/usr/local/bin/expect'])
    if (!droid || !expect) return notice('命令行工具不可用', '请安装 Droid CLI 和 Expect 后刷新，也可以在侧栏使用 Factory API 密钥。')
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
        return notice('请打开 Droid', '请在已受信任且没有项目级 .factory 配置的目录中启动一次 Droid，然后刷新。')
    } catch {
        return notice('检查 Droid', '请打开 Droid，确认 /limits 可以显示额度，然后刷新侧栏。')
    }
}
