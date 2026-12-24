// ==UserScript==
// @name         B站收藏交互优化
// @name:zh-CN   B站收藏交互优化
// @namespace    https://github.com/Natsusomekeishi/bilibili-favorites-enhance
// @version      0.1.0
// @description  优化 B 站视频页收藏弹窗：去掉全屏变暗遮罩，把收藏夹面板移到右侧弹幕列表控件位置（左右对齐、上边缘对齐、底部与视频底部对齐），宽屏模式下不触发。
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
 * v0.1.0 功能：
 *   · 去掉视频页收藏弹窗的全屏变暗遮罩，视频保持清晰可操作
 *   · 收藏夹面板移到右侧弹幕列表控件位置：左右、上边缘与弹幕控件对齐，底部与视频底部对齐
 *   · 样式通过 CSS 规则与 CSS 变量提前挂好，打开弹窗时不会闪出原版居中带遮罩的一帧
 *   · 宽屏 / 网页全屏 / 全屏等模式不做改动，保持 B 站原样
 *   · 保留原有交互；点击面板外区域或按 Esc 关闭（与原版点击遮罩关闭一致）
 */

(function () {
  'use strict';

  const VERSION = '0.1.0';
  const AUTHOR = '羊阿闹';
  const AUTHOR_URL = 'https://space.bilibili.com/23785358';

  const ON_CLASS = 'bfe-fav-on';
  const STYLE_ID = 'bfe-style';

  const CSS = `
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) {
      background: transparent !important;
      pointer-events: none !important;
    }
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .bili-dialog-bomb {
      position: fixed !important;
      top: var(--bfe-fav-top, 0px) !important;
      left: var(--bfe-fav-left, 0px) !important;
      right: auto !important;
      width: var(--bfe-fav-width, 350px) !important;
      transform: none !important;
      pointer-events: auto !important;
    }
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .collection-m-exp {
      width: 100% !important;
    }
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .collection-m-exp .content {
      height: var(--bfe-fav-content-h, 300px) !important;
    }
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .collection-m-exp .add-group,
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .collection-m-exp .add-btn {
      width: 100% !important;
      box-sizing: border-box !important;
    }
  `;

  let styleEl = null;
  let activeMask = null;
  let lastAnchorKey = '';

  function ensureStyle() {
    if (styleEl && styleEl.isConnected) return;
    const existing = document.getElementById(STYLE_ID);
    if (existing) {
      styleEl = existing;
      return;
    }
    styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    styleEl.textContent = CSS;
    (document.head || document.documentElement).appendChild(styleEl);
  }

  // 宽屏 / 网页全屏 / 全屏 等播放器模式
  function isWidescreen() {
    const pc = document.querySelector('.bpx-player-container');
    if (pc) {
      const screen = (pc.getAttribute('data-screen') || '').toLowerCase();
      if (screen && screen !== 'normal') return true;
      if (pc.className && /(wide|web-full|fullscreen)/i.test(pc.className)) return true;
    }
    const player = document.querySelector('#bilibili-player');
    if (player && player.className && /(mode-wide|mode-web|mode-full|widescreen|fullscreen)/i.test(player.className)) {
      return true;
    }
    const wrap = document.querySelector('.player-wrap');
    if (wrap && wrap.className && /(wide|fullscreen)/i.test(wrap.className)) return true;
    return false;
  }

  // 目标位置：与右侧弹幕列表控件（.danmaku-box）左右、上边缘对齐，下边缘对齐播放器底部
  function getAnchor() {
    const dmBox = document.querySelector('.danmaku-box');
    if (!dmBox) return null;
    if (getComputedStyle(dmBox).display === 'none') return null;
    const dmRect = dmBox.getBoundingClientRect();
    if (dmRect.width < 10 || dmRect.height < 10) return null;
    if (isWidescreen()) return null;
    let bottom = null;
    const player = document.querySelector('.bpx-player-container, #bilibili-player');
    if (player) {
      const pr = player.getBoundingClientRect();
      if (pr.height > 0) bottom = Math.round(pr.bottom);
    }
    return {
      top: Math.round(dmRect.top),
      left: Math.round(dmRect.left),
      width: Math.round(dmRect.width),
      bottom
    };
  }

  function getFavoriteDialog() {
    const masks = document.querySelectorAll('.bili-dialog-m');
    for (const mask of masks) {
      if (getComputedStyle(mask).display === 'none') continue;
      const rect = mask.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) continue;
      const bomb = mask.querySelector('.bili-dialog-bomb');
      if (!bomb) continue;
      const card = bomb.querySelector('.collection-m-exp');
      if (!card) continue;
      return { mask, bomb, card };
    }
    return null;
  }

  // 记录每张卡片原始高度（不受宽度变化影响），用于计算最多 1.5 倍高度
  const baseHeights = new WeakMap();
  function baseOf(card) {
    let base = baseHeights.get(card);
    if (!base) {
      const content = card.querySelector('.content');
      base = {
        cardH: Math.round(card.getBoundingClientRect().height),
        contentH: content ? Math.round(content.getBoundingClientRect().height) : 300
      };
      baseHeights.set(card, base);
    }
    return base;
  }

  function setRootClass(on) {
    document.documentElement.classList.toggle(ON_CLASS, on);
  }

  function applyLayout() {
    const anchor = getAnchor();
    if (!anchor) {
      setRootClass(false);
      activeMask = null;
      lastAnchorKey = '';
      return;
    }
    const key = `${anchor.top}|${anchor.left}|${anchor.width}|${anchor.bottom}|${window.innerHeight}`;
    if (key !== lastAnchorKey) {
      const rootStyle = document.documentElement.style;
      rootStyle.setProperty('--bfe-fav-top', `${anchor.top}px`);
      rootStyle.setProperty('--bfe-fav-left', `${anchor.left}px`);
      rootStyle.setProperty('--bfe-fav-width', `${anchor.width}px`);
      lastAnchorKey = key;
    }
    setRootClass(true);

    const dlg = getFavoriteDialog();
    if (!dlg) {
      activeMask = null;
      return;
    }
    activeMask = dlg.mask;

    // 高度：下边缘对齐视频（播放器）底部；没有播放器信息时最多取原来的 1.5 倍
    const base = baseOf(dlg.card);
    const extra = base.cardH - base.contentH;
    let contentH;
    if (anchor.bottom) {
      contentH = anchor.bottom - anchor.top - extra;
    } else {
      contentH = Math.round(base.cardH * 1.5 - extra);
    }
    const avail = window.innerHeight - anchor.top - 8 - extra;
    if (contentH > avail) contentH = Math.round(avail);
    if (contentH < base.contentH) contentH = base.contentH;
    document.documentElement.style.setProperty('--bfe-fav-content-h', `${contentH}px`);
  }

  let tickScheduled = false;
  function scheduleTick() {
    if (tickScheduled) return;
    tickScheduled = true;
    queueMicrotask(() => {
      tickScheduled = false;
      tick();
    });
  }

  function tick() {
    ensureStyle();
    applyLayout();
  }

  function closeDialog(dlg) {
    const closeBtn = dlg.card.querySelector('.title .close, .close');
    if (closeBtn) closeBtn.click();
  }

  function onDocumentClick(e) {
    if (!document.documentElement.classList.contains(ON_CLASS)) return;
    const target = e.target;
    if (!(target instanceof Element)) return;
    const dlg = getFavoriteDialog();
    if (!dlg) return;
    if (dlg.bomb.contains(target)) return;
    if (target.closest('.video-fav')) return;
    closeDialog(dlg);
  }

  function onKeyDown(e) {
    if (e.key !== 'Escape') return;
    if (!document.documentElement.classList.contains(ON_CLASS)) return;
    const dlg = getFavoriteDialog();
    if (dlg) closeDialog(dlg);
  }

  function boot() {
    ensureStyle();
    applyLayout();

    // 弹窗挂载瞬间先跑一次（微任务，早于首次绘制），避免闪出原版一帧
    const observer = new MutationObserver(scheduleTick);
    observer.observe(document.body, { childList: true, subtree: true });

    setInterval(tick, 250);
    window.addEventListener('resize', tick);
    window.addEventListener('scroll', tick, { capture: true, passive: true });
    document.addEventListener('click', onDocumentClick, true);
    document.addEventListener('keydown', onKeyDown, true);

    console.info(
      `%c B站收藏交互优化 v${VERSION} %c 作者：${AUTHOR} · ${AUTHOR_URL} `,
      'background:#00a1d6;color:#fff;padding:2px 6px;border-radius:4px 0 0 4px;',
      'background:#e8e8e8;color:#111;padding:2px 6px;border-radius:0 4px 4px 0;'
    );
  }

  // 便于调试：控制台执行 BiliFavEnhance.tick()
  try {
    window.BiliFavEnhance = {
      version: VERSION,
      tick,
      get dialog() {
        return getFavoriteDialog();
      }
    };
  } catch (e) {
    /* 忽略 */
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
