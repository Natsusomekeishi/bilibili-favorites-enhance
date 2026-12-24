// ==UserScript==
// @name         B站收藏交互优化（羊阿闹）
// @name:zh-CN   B站收藏交互优化
// @namespace    https://github.com/Natsusomekeishi/bilibili-favorites-enhance
// @version      0.1.0
// @description  为 B 站收藏夹与稍后再看页面补充更顺手的交互：批量选择、快捷取消、筛选排序、失效视频标记等。
// @author       羊阿闹
// @homepageURL  https://github.com/Natsusomekeishi/bilibili-favorites-enhance
// @supportURL   https://github.com/Natsusomekeishi/bilibili-favorites-enhance/issues
// @updateURL    https://raw.githubusercontent.com/Natsusomekeishi/bilibili-favorites-enhance/main/bilibili-favorites-enhance.user.js
// @downloadURL  https://raw.githubusercontent.com/Natsusomekeishi/bilibili-favorites-enhance/main/bilibili-favorites-enhance.user.js
// @icon         https://www.bilibili.com/favicon.ico
// @license      GPL-3.0-or-later
// @match        *://www.bilibili.com/*
// @match        *://space.bilibili.com/*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==

/*
 * B站收藏交互优化
 * 作者：羊阿闹    B 站：https://space.bilibili.com/23785358
 * 仓库：https://github.com/Natsusomekeishi/bilibili-favorites-enhance
 * 协议：GPL-3.0-or-later
 *
 * 当前为 v0.1.0 项目骨架：元数据、配置结构与调试入口已就位，
 * 具体的收藏夹交互增强逻辑见 README 中的「功能规划」，待后续版本实现。
 */

(function () {
  'use strict';

  const VERSION = '0.1.0';
  const AUTHOR = '羊阿闹';
  const AUTHOR_URL = 'https://space.bilibili.com/23785358';

  const CONFIG = {
    enabled: true,
    batchSelect: true,
    keyboardShortcuts: true,
    quickUnfavorite: true,
    filterAndSort: true,
    markInvalidVideos: true
  };

  // TODO: 识别收藏夹 / 稍后再看页面并挂载增强工具栏
  function enhance() {
    if (!CONFIG.enabled) return;
  }

  // TODO: 监听 SPA 路由切换与列表异步加载
  function startObserver() {}

  function boot() {
    console.info(
      `%c B站收藏交互优化 v${VERSION} %c 作者：${AUTHOR} · ${AUTHOR_URL} %c 当前为骨架版本，功能开发中 `,
      'background:#00a1d6;color:#fff;padding:2px 6px;border-radius:4px 0 0 4px;',
      'background:#e8e8e8;color:#111;padding:2px 6px;',
      'background:#111;color:#fff;padding:2px 6px;border-radius:0 4px 4px 0;'
    );

    if (!CONFIG.enabled) return;

    enhance();
    startObserver();
  }

  // 便于调试：在控制台执行 BiliFavoritesEnhance.enhance()
  try {
    window.BiliFavoritesEnhance = {
      version: VERSION,
      config: CONFIG,
      enhance
    };
  } catch (e) {
    /* ignore */
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();