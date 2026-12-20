# 更新日志

本文件记录 `xq-click-captcha`（点选验证码）的变更，
格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。
状态机、传输层、响应判定、弹窗外壳等能力在依赖包 [xq-captcha-core](../xq-captcha-core/CHANGELOG.md) 里，本包只提供点选适配器与画布交互。

## [未发布]

### 变更
- `.githooks/pre-push` 推 `v*` 标签时，除了同步产物，还会在资源包 `xq-res-click-captcha` 上打**同名** annotated 标签并推送，Packagist 随之自动出新版（原先只推 commit、版本要人工 `git tag`）。一次推多个标签取最后一个当版本号；已有同名标签不覆盖，res 标签推不上去则中止本次 npm 推送。

## [2.1.7] - 2026-12-16

### 变更
- 依赖锁定 `xq-captcha-core` 2.3.0，让 IIFE 产物带上新的成功态时序：判定通过后只有弹窗内的反馈条先显示「✓ 验证成功」，**触发按钮的同一句文案随弹窗关闭才落下**，不再出现按钮先变绿、弹窗还开着两秒的错位；自动关闭前的停留从写死的 2000ms 变成选项 `successHideMs`（默认 1200）。令牌写入、守卫放行与 `success` 回调仍在判定通过的瞬间，宿主自动提交不受影响。

### 修复
- pre-push 钩子里「资源包有无未推送提交」的基准改用 `git ls-remote` 取到的资源包**远端实际 `main`**：仓库缺 `origin/main` 跟踪引用时旧写法恒真放行，会把上次同步失败留下的产物提交静默跳过。断网时才退回本地引用比对，两者都取不到则中止（slide / image 同步改，三份钩子保持逐字同构）。

## [2.1.6] - 2026-12-15

### 其他
- 接入 `.githooks/pre-push`：推 `v*` 标签时自动把 `dist/{js,css}` 同步到 Composer 资源包 `xq-res-click-captcha` 并推其 `main`（只推 commit、不打标签，Packagist 版本仍等人工 tag）；`package.json` 的 `prepare` 负责挂 `core.hooksPath`。

## [2.1.5] - 2026-12-05

### 新增
- 反馈条浮在画布下沿（绝对定位、`pointer-events: none`），不再占弹窗正文一行。
- 依赖锁定 `xq-captcha-core` 2.2.0，让 IIFE 产物带上画布浮层支持。

## [2.1.4] - 2026-12-05

### 修复
- 依赖锁定 `xq-captcha-core` 2.1.2，让 IIFE 产物带上 3s 失败提示。

## [2.1.3] - 2026-12-04

### 修复
- 接住 core 的换图作废信号，并在弹窗定稿后重测坐标折算，避免弹窗动画期间量到的尺寸把点位算偏。

## [2.1.2] - 2026-12-03

### 修复
- 依赖锁定 `xq-captcha-core` 2.1.1，让 IIFE 产物带上画布修复。

## [2.1.1] - 2026-12-03

### 修复
- `attach` / `detach` 调用 `super`，接住 core 的 resize 重测绑定。

## [2.1.0] - 2026-12-03

### 变更
- `ClickAdapter` 改继承 core 的 `CanvasAdapter`：背景渲染仪式交给 `paintBackground()`，`state.imgLoaded` 只由 `markReady()` 置真，换图收场走 `clearCanvas()`，`render()` 由 24 行收到 7 行。
- 点击处理器入口改问 `ctx.acceptsInput()`，不再自拼 `imgLoaded && phase === 'ready'`。
- 删除本包重复的 `DEFAULT_BG`，改从 core 取；门面改 `extends BaseCaptcha<ClickAdapter>`，不再自存适配器。
- 依赖升到 `xq-captcha-core ^2.1.0`；入口类型转出保持手抄清单。

## [2.0.0] - 2026-12-03

### 变更
- 删除本包重复的内核与 UI 桩（`core/` 的 callbacks·data-client·dom·http·state·types、`render/` 的 canvas·image-loader、`verify/` 的 response·submitter、`ui/` 的 hint·loading），统一由 `xq-captcha-core` 提供，两个验证码包不再各自漂移。
- `ClickAdapter` 只留画布几何、序号标记、波纹与点击输入：点位与计时改用 core 的 `PointRecorder`，提示条改用 `hooks.shell.hint` + `ctx.setHint()`，解码改用 core 的 `loadImage()`。
- 弹窗模板的选择器与类名一律从 `SEL`/`CLS` 取，公开类型改为再导出 core 的定义。
- 依赖升到 `xq-captcha-core ^2.0.0`，README 的目录树与回归测试说明同步更新。

## [1.1.2] - 2026-11-25

### 其他
- 锁定 `xq-captcha-core` 1.1.2（`challenge_id` 载荷与失败文案透传随产物生效）。

## [1.1.1] - 2026-11-25

### 变更
- 提交 payload 从 `{ click_points: JSON.stringify(points) }` 改为 `{ points }`，随 core 1.1.1 的传输层走 `application/json`；演示 mock 同步直接读取 `data.points`。
- 依赖升到 `xq-captcha-core ^1.1.1`。

## [1.1.0] - 2026-11-24

### 新增
- 接入 core 1.1.0 的 HTML5 静态守卫（`setCustomValidity` 拦截未验证提交）。

### 修复
- loading 层的 `hidden` 属性被 Bootstrap `d-flex` 覆盖导致弹窗一片空白，改用 `d-none` 切换。

### 文档
- README 与演示页接入说明补充守卫 `input` 与 `novalidate` 注意事项。
- 依赖升到 `xq-captcha-core ^1.1.0`。

## [1.0.0] - 2026-11-22

### 新增
- 首个版本：点选验证码组件（Bootstrap 弹窗、画布取点与序号标记、提交与令牌回填、演示页）。
