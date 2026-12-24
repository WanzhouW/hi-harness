# 运行时支持

hi harness 1.2.0 支持七种 Harness。完成配置后，任选一种就能开始主聊。

![Codex、Claude Code、OpenCode、OpenClaw、Pi、Antigravity 和 DeepSeek Harness。](../../assets/readme/hero-zh.webp)

## 桌面端选择

打开 **设置 → Runtime**，选择已就绪的执行器，点 **设为 Runtime**。第一次使用时，请按[运行时和模型设置指南](../guides/runtime-model.md#pick-a-starting-point)检查安装、登录和模型。

## 可用操作

不同 Harness 支持的操作有所不同。开发集成时，请先查询当前运行时返回的能力，确认会话支持你需要的操作。

## 随包提供的驱动

| 驱动             | 使用方需要提供                                        | 参考模块                              |
| ---------------- | ----------------------------------------------------- | ------------------------------------- |
| Codex            | 可复用本机已安装并登录的 Codex。                      | `packages/harness-driver-codex`       |
| Claude Code      | 已安装的 `claude` CLI 和有效的登录或 API 凭据。       | `packages/harness-driver-claude-code` |
| OpenCode         | 兼容的 OpenCode 1.x CLI，或已配置的 HTTP 服务地址。   | `packages/harness-driver-opencode`    |
| OpenClaw         | 可访问的 OpenClaw Gateway，以及所需的助手和配置绑定。 | `packages/harness-driver-openclaw`    |
| Pi               | 服务主机上的兼容 Pi CLI，以及可访问的模型。           | `packages/harness-driver-pi`          |
| Antigravity      | 已安装的 Antigravity CLI（`agy`）和有效的 CLI 登录。  | `packages/harness-driver-antigravity` |
| DeepSeek Harness | 已安装的 `dsh` CLI，以及已配置的模型提供方和凭据。    | `packages/harness-driver-dsh`         |

见 [v1.2.0 发行版驱动清单](https://github.com/hi-harness/hi-harness/blob/v1.2.0/distributions/public/harness.build.json)。自行构建时，请核对所用版本的 `distributions/public/harness.build.json`。

## 小米 MiMo Code

在包含 `mimo` 驱动的版本中，打开**设置 → Runtime**。Runtime 主机会在 PATH 和 `~/.mimocode/bin` 中查找 `mimo`。请只使用可信工作目录。仅允许启用了执行器管理权限的私有单账号 Runtime 所有者使用主机凭据。CLI 沿用自己的模型服务商、凭据和默认模型。如需登录，请在该主机的终端执行 `mimo auth login`。使用托管安装时，管理员可复制页面显示的完整命令。重新检查 Runtime，发送一条测试消息确认模型可用。能列出模型并不代表能成功推理。

在旁聊中选择模型只影响该旁聊。MiMo 保留原生智能体模式。使用询问权限时，请核对工具请求再批准。停止回复会取消本轮。断线后，先核对操作是否生效再决定是否重试。驱动会重新加载已保存的会话，不会重发上一次提示。

如果 MiMo 没有返回内容，也没有成功完成工具调用，聊天会显示本轮失败。仅凭空回复无法判断原因。请在运行 Runtime 的电脑上检查服务商配置和登录状态，必要时执行 `mimo auth login`。

## Antigravity 和 Gemini CLI 凭证

**开发版**（`main` 分支）新增 Gemini CLI 驱动（`packages/harness-driver-gemini`），并支持为 Antigravity 和 Gemini CLI 单独保存密钥。v1.2.0 中的 Antigravity 沿用 CLI 登录。

管理员可以在**设置 → Runtime** 中分别为两个 CLI 保存 Gemini API Key。运行服务会先用新密钥查询 Gemini 模型目录，验证失败时保留原密钥。要确认模型能否回复，请使用对应的 Runtime 发送一条消息。

Antigravity 在临时目录中验证密钥，聊天时沿用主机上的权限规则和会话记录。验证和使用密钥都不会更改主机保存的 CLI 登录方式。Gemini CLI 在使用已保存的密钥时采用独立的设置和会话目录。如需自定义模型目录的请求地址，请为 Antigravity 设置 `GOOGLE_GEMINI_BASE_URL`，为 Gemini CLI 设置 `GEMINI_API_BASE_URL`。

保存、更换或清除密钥后，该 CLI 的新连接都会使用更新后的凭证，包括指定了可执行文件路径的配置。清除密钥会恢复原来的 CLI 环境，另一个 CLI 不受影响。没有保存密钥也可以沿用已有的 CLI 登录。设置页无法确认时会显示“CLI 登录状态未验证”。
