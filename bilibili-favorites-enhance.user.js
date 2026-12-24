// ==UserScript==
// @name         B站收藏交互优化
// @name:zh-CN   B站收藏交互优化
// @namespace    https://github.com/Natsusomekeishi/bilibili-favorites-enhance
// @version      0.4.0
// @description  优化 B 站视频页收藏体验：收藏弹窗去遮罩并移至右侧弹幕列表位置（左右/顶部对齐、底部对齐视频底部，宽屏不触发），支持卡片视图、每行个数/已满标记/圆角设置、E 键收藏与取消收藏及星标同步、E 键打开收藏夹并保存。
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
 * v0.4.0 功能：
 *   · 去掉视频页收藏弹窗的全屏变暗遮罩，视频保持清晰可操作
 *   · 收藏夹面板移到右侧弹幕列表控件位置：左右、上边缘与弹幕控件对齐，底部与视频底部对齐
 *   · 打开弹窗无原版居中一帧闪烁；加载完成前不露出「新建收藏夹」按钮
 *   · 宽屏 / 网页全屏 / 全屏等模式不做改动
 *   · 卡片视图（默认开启）：收藏夹以「首字方形 + 名称矩形」卡片展示，可多选（选中整框蓝色）
 *   · 悬停卡片显示 数量/上限，悬停名称显示完整收藏夹名；已满收藏夹变浅不可选，可开启「满」标记
 *   · 设置可调每行卡片个数（2~4，默认 3）、隐藏首字、已满标记、卡片圆角（默认开）、确定键圆角（默认开）
 *   · E 键可设为：一键收藏/取消全部收藏（默认，联动星标）/ 打开收藏夹（再按关闭并保存）/ 不触发
 *   · 弹窗左上角齿轮打开插件设置（版本、开发者、E 键设置、卡片视图设置）
 *   · 弹窗打开时再点收藏按钮等同点击外部，直接关闭
 */

