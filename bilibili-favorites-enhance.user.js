// ==UserScript==
// @name         B站收藏交互优化
// @name:zh-CN   B站收藏交互优化
// @namespace    https://github.com/Natsusomekeishi/bilibili-favorites-enhance
// @version      0.1.0
// @description  优化 B 站视频页收藏弹窗：去掉全屏变暗遮罩，把收藏夹面板移到视频右上角并对齐弹幕列表上边缘，看视频时收藏不再挡画面。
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
 *   · 把收藏夹面板移动到视频右上角，上边缘与弹幕列表控件上边缘对齐、右边缘与右侧栏右边缘对齐
 *   · 保留原有宽度与交互；点击面板外区域或按 Esc 关闭（与原版点击遮罩关闭一致）
 */

(function () {
  'use strict';

  const VERSION = '0.1.0';
  const AUTHOR = '羊阿闹';
  const AUTHOR_URL = 'https://space.bilibili.com/23785358';

  const MASK_CLASS = 'bfe-fav-mask';
  const STYLE_ID = 'bfe-style';

  const CSS = `
    .bili-dialog-m.${MASK_CLASS} {
      background: transparent !important;
      pointer-events: none !important;
    }
    .bili-dialog-m.${MASK_CLASS} .bili-dialog-bomb {
      pointer-events: auto !important;
    }
  `;

  let styleEl = null;
  let activeMask = null;
  let lastTop = null;
  let lastRight = null;

  function ensureStyle() {
    if (styleEl && styleEl.isConnected) return;
    if (document.getElementById(STYLE_ID)) {
      styleEl = document.getElementById(STYLE_ID);
      return;
    }
    styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    styleEl.textContent = CSS;
    (document.head || document.documentElement).appendChild(styleEl);
  }

  // 找到当前可见的「添加到收藏夹」弹窗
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

  // 目标位置：上边缘对齐弹幕列表控件（.danmaku-box）的上边缘，右边缘对齐右侧栏右边缘
  function getAnchor() {
    const clientWidth = document.documentElement.clientWidth;
    const dmBox = document.querySelector('.danmaku-box');
    if (dmBox) {
      const dmRect = dmBox.getBoundingClientRect();
      if (dmRect.width > 0) {
        const rightCol = document.querySelector('.right-container');
        const baseRect = (rightCol || dmBox).getBoundingClientRect();
        return {
          top: Math.round(dmRect.top),
          right: Math.round(clientWidth - baseRect.right)
        };
      }
    }
    const player = document.querySelector('.bpx-player-container, #bilibili-player');
    if (player) {
      const pr = player.getBoundingClientRect();
      if (pr.width > 0) {
        return {
          top: Math.round(pr.top),
          right: Math.round(clientWidth - pr.right)
        };
      }
    }
    return null;
  }

  function placeDialog(dlg, anchor) {
    const { bomb } = dlg;
    bomb.style.setProperty('position', 'fixed', 'important');
    bomb.style.setProperty('top', `${anchor.top}px`, 'important');
    bomb.style.setProperty('right', `${anchor.right}px`, 'important');
    bomb.style.setProperty('left', 'auto', 'important');
    bomb.style.setProperty('transform', 'none', 'important');
  }

  function resetDialog(dlg) {
    const { mask, bomb } = dlg;
    mask.classList.remove(MASK_CLASS);
    if (bomb) {
      ['position', 'top', 'right', 'left', 'transform'].forEach((prop) => {
        bomb.style.removeProperty(prop);
      });
    }
  }

  function deactivate() {
    if (activeMask) {
      const bomb = activeMask.querySelector('.bili-dialog-bomb');
      activeMask.classList.remove(MASK_CLASS);
      if (bomb) {
        ['position', 'top', 'right', 'left', 'transform'].forEach((prop) => {
          bomb.style.removeProperty(prop);
        });
      }
      activeMask = null;
    }
    lastTop = null;
    lastRight = null;
  }

  function tick() {
    const dlg = getFavoriteDialog();
    if (!dlg) {
      deactivate();
      return;
    }
    const anchor = getAnchor();
    if (!anchor) return; // 非视频页保持 B 站原样

    ensureStyle();
    if (activeMask !== dlg.mask) {
      if (activeMask) resetDialog({ mask: activeMask, bomb: activeMask.querySelector('.bili-dialog-bomb') });
      activeMask = dlg.mask;
      lastTop = null;
      lastRight = null;
    }
    if (!dlg.mask.classList.contains(MASK_CLASS)) dlg.mask.classList.add(MASK_CLASS);

    if (anchor.top !== lastTop || anchor.right !== lastRight || dlg.bomb.style.position !== 'fixed') {
      lastTop = anchor.top;
      lastRight = anchor.right;
      placeDialog(dlg, anchor);
    }
  }

  // 遮罩不再接收点击，自己实现「点击面板外关闭」与 Esc 关闭
  function closeDialog(dlg) {
    const closeBtn = dlg.card.querySelector('.title .close, .close');
    if (closeBtn) closeBtn.click();
  }

  function onDocumentClick(e) {
    if (!activeMask || !activeMask.classList.contains(MASK_CLASS)) return;
    const target = e.target;
    if (!(target instanceof Element)) return;
    const dlg = getFavoriteDialog();
    if (!dlg) return;
    if (dlg.bomb.contains(target)) return;
    // 收藏按钮自己负责开/关，不重复处理
    if (target.closest('.video-fav')) return;
    closeDialog(dlg);
  }

  function onKeyDown(e) {
    if (e.key !== 'Escape') return;
    if (!activeMask || !activeMask.classList.contains(MASK_CLASS)) return;
    const dlg = getFavoriteDialog();
    if (dlg) closeDialog(dlg);
  }

  function boot() {
    ensureStyle();
    setInterval(tick, 250);
    window.addEventListener('resize', tick);
    window.addEventListener('scroll', tick, true);
    document.addEventListener('click', onDocumentClick, true);
    document.addEventListener('keydown', onKeyDown, true);
    tick();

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
