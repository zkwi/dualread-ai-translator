# DualRead AI Translator - AI 网页对照翻译 Chrome 插件

[English](README.md)

DualRead AI Translator 是一个开源 Chrome MV3 AI 网页翻译插件。它保留网页原文，并在附近插入 AI 译文，适合阅读英文新闻、社交媒体、问答页面、技术文档和长文章。

它的定位是轻量的 OpenAI-compatible 网页对照翻译工具：使用你自己的 API Key，选择模型，只翻译当前阅读区域，并尽量控制 token 成本。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Chrome MV3](https://img.shields.io/badge/Chrome-MV3-4285F4.svg)
![OpenAI Compatible](https://img.shields.io/badge/API-OpenAI--compatible-111827.svg)

## 效果预览

![双语对照效果](docs/images/bilingual-demo.png)

![插件弹窗控制面板](docs/images/popup-demo.png)

## 为什么使用 DualRead AI Translator

- **网页对照翻译**：原文保留在页面中，译文显示在原文下方。
- **Chrome AI 翻译插件体验**：支持 OpenAI、DeepSeek、DashScope/Qwen、本地模型和自定义 OpenAI-compatible API。
- **可视区域优先**：优先翻译当前屏及附近内容，而不是默认发送整页文本。
- **动态页面支持**：在滚动信息流、展开内容、原文更新和 React 式重渲染中复用同一翻译记录，避免重复请求。
- **结构感知排版**：在普通块、表格单元格、列表、Flex/Grid 行、裁剪预览和 Web Component 中安全插入译文，不改写宿主布局样式。
- **响应式阅读样式**：针对密集卡片、移动端和长文章自适应间距，并尊重 RTL 与纵向书写模式。
- **自动翻译并跳过目标语言页面**：外文页面自动翻译，已以目标语言为主的页面自动跳过。
- **右键翻译**：可翻译当前网页，也可只翻译选中文本。
- **AI 学习模式**：把英文网页按四级、六级、B2、C1 生成精读课程：重点词汇浅色高亮并在原文旁注语境词义，关键句细线标注，点击段末“译”按钮查看译文；下方附词汇表和简要的语法、长难句与文章脉络。
- **快速且控制 token 成本**：逐段纯文本流式输出、小并发、每页预算和本地段落缓存。
- **隐私边界清晰**：没有项目自有服务器，没有统计分析，没有内置开发者 API Key。

## 适合场景

DualRead 适合：

- 阅读英文新闻网站，并在原文下方查看简体中文译文。
- 翻译 X/Twitter 帖子、Reddit 讨论、Quora 回答和论坛页面。
- 阅读技术文档、GitHub README、Wikipedia 文章和技术博客。
- 学习语言时对照查看原文段落和译文段落。

默认翻译方向：英语 -> 简体中文。扩展 UI 支持简体中文、繁體中文、英语和日语。

## 安装

1. 打开 `chrome://extensions/`。
2. 开启 **开发者模式**。
3. 点击 **加载已解压的扩展程序**。
4. 选择 `dualread-ai-translator` 目录。
5. 修改代码后，在扩展卡片点击刷新，并重新加载目标网页。

用 Git 下载的本地版本，后续在仓库目录运行 `git pull --ff-only`，再到 `chrome://extensions/` 找到 DualRead，点击扩展卡片的重新加载按钮，最后刷新原网页。无需构建或重新安装；重新加载会保留 API 配置。已打开的学习页如果提示连接中断，请从原网页重新打开学习模式。

## 配置

打开插件弹窗，点击 **打开设置**，然后配置：

```text
服务商：OpenAI / DeepSeek / DashScope / 本地兼容服务 / 自定义
API Key：你自己的服务商密钥
模型：例如 gpt-4o-mini 或 deepseek-v4-flash
API 地址：OpenAI-compatible Chat Completions 接口
```

常见 API 地址：

```text
OpenAI    https://api.openai.com/v1/chat/completions
DeepSeek  https://api.deepseek.com/chat/completions
DashScope https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions
本地服务  http://localhost:8000/v1/chat/completions
```

设置会自动保存。本项目不内置、也不需要任何开发者自己的 API Key。

设置页将服务商、模型、API Key、自定义接口、Thinking 控制和 API 测试统一放在 **API 连接** 区域；自定义接口地址在选择“自定义”或“本地兼容服务”时显示。界面语言、提示词、并发和维护操作收纳在默认折叠的 **高级设置** 中。

界面语言默认跟随浏览器，也可在高级设置中修改；翻译语言独立设置。你可以进行英译中、日译繁中，或使用服务商支持的其他翻译方向。

强烈建议在 **API 连接** 中保持 **自动关闭可控思考模式** 开启。思考 / 推理模式会让翻译明显变慢。默认的 **自动选择** 不根据服务商名称写死参数；点击 **测试 API** 时会尝试通用控制参数并保存可用结果。API 地址或模型变化后需要重新测试，测试前不会发送额外 Thinking 参数。

### OpenCode / Bifrost

选择“自定义”，填写网关的 Chat Completions 地址、自己的网关 Key 和模型，例如 `workbuddy-opencode-go/deepseek-v4-flash`。直连 OpenCode 时填写其官方接口地址及未加供应商前缀的模型名。

官方 `opencode.ai` 端点以及供应商前缀以 `opencode` 或 `opencode-go` 结尾的模型路由会自动发送 `x-opencode-session`。同次网页翻译的各段、滚动和连接重建复用会话；重新开始翻译或打开其他页面使用新会话。API 测试单独创建会话，参数探测与重试复用该会话。旧版批量消息按每次批量任务分配会话。

DeepSeek Flash 可勾选“自动关闭可控思考模式”，将关闭方式设为 `thinking.type: disabled`，然后测试 API。取消勾选或选择“不发送思考参数”不会主动关闭思考。修改代码后需重新加载扩展和目标网页。

## 使用

- **开始翻译**：翻译当前可见区域及附近正文。
- **只翻译当前屏**：限制扫描当前视口附近内容。
- **隐藏 / 显示译文**：临时切换译文和原文视图。
- **清除译文**：移除当前页面已插入的译文。
- **右键页面**：翻译当前页面。
- **右键选中文本**：只翻译选中的文本。
- **AI 学习模式**：点弹窗里的“AI 学习模式”，或右键选择“用 AI 学习模式阅读”。

网页翻译会先判断页面整体语言。页面已是目标语言时会跳过；否则会翻译当前可视区域及附近的可读文本，包括较短的标题和模块标签。少量混排外文仍可用选中文本右键翻译。

### AI 学习模式

学习模式把页面文字一次性发给已配置的模型，在新标签页打开结果。AI 从整页文字里提取正文、逐字照抄并写学习笔记；DualRead 再按笔记在正文里标出重点词汇（加粗 + 浅杏色底，词后旁注语境词义，点击看详解）和关键句（细下划线）。译文默认不显示，只有点击段末的“译”按钮才会展开或收起这一段的译文，点击原文不会切换译文。正文下方是重点词汇与词组，以及篇幅较短的重点语法、长难句结构和文章脉络；全文翻译默认折叠，需要时再展开。

- 阅读页顶部可切换四级、六级、B2、C1。每个级别对同一页面只生成一次并缓存在本地，切回去立即显示；点“重新生成”会重新请求 AI。
- 先选中一段文字再打开，就只精读选中的部分：右键菜单选中一两句话即可；弹窗按钮要 80 个字符以上，避免把之前随手选中的词当成正文。没有选区时读取页面的正文区域，没有正文区域时退回整页文字。
- 课程可以直接打印或另存为 PDF，打印时去掉工具栏并保留高亮。
- 长页面会截取约 12000 个字符，阅读页会提示“只精读了前一部分”。目前只支持英文内容。
- 学习模式沿用翻译的 API 连接。实测 DeepSeek Flash 非思考模式下，一篇 900 词左右的新闻约 30 秒生成完、输出约 5000 token；正文一两秒内就开始显示，笔记随后陆续出现。请保持关闭思考模式（设置页点“测试 API”），否则会明显变慢。
- 学习内容由 AI 生成，可能有误，语法术语尤其需要留意，重要内容请结合词典核对。

## 常见问题

### DualRead 会翻译整个网页吗？

默认不会。DualRead 优先处理当前可视区域及附近内容，以减少 API 请求和 token 成本。

### 支持哪些 AI 服务商？

任何 OpenAI-compatible Chat Completions API 都可以使用。内置预设包括 OpenAI、DeepSeek、DashScope/Qwen、本地兼容服务和自定义接口。

### 可以关闭模型思考模式吗？

可以，而且为了翻译速度强烈建议开启。保持 **强烈推荐开启：自动关闭可控思考模式** 开启，并优先使用 **自动选择**，然后点击 **测试 API**。DualRead 只会在接口明确表示某个 Thinking 字段不受支持时尝试下一种；鉴权、限流、模型、网络或超时错误会立即停止。也可以在高级设置中手动指定参数。

### API Key 保存在哪里？

API Key 只保存在本机 Chrome 扩展存储中，不会发送到项目自有服务器。

### UI 语言可以和目标翻译语言不同吗？

可以。界面语言默认跟随浏览器，也可在高级设置中修改，且独立于源语言和目标语言；扩展 UI 已包含简体中文、繁體中文、英语和日语。

## 隐私

- API Key、设置和翻译缓存只保存在本机 Chrome 扩展存储中。
- 网页文本只会发送到用户自己配置的 API 地址。
- 打开学习模式时，会发送选中的文字或页面正文（最多约 12000 个字符）、页面标题和网站域名。抓取的原文只保存在会话存储里，关闭浏览器即清除；生成好的课程缓存在本地，最多 20 份。
- 扩展没有项目自有服务器，也没有内置统计分析。
- 不要把真实 API Key 粘贴到 issue、截图或公开 bug 报告中。

更多说明见 [PRIVACY.md](PRIVACY.md)。

## 开发

```bash
npm install
npm run check
npm test
npm run test:layout
npm run test:samples
npm run test:all
```

常用脚本：

```bash
npm run audit:public        # 扫描密钥、本地路径、版本漂移和文案问题
```

界面文案位于 `_locales/{zh_CN,zh_TW,en,ja}/messages.json`，由人工维护。`npm run test:shared` 会在任一语言缺少 key 时失败，`npm run audit:public` 会拦截未被引用的 key、未翻译的兜底文案、`$1` 占位符不一致，以及繁体文件里残留的简体字。

GitHub Actions 在每次 push 和 Pull Request 上运行发布审计、单测、浏览器 fixture、排版回归矩阵和扩展 smoke。`npm run test:samples` 依赖真实站点，只在本地执行。

文档入口见 [docs/README.md](docs/README.md)，开发说明见 [docs/development.md](docs/development.md)，手工测试页面见 [test-pages.md](test-pages.md)。

## 开源发布检查

分享或发布前：

1. 运行 `npm run check`。
2. 确认截图不包含 API Key、账号或私人页面。
3. 确认没有提交 `.env`、`.npmrc`、压缩包、CRX 文件和私钥。
4. 如果要发布 Git 历史，先检查提交作者姓名和邮箱。

## 关键词

Chrome 翻译插件、AI 网页翻译、网页对照翻译、双语网页翻译、OpenAI-compatible 翻译、DeepSeek 翻译、Qwen 翻译、英译中网页翻译。

## 链接

- [English README](README.md)
- [隐私说明](PRIVACY.md)
- [安全说明](SECURITY.md)
- [贡献说明](CONTRIBUTING.md)
- [更新日志](CHANGELOG.md)
- [许可证](LICENSE)