(function () {
  'use strict';

  const VERSION = '0.4.0';
  const AUTHOR = '羊阿闹';
  const AUTHOR_URL = 'https://space.bilibili.com/23785358';
  const REPO_URL = 'https://github.com/Natsusomekeishi/bilibili-favorites-enhance';

  const ON_CLASS = 'bfe-fav-on';
  const STYLE_ID = 'bfe-style';
  const EKEY_KEY = 'bfe:ekey-mode';
  const EKEY_MODES = ['open', 'quick', 'none'];
  const DEFAULT_EKEY_MODE = 'quick';
  const CARDVIEW_KEY = 'bfe:card-view';
  const HIDECHAR_KEY = 'bfe:hide-char';
  const FULLBADGE_KEY = 'bfe:full-badge';
  const CARD_ROUND_KEY = 'bfe:card-rounded';
  const BTN_ROUND_KEY = 'bfe:btn-rounded';
  const COLS_KEY = 'bfe:card-cols';
  const CARD_COLS = [2, 3, 4];
  const DEFAULT_CARD_COLS = 3;

  const GEAR_SVG =
    '<svg viewBox="2 2 20 20" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.03 7.03 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 2h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.58.24-1.12.55-1.63.94l-2.39-.96a.5.5 0 0 0-.61.22L2.7 8.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.3-.06.61-.06.94s.02.64.06.94L2.82 14.16a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .61.22l2.39-.96c.5.39 1.05.7 1.63.94l.36 2.54a.5.5 0 0 0 .49.42h3.8a.5.5 0 0 0 .49-.42l.36-2.54c.58-.24 1.12-.55 1.63-.94l2.39.96a.5.5 0 0 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/></svg>';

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
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .collection-m-exp .content:not(:has(.group-list li)) .add-group,
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .collection-m-exp .content:not(:has(.group-list li)) .add-btn {
      display: none !important;
    }

    /* 齿轮按钮：与叉号同尺寸同颜色（#99a2aa）、悬停变蓝、激活变蓝、激活时悬停回到默认色 */
    .bfe-gear {
      position: absolute;
      left: 20px;
      top: 0;
      width: 13px;
      height: 50px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      margin: 0;
      border: none;
      background: transparent;
      color: #99a2aa;
      cursor: pointer;
      transition: color .15s ease;
      z-index: 2;
    }
    .bfe-gear svg { display: block; width: 13px; height: 13px; }
    .bfe-gear:hover { color: #00aeec; }
    .bfe-gear.bfe-active { color: #00aeec; }
    .bfe-gear.bfe-active:hover { color: #99a2aa; }
    .bfe-gear.bfe-just-closed,
    .bfe-gear.bfe-just-closed:hover { color: #99a2aa; }
    html:not(.${ON_CLASS}) .bfe-gear,
    html:not(.${ON_CLASS}) .bfe-settings-panel { display: none !important; }

    /* 插件设置视图：隐藏列表/确定，保留标题栏与关闭按钮，白底展示设置内容，高度与原收藏面板一致 */
    .bfe-settings-panel { display: none; }
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .collection-m-exp.bfe-settings {
      background: #fff !important;
      height: var(--bfe-fav-card-h, 427px) !important;
    }
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .collection-m-exp.bfe-settings .content,
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .collection-m-exp.bfe-settings .bottom,
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .collection-m-exp.bfe-settings > iframe {
      display: none !important;
    }
    html.${ON_CLASS} .bili-dialog-m:has(.collection-m-exp) .collection-m-exp.bfe-settings .bfe-settings-panel {
      display: block;
      box-sizing: border-box;
      max-height: calc(var(--bfe-fav-card-h, 427px) - 50px);
      overflow-y: auto;
      padding: 6px 16px 20px;
    }
    .bfe-info-grid {
      display: flex;
      gap: 8px;
      padding: 4px 0 8px;
    }
    .bfe-info-cell {
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 8px 10px;
      border: 1px solid #f1f2f3;
      border-radius: 8px;
      background: #f6f7f8;
      color: #18191c;
      text-decoration: none;
      cursor: pointer;
      font: 13px/1.45 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      transition: background .15s ease;
    }
    .bfe-info-cell:hover { background: #eef0f2; }
    .bfe-info-cell:hover .bfe-info-value { color: #00aeec; }
    .bfe-info-label { font-size: 12px; color: #61666d; }
    .bfe-info-value { font-weight: 600; color: #18191c; }
    .bfe-set-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 7px 0;
      font: 13px/1.5 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      color: #18191c;
    }

    .bfe-set-row > span:first-child {
      flex: none;
      white-space: nowrap;
      color: #61666d;
    }
    .bfe-set-row > .bfe-switch { margin-left: auto; }
    .bfe-ekey-select,
    .bfe-cols-select {
      appearance: none;
      -webkit-appearance: none;
      -moz-appearance: none;
      height: 30px;
      padding: 0 28px 0 10px;
      border: 1px solid #e3e5e7;
      border-radius: 8px;
      background-color: #f6f7f8;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 4.25 6 7.75l3.5-3.5' fill='none' stroke='%2361666d' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 9px center;
      background-size: 12px 12px;
      color: #18191c;
      font: 12px/1.4 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      cursor: pointer;
      transition: border-color .15s ease, background-color .15s ease, box-shadow .15s ease;
    }
    .bfe-ekey-select {
      flex: 1 1 0;
      min-width: 0;
      margin-left: auto;
    }
    .bfe-cols-select {
      width: 86px;
      margin-left: auto;
    }
    .bfe-ekey-select:hover,
    .bfe-cols-select:hover {
      border-color: #c9cdd4;
      background-color: #eef0f2;
    }
    .bfe-ekey-select:focus,
    .bfe-cols-select:focus {
      outline: none;
      border-color: #00aeec;
      background-color: #fff;
      box-shadow: 0 0 0 2px rgba(0, 174, 236, .15);
    }

    /* 卡片视图：收藏夹以「首字方形 + 名称矩形」卡片展示 */
    .collection-m-exp .bfe-card-top {
      display: none !important;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .content {
      padding: 10px 12px !important;
      box-sizing: border-box !important;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul {
      display: grid !important;
      grid-template-columns: repeat(var(--bfe-cols, 2), minmax(0, 1fr)) !important;
      gap: 10px !important;
      width: 100% !important;
      margin: 0 0 10px !important;
      padding: 0 !important;
      align-content: start;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li {
      display: block !important;
      width: auto !important;
      height: auto !important;
      margin: 0 !important;
      padding: 0 !important;
      list-style: none !important;
      min-width: 0;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label {
      position: relative;
      display: flex !important;
      flex-direction: column;
      width: 100% !important;
      height: auto !important;
      margin: 0 !important;
      padding: 0 !important;
      box-sizing: border-box !important;
      border: 1.5px solid #e3e5e7;
      border-radius: 4px;
      background: #fff;
      overflow: hidden;
      cursor: pointer;
      transition: border-color .15s ease, background .15s ease, box-shadow .15s ease, opacity .15s ease;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label > input,
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label > i {
      display: none !important;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .bfe-card-top {
      position: relative;
      display: flex !important;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: var(--bfe-top-h, 74px);
      background: linear-gradient(135deg, #e8f7fc, #d3effb);
      color: #00aeec;
      font: 600 var(--bfe-char-size, 34px)/1 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      user-select: none;
      flex: none;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label .fav-info {
      display: block !important;
      width: 100% !important;
      min-height: 36px;
      padding: 7px 8px !important;
      box-sizing: border-box !important;
      background: #fff;
      flex: none;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label .fav-title {
      display: block !important;
      width: 100% !important;
      font: 12px/1.4 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      color: #18191c;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
    }
    /* 隐藏标题首字：首字仍显示在卡片上方，下方标题去掉第一个字 */
    .collection-m-exp .bfe-card-name {
      display: none !important;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview.bfe-hide-char .group-list ul > li > label .fav-title {
      display: none !important;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview.bfe-hide-char .group-list ul > li > label .bfe-card-name {
      display: block !important;
      width: 100% !important;
      font: 12px/1.4 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      color: #18191c;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label > .count {
      display: none !important;
    }
    /* 选中（可多选）：整框蓝色 */
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected {
      border-color: #00aeec !important;
      background: #e6f7ff !important;
      box-shadow: 0 0 0 1px #00aeec inset;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected .bfe-card-top {
      background: linear-gradient(135deg, #00aeec, #37c1f2);
      color: #fff;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected .fav-info {
      background: #e6f7ff;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected .fav-title,
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected .bfe-card-name {
      color: #00aeec;
    }
    /* 已满：整体变浅、无法选中 */
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-full {
      cursor: not-allowed !important;
      border-color: #e3e5e7 !important;
      background: #fafafa !important;
      box-shadow: none !important;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-full .bfe-card-top,
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-full .fav-info {
      opacity: .4;
      filter: grayscale(.4);
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-full .bfe-card-top {
      background: #eef0f2;
      color: #9499a0;
    }
    /* 已满标记：左上角浅粉色「满」圆标（B站粉） */
    html.${ON_CLASS} .collection-m-exp.bfe-cardview.bfe-full-badge .group-list ul > li > label.bfe-full::before {
      content: "满";
      position: absolute;
      top: 5px;
      left: 5px;
      z-index: 2;
      width: 20px;
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      border-radius: 50%;
      border: 1px solid #fbb6cb;
      background: #fde4ec;
      color: #fb7299;
      font: 600 11px/1 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      pointer-events: none;
    }
    /* 卡片圆角 / 确定键圆角：两个独立开关 */
    html.${ON_CLASS} .collection-m-exp.bfe-cardview.bfe-card-rounded .group-list ul > li > label {
      border-radius: 12px;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-btn-rounded .bottom .submit-move,
    html.${ON_CLASS} .collection-m-exp.bfe-btn-rounded .bottom .btn {
      border-radius: 999px !important;
    }

    /* 悬停提示：数量/上限、收藏夹全名 */
    .bfe-tip {
      position: fixed;
      z-index: 2147483006;
      max-width: 300px;
      padding: 5px 10px;
      border-radius: 6px;
      background: rgba(0, 0, 0, .82);
      color: #fff;
      font: 12px/1.45 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      white-space: normal;
      word-break: break-word;
      pointer-events: none;
      display: none;
    }
    .bfe-tip.show { display: block; }

    /* 设置项开关 */
    .bfe-switch {
      position: relative;
      display: inline-flex;
      align-items: center;
      width: 36px;
      height: 20px;
      flex: none;
      cursor: pointer;
    }
    .bfe-switch input {
      position: absolute;
      opacity: 0;
      width: 0;
      height: 0;
      margin: 0;
    }
    .bfe-switch i {
      position: absolute;
      inset: 0;
      border-radius: 999px;
      background: #c9cdd4;
      transition: background .15s ease;
    }
    .bfe-switch i::after {
      content: "";
      position: absolute;
      top: 2px;
      left: 2px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 2px rgba(0, 0, 0, .2);
      transition: transform .15s ease;
    }
    .bfe-switch input:checked + i { background: #00aeec; }
    .bfe-switch input:checked + i::after { transform: translateX(16px); }

    .bfe-toast {
      position: fixed;
      left: 50%;
      top: 76px;
      transform: translateX(-50%);
      z-index: 2147483005;
      padding: 8px 18px;
      border-radius: 8px;
      background: rgba(0, 0, 0, .78);
      color: #fff;
      font: 14px/1.4 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      pointer-events: none;
      opacity: 0;
      transition: opacity .18s ease;
    }
    .bfe-toast.show { opacity: 1; }

    /* E 键收藏/取消后让收藏按钮星标同步变蓝/恢复 */
    .video-fav.bfe-faved .video-fav-icon { color: #00aeec !important; }
    .video-fav.bfe-faved .video-fav-icon path { fill: currentColor !important; }
    .video-fav.bfe-faved .video-fav-info { color: #00aeec !important; }
    .video-fav.bfe-unfaved .video-fav-icon { color: #61666d !important; }
    .video-fav.bfe-unfaved .video-fav-icon path { fill: currentColor !important; }
    .video-fav.bfe-unfaved .video-fav-info { color: #61666d !important; }
  `;

  function readEKeyMode() {
    try {
      const v = localStorage.getItem(EKEY_KEY);
      if (EKEY_MODES.indexOf(v) !== -1) return v;
    } catch (e) {
      /* 忽略 */
    }
    return DEFAULT_EKEY_MODE;
  }

  let ekeyMode = readEKeyMode();

  function readBool(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      if (v === '1') return true;
      if (v === '0') return false;
    } catch (e) {
      /* 忽略 */
    }
    return fallback;
  }

  function writeBool(key, val) {
    try {
      localStorage.setItem(key, val ? '1' : '0');
    } catch (e) {
      /* 忽略 */
    }
  }

  function readCols() {
    try {
      const n = Number(localStorage.getItem(COLS_KEY));
      if (CARD_COLS.indexOf(n) !== -1) return n;
    } catch (e) {
      /* 忽略 */
    }
    return DEFAULT_CARD_COLS;
  }

  const settings = {
    cardView: readBool(CARDVIEW_KEY, true),
    hideChar: readBool(HIDECHAR_KEY, false),
    fullBadge: readBool(FULLBADGE_KEY, true),
    cardRounded: readBool(CARD_ROUND_KEY, true),
    btnRounded: readBool(BTN_ROUND_KEY, true),
    cols: readCols()
  };

  function getCookie(name) {
    const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : null;
  }

  let styleEl = null;
  let activeMask = null;
  let activeCard = null;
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

  // 记录每张卡片原始高度，用于计算对齐视频底部 / 最多 1.5 倍高度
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

  /* ---------------------------------- 齿轮与插件设置 ---------------------------------- */

  function setTitleText(card, text) {
    const title = card.querySelector('.title');
    if (!title) return;
    for (const node of title.childNodes) {
      if (node.nodeType === 3 && node.nodeValue && node.nodeValue.trim()) {
        if (node.nodeValue !== text) node.nodeValue = text;
        return;
      }
    }
  }

  function resetSettingsView(card) {
    if (!card) return;
    card.classList.remove('bfe-settings');
    const gear = card.querySelector('.bfe-gear');
    if (gear) {
      gear.classList.remove('bfe-active');
      gear.classList.remove('bfe-just-closed');
    }
    setTitleText(card, '添加到收藏夹');
  }

  function makeSwitch(cls, checked, onChange) {
    return (
      `<label class="bfe-switch"><input type="checkbox" class="${cls}"${checked ? ' checked' : ''}><i></i></label>`
    );
  }

  function ensureSettingsPanel(card) {
    if (card.querySelector(':scope > .bfe-settings-panel')) return;
    const panel = document.createElement('div');
    panel.className = 'bfe-settings-panel';
    panel.innerHTML =
      '<div class="bfe-info-grid">' +
      `<a class="bfe-info-cell" href="${REPO_URL}" target="_blank" rel="noopener"><span class="bfe-info-label">版本</span><span class="bfe-info-value">v${VERSION}</span></a>` +
      `<a class="bfe-info-cell" href="${AUTHOR_URL}" target="_blank" rel="noopener"><span class="bfe-info-label">开发者</span><span class="bfe-info-value">${AUTHOR}</span></a>` +
      '</div>' +
      '<div class="bfe-set-row"><span>E键设置</span>' +
      '<select class="bfe-ekey-select">' +
      '<option value="open">E键打开收藏夹（再按关闭并保存收藏）</option>' +
      '<option value="quick">E键一键默认收藏（再按取消全部收藏）</option>' +
      '<option value="none">不触发E键</option>' +
      '</select></div>' +
      `<div class="bfe-set-row"><span>卡片视图</span>${makeSwitch('bfe-cardview-toggle', settings.cardView)}</div>` +
      `<div class="bfe-set-row"><span>隐藏首字</span>${makeSwitch('bfe-hidechar-toggle', settings.hideChar)}</div>` +
      `<div class="bfe-set-row"><span>已满标记</span>${makeSwitch('bfe-fullbadge-toggle', settings.fullBadge)}</div>` +
      `<div class="bfe-set-row"><span>卡片圆角</span>${makeSwitch('bfe-cardround-toggle', settings.cardRounded)}</div>` +
      `<div class="bfe-set-row"><span>确定键圆角</span>${makeSwitch('bfe-btnround-toggle', settings.btnRounded)}</div>` +
      '<div class="bfe-set-row"><span>每行个数</span>' +
      '<select class="bfe-cols-select">' +
      '<option value="2">2 个</option>' +
      '<option value="3">3 个</option>' +
      '<option value="4">4 个</option>' +
      '</select></div>';
    const select = panel.querySelector('.bfe-ekey-select');
    select.value = ekeyMode;
    select.addEventListener('change', () => {
      ekeyMode = EKEY_MODES.indexOf(select.value) !== -1 ? select.value : DEFAULT_EKEY_MODE;
      try {
        localStorage.setItem(EKEY_KEY, ekeyMode);
      } catch (e) {
        /* 忽略 */
      }
    });
    const bindToggle = (cls, key, prop) => {
      const input = panel.querySelector('.' + cls);
      input.addEventListener('change', () => {
        settings[prop] = input.checked;
        writeBool(key, input.checked);
        tick();
      });
    };
    bindToggle('bfe-cardview-toggle', CARDVIEW_KEY, 'cardView');
    bindToggle('bfe-hidechar-toggle', HIDECHAR_KEY, 'hideChar');
    bindToggle('bfe-fullbadge-toggle', FULLBADGE_KEY, 'fullBadge');
    bindToggle('bfe-cardround-toggle', CARD_ROUND_KEY, 'cardRounded');
    bindToggle('bfe-btnround-toggle', BTN_ROUND_KEY, 'btnRounded');
    const colsSelect = panel.querySelector('.bfe-cols-select');
    colsSelect.value = String(settings.cols);
    colsSelect.addEventListener('change', () => {
      const n = Number(colsSelect.value);
      settings.cols = CARD_COLS.indexOf(n) !== -1 ? n : DEFAULT_CARD_COLS;
      try {
        localStorage.setItem(COLS_KEY, String(settings.cols));
      } catch (e) {
        /* 忽略 */
      }
      tick();
    });
    card.appendChild(panel);
  }

  function toggleSettingsView(card, gear) {
    const active = card.classList.toggle('bfe-settings');
    gear.classList.toggle('bfe-active', active);
    if (active) {
      gear.classList.remove('bfe-just-closed');
      setTitleText(card, '插件设置');
    } else {
      gear.classList.add('bfe-just-closed');
      setTitleText(card, '添加到收藏夹');
    }
  }

  function ensureGear(card) {
    const title = card.querySelector('.title');
    if (!title) return;
    ensureSettingsPanel(card);
    if (title.querySelector(':scope > .bfe-gear')) return;
    const gear = document.createElement('button');
    gear.type = 'button';
    gear.className = 'bfe-gear';
    gear.title = '插件设置';
    gear.innerHTML = GEAR_SVG;
    gear.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleSettingsView(card, gear);
    });
    gear.addEventListener('mouseleave', () => gear.classList.remove('bfe-just-closed'));
    title.appendChild(gear);
  }

  /* ---------------------------------- 卡片视图 ---------------------------------- */

  function firstGrapheme(text) {
    const s = (text || '').trim();
    if (!s) return '';
    try {
      if (window.Intl && Intl.Segmenter) {
        const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
        const first = seg.segment(s)[Symbol.iterator]().next();
        if (!first.done) return first.value.segment;
      }
    } catch (e) {
      /* 忽略 */
    }
    return Array.from(s)[0] || '';
  }

  function augmentCardView(card) {
    card.classList.toggle('bfe-cardview', settings.cardView);
    card.classList.toggle('bfe-hide-char', settings.hideChar);
    card.classList.toggle('bfe-full-badge', settings.fullBadge);
    card.classList.toggle('bfe-card-rounded', settings.cardRounded);
    card.classList.toggle('bfe-btn-rounded', settings.btnRounded);
    card.style.setProperty('--bfe-cols', String(settings.cols));
    const content = card.querySelector('.content');
    let innerW = 0;
    if (content && content.clientWidth) {
      const cs = getComputedStyle(content);
      innerW =
        content.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    }
    if (!innerW) innerW = Math.max(0, (card.clientWidth || 350) - 24);
    const topH = Math.max(48, Math.floor((innerW - 30) / 4) - 2);
    card.style.setProperty('--bfe-top-h', `${topH}px`);
    const charSize = settings.cols >= 4 ? 22 : settings.cols === 3 ? 28 : 34;
    card.style.setProperty('--bfe-char-size', `${charSize}px`);
    if (!settings.cardView) return;

    const labels = card.querySelectorAll('.group-list ul > li > label');
    for (const label of labels) {
      const titleEl = label.querySelector('.fav-title');
      const countEl = label.querySelector('.count');
      const input = label.querySelector('input[type="checkbox"]');
      const title = titleEl ? (titleEl.getAttribute('title') || titleEl.textContent || '').trim() : '';
      const countFull = countEl ? countEl.textContent.trim() : '';
      const m = countFull.match(/^(\d+)\s*\/\s*(\d+)$/);
      const full = label.classList.contains('disable') || !!(m && Number(m[1]) >= Number(m[2]));

      label.classList.toggle('bfe-full', full);
      label.classList.toggle('bfe-selected', !!(input && input.checked));

      let top = label.querySelector(':scope > .bfe-card-top');
      if (!top) {
        top = document.createElement('span');
        top.className = 'bfe-card-top';
        label.insertBefore(top, label.firstChild);
      }
      const ch = firstGrapheme(title);
      if (top.textContent !== ch) top.textContent = ch;

      let nameEl = label.querySelector(':scope > .fav-info > .bfe-card-name');
      if (!nameEl) {
        const infoEl = label.querySelector('.fav-info');
        if (infoEl) {
          nameEl = document.createElement('span');
          nameEl.className = 'bfe-card-name';
          infoEl.appendChild(nameEl);
        }
      }
      if (nameEl) {
        const restTitle = title.slice(ch.length).replace(/^\s+/, '');
        if (nameEl.textContent !== restTitle) nameEl.textContent = restTitle;
      }

      const oldCount = label.querySelector(':scope > .bfe-card-count');
      if (oldCount) oldCount.remove();
    }
  }

  let tipEl = null;
  function hideTip() {
    if (tipEl) tipEl.classList.remove('show');
  }
  function showTip(text, x, y) {
    if (!tipEl || !tipEl.isConnected) {
      tipEl = document.createElement('div');
      tipEl.className = 'bfe-tip';
      document.body.appendChild(tipEl);
    }
    if (tipEl.textContent !== text) tipEl.textContent = text;
    tipEl.classList.add('show');
    const pad = 8;
    const w = tipEl.offsetWidth;
    const h = tipEl.offsetHeight;
    let left = x + 14;
    let top = y + 16;
    if (left + w > window.innerWidth - pad) left = x - 14 - w;
    if (left < pad) left = pad;
    if (top + h > window.innerHeight - pad) top = y - 12 - h;
    if (top < pad) top = pad;
    tipEl.style.left = `${left}px`;
    tipEl.style.top = `${top}px`;
  }

  function onDocumentMouseMove(e) {
    if (!document.documentElement.classList.contains(ON_CLASS)) {
      hideTip();
      return;
    }
    const target = e.target instanceof Element ? e.target : null;
    const label = target ? target.closest('.collection-m-exp.bfe-cardview .group-list ul > li > label') : null;
    if (!label) {
      hideTip();
      return;
    }
    let text = '';
    if (target.closest('.fav-info')) {
      const titleEl = label.querySelector('.fav-title');
      text = titleEl ? (titleEl.getAttribute('title') || titleEl.textContent || '').trim() : '';
    } else {
      const countEl = label.querySelector('.count');
      text = countEl ? countEl.textContent.trim() : '';
    }
    if (!text) {
      hideTip();
      return;
    }
    showTip(text, e.clientX, e.clientY);
  }

  /* ---------------------------------- 布局 ---------------------------------- */

  function applyLayout() {
    const anchor = getAnchor();
    if (!anchor) {
      setRootClass(false);
      if (activeCard) {
        resetSettingsView(activeCard);
        syncFavButton();
      }
      activeMask = null;
      activeCard = null;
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
      if (activeCard) {
        resetSettingsView(activeCard);
        syncFavButton();
      }
      activeMask = null;
      activeCard = null;
      return;
    }

    if (activeCard && activeCard !== dlg.card) resetSettingsView(activeCard);
    activeMask = dlg.mask;
    activeCard = dlg.card;
    ensureGear(dlg.card);
    augmentCardView(dlg.card);

    // 高度：下边缘对齐视频（播放器）底部；窗口变小时也要完整收在视频/视口内
    const base = baseOf(dlg.card);
    const extra = base.cardH - base.contentH;
    let maxH = anchor.bottom ? anchor.bottom - anchor.top : Math.round(base.cardH * 1.5);
    const avail = window.innerHeight - anchor.top - 8;
    if (maxH > avail) maxH = avail;
    let contentH = Math.floor(maxH - extra);
    if (contentH < 80) contentH = 80;
    document.documentElement.style.setProperty('--bfe-fav-content-h', `${contentH}px`);
    // 设置视图沿用同一卡片总高度
    document.documentElement.style.setProperty('--bfe-fav-card-h', `${contentH + extra}px`);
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
    if (settings.cardView) {
      const fullLabel = target.closest('.collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-full');
      if (fullLabel) {
        const input = fullLabel.querySelector('input[type="checkbox"]');
        // 已满收藏夹无法选中；已选中的允许取消勾选
        if (!input || !input.checked) {
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
      }
    }
    const dlg = getFavoriteDialog();
    if (!dlg) return;
    if (dlg.bomb.contains(target)) return;
    // 弹窗打开时再点收藏按钮：等同点击面板外，直接关闭且不触发按钮自身的切换
    if (target.closest('.video-fav')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeDialog(dlg);
      return;
    }
    closeDialog(dlg);
  }

  function onKeyDown(e) {
    if (e.key !== 'Escape') return;
    if (!document.documentElement.classList.contains(ON_CLASS)) return;
    const dlg = getFavoriteDialog();
    if (dlg) closeDialog(dlg);
  }

  /* ---------------------------------- E 键一键收藏 ---------------------------------- */

  let toastEl = null;
  let toastTimer = null;
  function showToast(text) {
    if (!toastEl || !toastEl.isConnected) {
      toastEl = document.createElement('div');
      toastEl.className = 'bfe-toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }

  function getAid() {
    const st = window.__INITIAL_STATE__;
    if (!st) return null;
    if (st.aid) return st.aid;
    if (st.videoData && st.videoData.aid) return st.videoData.aid;
    return null;
  }

  function isEditableTarget(el) {
    if (!(el instanceof Element)) return false;
    if (el.isContentEditable) return true;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  async function fetchFavoured(aid) {
    const res = await fetch(`https://api.bilibili.com/x/v2/fav/video/favoured?aid=${encodeURIComponent(aid)}&_=${Date.now()}`, {
      credentials: 'include',
      cache: 'no-store'
    });
    const json = await res.json();
    return !!(json && json.data && json.data.favoured);
  }

  async function fetchFavFolders(aid) {
    const st = window.__INITIAL_STATE__;
    const mid = getCookie('DedeUserID') || (st && st.mid);
    const res = await fetch(
      `https://api.bilibili.com/x/v3/fav/folder/created/list-all?type=2&rid=${encodeURIComponent(aid)}&up_mid=${encodeURIComponent(mid)}&_=${Date.now()}`,
      { credentials: 'include', cache: 'no-store' }
    );
    const json = await res.json();
    return (json && json.data && json.data.list) || [];
  }

  function updateFavButton(faved) {
    const btn = document.querySelector('.video-fav');
    if (!btn) return;
    btn.classList.toggle('bfe-faved', !!faved);
    btn.classList.toggle('bfe-unfaved', !faved);
  }

  let syncFavPending = false;
  async function syncFavButton() {
    if (syncFavPending) return;
    const aid = getAid();
    if (!aid) return;
    syncFavPending = true;
    try {
      updateFavButton(await fetchFavoured(aid));
    } catch (e) {
      /* 忽略 */
    } finally {
      syncFavPending = false;
    }
  }

  let quickPending = false;
  async function quickToggleFavorite() {
    if (quickPending) return;
    const aid = getAid();
    const csrf = getCookie('bili_jct');
    if (!aid || !csrf) {
      showToast('请先登录后再收藏');
      return;
    }
    quickPending = true;
    try {
      const favoured = await fetchFavoured(aid);
      const list = await fetchFavFolders(aid);
      const def =
        list.find((f) => f && f.attr === 0) ||
        list.find((f) => f && (f.title === '默认收藏夹' || f.name === '默认收藏夹')) ||
        list[0];
      const body = new URLSearchParams();
      body.set('rid', String(aid));
      body.set('type', '2');
      body.set('csrf', csrf);
      if (favoured) {
        let ids = list.filter((f) => f && f.fav_state).map((f) => f.id);
        if (!ids.length && def) ids = [def.id];
        if (!ids.length) {
          showToast('未找到所在收藏夹');
          return;
        }
        body.set('add_media_ids', '');
        body.set('del_media_ids', ids.join(','));
      } else {
        if (!def) {
          showToast('未找到默认收藏夹');
          return;
        }
        body.set('add_media_ids', String(def.id));
        body.set('del_media_ids', '');
      }
      const res = await fetch('https://api.bilibili.com/x/v3/fav/resource/deal', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });
      const json = await res.json();
      if (json && json.code === 0) {
        updateFavButton(!favoured);
        showToast(favoured ? '已取消收藏' : '已收藏到默认收藏夹');
        // 稍后再与服务器状态对齐一次，避免星标颜色残留
        setTimeout(syncFavButton, 600);
      } else {
        showToast((favoured ? '取消收藏失败：' : '收藏失败：') + ((json && json.message) || '未知错误'));
      }
    } catch (e) {
      showToast('操作失败，请稍后再试');
    } finally {
      quickPending = false;
    }
  }

  function saveAndCloseDialog(dlg) {
    const submit = dlg.card.querySelector('.bottom .btn, .bottom button');
    const disabled = !submit || submit.disabled || /(^|\s)disable(\s|$)/.test(submit.className || '');
    if (!disabled) {
      submit.click();
      showToast('已保存收藏并关闭');
      // 原生提交未关闭弹窗时兜底关闭，保证「再按关闭并保存」一定关闭
      setTimeout(() => {
        const cur = getFavoriteDialog();
        if (cur) closeDialog(cur);
      }, 300);
    } else {
      closeDialog(dlg);
      showToast('已关闭收藏夹');
    }
  }

  function onKeyDownCapture(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key !== 'e' && e.key !== 'E') return;
    if (isEditableTarget(e.target)) return;
    if (!getAid()) return;

    const dlg = getFavoriteDialog();
    if (dlg) {
      if (ekeyMode !== 'open') return;
      if (dlg.card.classList.contains('bfe-settings')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      saveAndCloseDialog(dlg);
      return;
    }

    if (ekeyMode === 'quick') {
      e.preventDefault();
      e.stopImmediatePropagation();
      quickToggleFavorite();
      return;
    }
    if (ekeyMode === 'open') {
      const favBtn = document.querySelector('.video-fav');
      if (!favBtn) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      favBtn.click();
      showToast('已打开收藏夹');
      return;
    }
    if (ekeyMode === 'none') {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }

  /* ---------------------------------- 启动 ---------------------------------- */

  function boot() {
    ensureStyle();
    applyLayout();
    syncFavButton();

    // 弹窗挂载瞬间先跑一次（微任务，早于首次绘制），避免闪出原版一帧
    const observer = new MutationObserver(scheduleTick);
    observer.observe(document.body, { childList: true, subtree: true });

    setInterval(tick, 250);
    window.addEventListener('resize', tick);
    window.addEventListener('scroll', tick, { capture: true, passive: true });
    window.addEventListener('scroll', hideTip, { capture: true, passive: true });
    document.addEventListener('click', onDocumentClick, true);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('mousemove', onDocumentMouseMove, { passive: true });
    document.addEventListener(
      'change',
      (e) => {
        if (e.target instanceof Element && e.target.closest('.collection-m-exp')) tick();
      },
      true
    );
    window.addEventListener('keydown', onKeyDownCapture, true);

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
      },
      get ekeyMode() {
        return ekeyMode;
      },
      get settings() {
        return { ...settings };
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
