# WinWidget Plugin API v1

[简体中文](API-zh.md) · [Examples](plugins)

A plugin is a folder containing `plugin.toml`, a JavaScript entry point, and optional images.
Copy it to `%USERPROFILE%\.winwidget\plugins\<id>\`, or install a `.wwplugin` ZIP through Settings → Widgets → Install Plugin. The manifest must be at the archive root. Changed files reload automatically.

`render(ctx)` returns a view tree. The host handles layout, drawing, glass backgrounds, colors, and scaling.

## Manifest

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

- The folder name must match `id`, using lowercase letters, digits, `-`, or `_`.
- A plugin provides 1–16 widgets. Keep published plugin IDs and widget keys stable: saved layouts reference them.
- The first size is the default. `refresh` is the interval in seconds for `refresh(ctx)`; use `0` to disable it, otherwise at least 10 seconds.
- Network permissions list HTTPS hosts, such as `api.example.com` or `*.example.org`. Enable `open` only when the plugin needs `openURL`.

## Entry point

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

`render` is required and must return quickly without network requests. Optional `onAction(ctx, action, value)` and `refresh(ctx)` handlers may be async. State changes trigger redraws. Scheduled refresh first runs when the widget appears.

| Context | Meaning |
| --- | --- |
| `size` | Current size name |
| `width`, `height` | Available content area, in points |
| `dark` | Whether the app uses a dark appearance |
| `locale` | Selected app language, such as `zh-CN` or `en-US` |
| `state` | Automatically persisted state for this widget instance |
| `setState(patch)` | Merge state and request a redraw |
| `refresh()` | Request a redraw; ignored during `render` |
| `instance` | Widget instance ID |

## Sizes and layout

Approximate content areas at 100% scale, after corner padding:

| Size | Grid cells | Content area (pt) |
| --- | --- | --- |
| `tiny` | 1 × 1 | 45 × 45 |
| `pill` | 2 × 1 | 125 × 45 |
| `tall` | 1 × 2 | 45 × 125 |
| `small` | 2 × 2 | 119 × 119 |
| `wide` | 4 × 1 | 285 × 45 |
| `medium` | 4 × 2 | 279 × 119 |
| `large` | 4 × 4 | 279 × 279 |
| `tower` | 4 × 8 | 279 × 599 |

Use `ctx.width` and `ctx.height` for actual layout. A text line takes about `size × 1.24` points. Stack spacing and padding also consume room. Controls retain their size; text and nested stacks share the remaining space. Overflowing text is ellipsized; larger text may shrink first, followed by whole-widget scaling down to 80%. Treat these as fallbacks and reduce content when diagnostics report overflow.

## Views

Helpers return plain objects; `{ type: "text", text: "Hello" }` is also valid. Every node supports `padding`, `background`, `cornerRadius`, `width`, `height`, `maxWidth`, `opacity`, and `onTap`. Padding accepts a number, `[vertical, horizontal]`, or `[top, right, bottom, left]`.

| Helper | Main properties |
| --- | --- |
| `VStack(props?, children)`, `HStack` | `spacing` (default 8), `align`: start/center/end |
| `ZStack(props?, children)` | Layered children, `align` |
| `Spacer(min?)` | Fill remaining stack space |
| `Text(text, props)` | `size` (default 15), `weight`, `color`, `align`, `lines` |
| `Icon(name, props)` | Built-in icon name, `size`, `color` |
| `Image(src, props)` | Plugin-local PNG/JPEG, `width`, `height`, `cornerRadius`, `fill` |
| `Button(label, props)` | Required `action`, optional `icon`, `style`: filled/tinted/gray/plain, `color`, `size` |
| `Progress(value, props)`, `Ring` | Value 0–1, `color`, `thickness`, `label`; rings also support `size` |
| `Toggle(on, props)` | Required `action`; sends the new boolean value |
| `Slider(value, props)` | Value 0–1 and required `action`; sends the new value |
| `Segmented(options, props)` | `selected` index and required `action`; sends the selected index |
| `Gauge(value, props)` | Value 0–1, `label`, `caption`, `color`, `size` |
| `Bars(values, props)` | `labels`, `highlight` index, `color`, `height` |
| `Badge(text, props)` | `color` |
| `Check(on, label, props)` | Required `action`; sends the new boolean value |
| `Divider()` | Separator |
| `Sparkline(values, props)` | `color`, gradient `fill`, `height` |

Font weights: `light`, `regular`, `medium`, `semibold`, `bold`, `heavy`. Prefer semantic colors `primary`, `secondary`, `faint`, and `accent`. System colors and `#rrggbb` / `#rrggbbaa` are also supported. Available icon names are listed in [Takujou/Icons](https://github.com/Takujou/Icons/tree/main/plugin).

## Other APIs

- `fetch(url, { method, headers, body })`: returns `ok`, `status`, `headers.get()`, `text()`, and `json()`. Only declared public HTTPS hosts are allowed, including redirects. No cookies or local network access. Timeout: 12 seconds; response: 2 MiB; request body: 256 KiB; at most four concurrent requests.
- `setTimeout`, `setInterval`, `clearTimeout`, `clearInterval`: at most 64 timers. Minimum delay: 50 ms for timeouts, 200 ms for intervals. Timer callbacks trigger redraws.
- `storage.get(key)`, `storage.set(key, value)`, `storage.remove(key)`: persistent plugin-wide storage, shared by all instances, up to 512 KiB.
- `openURL(url)`: open an HTTPS link when `permissions.open` is enabled.
- `console.log/info/warn/error`: write to the host log.
- `format.time(date, { seconds, hour12 })`, `format.date(date, { weekday, year })`, `format.weekday(date)`, `format.number(n, digits)`, `format.percent(x, digits)`, `format.duration(seconds)`. Simplified `Intl.DateTimeFormat`, `Intl.NumberFormat`, and `toLocaleString` are available.

## Runtime limits

Each plugin runs in QuickJS on a separate thread, without filesystem, registry, or process access. Limits: 48 MiB memory; 400 ms per call; 2 seconds for initial loading; 3 seconds of CPU time per 10-second window. Stopped plugins restart after 5 seconds. Diagnostics appear in the widget and host log.

A view may contain 400 nodes, 16 levels, and 600 characters per text field. Per-instance state is limited to 256 KiB; serialized view output to 1 MiB.

## Examples

- [focus-timer](plugins/focus-timer): countdown, controls, and shared storage.
- [year-dots](plugins/year-dots): calendar layout within the node budget.
- [crypto-ticker](plugins/crypto-ticker): shared network requests and charts.
- [game-2048](plugins/game-2048): persistent game state.
- [game-of-life](plugins/game-of-life): timer-driven updates and idle cleanup.
