# Droid Usage for Orca

在 Orca 底部状态栏查看 Factory Droid 的标准额度。默认显示剩余额度最低的周期，例如 **Droid · 7 天 剩余 8%**。点击可展开或收起所有周期，悬停可查看重置时间。

## 安装

需要 Orca 桌面版 1.4.248 或更高版本，并已启用插件。

```sh
orca plugin install houdunwang/orca-droid-usage@v0.2.1
```

核对发布者和权限。如果终端显示授权命令，执行该命令即可完成安装。

在已登录 Droid 的 Mac 上，安装后稍等几秒即可看到额度。插件每 5 分钟刷新一次，也可以打开右侧的「Droid 额度」点击「刷新」。显示结果对应 Droid 的 `/limits` 页面中的 Standard 标签页。

## 读取方式

- **Droid 命令行**。插件使用 Expect 在短暂运行的终端中打开 Droid，读取 `/limits` 显示的额度和预计重置时间，然后退出。登录由 Droid 自己处理。macOS 已实测，Linux 需要安装 Expect，尚未进行桌面验证。
- **Factory API 密钥**。Windows 用户可在侧栏展开「使用 API 密钥（可选）」并保存密钥。已保存的密钥优先使用；点击「切换到 Droid 命令行」可删除密钥。API 模式使用 Factory 默认区域的额度接口，接口返回重置时间时按本地时区显示。[创建密钥](https://app.factory.ai/settings/api-keys) · [额度接口文档](https://docs.factory.com/api-reference/organization)

命令行模式使用 Droid 已信任且没有项目级 `.factory` 配置的目录。后台查询为本次 Droid 进程指定英文输出、关闭用户钩子并使用空状态行，以便稳定读取额度。如果 Droid 提示登录或确认目录信任，请在 Droid 中完成设置后刷新。Droid 更新其输出格式时，插件可能需要适配。

Orca 以受信任的 Node.js 进程运行此插件。`secrets:own` 用于加密保存可选的 API 密钥。命令行模式无需读取 Droid 的凭据文件或令牌。

## 开发验证

插件直接运行源码，无需安装 npm 依赖或构建。

```sh
orca plugin validate .
orca plugin test .
orca plugin check .
```

采用 [MIT 许可证](LICENSE)。
