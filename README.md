# Droid Usage for Orca

Show your Factory Droid Standard quota in the Orca desktop status bar. The item displays the window with the least quota left, for example **Droid · 7d 8% left**. Click to toggle all three windows (5 hours, 7 days and 30 days). Hover for local reset times, or open **Droid Usage** in the right sidebar for a breakdown and manual refresh.

## Install

Requires Orca desktop 1.4.248 or later, with plugins enabled.

```sh
orca plugin install houdunwang/orca-droid-usage@v0.1.0
```

Review the publisher and requested access in Orca. If the CLI prints an approval command, run that exact command to finish installing.

1. Open **Droid Usage** (gauge icon) in Orca’s right sidebar.
2. Under **Factory account**, enter a personal Factory API key and select **Save key**. Create one in [Factory API Keys](https://app.factory.ai/settings/api-keys).
3. Compare the result with the Standard pool in Droid’s `/limits`. The plugin refreshes at startup, after you save a key and every five minutes while enabled. Select **Refresh** for an immediate check.

## What it reads

The worker makes a read-only request to `https://api.factory.ai/api/billing/limits`. The response determines the available windows and whether usage is personal or shared with your organization. Uncapped windows display **Unlimited**. Accounts without rolling quotas and failed requests show a status message. This version supports Factory’s default API region and the Standard pool. [Factory billing API](https://docs.factory.com/api-reference/organization)

The only requested Orca capability is `secrets:own`. The key is stored using Orca’s OS-protected secret store and sent only to the Factory endpoint. **Disconnect** deletes the saved key. You can revoke it in Factory.

## 中文安装说明

运行上方安装命令，核对权限并完成安装。在 Orca 右侧栏打开 **Droid Usage**，展开 **Factory account**，粘贴自己的 Factory API Key 并点击 **Save key**。底部默认显示剩余额度最低的周期，点击可展开三个周期，悬停查看本地时间的重置点。首次使用可以用 Droid 的 `/limits` 核对 Standard 额度。

## Development

The plugin runs directly from source without an npm install or build step.

```sh
orca plugin validate .
orca plugin test .
orca plugin check .
```

Released under the [MIT License](LICENSE).
