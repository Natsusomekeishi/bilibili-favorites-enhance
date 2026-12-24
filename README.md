# B站收藏交互优化（Tampermonkey）

> 优化 B 站视频页收藏交互：去掉全屏变暗的遮罩，把「添加到收藏夹」面板移动到右侧弹幕列表控件位置，看视频时收藏不再挡画面。
> 作者：**羊阿闹** · GitHub：<https://github.com/Natsusomekeishi> · B 站：<https://space.bilibili.com/23785358>

## 项目信息

| 项目 | 内容 |
| --- | --- |
| 脚本名称 | B站收藏交互优化 |
| 当前版本 | v0.1.0 |
| 作者 | 羊阿闹 |
| GitHub 仓库 | <https://github.com/Natsusomekeishi/bilibili-favorites-enhance> |
| B 站主页 | <https://space.bilibili.com/23785358> |
| 适用站点 | `www.bilibili.com`、`space.bilibili.com` |
| 开源协议 | [GPL-3.0-or-later](./LICENSE) |

---

## 功能（v0.1.0）

- **去遮罩**：视频页点收藏后不再全屏变暗，视频保持清晰、可正常操作
- **面板右移**：收藏夹面板移到右侧弹幕列表控件位置
  - 左右边缘与弹幕列表控件左右对齐（同宽）
  - 上边缘与弹幕列表控件上边缘对齐
  - 下边缘与视频（播放器）底部对齐
- **无闪烁**：通过 CSS 规则 + CSS 变量提前挂好样式，打开收藏弹窗的瞬间直接出现在目标位置，不会先闪出一帧原版居中带遮罩的弹窗
- **宽屏模式不触发**：宽屏 / 网页全屏 / 全屏等模式下保持 B 站原样
- **保留交互**：点击面板外区域或按 `Esc` 关闭（与原版点击遮罩关闭一致）
- **实时跟随**：窗口缩放、滚动时会重新计算对齐位置

## 后续规划

- [ ] 收藏夹批量选择，支持批量移动分组、批量取消收藏
- [ ] 常用操作快捷键（全选、反选、取消收藏等）
- [ ] 收藏夹内关键词筛选与按播放量 / 收藏时间排序
- [ ] 失效视频标记与一键清理
- [ ] 稍后再看页面交互增强

## 安装

1. 安装任意用户脚本管理器，例如 [Tampermonkey](https://www.tampermonkey.net/) 或 Violentmonkey。
2. 点击 [安装脚本](https://raw.githubusercontent.com/Natsusomekeishi/bilibili-favorites-enhance/main/bilibili-favorites-enhance.user.js)，在脚本管理器弹窗中点击「安装」。
3. 打开任意 B 站视频页（如 <https://www.bilibili.com/video/BV1xuUazTEKA>），点击收藏按钮即可看到效果。

脚本已配置 `@updateURL` / `@downloadURL`，后续版本发布后会在脚本管理器检查更新时自动获取。

## 开发说明

- 脚本入口：`bilibili-favorites-enhance.user.js`
- 调试：浏览器控制台执行 `BiliFavEnhance.tick()`、`BiliFavEnhance.dialog`
- 实现：给 `<html>` 加 `bfe-fav-on` 类 + CSS 变量（`--bfe-fav-top` / `--bfe-fav-left` / `--bfe-fav-width` / `--bfe-fav-content-h`），用 `:has(.collection-m-exp)` 精确定位收藏弹窗
- 宽屏判断：`.bpx-player-container[data-screen]` 非 `normal`、`#bilibili-player` 宽屏类名，或弹幕控件不可见时跳过

## 文件

- `bilibili-favorites-enhance.user.js` —— 用户脚本本体
- `README.md` —— 项目说明
- `LICENSE` —— GPL-3.0 开源协议全文

## 更新日志

### v0.1.0

- 首次发布：视频页收藏弹窗去遮罩、面板移动至弹幕列表控件位置（左右/上边缘对齐、底部对齐视频底部）
- 打开弹窗无原版一帧闪烁
- 宽屏等播放器模式不触发
- 保留点击面板外 / Esc 关闭

## 免责声明

- 与哔哩哔哩（bilibili）官方无关，仅供个人学习与浏览便利使用
- 本仓库代码以 [GPL-3.0-or-later](./LICENSE) 协议开源