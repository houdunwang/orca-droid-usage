# Droid Usage for Orca

Show your Factory Droid Standard quota in the Orca desktop status bar. The item displays the window with the least quota left, for example **Droid · 7d 8% left**. Click to toggle all three windows (5 hours, 7 days and 30 days). Hover for local reset times, or open **Droid Usage** in the right sidebar for a breakdown and manual refresh.

## Install

Requires Orca desktop 1.4.248 or later, with plugins enabled.

```sh
orca plugin install houdunwang/orca-droid-usage@v0.2.0
```

Review the publisher and requested access in Orca. If the CLI prints an approval command, run that exact command to finish installing.

On macOS, the plugin automatically reads the signed-in Droid CLI. The status bar fills in after a few seconds. Open **Droid Usage** in the right sidebar to refresh manually. Usage is checked at startup and every five minutes. Compare it with the Standard tab in Droid’s `/limits`.

## How the CLI connection works

The worker starts Droid in a short-lived private terminal using Expect (included on the tested Mac), selects the built-in `/limits` command, reads the Standard quota rows and closes the terminal. Droid handles its existing login. The plugin reads the quota text and the relative reset times shown by Droid. Windows users can connect an API key. On Linux the CLI reader also requires Expect; Linux has not been verified on a desktop.

The reader uses the first eligible folder already trusted in Droid’s user settings. It skips folders with a local `.factory` configuration. It supplies process-only English UI settings, disables user hooks and substitutes an inert status line for the probe. If Droid asks for sign-in or trust, open it yourself and complete setup. CLI display changes can require a plugin update.

**Optional API connection.** Open the sidebar, expand **Use an API key (optional)**, and save a personal key from [Factory API Keys](https://app.factory.ai/settings/api-keys). Existing saved keys take precedence. Select **Use Droid CLI** to remove the key and switch back. API mode uses the default-region billing endpoint and reports exact reset times when available. [Factory billing API](https://docs.factory.com/api-reference/organization)

Orca runs the plugin as a trusted Node.js worker. Its only declared host capability is `secrets:own`, used for the optional API key. In CLI mode the plugin does not open Droid’s credential files or retrieve its tokens.

## 中文安装说明

在已登录 Droid 的 Mac 上，执行上面的安装命令并确认 Orca 插件权限，稍等几秒即可看到额度。底部默认显示剩余额度最低的周期，点击展开、悬停查看重置时间。侧栏可立即刷新。CLI 显示的重置时间是近似值；如提示登录或工作目录未受信任，请先在 Droid 本身完成设置。

## Development

The plugin runs directly from source without an npm install or build step.

```sh
orca plugin validate .
orca plugin test .
orca plugin check .
```

Released under the [MIT License](LICENSE).
