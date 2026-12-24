# B站收藏交互优化（Tampermonkey）

> 为 B 站收藏夹与稍后再看页面补充更顺手的交互：批量选择、快捷取消、筛选排序、失效视频标记等。
> 作者：**羊阿闹** · GitHub：<https://github.com/Natsusomekeishi> · B 站：<https://space.bilibili.com/23785358>

> 🚧 **当前状态：v0.1.0 项目骨架。** 脚本元数据、配置结构与调试入口已就位，具体的收藏夹交互增强逻辑仍在开发中。

## 项目信息

| 项目 | 内容 |
| --- | --- |
| 脚本名称 | B站收藏交互优化 |
| 当前版本 | v0.1.0（骨架） |
| 作者 | 羊阿闹 |
| GitHub 仓库 | <https://github.com/Natsusomekeishi/bilibili-favorites-enhance> |
| B 站主页 | <https://space.bilibili.com/23785358> |
| 适用站点 | `www.bilibili.com`、`space.bilibili.com`（收藏夹 / 稍后再看页面） |
| 开源协议 | [GPL-3.0-or-later](./LICENSE) |

---

## 功能规划

- [ ] 收藏夹批量选择，支持批量移动分组、批量取消收藏
- [ ] 常用操作快捷键（全选、反选、取消收藏等）
- [ ] 一键取消收藏，减少重复点击
- [ ] 收藏夹内关键词筛选与按播放量 / 收藏时间排序
- [ ] 失效视频标记与一键清理
- [ ] 稍后再看页面交互增强
- [ ] 适配 SPA 路由切换与列表异步加载
- [ ] 提供控制台调试入口 `BiliFavoritesEnhance`

## 安装

> 当前为骨架版本，安装后仅输出调试信息，不会修改页面内容。

1. 安装任意用户脚本管理器，例如 [Tampermonkey](https://www.tampermonkey.net/) 或 Violentmonkey。
2. 点击 [安装脚本](https://raw.githubusercontent.com/Natsusomekeishi/bilibili-favorites-enhance/main/bilibili-favorites-enhance.user.js)，在脚本管理器弹窗中点击「安装」。
3. 打开 B 站收藏夹或稍后再看页面，脚本自动运行。

脚本已配置 `@updateURL` / `@downloadURL`，后续版本发布后会在脚本管理器检查更新时自动获取。

## 开发说明

- 脚本入口：`bilibili-favorites-enhance.user.js`
- 配置项位于脚本顶部的 `CONFIG` 对象
- 调试：浏览器控制台执行 `BiliFavoritesEnhance`、`BiliFavoritesEnhance.enhance()`
- 目前 `enhance()` 与 `startObserver()` 为占位实现，待填充具体逻辑

## 文件

- `bilibili-favorites-enhance.user.js` —— 用户脚本本体（骨架）
- `README.md` —— 项目说明
- `LICENSE` —— GPL-3.0 开源协议全文

## 更新日志

### v0.1.0

- 创建项目骨架：标准用户脚本元数据、基础配置、调试入口
- 脚本头像（`@icon`）使用 B 站官方 Logo
- 明确功能规划，待实现收藏夹交互增强

## 免责声明

- 与哔哩哔哩（bilibili）官方无关，仅供个人学习与浏览便利使用
- 本仓库代码以 [GPL-3.0-or-later](./LICENSE) 协议开源