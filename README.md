# B站收藏交互优化（Tampermonkey）

> 优化 B 站视频页收藏交互：去掉全屏变暗的遮罩，把「添加到收藏夹」面板移动到右侧弹幕列表控件位置，看视频时收藏不再挡画面。
> 作者：**羊阿闹** · GitHub：[https://github.com/Natsusomekeishi](https://github.com/Natsusomekeishi) · B 站：[https://space.bilibili.com/23785358](https://space.bilibili.com/23785358)

## 项目信息

| 项目        | 内容                                                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 脚本名称    | B站收藏交互优化                                                                                                               |
| 当前版本    | v0.3.0                                                                                                                        |
| 作者        | 羊阿闹                                                                                                                        |
| GitHub 仓库 | [https://github.com/Natsusomekeishi/bilibili-favorites-enhance](https://github.com/Natsusomekeishi/bilibili-favorites-enhance) |
| B 站主页    | [https://space.bilibili.com/23785358](https://space.bilibili.com/23785358)                                                     |
| 适用站点    | `www.bilibili.com`、`space.bilibili.com`                                                                                  |
| 开源协议    | [GPL-3.0-or-later](./LICENSE)                                                                                                  |

---

## 功能

- **去遮罩**：视频页点收藏后不再全屏变暗，视频保持清晰、可正常操作
- **面板右移**：收藏夹面板移到右侧弹幕列表控件位置
  - 左右边缘与弹幕列表控件左右对齐（同宽）
  - 上边缘与弹幕列表控件上边缘对齐
  - 下边缘与视频（播放器）底部对齐
- **无闪烁**：通过 CSS 规则 + CSS 变量提前挂好样式，打开收藏弹窗的瞬间直接出现在目标位置，不会先闪出一帧原版居中带遮罩的弹窗
- **宽屏模式不触发**：宽屏 / 网页全屏 / 全屏等模式下保持 B 站原样
- **保留交互**：点击面板外区域或按 `Esc` 关闭（与原版点击遮罩关闭一致）
- **实时跟随**：窗口缩放、滚动时会重新计算对齐位置
- **无加载闪烁**：收藏夹加载完成前不显示「新建收藏夹」按钮，避免闪现
- **E 键可选行为**：在弹窗齿轮「插件设置」中可切换
  - `E键一键默认收藏（再按取消全部收藏）`（默认）：按 E 收藏到默认收藏夹，再按 E 取消全部收藏（切换），不弹出弹窗，同时同步收藏按钮星标变蓝 / 恢复灰色
  - `E键打开收藏夹（再按关闭并保存收藏）`：按 E 打开收藏夹，再按 E 保存并关闭（没有改动时直接关闭）
  - `不触发E键`：按 E 不执行任何收藏操作
  - 以上 E 键操作（收藏 / 取消 / 打开 / 关闭保存）都会在页面上方显示提示
- **星标同步**：收藏后收藏按钮星标强制变蓝，取消收藏后强制恢复灰色，覆盖页面残留的蓝色状态
- **再点收藏按钮即关闭**：弹窗打开时再点收藏按钮，等同点击面板外，直接关闭弹窗
- **插件设置**：弹窗左上角齿轮按钮进入设置视图（仅展示版本、开发者与 E 键设置），进入后容器高度与收藏面板一致；齿轮与叉号同尺寸同位置同颜色（#99a2aa），悬停/打开变蓝，激活时悬停恢复原色，再次点击关闭设置
  - 版本与开发者同行各占一半区域：点击版本打开 GitHub 仓库，点击「羊阿闹」打开 B 站主页

## 安装

1. 安装任意用户脚本管理器，例如 [Tampermonkey](https://www.tampermonkey.net/) 或 Violentmonkey。
2. 点击 [安装脚本](https://raw.githubusercontent.com/Natsusomekeishi/bilibili-favorites-enhance/main/bilibili-favorites-enhance.user.js)，在脚本管理器弹窗中点击「安装」。
3. 打开任意 B 站视频页（如 [https://www.bilibili.com/video/BV1xuUazTEKA](https://www.bilibili.com/video/BV1xuUazTEKA)），点击收藏按钮即可看到效果。

脚本已配置 `@updateURL` / `@downloadURL`，后续版本发布后会在脚本管理器检查更新时自动获取。

## 开发说明

- 脚本入口：`bilibili-favorites-enhance.user.js`
- E 键设置保存在 `localStorage` 的 `bfe:ekey-mode`（`quick` / `open` / `none`）
- 调试：浏览器控制台执行 `BiliFavEnhance.tick()`、`BiliFavEnhance.dialog`、`BiliFavEnhance.ekeyMode`
- 实现：给 `<html>` 加 `bfe-fav-on` 类 + CSS 变量（`--bfe-fav-top` / `--bfe-fav-left` / `--bfe-fav-width` / `--bfe-fav-content-h`），用 `:has(.collection-m-exp)` 精确定位收藏弹窗
- 宽屏判断：`.bpx-player-container[data-screen]` 非 `normal`、`#bilibili-player` 宽屏类名，或弹幕控件不可见时跳过
- E 键一键默认收藏：`x/v2/fav/video/favoured` 判断是否已收藏，`x/v3/fav/folder/created/list-all?type=2&rid=` 取默认收藏夹（`attr === 0`）与已收藏的收藏夹（`fav_state`），`x/v3/fav/resource/deal` 添加或取消收藏（取消时移除全部已收藏的收藏夹）；接口请求禁用缓存
- 星标状态：收藏按钮增删 `bfe-faved` / `bfe-unfaved` 类控制蓝 / 灰色，并在启动、弹窗关闭与 E 键操作后通过 `x/v2/fav/video/favoured` 重新同步
- E 键打开 / 关闭保存：`open` 模式下按 E 点击收藏按钮打开弹窗；弹窗打开后按 E 调用 `saveAndCloseDialog`，确定按钮可用时点击保存并关闭，否则直接关闭；两种情况都有提示
- 页面提示：`showToast` 在页面上方显示操作结果

## 文件

- `bilibili-favorites-enhance.user.js` —— 用户脚本本体
- `README.md` —— 项目说明
- `LICENSE` —— GPL-3.0 开源协议全文

## 更新日志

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
- 插件设置移除「配置信息」行，设置视图高度与收藏面板保持一致

### v0.1.0

- 首次发布：视频页收藏弹窗去遮罩、面板移动至弹幕列表控件位置（左右/上边缘对齐、底部对齐视频底部）
- 打开弹窗无原版一帧闪烁；加载完成前隐藏「新建收藏夹」按钮
- 宽屏等播放器模式不触发
- 保留点击面板外 / Esc 关闭；弹窗打开时再点收藏按钮直接关闭
- 弹窗左上角齿轮打开插件设置（版本、开发者、E 键设置）
- E 键默认一键收藏到默认收藏夹（不弹窗），可切换为打开收藏夹或不触发

## 免责声明

- 与哔哩哔哩（bilibili）官方无关，仅供个人学习与浏览便利使用
- 本仓库代码以 [GPL-3.0-or-later](./LICENSE) 协议开源
