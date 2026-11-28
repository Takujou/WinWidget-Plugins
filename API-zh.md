# WinWidget 插件 API v1

[English](API.md) · [示例](plugins)

插件由 `plugin.toml`、JavaScript 入口和可选图片组成。将文件夹放入 `%USERPROFILE%\.winwidget\plugins\<id>\`，或将其打包为 `.wwplugin` ZIP，通过设置 → 小组件 → 安装插件导入。清单必须位于压缩包根目录。修改文件后会自动重新加载。

`render(ctx)` 返回视图树，宿主负责排版、绘制、玻璃背景、配色和缩放。

## 清单

```toml
id = "counter"
name = "Counter"
version = "1.0.0"
author = "Your name"
description = "A persistent counter"
api_version = 1
entry = "main.js"

[[widgets]]
key = "counter"
name = "Counter"
sizes = ["small", "medium"]
refresh = 0

[permissions]
net = []
open = false
```

- 文件夹名必须与 `id` 一致，只使用小写字母、数字、`-` 或 `_`。
- 每个插件提供 1–16 个小组件。发布后保持插件 ID 和小组件 key 稳定，已保存的布局依赖它们。
- 第一个尺寸为默认尺寸。`refresh` 是 `refresh(ctx)` 的调用间隔，单位为秒；`0` 表示关闭，启用时至少 10 秒。
- 网络权限填写 HTTPS 主机名，例如 `api.example.com` 或 `*.example.org`。需要 `openURL` 时才启用 `open`。

## 入口

```js
widget("counter", {
  render(ctx) {
    const chinese = ctx.locale.startsWith("zh");
    return VStack({ spacing: 8 }, [
      Text(chinese ? "计数" : "Counter", { color: "secondary", size: 13 }),
      Text(String(ctx.state.count ?? 0), { size: 30, weight: "bold" }),
      Button(chinese ? "加一" : "Add one", { action: "increment" }),
    ]);
  },
  onAction(ctx, action) {
    if (action === "increment") ctx.state.count = (ctx.state.count ?? 0) + 1;
  },
});
```

必须提供 `render`，并快速返回，不在其中发起网络请求。可选的 `onAction(ctx, action, value)` 和 `refresh(ctx)` 支持 async。修改状态会自动重画；启用定时刷新后，小组件首次出现时会调用一次 `refresh`。

| 上下文 | 含义 |
| --- | --- |
| `size` | 当前尺寸名称 |
| `width`、`height` | 可用内容区域，单位为点 |
| `dark` | 应用是否使用深色外观 |
| `locale` | 应用选择的语言，例如 `zh-CN`、`en-US` |
| `state` | 当前小组件实例的状态，自动持久化 |
| `setState(patch)` | 合并状态并请求重画 |
| `refresh()` | 请求重画，在 `render` 中调用无效 |
| `instance` | 小组件实例 ID |

## 尺寸与排版

100% 缩放、扣除圆角留白后的近似内容区域：

| 尺寸 | 网格 | 内容区域（pt） |
| --- | --- | --- |
| `tiny` | 1 × 1 | 45 × 45 |
| `pill` | 2 × 1 | 125 × 45 |
| `tall` | 1 × 2 | 45 × 125 |
| `small` | 2 × 2 | 119 × 119 |
| `wide` | 4 × 1 | 285 × 45 |
| `medium` | 4 × 2 | 279 × 119 |
| `large` | 4 × 4 | 279 × 279 |
| `tower` | 4 × 8 | 279 × 599 |

实际排版以 `ctx.width` 和 `ctx.height` 为准。每行文字约占字号 × 1.24 的高度，间距和 padding 也会占空间。控件优先保留尺寸，文字与嵌套容器分配剩余空间。文字溢出时会省略，大字先缩小，仍放不下时整体最多缩至 80%。这些是兜底处理，出现诊断提示时应减少内容。

## 视图

辅助函数返回普通对象，也可直接使用 `{ type: "text", text: "Hello" }`。所有节点支持 `padding`、`background`、`cornerRadius`、`width`、`height`、`maxWidth`、`opacity` 和 `onTap`。Padding 可用数字、`[上下, 左右]` 或 `[上, 右, 下, 左]`。

| 函数 | 主要属性 |
| --- | --- |
| `VStack(props?, children)`、`HStack` | `spacing` 默认 8；`align`: start/center/end |
| `ZStack(props?, children)` | 叠放子节点，`align` |
| `Spacer(min?)` | 填充容器剩余空间 |
| `Text(text, props)` | `size` 默认 15，`weight`、`color`、`align`、`lines` |
| `Icon(name, props)` | 内置图标名，`size`、`color` |
| `Image(src, props)` | 插件内 PNG/JPEG，`width`、`height`、`cornerRadius`、`fill` |
| `Button(label, props)` | 必填 `action`；可选 `icon`、`style`: filled/tinted/gray/plain、`color`、`size` |
| `Progress(value, props)`、`Ring` | 0–1 数值，`color`、`thickness`、`label`；圆环另支持 `size` |
| `Toggle(on, props)` | 必填 `action`，回调接收新的布尔值 |
| `Slider(value, props)` | 0–1 数值，必填 `action`，回调接收新值 |
| `Segmented(options, props)` | `selected` 为序号，必填 `action`，回调接收新序号 |
| `Gauge(value, props)` | 0–1 数值，`label`、`caption`、`color`、`size` |
| `Bars(values, props)` | `labels`、`highlight` 序号、`color`、`height` |
| `Badge(text, props)` | `color` |
| `Check(on, label, props)` | 必填 `action`，回调接收新的布尔值 |
| `Divider()` | 分隔线 |
| `Sparkline(values, props)` | `color`、渐变 `fill`、`height` |

字重支持 `light`、`regular`、`medium`、`semibold`、`bold`、`heavy`。优先使用语义色 `primary`、`secondary`、`faint`、`accent`；也支持系统颜色和 `#rrggbb` / `#rrggbbaa`。图标名见 [Takujou/Icons](https://github.com/Takujou/Icons/tree/main/plugin)。

