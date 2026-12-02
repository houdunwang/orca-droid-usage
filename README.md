# Droid Usage for Orca

Droid Usage 把 Factory Droid 的标准额度显示在 Orca 底部状态栏。比如看到 **Droid · 7 天 剩余 8%**，就表示周额度还剩 8%，是当前剩余比例最低的周期。把鼠标移到状态栏上，就能看到各周期还有多少额度、何时重置。

## 安装

1. 打开 Orca 桌面版（1.4.248 或更高版本），在「设置 → 插件」中启用插件功能。
2. 在终端运行以下命令，安装 `v0.2.1`。

   ```sh
   orca plugin install houdunwang/orca-droid-usage@v0.2.1
   ```

3. 如果 Orca 提示授权，核对发布者为 `houdunwang`，再运行终端给出的完整授权命令。插件以受信任的 Node.js 进程运行，使用 `secrets:own` 权限保存可选的 Factory API 密钥。

## 首次读取额度

**macOS** 默认使用本机 Droid 的登录状态。先在一个没有项目级 `.factory` 目录的工作目录里启动 `droid`，按提示登录并确认信任该目录，然后输入 `/limits`。能看到 **Standard** 标签页的额度后，回到 Orca 右侧的「Droid 额度」面板，点击「刷新」。如果已完成这些设置，插件安装后会自动读取。

**Windows** 通过 Factory API 密钥读取额度。在 Factory 设置的「API Keys」页面创建密钥，打开 Orca 右侧的「Droid 额度」，展开「使用 API 密钥（可选）」，粘贴密钥并点击「保存密钥」。面板会立即刷新。[创建 Factory API 密钥](https://app.factory.ai/settings/api-keys)

**Linux** 可以使用 API 密钥，也可以安装 Droid CLI 和 Expect 后按 macOS 的步骤操作。Linux 命令行模式尚未经过桌面验证。

## 日常使用

| 想查看什么 | 操作 |
| --- | --- |
| 哪个周期的额度最紧张 | 看底部状态栏。剩余额度最低的周期降到 20% 或以下时会出现警示，降到 0% 时会显示危险状态。 |
| 5 小时、7 天和 30 天各剩多少 | 点击状态栏的 Droid 额度可展开各周期，再点一次即可收起。悬停可查看各周期的重置时间。 |
| 刚使用 Droid 后的最新额度 | 打开「Droid 额度」面板，点击「刷新」。插件启动时会读取一次，之后每 5 分钟自动刷新。面板底部显示数据来源和上次刷新时间。 |

## 读取方式与常见问题

- **命令行模式如何取得数据？** 插件通过 Expect 在临时终端运行 Droid，读取 `/limits` 的 Standard 标签页后退出。查询进程使用英文输出、关闭用户钩子并使用空状态行。插件复用 Droid 的登录状态，无需读取凭据文件。重置时间是 Droid 给出的预计剩余时长。
- **状态栏显示「命令行工具不可用」或「检查 Droid」怎么办？** 确认本机已安装 Droid CLI 和 Expect，并按上面的步骤在 Droid 中打开 `/limits`。如果 Droid 提示登录或确认目录信任，完成后回到面板刷新。Droid 更新导致输出格式变化时，也可以改用 API 密钥。
- **如何更换账号或切回命令行？** 所有平台都可以在面板保存新的 Factory API 密钥。Orca 会为此插件加密保存密钥，插件会优先用它查询 Factory 默认区域的额度接口，并按本地时区显示接口返回的重置时间。在 macOS 或 Linux 上，点击「切换到 Droid 命令行」即可删除已保存的密钥并重新读取本机额度。[Factory 额度接口文档](https://docs.factory.com/api-reference/organization)

## 开发验证

插件直接运行仓库中的源码，无需安装 npm 依赖或构建。在仓库根目录运行以下命令即可验证清单、执行测试并检查插件。

```sh
orca plugin validate .
orca plugin test .
orca plugin check .
```

采用 [MIT 许可证](LICENSE)。
