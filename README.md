# B站收藏交互优化（Tampermonkey）

> 优化 B 站视频页收藏交互：去掉全屏变暗的遮罩，把「添加到收藏夹」面板移动到右侧弹幕列表控件位置，看视频时收藏不再挡画面。
> 作者：**羊阿闹** · GitHub：[https://github.com/Natsusomekeishi](https://github.com/Natsusomekeishi) · B 站：[https://space.bilibili.com/23785358](https://space.bilibili.com/23785358)

## 项目信息

| 项目        | 内容                                                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 脚本名称    | B站收藏交互优化                                                                                                               |
| 当前版本    | v1.0.0                                                                                                                        |
| Greasy Fork | [https://greasyfork.org/zh-CN/scripts/612801](https://greasyfork.org/zh-CN/scripts/612801)                                     |
| 作者        | 羊阿闹                                                                                                                        |
| GitHub 仓库 | [https://github.com/Natsusomekeishi/bilibili-favorites-enhance](https://github.com/Natsusomekeishi/bilibili-favorites-enhance) |
| B 站主页    | [https://space.bilibili.com/23785358](https://space.bilibili.com/23785358)                                                     |
| 适用站点    | `www.bilibili.com`、`space.bilibili.com`                                                                                  |
| 开源协议    | [GPL-3.0-or-later](./LICENSE)                                                                                                  |

---

## 功能

- 收藏弹窗去遮罩并移至右侧弹幕列表控件位置，与控件左右 / 顶部对齐、底部对齐视频底边；宽屏模式不触发，浏览器窗口变小时自动收缩
- 后台预加载收藏夹数据，打开收藏夹不再卡顿；收藏控件滚出视野时隐藏面板且不回退原版弹窗
- 卡片视图（默认开启）：收藏夹以「首字 + 名称」卡片展示，支持多选与 2 / 3 / 4 列（默认 3 列），悬停显示数量 / 上限与完整名称；私密收藏夹标题前显示灰色「私密」标签，已满收藏夹置灰不可选并可显示「满」标记
- 外观设置：隐藏首字（默认收藏夹除外）、私密标签、卡片圆角、确定键圆角、BewlyBewly 昼夜适配均可独立开关
- E 键可选：一键默认收藏 / 再按取消全部收藏（默认）、打开收藏夹 / 再按保存并关闭、不触发；操作后在页面上方提示
- 收藏后星标变蓝、取消后恢复灰色；弹窗打开时再点收藏按钮或按 `Esc` / 点击外部可关闭
- 弹窗左上角齿轮进入插件设置（版本、开发者、E 键与卡片选项），底部可一键恢复默认

## 安装

### 方式一：从 Greasy Fork 安装（推荐）

1. 安装任意用户脚本管理器，例如 [Tampermonkey](https://www.tampermonkey.net/) 或 Violentmonkey。
2. 打开 [Greasy Fork 脚本页](https://greasyfork.org/zh-CN/scripts/612801)，点击「安装此脚本」。
3. 打开任意 B 站视频页（如 [https://www.bilibili.com/video/BV1xuUazTEKA](https://www.bilibili.com/video/BV1xuUazTEKA)），点击收藏按钮即可看到效果。

### 方式二：从 GitHub 安装

1. 安装任意用户脚本管理器，例如 [Tampermonkey](https://www.tampermonkey.net/) 或 Violentmonkey。
2. 点击 [安装脚本](https://raw.githubusercontent.com/Natsusomekeishi/bilibili-favorites-enhance/main/bilibili-favorites-enhance.user.js)，在脚本管理器弹窗中点击「安装」。
3. 打开任意 B 站视频页（如 [https://www.bilibili.com/video/BV1xuUazTEKA](https://www.bilibili.com/video/BV1xuUazTEKA)），点击收藏按钮即可看到效果。

脚本已配置 `@updateURL` / `@downloadURL`，后续版本发布后会在脚本管理器检查更新时自动获取。

## 开发说明

- 脚本入口：`bilibili-favorites-enhance.user.js`
- 设置保存在 `localStorage`：`bfe:ekey-mode`（`quick` / `open` / `none`）、`bfe:card-view`、`bfe:hide-char`、`bfe:private-badge`、`bfe:bewly-adapt`、`bfe:full-badge`、`bfe:card-rounded`、`bfe:btn-rounded`、`bfe:card-cols`（`2` / `3` / `4`，默认 `3`）
- 调试：浏览器控制台执行 `BiliFavEnhance.tick()`、`BiliFavEnhance.dialog`、`BiliFavEnhance.ekeyMode`、`BiliFavEnhance.settings`
- 实现：给 `<html>` 加 `bfe-fav-on` 类 + CSS 变量（`--bfe-fav-top` / `--bfe-fav-left` / `--bfe-fav-width` / `--bfe-fav-content-h`），用 `:has(.collection-m-exp)` 精确定位收藏弹窗
- 宽屏判断：`.bpx-player-container[data-screen]` 非 `normal`、`#bilibili-player` 宽屏类名，或弹幕控件不可见时跳过
- 卡片视图：`augmentCardView` 给每个收藏夹 `<label>` 写入 `data-bfe-char`（伪元素显示首字）、标记 `bfe-selected` / `bfe-full` / `bfe-private` / `bfe-keep-char`；私密标签由 `.fav-info::before` 绘制；隐藏首字通过裁剪 `.fav-title` 文本实现并保留 `title` 全名；首字用 `Intl.Segmenter` 按字素截取，完整适配 emoji；卡片顶部固定高度按 4 列时的方形高度计算；数量与全名通过 `showTip` 跟随鼠标显示
- 后台预加载：启动后请求 `x/v3/fav/folder/created/list-all?type=2&rid=&up_mid=` 缓存 JSON；拦截 B 站弹窗的 `fetch` 请求直接返回缓存，收藏/关闭弹窗后或定时后台刷新；`BiliFavEnhance.prefetch()`、`BiliFavEnhance.folderCache` 可调试
- 滚动隐藏：收藏控件（`.danmaku-box`）滚出视野或暂不可用时保持 `bfe-fav-on` 并添加 `bfe-fav-out` 隐藏弹窗，不回退原版、不关闭打开状态，上滑后恢复
- BewlyBewly 适配：检测 `html.dark` / `html.bili_dark` / `body.dark` / `#bewly.dark` 等标记与 `global.themeChange` 事件，切换 `bfe-bewly-dark` 类并套用 `--bew-*` 变量深色样式
- 已满判断：收藏夹项带 `disable` 类，或 `数量/上限` 达到上限；未选中时拦截点击，已选中的允许取消；「满」标记由 `label.bfe-full::before` 绘制，受 `bfe-full-badge` 开关控制
- 高度限制：面板内容高度按「视频底部 - 面板顶部」与浏览器视口剩余高度取较小值，窗口变小时自动收缩，内部滚动
- E 键一键默认收藏：`x/v2/fav/video/favoured` 判断是否已收藏，`x/v3/fav/folder/created/list-all?type=2&rid=` 取默认收藏夹（`attr === 0` 或名称「默认收藏夹」）与已收藏的收藏夹（`fav_state`），`x/v3/fav/resource/deal` 添加或取消收藏（取消时移除全部已收藏的收藏夹）；接口请求禁用缓存；收藏 / 取消后刷新收藏夹缓存并按本次操作回写 `fav_state`，操作进行中会等待完成后再响应弹窗的 list-all 请求，避免打开收藏夹显示旧选中状态
- 星标状态：收藏按钮增删 `bfe-faved` / `bfe-unfaved` 类控制蓝 / 灰色，并在启动、弹窗关闭与 E 键操作后通过 `x/v2/fav/video/favoured` 重新同步；弹窗点「确定」与 E 键操作会先按本次状态立即更新星标，服务器短时未同步时保持该状态并延时重试对齐
- E 键打开 / 关闭保存：`open` 模式下按 E 点击收藏按钮打开弹窗；弹窗打开后按 E 调用 `saveAndCloseDialog`，确定按钮可用时点击保存并关闭，否则直接关闭；两种情况都有提示
- 页面提示：`showToast` 在页面上方显示操作结果

## 文件

- `bilibili-favorites-enhance.user.js` —— 用户脚本本体
- `README.md` —— 项目说明
- `LICENSE` —— GPL-3.0 开源协议全文

## 更新日志

### v1.0.0

- 已发布至 Greasy Fork：<https://greasyfork.org/zh-CN/scripts/612801>

- 修复 E 键收藏 / 取消后立即打开收藏夹时，默认收藏夹未显示选中（蓝色）的问题：弹窗请求会等待收藏操作与缓存刷新完成，并按本次操作回写选中状态（应对接口短时延迟）
- 修复在收藏夹弹窗勾选收藏夹并点「确定」后收藏星标未亮起的问题：点击确定时立即按勾选状态更新星标，并在服务器状态同步前保留该状态，避免延迟返回的旧状态覆盖

### v0.5.0

- 后台预加载收藏夹数据并在打开时直接复用缓存，消除初次打开或隔段时间打开的卡顿；收藏 / 关闭弹窗后及定时后台刷新缓存
- 新增私密收藏夹标签：卡片标题前显示灰色小矩形「私密」，公开收藏夹不显示；设置中可开关「私密标签」
- 第一个且名为默认收藏夹（或默认文件夹）的收藏夹不隐藏首字，无论是否私密
- 设置页面底部新增居中「恢复默认」按钮：与确定键同样式、始终半圆，一键恢复全部默认配置并清除本地设置
- 新增「BewlyBewly 适配」开关（默认开启）：适配 BewlyBewly 昼夜切换样式，覆盖弹窗、卡片、私密标签、设置面板、下拉框、恢复默认按钮、提示与收藏星标等；监听主题变化即时切换
- 页面下滑使收藏控件滚出视野时隐藏面板且不回退原版带遮罩弹窗、不关闭已打开的面板，上滑后恢复显示
- 优化实现：卡片首字与私密标签改用 CSS 伪元素，不向 Vue 管理的列表节点注入子元素；隐藏首字仅裁剪标题显示文本，保留完整 `title` 供悬停查看

### v0.4.0

- 新增卡片视图（默认开启）：收藏夹以「首字方形 + 名称矩形」卡片展示，支持多选（选中整框蓝色），悬停显示数量/上限，悬停名称显示完整收藏夹名
- 已满收藏夹整体变浅且无法选中；可开启左上角浅粉色（B站粉）「满」圆标
- 设置新增卡片视图、隐藏首字、已满标记、卡片圆角（默认开启）、确定键圆角（默认开启）、每行个数（2 / 3 / 4，默认 3）；2、3 列时卡片高度与 4 列一致
- 卡片底部不再显示数量；浏览器窗口变小时面板自动收缩，不再超出视频底边
- 设置界面重新排版：选项右侧对齐、自定义下拉框样式

详细功能：

- 卡片视图：上方为收藏夹名称首字，下方为名称（过长省略，悬停显示完整名称）；开启「隐藏首字」后上方仍显示首字，下方标题去掉第一个字
- 每行个数 2 / 3 / 4（默认 3），2、3 列时首字区域高度与 4 列时一致，不再拉伸为正方形
- 多选时整张卡片变为蓝色边框与浅蓝底色
- 悬停卡片显示 `数量/上限`（如 `94/1000`；默认收藏夹为 `44318`，不带 `/1000`）
- 已满收藏夹整体变浅且无法选中；「已满标记」开启时左上角显示浅粉色（B站粉 `#fb7299`）「满」圆标
- 卡片圆角（12px）与确定键圆角（半圆胶囊）为两个独立开关，默认均开启
- 浏览器窗口变小时面板高度自动收缩并内部滚动，始终对齐视频底边、不超出；设置面板在矮窗口下也可滚动
- 设置界面排版：开关与下拉框右侧对齐、下拉框自定义样式、去掉行间分隔线、标签不换行

### v0.3.0

- 修复取消收藏后收藏按钮星标仍残留蓝色的问题（增加 `bfe-unfaved` 强制恢复灰色，并重新同步服务器状态）
- 插件设置中版本与开发者改为同行各占一半：点击版本打开 GitHub 仓库，点击「羊阿闹」打开 B 站主页
- E 键设置文案更新为「E键一键默认收藏（再按取消全部收藏）」与「E键打开收藏夹（再按关闭并保存收藏）」
- E 键默认收藏支持再按取消全部收藏；E 键打开收藏夹支持再按保存并关闭（无改动时直接关闭）
- 按 E 收藏 / 取消 / 打开 / 关闭保存时均在页面显示操作提示

### v0.2.0

- E 键收藏改为切换：再按 E 可取消收藏（查询 `favoured` 与各收藏夹 `fav_state`，从所在收藏夹移除）
- 按 E 收藏/取消后同步收藏按钮星标变蓝 / 恢复
- 齿轮按钮尺寸、位置、颜色与叉号对齐（13×13、`#99a2aa`、左侧 20px）
- 齿轮悬停 / 打开设置变蓝（`#00aeec`），激活时悬停恢复原色，再次点击关闭设置
- 插件设置移除「配置信息」行，设置视图高度与收藏面板保持一致

### v0.1.0

- 首次发布：视频页收藏弹窗去遮罩（视频保持清晰可操作），面板移动至弹幕列表控件位置
  - 左右边缘与弹幕列表控件左右对齐（同宽）
  - 上边缘与弹幕列表控件上边缘对齐
  - 下边缘与视频（播放器）底部对齐
- 打开弹窗无原版一帧闪烁（通过 CSS 规则 + CSS 变量提前挂好样式）；加载完成前隐藏「新建收藏夹」按钮
- 窗口缩放、滚动时重新计算对齐位置
- 宽屏 / 网页全屏 / 全屏等播放器模式不触发，保持 B 站原样
- 保留点击面板外 / Esc 关闭；弹窗打开时再点收藏按钮直接关闭
- 弹窗左上角齿轮打开插件设置（版本、开发者、E 键设置）
- E 键默认一键收藏到默认收藏夹（不弹窗），可切换为打开收藏夹或不触发

## 免责声明

- 与哔哩哔哩（bilibili）官方无关，仅供个人学习与浏览便利使用
- 本仓库代码以 [GPL-3.0-or-later](./LICENSE) 协议开源