## 其他 API

- `fetch(url, { method, headers, body })`：返回 `ok`、`status`、`headers.get()`、`text()`、`json()`。仅允许声明的公共 HTTPS 主机，重定向同样校验；不携带 Cookie，不能访问本机或局域网。超时 12 秒，响应上限 2 MiB，请求体上限 256 KiB，最多 4 个并发请求。
- `setTimeout`、`setInterval`、`clearTimeout`、`clearInterval`：最多 64 个计时器。一次性计时器最短 50 ms，重复计时器最短 200 ms。回调后自动重画。
- `storage.get(key)`、`storage.set(key, value)`、`storage.remove(key)`：插件级持久存储，所有实例共享，上限 512 KiB。
- `openURL(url)`：启用 `permissions.open` 后打开 HTTPS 链接。
- `console.log/info/warn/error`：写入宿主日志。
- `format.time(date, { seconds, hour12 })`、`format.date(date, { weekday, year })`、`format.weekday(date)`、`format.number(n, digits)`、`format.percent(x, digits)`、`format.duration(seconds)`；另有简化版 `Intl.DateTimeFormat`、`Intl.NumberFormat` 和 `toLocaleString`。

## 运行限制

每个插件在独立 QuickJS 线程中运行，不能访问文件系统、注册表或启动进程。内存上限 48 MiB，每次调用最多 400 ms，首次加载最多 2 秒，每 10 秒窗口的 CPU 时间最多 3 秒。被停止的插件在 5 秒后重启，诊断会显示在小组件和日志中。

视图最多包含 400 个节点、16 层嵌套，每个文本字段最多 600 个字符。单实例状态上限 256 KiB，序列化视图输出上限 1 MiB。

## 示例

- [focus-timer](plugins/focus-timer)：倒计时、控件与共享存储。
- [year-dots](plugins/year-dots)：在节点预算内绘制年度点阵。
- [crypto-ticker](plugins/crypto-ticker)：共享网络请求与图表。
- [game-2048](plugins/game-2048)：持久化游戏状态。
- [game-of-life](plugins/game-of-life)：计时器更新与闲置清理。
