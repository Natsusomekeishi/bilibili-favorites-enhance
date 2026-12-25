// ==UserScript==
// @name         B站收藏交互优化
// @name:zh-CN   B站收藏交互优化
// @namespace    https://github.com/Natsusomekeishi/bilibili-favorites-enhance
// @version      1.1.0
// @description  优化 B 站视频页收藏体验：收藏弹窗去遮罩并移至右侧弹幕列表位置（左右/顶部对齐、底部对齐视频底部，宽屏不触发），支持卡片视图、私密标签、每行个数/已满标记/圆角设置、后台预加载收藏夹、BewlyBewly 昼夜适配、E 键收藏与取消收藏及星标同步、E 键打开收藏夹并保存、数字键一键收藏。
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
 * 功能：
 *   · 去掉视频页收藏弹窗的全屏变暗遮罩，视频保持清晰可操作
 *   · 收藏夹面板移到右侧弹幕列表控件位置：左右、上边缘与弹幕控件对齐，底部与视频底部对齐
 *   · 打开弹窗无原版居中一帧闪烁；加载完成前不露出「新建收藏夹」按钮
 *   · 宽屏 / 网页全屏 / 全屏等模式不做改动
 *   · 后台预加载收藏夹数据并在打开时直接复用，消除初次 / 隔段时间打开的卡顿
 *   · 卡片视图（默认开启）：收藏夹以「首字方形 + 名称矩形」卡片展示，可多选（选中整框蓝色）
 *   · 悬停卡片显示 数量/上限，悬停名称显示完整收藏夹名；已满收藏夹变浅不可选，可开启「满」标记
 *   · 私密收藏夹在标题前显示灰色「私密」小标签（可开关）；名为默认收藏夹的第一个收藏夹不隐藏首字
 *   · 设置可调每行卡片个数（2~4，默认 3）、隐藏首字、私密标签、已满标记、卡片圆角（默认开）、确定键圆角（默认开）、BewlyBewly 适配（默认开）
 *   · 适配 BewlyBewly 昼夜样式（弹窗、卡片、设置、按钮、提示等）；设置页底部提供「恢复默认」
 *   · 页面下滑使收藏控件滚出视野时回退为原版居中弹窗与遮罩（保留打开状态与已选），上滑后恢复增强面板
 *   · E 键可设为：一键收藏/取消全部收藏（默认，联动星标）/ 打开收藏夹（再按关闭并保存）/ 不触发
  *   · E 键保存时等待原版 deal 请求全部完成后再关闭，快速连续收藏 / 取消多个也不会丢失
 *   · E 键收藏/取消后立即打开收藏夹也会正确显示默认收藏夹选中状态（等待操作完成并回写缓存）
 *   · 弹窗勾选收藏夹并点「确定」后立即同步收藏星标（蓝色 / 灰色），等待服务器状态对齐避免延迟覆盖
  *   · 数字键一键收藏（默认关闭）：收藏夹弹窗可见时按 1~9 选中第 1~9 个、0 选中第 10 个收藏夹，再次按下取消选中，不触发保存并实时提示
  *   · 页面提示自上而下堆叠，快速操作时逐条消失，下方提示自动上移补位
 *   · 弹窗左上角齿轮打开插件设置（版本、开发者、E 键设置、卡片视图设置）
 *   · 弹窗打开时再点收藏按钮等同点击外部，直接关闭
 */

(function () {
  'use strict';

  const VERSION = '1.1.0';
  const AUTHOR = '羊阿闹';
  const AUTHOR_URL = 'https://space.bilibili.com/23785358';
  const REPO_URL = 'https://github.com/Natsusomekeishi/bilibili-favorites-enhance';

  const nativeFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;

  const ON_CLASS = 'bfe-fav-on';
  const STYLE_ID = 'bfe-style';
  const EKEY_KEY = 'bfe:ekey-mode';
  const EKEY_MODES = ['open', 'quick', 'none'];
  const DEFAULT_EKEY_MODE = 'quick';
    const NUMKEYS_KEY = 'bfe:numkeys';
  const CARDVIEW_KEY = 'bfe:card-view';
  const HIDECHAR_KEY = 'bfe:hide-char';
  const PRIVATEBADGE_KEY = 'bfe:private-badge';
  const BEWLY_KEY = 'bfe:bewly-adapt';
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

    /* 收藏控件滚出视野 / 宽屏时回退原版居中弹窗与遮罩，由脚本移除 bfe-fav-on 实现 */

    /* 卡片视图：收藏夹以「首字方形 + 名称矩形」卡片展示 */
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
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label::before {
      content: attr(data-bfe-char);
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
      display: flex !important;
      align-items: center;
      gap: 4px;
      width: 100% !important;
      max-width: none !important;
      min-width: 0;
      min-height: 36px;
      padding: 7px 8px !important;
      box-sizing: border-box !important;
      background: #fff;
      flex: none;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label .fav-info > i.personal {
      display: none !important;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label .fav-title {
      display: block !important;
      flex: 1 1 auto;
      min-width: 0;
      width: auto !important;
      font: 12px/1.4 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      color: #18191c;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
    }
    /* 私密标签：标题前的灰色小矩形（伪元素实现，不向 Vue 节点注入子元素） */
    html.${ON_CLASS} .collection-m-exp.bfe-cardview.bfe-private-badge .group-list ul > li > label.bfe-private .fav-info::before {
      content: "私密";
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      flex: none;
      height: 16px;
      padding: 0 4px;
      box-sizing: border-box;
      border-radius: 3px;
      background: #9499a0;
      color: #fff;
      font: 600 10px/1 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      white-space: nowrap;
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
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected::before {
      background: linear-gradient(135deg, #00aeec, #37c1f2);
      color: #fff;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected .fav-info {
      background: #e6f7ff;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected .fav-title {
      color: #00aeec;
    }
    /* 已满：整体变浅、无法选中 */
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-full {
      cursor: not-allowed !important;
      border-color: #e3e5e7 !important;
      background: #fafafa !important;
      box-shadow: none !important;
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-full::before,
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-full .fav-info {
      opacity: .4;
      filter: grayscale(.4);
    }
    html.${ON_CLASS} .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-full::before {
      background: #eef0f2;
      color: #9499a0;
    }
    /* 已满标记：左上角浅粉色「满」圆标（B站粉） */
    html.${ON_CLASS} .collection-m-exp.bfe-cardview.bfe-full-badge .group-list ul > li > label.bfe-full::after {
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

    /* 设置页底部「恢复默认」按钮：与确定键同尺寸，始终半圆 */
    .bfe-reset-wrap {
      display: flex;
      justify-content: center;
      padding: 14px 0 4px;
    }
    .bfe-reset-btn {
      width: 160px;
      height: 40px;
      margin: 0;
      padding: 0;
      border: none;
      border-radius: 999px !important;
      background: #00aeec;
      color: #fff;
      font: 14px/21px "PingFang SC", HarmonyOS_Regular, "Helvetica Neue", "Microsoft YaHei", sans-serif;
      cursor: pointer;
      transition: background .15s ease;
    }
    .bfe-reset-btn:hover { background: #33bdf0; }
    .bfe-reset-btn:active { background: #009fd9; }

    /* BewlyBewly 昼夜适配（仅开启适配且检测到深色时启用） */
    html.bfe-bewly-dark .bfe-toast,
    html.bfe-bewly-dark .bfe-tip {
      background: var(--bew-elevated-solid, #2b2e33);
      color: var(--bew-text-1, #f1f2f3);
      border: 1px solid var(--bew-border-color, rgba(255, 255, 255, .12));
      box-shadow: var(--bew-shadow-3, 0 8px 20px rgba(0, 0, 0, .45));
    }
    html.bfe-bewly-dark .collection-m-exp,
    html.bfe-bewly-dark .collection-m-exp.bfe-settings,
    html.bfe-fav-on.bfe-bewly-dark .bili-dialog-m:has(.collection-m-exp) .collection-m-exp.bfe-settings {
      background: var(--bew-content-solid, #1b1c1f) !important;
      color: var(--bew-text-1, #f1f2f3) !important;
    }
    html.bfe-bewly-dark .collection-m-exp .title {
      color: var(--bew-text-1, #f1f2f3) !important;
    }
    html.bfe-bewly-dark .collection-m-exp .bottom {
      background: var(--bew-content-solid, #1b1c1f) !important;
    }
    html.bfe-bewly-dark .collection-m-exp .add-group .add-btn {
      background: var(--bew-content-alt-solid, #232529) !important;
      border-color: var(--bew-border-color, rgba(255, 255, 255, .12)) !important;
      color: var(--bew-text-2, #c9cdd4) !important;
    }
    html.bfe-bewly-dark .collection-m-exp.bfe-cardview .group-list ul > li > label {
      border-color: var(--bew-border-color, rgba(255, 255, 255, .12)) !important;
      background: var(--bew-content-solid, #1e1f22) !important;
    }
    html.bfe-bewly-dark .collection-m-exp.bfe-cardview .group-list ul > li > label::before {
      background: linear-gradient(135deg, #1b2830, #142129);
      color: #35b8e8;
    }
    html.bfe-bewly-dark .collection-m-exp.bfe-cardview .group-list ul > li > label .fav-info {
      background: var(--bew-content-solid, #1e1f22) !important;
    }
    html.bfe-bewly-dark .collection-m-exp.bfe-cardview .group-list ul > li > label .fav-title {
      color: var(--bew-text-1, #f1f2f3) !important;
    }
    html.bfe-bewly-dark .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected {
      border-color: #00aeec !important;
      background: rgba(0, 174, 236, .16) !important;
      box-shadow: 0 0 0 1px #00aeec inset;
    }
    html.bfe-bewly-dark .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected::before {
      background: linear-gradient(135deg, #0092c7, #006e96);
      color: #fff;
    }
    html.bfe-bewly-dark .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected .fav-info {
      background: rgba(0, 174, 236, .1) !important;
    }
    html.bfe-bewly-dark .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-selected .fav-title {
      color: #5cd0f5 !important;
    }
    html.bfe-bewly-dark .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-full {
      border-color: var(--bew-border-color, rgba(255, 255, 255, .12)) !important;
      background: var(--bew-content-solid, #1a1b1e) !important;
    }
    html.bfe-bewly-dark .collection-m-exp.bfe-cardview .group-list ul > li > label.bfe-full::before {
      background: #24262a;
      color: #7a7f87;
    }
    html.bfe-bewly-dark .collection-m-exp.bfe-cardview.bfe-private-badge .group-list ul > li > label.bfe-private .fav-info::before {
      background: #5b6169;
      color: #f1f2f3;
    }
    html.bfe-bewly-dark .bfe-settings-panel {
      color-scheme: dark;
    }
    html.bfe-bewly-dark .bfe-info-cell {
      background: var(--bew-content-alt-solid, #232529) !important;
      border-color: var(--bew-border-color, rgba(255, 255, 255, .12)) !important;
      color: var(--bew-text-1, #f1f2f3) !important;
    }
    html.bfe-bewly-dark .bfe-info-cell:hover {
      background: var(--bew-content-alt-solid-hover, #2d3036) !important;
    }
    html.bfe-bewly-dark .bfe-info-label {
      color: var(--bew-text-3, #9499a0) !important;
    }
    html.bfe-bewly-dark .bfe-info-value {
      color: var(--bew-text-1, #f1f2f3) !important;
    }
    html.bfe-bewly-dark .bfe-set-row {
      color: var(--bew-text-1, #f1f2f3) !important;
    }
    html.bfe-bewly-dark .bfe-set-row > span:first-child {
      color: var(--bew-text-2, #c9cdd4) !important;
    }
    html.bfe-bewly-dark .bfe-switch i {
      background: #3a3d43;
    }
    html.bfe-bewly-dark .bfe-switch input:checked + i {
      background: #00aeec;
    }
    html.bfe-bewly-dark .bfe-ekey-select,
    html.bfe-bewly-dark .bfe-cols-select {
      color-scheme: dark;
      background-color: var(--bew-content-alt-solid, #232529) !important;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 4.25 6 7.75l3.5-3.5' fill='none' stroke='%23c9cdd4' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") !important;
      border-color: var(--bew-border-color, rgba(255, 255, 255, .12)) !important;
      color: var(--bew-text-1, #f1f2f3) !important;
    }
    html.bfe-bewly-dark .bfe-ekey-select:hover,
    html.bfe-bewly-dark .bfe-cols-select:hover {
      background-color: var(--bew-content-alt-solid-hover, #2d3036) !important;
      border-color: #4a4f57 !important;
    }
    html.bfe-bewly-dark .bfe-ekey-select:focus,
    html.bfe-bewly-dark .bfe-cols-select:focus {
      background-color: var(--bew-content-solid, #1e1f22) !important;
      border-color: #00aeec !important;
      box-shadow: 0 0 0 2px rgba(0, 174, 236, .22);
    }
    html.bfe-bewly-dark .video-fav.bfe-unfaved .video-fav-icon,
    html.bfe-bewly-dark .video-fav.bfe-unfaved .video-fav-info {
      color: #9499a0 !important;
    }

    .bfe-toast-wrap {
      position: fixed;
      left: 50%;
      top: 76px;
      transform: translateX(-50%);
      z-index: 2147483005;
      display: flex;
      flex-direction: column;
      align-items: center;
      pointer-events: none;
    }
    .bfe-toast {
      box-sizing: border-box;
      max-width: calc(100vw - 32px);
      max-height: 48px;
      margin: 0 0 8px;
      padding: 8px 18px;
      border-radius: 8px;
      background: rgba(0, 0, 0, .78);
      color: #fff;
      font: 14px/1.4 -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      opacity: 0;
      transition: opacity .18s ease, max-height .22s ease, margin .22s ease;
    }
    .bfe-toast.show { opacity: 1; }
    .bfe-toast.hide {
      max-height: 0;
      margin-bottom: 0;
      opacity: 0;
    }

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
    privateBadge: readBool(PRIVATEBADGE_KEY, true),
    bewlyAdapt: readBool(BEWLY_KEY, true),
    fullBadge: readBool(FULLBADGE_KEY, true),
    cardRounded: readBool(CARD_ROUND_KEY, true),
    btnRounded: readBool(BTN_ROUND_KEY, true),
      numberKeys: readBool(NUMKEYS_KEY, false),
    cols: readCols()
  };

  function isBewlyDark() {
    const root = document.documentElement;
    const body = document.body;
    if (
      root.classList.contains('dark') ||
      root.classList.contains('bili_dark') ||
      (body && body.classList.contains('dark')) ||
      !!document.querySelector('#bewly.dark')
    ) {
      return true;
    }
    const attr =
      root.getAttribute('data-theme') ||
      root.getAttribute('data-bewly-theme') ||
      (body && body.getAttribute('data-theme')) ||
      '';
    if (/dark/i.test(attr)) return true;
    if (/light/i.test(attr)) return false;
    if (getCookie('theme_style') === 'dark') return true;
    try {
      const bg = getComputedStyle(body || root).backgroundColor;
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (m && (m[4] === undefined || Number(m[4]) > 0.1)) {
        const lum = Number(m[1]) * 0.299 + Number(m[2]) * 0.587 + Number(m[3]) * 0.114;
        if (lum < 80) return true;
      }
    } catch (e) {
      /* 忽略 */
    }
    return false;
  }

  function updateBewlyTheme() {
    const root = document.documentElement;
    const adapt = !!settings.bewlyAdapt;
    root.classList.toggle('bfe-bewly-adapt', adapt);
    root.classList.toggle('bfe-bewly-dark', adapt && isBewlyDark());
  }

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
      dmBottom: Math.round(dmRect.bottom),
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
      `<div class="bfe-set-row"><span>数字键一键收藏</span>${makeSwitch('bfe-numkeys-toggle', settings.numberKeys)}</div>` +
      `<div class="bfe-set-row"><span>卡片视图</span>${makeSwitch('bfe-cardview-toggle', settings.cardView)}</div>` +
      `<div class="bfe-set-row"><span>隐藏首字</span>${makeSwitch('bfe-hidechar-toggle', settings.hideChar)}</div>` +
      `<div class="bfe-set-row"><span>私密标签</span>${makeSwitch('bfe-privatebadge-toggle', settings.privateBadge)}</div>` +
      `<div class="bfe-set-row"><span>已满标记</span>${makeSwitch('bfe-fullbadge-toggle', settings.fullBadge)}</div>` +
      `<div class="bfe-set-row"><span>卡片圆角</span>${makeSwitch('bfe-cardround-toggle', settings.cardRounded)}</div>` +
      `<div class="bfe-set-row"><span>确定键圆角</span>${makeSwitch('bfe-btnround-toggle', settings.btnRounded)}</div>` +
      `<div class="bfe-set-row"><span>BewlyBewly 适配</span>${makeSwitch('bfe-bewly-toggle', settings.bewlyAdapt)}</div>` +
      '<div class="bfe-set-row"><span>每行个数</span>' +
      '<select class="bfe-cols-select">' +
      '<option value="2">2 个</option>' +
      '<option value="3">3 个</option>' +
      '<option value="4">4 个</option>' +
      '</select></div>' +
      '<div class="bfe-reset-wrap"><button type="button" class="bfe-reset-btn">恢复默认</button></div>';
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
    bindToggle('bfe-numkeys-toggle', NUMKEYS_KEY, 'numberKeys');
    bindToggle('bfe-cardview-toggle', CARDVIEW_KEY, 'cardView');
    bindToggle('bfe-hidechar-toggle', HIDECHAR_KEY, 'hideChar');
    bindToggle('bfe-privatebadge-toggle', PRIVATEBADGE_KEY, 'privateBadge');
    bindToggle('bfe-fullbadge-toggle', FULLBADGE_KEY, 'fullBadge');
    bindToggle('bfe-cardround-toggle', CARD_ROUND_KEY, 'cardRounded');
    bindToggle('bfe-btnround-toggle', BTN_ROUND_KEY, 'btnRounded');
    bindToggle('bfe-bewly-toggle', BEWLY_KEY, 'bewlyAdapt');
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
    const resetBtn = panel.querySelector('.bfe-reset-btn');
    resetBtn.addEventListener('click', () => {
      ekeyMode = DEFAULT_EKEY_MODE;
      settings.cardView = true;
      settings.hideChar = false;
      settings.privateBadge = true;
      settings.bewlyAdapt = true;
      settings.fullBadge = true;
      settings.cardRounded = true;
      settings.btnRounded = true;
      settings.numberKeys = false;
      settings.cols = DEFAULT_CARD_COLS;
      try {
        [EKEY_KEY, NUMKEYS_KEY, CARDVIEW_KEY, HIDECHAR_KEY, PRIVATEBADGE_KEY, BEWLY_KEY, FULLBADGE_KEY, CARD_ROUND_KEY, BTN_ROUND_KEY, COLS_KEY].forEach((k) =>
          localStorage.removeItem(k)
        );
      } catch (e) {
        /* 忽略 */
      }
      select.value = ekeyMode;
      panel.querySelector('.bfe-numkeys-toggle').checked = settings.numberKeys;
      panel.querySelector('.bfe-cardview-toggle').checked = settings.cardView;
      panel.querySelector('.bfe-hidechar-toggle').checked = settings.hideChar;
      panel.querySelector('.bfe-privatebadge-toggle').checked = settings.privateBadge;
      panel.querySelector('.bfe-fullbadge-toggle').checked = settings.fullBadge;
      panel.querySelector('.bfe-cardround-toggle').checked = settings.cardRounded;
      panel.querySelector('.bfe-btnround-toggle').checked = settings.btnRounded;
      panel.querySelector('.bfe-bewly-toggle').checked = settings.bewlyAdapt;
      colsSelect.value = String(settings.cols);
      tick();
      showToast('已恢复默认配置');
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

  const fullTitleCache = new WeakMap();

  function augmentCardView(card) {
    card.classList.toggle('bfe-cardview', settings.cardView);
    card.classList.toggle('bfe-hide-char', settings.hideChar);
    card.classList.toggle('bfe-private-badge', settings.privateBadge);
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
    let index = 0;
    for (const label of labels) {
      const isFirst = index++ === 0;
      const titleEl = label.querySelector('.fav-title');
      const countEl = label.querySelector('.count');
      const input = label.querySelector('input[type="checkbox"]');
      const infoEl = label.querySelector('.fav-info');
      // 清理旧版本注入的可见子节点，保持 Vue 管理的 DOM 结构干净
      label.querySelectorAll(':scope > .bfe-card-top, :scope > .bfe-card-count').forEach((n) => n.remove());
      if (infoEl) {
        infoEl.querySelectorAll(':scope > .bfe-card-name, :scope > .bfe-private-tag').forEach((n) => n.remove());
      }
      const attrTitle = titleEl ? titleEl.getAttribute('title') : '';
      const fullTitle = (attrTitle || fullTitleCache.get(label) || (titleEl && titleEl.textContent) || '').trim();
      if (titleEl && fullTitle && !fullTitleCache.has(label)) fullTitleCache.set(label, fullTitle);
      const title = fullTitle;
      const countFull = countEl ? countEl.textContent.trim() : '';
      const m = countFull.match(/^(\d+)\s*\/\s*(\d+)$/);
      const full = label.classList.contains('disable') || !!(m && Number(m[1]) >= Number(m[2]));
      const isPrivate =
        !!(infoEl && infoEl.querySelector('i.personal')) ||
        !!(infoEl && /\[私密\]/.test(infoEl.textContent || ''));
      const isDefaultFirst = isFirst && (title === '默认收藏夹' || title === '默认文件夹');

      label.classList.toggle('bfe-full', full);
      label.classList.toggle('bfe-selected', !!(input && input.checked));
      label.classList.toggle('bfe-private', isPrivate);
      label.classList.toggle('bfe-keep-char', isDefaultFirst);

      const ch = firstGrapheme(title);
      if (label.getAttribute('data-bfe-char') !== ch) label.setAttribute('data-bfe-char', ch);

      if (titleEl) {
        const shownTitle =
          settings.hideChar && !isDefaultFirst ? title.slice(ch.length).replace(/^\s+/, '') : title;
        if (titleEl.textContent !== shownTitle) titleEl.textContent = shownTitle;
      }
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

  function handleDialogClosed() {
    const hadDialog = !!activeCard;
    if (activeCard) {
      resetSettingsView(activeCard);
      syncFavButton();
    }
      if (!dialogSaving) {
        if (dialogDirty) refreshFolderCacheSoon();
        else if (hadDialog) prefetchFavFolders(false);
      }
    dialogDirty = false;
    activeMask = null;
    activeCard = null;
    lastAnchorKey = '';
  }

    // 回退原版居中弹窗时恢复完整收藏夹标题（隐藏首字曾裁剪显示文本）
    function restoreNativeCard(card) {
      if (!card) return;
      const labels = card.querySelectorAll('.group-list ul > li > label');
      for (const label of labels) {
        const titleEl = label.querySelector('.fav-title');
        if (!titleEl) continue;
        const full = (titleEl.getAttribute('title') || fullTitleCache.get(label) || titleEl.textContent || '').trim();
        if (full && titleEl.textContent !== full) titleEl.textContent = full;
      }
    }

  function applyLayout() {
      const dlg = getFavoriteDialog();
      if (!dlg) {
      setRootClass(false);
      handleDialogClosed();
      return;
    }

      const anchor = isWidescreen() ? null : getAnchor();
      const outOfView = !anchor || anchor.dmBottom <= 0 || anchor.top >= window.innerHeight;
      if (outOfView) {
        // 收藏控件滚出视野 / 宽屏：回退原版居中弹窗与遮罩，保留打开状态与已选收藏夹；上滑后恢复增强面板
        hideTip();
        setRootClass(false);
        if (activeCard && activeCard !== dlg.card) resetSettingsView(activeCard);
        restoreNativeCard(dlg.card);
        activeMask = dlg.mask;
        activeCard = dlg.card;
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

    if (!activeCard || activeCard !== dlg.card) {
      resetSettingsView(activeCard);
      dialogDirty = false;
    }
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
    updateBewlyTheme();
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
    const submitBtn = target.closest('.bottom .submit-move, .bottom .btn, .bottom button');
    if (submitBtn && dlg.card.contains(submitBtn)) {
      const disabled = submitBtn.disabled || /(^|\s)disable(\s|$)/.test(submitBtn.className || '');
      if (!disabled) {
        const anyChecked = !!dlg.card.querySelector('.group-list ul > li > label input[type="checkbox"]:checked');
        setPendingFav(anyChecked);
      }
    }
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
      if (isEditableTarget(e.target)) return;
    const dlg = getFavoriteDialog();
    if (dlg) closeDialog(dlg);
  }

    /* ---------------------------------- 页面提示（自上而下堆叠） ---------------------------------- */

    let toastWrap = null;
    function ensureToastWrap() {
      if (toastWrap && toastWrap.isConnected) return toastWrap;
      toastWrap = document.createElement('div');
      toastWrap.className = 'bfe-toast-wrap';
      toastWrap.setAttribute('role', 'status');
      toastWrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastWrap);
      return toastWrap;
    }

  function showToast(text) {
      if (!document.body) return;
      const wrap = ensureToastWrap();
      const item = document.createElement('div');
      item.className = 'bfe-toast';
      item.textContent = text;
      wrap.appendChild(item);
      requestAnimationFrame(() => item.classList.add('show'));
      setTimeout(() => {
        item.classList.remove('show');
        item.classList.add('hide');
        // 折叠结束后移除，下方提示自然上移补位
        setTimeout(() => {
          if (item.isConnected) item.remove();
          if (wrap && wrap.isConnected && !wrap.children.length) {
            wrap.remove();
            if (toastWrap === wrap) toastWrap = null;
          }
        }, 260);
      }, 1800);
  }

    /* ---------------------------------- E 键一键收藏 ---------------------------------- */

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

  /* ---------------------------------- 收藏夹后台预加载 ---------------------------------- */

  const FAV_FOLDERS_PATH = '/x/v3/fav/folder/created/list-all';
  const prefetchState = { aid: null, text: '', time: 0 };
  let prefetchPending = null;
  let prefetchGen = 0;
  let fetchCacheInstalled = false;
  let dialogDirty = false;
  let favMutation = null;
  let dialogSaving = false;
  let saveInProgress = false;

  const FAV_OVERRIDE_TTL = 30000;
  const favOverrides = new Map();

  // 收藏操作后接口短时可能仍返回旧状态：按本次操作覆盖 fav_state，直到服务器状态对齐
  function setFavOverrides(aid, ids, faved) {
    const key = String(aid || '');
    if (!key) return;
    const until = Date.now() + FAV_OVERRIDE_TTL;
    for (const id of ids || []) {
      favOverrides.set(`${key}|${id}`, { aid: key, id: String(id), fav: !!faved, until });
    }
  }

  function applyFavOverridesToText(text, aid) {
    const key = String(aid || '');
    if (!key || !text || !favOverrides.size) return text;
    try {
      const json = JSON.parse(text);
      const list = json && json.data && json.data.list;
      if (!Array.isArray(list)) return text;
      const now = Date.now();
      let changed = false;
      for (const f of list) {
        if (!f) continue;
        const ovKey = `${key}|${f.id}`;
        const ov = favOverrides.get(ovKey);
        if (!ov) continue;
        if (ov.until < now) {
          favOverrides.delete(ovKey);
          continue;
        }
        const serverFaved = f.fav_state === 1 || f.fav_state === true;
        if (serverFaved === ov.fav) {
          favOverrides.delete(ovKey);
          continue;
        }
        const desired = ov.fav ? 1 : 0;
        if (f.fav_state !== desired) {
          f.fav_state = desired;
          changed = true;
        }
      }
      if (changed) return JSON.stringify(json);
    } catch (e) {
      /* 忽略 */
    }
    return text;
  }

  function rawFetch(input, init) {
    return nativeFetch ? nativeFetch(input, init) : window.fetch(input, init);
  }

  function getMid() {
    const st = window.__INITIAL_STATE__;
    return getCookie('DedeUserID') || (st && st.mid) || '';
  }

  function isFavFoldersUrl(url) {
    try {
      return new URL(url, location.href).pathname === FAV_FOLDERS_PATH;
    } catch (e) {
      return false;
    }
  }

  function validFolderJson(text) {
    try {
      const json = JSON.parse(text);
      return !!(json && json.code === 0 && json.data && Array.isArray(json.data.list));
    } catch (e) {
      return false;
    }
  }

  function makeCachedResponse(text) {
    return new Response(text, {
      status: 200,
      statusText: 'OK',
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  function prefetchFavFolders(force) {
    const aid = getAid();
    const mid = getMid();
    if (!aid || !mid || !nativeFetch) return Promise.resolve(false);
    const key = String(aid);
    if (!force && prefetchPending && prefetchPending.aid === key) return prefetchPending.promise;
    if (!force && prefetchState.aid === key && prefetchState.text && Date.now() - prefetchState.time < 20000) {
      return Promise.resolve(true);
    }
    const gen = prefetchGen;
    const promise = (async () => {
      try {
        const res = await nativeFetch(
          `https://api.bilibili.com/x/v3/fav/folder/created/list-all?type=2&rid=${encodeURIComponent(aid)}&up_mid=${encodeURIComponent(mid)}&_=${Date.now()}`,
          { credentials: 'include', cache: 'no-store' }
        );
        const text = applyFavOverridesToText(await res.text(), key);
        if (gen === prefetchGen && validFolderJson(text)) {
          prefetchState.aid = key;
          prefetchState.text = text;
          prefetchState.time = Date.now();
          return true;
        }
      } catch (e) {
        /* 忽略 */
      }
      return false;
    })();
    prefetchPending = { aid: key, promise };
    promise.then(
      () => {
        if (prefetchPending && prefetchPending.promise === promise) prefetchPending = null;
      },
      () => {
        if (prefetchPending && prefetchPending.promise === promise) prefetchPending = null;
      }
    );
    return promise;
  }

  function refreshFolderCacheSoon() {
    prefetchGen++;
    prefetchState.text = '';
    prefetchState.time = 0;
    prefetchPending = null;
    return prefetchFavFolders(true);
  }

  /* ------------------------------ 原版 deal 请求跟踪 ------------------------------ */

  const DEAL_PATH = '/x/v3/fav/resource/deal';

  function isDealUrl(url) {
    try {
      return new URL(url, location.href).pathname === DEAL_PATH;
    } catch (e) {
      return false;
    }
  }

  let dealSeq = 0;
  let dealActive = 0;
  const dealRecords = [];

  function parseDealJson(text) {
    try {
      const json = JSON.parse(text);
      return { ok: !!(json && json.code === 0), code: json ? json.code : null, message: (json && json.message) || '' };
    } catch (e) {
      return { ok: false, code: null, message: '' };
    }
  }

  function noteDealStart() {
    const rec = { id: ++dealSeq, start: Date.now(), end: 0, ok: false, code: null, message: '' };
    dealRecords.push(rec);
    if (dealRecords.length > 30) dealRecords.shift();
    dealActive++;
    return rec;
  }

  function noteDealEnd(rec, result) {
    if (!rec || rec.end) return;
    rec.end = Date.now();
    rec.ok = !!(result && result.ok);
    rec.code = result ? result.code : null;
    rec.message = (result && result.message) || '';
    dealActive = Math.max(0, dealActive - 1);
  }

  let xhrTrackerInstalled = false;
  function installDealTracker() {
    if (xhrTrackerInstalled || !nativeFetch) return;
    xhrTrackerInstalled = true;
    try {
      const proto = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
      if (!proto) return;
      const origOpen = proto.open;
      const origSend = proto.send;
      proto.open = function (method, url) {
        try {
          this.__bfeDeal = isDealUrl(url) && String(method).toUpperCase() === 'POST';
        } catch (e) {
          this.__bfeDeal = false;
        }
        return origOpen.apply(this, arguments);
      };
      proto.send = function () {
        if (this.__bfeDeal) {
          const xhr = this;
          const rec = noteDealStart();
          let finished = false;
          xhr.addEventListener(
            'loadend',
            () => {
              if (finished) return;
              finished = true;
              let result = { ok: false, code: null, message: '' };
              try {
                if (xhr.status >= 200 && xhr.status < 300) {
                  if (xhr.responseType === 'json') {
                    const json = xhr.response;
                    result = { ok: !!(json && json.code === 0), code: json ? json.code : null, message: (json && json.message) || '' };
                  } else {
                    result = parseDealJson(xhr.responseText || '');
                  }
                }
              } catch (e) {
                /* 忽略 */
              }
              noteDealEnd(rec, result);
            },
            { once: true }
          );
        }
        return origSend.apply(this, arguments);
      };
    } catch (e) {
      /* 忽略 */
    }
  }
  function beginFavMutation(aid) {
    if (favMutation) endFavMutation();
    let resolve;
    const promise = new Promise((r) => {
      resolve = r;
    });
    favMutation = { aid: String(aid || ''), promise, resolve, done: false };
  }

  function endFavMutation() {
    if (favMutation && !favMutation.done) {
      favMutation.done = true;
      favMutation.resolve();
    }
    favMutation = null;
  }

  function installFetchCache() {
    if (fetchCacheInstalled || !nativeFetch) return;
    fetchCacheInstalled = true;
    window.fetch = function (input, init) {
      let url = '';
      try {
        url = typeof input === 'string' ? input : input && input.url ? input.url : String(input);
      } catch (e) {
        url = '';
      }
      const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();

        // 跟踪原版保存收藏的 deal 请求：E 键保存时等请求完成后再关闭弹窗
        if (isDealUrl(url) && method === 'POST') {
          const rec = noteDealStart();
          const reqPromise = nativeFetch(input, init);
          reqPromise.then(
            (res) => {
              try {
                if (res && res.ok) {
                  res
                    .clone()
                    .text()
                    .then((text) => noteDealEnd(rec, parseDealJson(text)))
                    .catch(() => noteDealEnd(rec, { ok: true, code: null, message: '' }));
                } else {
                  noteDealEnd(rec, { ok: false, code: null, message: '' });
                }
              } catch (e) {
                noteDealEnd(rec, { ok: true, code: null, message: '' });
              }
            },
            () => noteDealEnd(rec, { ok: false, code: null, message: '' })
          );
          return reqPromise;
        }

        if (!isFavFoldersUrl(url)) return nativeFetch(input, init);
      if (method !== 'GET') return nativeFetch(input, init);

      let reqAid = '';
      try {
        reqAid = new URL(url, location.href).searchParams.get('rid') || '';
      } catch (e) {
        reqAid = '';
      }
      const origCall = () => nativeFetch(input, init);

      const serveFolders = () => {
        if (prefetchState.text && (!reqAid || reqAid === prefetchState.aid)) {
            const text = applyFavOverridesToText(prefetchState.text, prefetchState.aid);
            if (text !== prefetchState.text) prefetchState.text = text;
          if (Date.now() - prefetchState.time > 30000) prefetchFavFolders(true);
          return Promise.resolve(makeCachedResponse(text));
        }
        if (prefetchPending && reqAid && prefetchPending.aid === reqAid) {
          const pending = prefetchPending.promise;
          return pending.then((ok) => {
            if (ok && prefetchState.text && prefetchState.aid === reqAid) {
                const text = applyFavOverridesToText(prefetchState.text, prefetchState.aid);
                if (text !== prefetchState.text) prefetchState.text = text;
                return makeCachedResponse(text);
            }
            return origCallWithCache();
          });
        }
        return origCallWithCache();
      };

      const origCallWithCache = () =>
        origCall().then((res) => {
          try {
            if (res && res.ok) {
              res
                .clone()
                .text()
                .then((text) => {
                    const aidKey = reqAid || String(getAid() || '');
                    const patched = applyFavOverridesToText(text, aidKey);
                    if (validFolderJson(patched)) {
                      prefetchState.aid = aidKey;
                      prefetchState.text = patched;
                    prefetchState.time = Date.now();
                  }
                })
                .catch(() => {});
            }
          } catch (e) {
            /* 忽略 */
          }
          return res;
        });

      // E 键收藏 / 取消进行中：等收藏结果与缓存刷新完成后再响应，避免打开收藏夹拿到旧状态
      if (favMutation && (!reqAid || favMutation.aid === reqAid)) {
        return favMutation.promise.then(serveFolders);
      }
      return serveFolders();
    };
  }

  async function fetchFavoured(aid) {
    const res = await rawFetch(`https://api.bilibili.com/x/v2/fav/video/favoured?aid=${encodeURIComponent(aid)}&_=${Date.now()}`, {
      credentials: 'include',
      cache: 'no-store'
    });
    const json = await res.json();
    return !!(json && json.data && json.data.favoured);
  }

  async function fetchFavFolders(aid) {
    const st = window.__INITIAL_STATE__;
    const mid = getCookie('DedeUserID') || (st && st.mid);
    const res = await rawFetch(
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

  let pendingFav = null;

  function setPendingFav(faved, holdMs) {
    const aid = getAid();
    if (!aid) return;
    pendingFav = { aid: String(aid), faved: !!faved, until: Date.now() + (holdMs || 8000) };
    updateFavButton(!!faved);
  }

  let syncFavPending = false;
  async function syncFavButton() {
    if (syncFavPending) return;
    const aid = getAid();
    if (!aid) return;
    syncFavPending = true;
    try {
      const serverFaved = await fetchFavoured(aid);
      if (pendingFav && pendingFav.aid === String(aid) && Date.now() < pendingFav.until) {
        if (serverFaved === pendingFav.faved) {
          pendingFav = null;
          updateFavButton(serverFaved);
        } else {
          // 服务器状态短时未同步：保留本次操作后的星标状态，稍后继续对齐
          updateFavButton(pendingFav.faved);
          setTimeout(syncFavButton, 1000);
        }
      } else {
        if (pendingFav && pendingFav.aid === String(aid)) pendingFav = null;
        updateFavButton(serverFaved);
      }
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
    beginFavMutation(aid);
    let refreshPromise = null;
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
      let changedIds = [];
      if (favoured) {
        let ids = list.filter((f) => f && f.fav_state).map((f) => f.id);
        if (!ids.length && def) ids = [def.id];
        if (!ids.length) {
          showToast('未找到所在收藏夹');
          return;
        }
        changedIds = ids;
        body.set('add_media_ids', '');
        body.set('del_media_ids', ids.join(','));
      } else {
        if (!def) {
          showToast('未找到默认收藏夹');
          return;
        }
        changedIds = [def.id];
        body.set('add_media_ids', String(def.id));
        body.set('del_media_ids', '');
      }
      const res = await rawFetch('https://api.bilibili.com/x/v3/fav/resource/deal', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });
      const json = await res.json();
      if (json && json.code === 0) {
        setPendingFav(!favoured);
        showToast(favoured ? '已取消收藏' : '已收藏到默认收藏夹');
        // 稍后再与服务器状态对齐一次，避免星标颜色残留
        setTimeout(syncFavButton, 600);
        // 收藏状态变化后先覆盖 fav_state（防止接口短时延迟返回旧状态），再刷新收藏夹缓存
        const nextFaved = !favoured;
        setFavOverrides(aid, changedIds, nextFaved);
        refreshPromise = refreshFolderCacheSoon().then(() => {
          if (prefetchState.text && prefetchState.aid === String(aid)) {
            prefetchState.text = applyFavOverridesToText(prefetchState.text, aid);
            prefetchState.time = Date.now();
          }
          setTimeout(() => prefetchFavFolders(true), 1500);
        });
      } else {
        showToast((favoured ? '取消收藏失败：' : '收藏失败：') + ((json && json.message) || '未知错误'));
      }
    } catch (e) {
      showToast('操作失败，请稍后再试');
    } finally {
      quickPending = false;
      if (refreshPromise) refreshPromise.then(endFavMutation, endFavMutation);
      else endFavMutation();
    }
  }

  /* ---------------------------------- 保存并关闭（等待原版请求完成） ---------------------------------- */

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function waitForDealStart(startSeq, timeoutMs) {
    const end = Date.now() + timeoutMs;
    return (async () => {
      do {
        if (dealSeq > startSeq) return true;
        await sleep(20);
      } while (Date.now() < end);
      return dealSeq > startSeq;
    })();
  }

  async function waitDealsSettled(startSeq, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (dealActive === 0 && dealSeq > startSeq) {
        // 留出静默期，防止原版连续发出多个 deal 请求
        await sleep(180);
        if (dealActive === 0) return true;
      } else {
        await sleep(30);
      }
    }
    return false;
  }

  function getFullFolderTitle(label) {
    if (!label) return '';
    const titleEl = label.querySelector('.fav-title');
    if (!titleEl) return '';
    const attr = (titleEl.getAttribute('title') || '').trim();
    if (attr) return attr;
    const cached = fullTitleCache.get(label);
    if (cached) return cached;
    return (titleEl.textContent || '').trim();
  }

  function findCollectionVm(root) {
    if (!root) return null;
    const nodes = [root, ...root.querySelectorAll('*')];
    for (const el of nodes) {
      const vm = el.__vue__;
      if (vm && Array.isArray(vm.list) && typeof vm.submitMove === 'function') return vm;
    }
    return null;
  }

  function captureFavSnapshot(dlg) {
    const aid = getAid();
    if (!aid) return null;
    const items = [];
    try {
      const vm = findCollectionVm(dlg.card);
      if (vm && Array.isArray(vm.list)) {
        for (const f of vm.list) {
          if (!f) continue;
          items.push({
            id: String(f.id),
            title: String(f.title || ''),
            checked: !!f.checked,
            favoured: !!f.favoured
          });
        }
      }
    } catch (e) {
      /* 忽略 */
    }

    // 兜底：无法读取组件数据时，用缓存里的 fav_state 与 DOM 勾选状态比对
    if (!items.length) {
      const labels = dlg.card.querySelectorAll('.group-list ul > li > label');
      let list = [];
      try {
        if (prefetchState.text && prefetchState.aid === String(aid)) {
          const json = JSON.parse(prefetchState.text);
          list = (json && json.data && json.data.list) || [];
        }
      } catch (e) {
        list = [];
      }
      const byTitle = new Map();
      for (const f of list) {
        if (f && f.title) byTitle.set(String(f.title), f);
      }
      let idx = 0;
      for (const label of labels) {
        const input = label.querySelector('input[type="checkbox"]');
        const title = getFullFolderTitle(label);
        const folder = byTitle.get(title) || list[idx];
        idx++;
        if (!folder) continue;
        items.push({
          id: String(folder.id),
          title,
          checked: !!(input && input.checked),
          favoured: folder.fav_state === 1 || folder.fav_state === true
        });
      }
    }

    if (!items.length) return null;
    return { aid: String(aid), items };
  }

  function diffSnapshot(snapshot) {
    const add = [];
    const del = [];
    for (const item of snapshot.items) {
      if (item.checked && !item.favoured) add.push(item.id);
      else if (!item.checked && item.favoured) del.push(item.id);
    }
    return { add, del };
  }

  async function postDeal(aid, addIds, delIds) {
    const csrf = getCookie('bili_jct');
    if (!aid || !csrf) return { ok: false, message: '请先登录后再收藏' };
    const body = new URLSearchParams();
    body.set('rid', String(aid));
    body.set('type', '2');
    body.set('add_media_ids', (addIds || []).join(','));
    body.set('del_media_ids', (delIds || []).join(','));
    body.set('platform', 'web');
    body.set('csrf', csrf);
    try {
      const res = await rawFetch('https://api.bilibili.com/x/v3/fav/resource/deal', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });
      const json = await res.json();
      return {
        ok: !!(json && json.code === 0),
        code: json ? json.code : null,
        message: (json && json.message) || ''
      };
    } catch (e) {
      return { ok: false, message: '网络错误' };
    }
  }

  async function saveAndCloseDialog(dlg) {
    if (saveInProgress) return;
    const submit = dlg.card.querySelector('.bottom .submit-move, .bottom .btn, .bottom button');
    const disabled = !submit || submit.disabled || /(^|\s)disable(\s|$)/.test(submit.className || '');
    if (disabled) {
      closeDialog(dlg);
      showToast('已关闭收藏夹');
      return;
    }

    const snapshot = captureFavSnapshot(dlg);
    const anyChecked = snapshot
      ? snapshot.items.some((item) => item.checked)
      : !!dlg.card.querySelector('.group-list ul > li > label input[type="checkbox"]:checked');

    saveInProgress = true;
    dialogSaving = true;
    setPendingFav(anyChecked);

    const startSeq = dealSeq;
    submit.click();

    // 给原版点击处理留出微任务时间发起 deal 请求
    const started = await waitForDealStart(startSeq, 400);
    let ok = false;
    let message = '';

    if (!started) {
      // 原版未发请求：按快照差量兜底提交，避免直接关闭丢失勾选
      const diff = snapshot ? diffSnapshot(snapshot) : null;
      if (!snapshot || !diff || (!diff.add.length && !diff.del.length)) {
        dialogSaving = false;
        saveInProgress = false;
              pendingFav = null;
              setTimeout(syncFavButton, 300);
        showToast('保存超时，请重试');
        return;
      }
      const result = await postDeal(snapshot.aid, diff.add, diff.del);
      ok = result.ok;
      message = result.message;
    } else {
      const settled = await waitDealsSettled(startSeq, 12000);
      if (!settled) {
        dialogSaving = false;
        saveInProgress = false;
              setTimeout(syncFavButton, 1000);
        showToast('保存超时，请重试');
        return;
      }
      const results = dealRecords.filter((rec) => rec.id > startSeq && rec.end > 0);
      const failed = results.find((rec) => !rec.ok);
      if (failed) {
        ok = false;
        message = failed.message;
      } else {
        ok = true;
      }
    }

    if (!ok) {
      dialogSaving = false;
      saveInProgress = false;
          pendingFav = null;
          setTimeout(syncFavButton, 300);
      showToast(message ? `保存失败：${message}` : '保存失败，请重试');
      return;
    }

    // 保存成功：按点击快照覆盖 fav_state 并刷新缓存，避免接口短时延迟显示旧选中状态
    if (snapshot) {
      const diff = diffSnapshot(snapshot);
      if (diff.add.length) setFavOverrides(snapshot.aid, diff.add, true);
      if (diff.del.length) setFavOverrides(snapshot.aid, diff.del, false);
      if (prefetchState.text && prefetchState.aid === snapshot.aid) {
        prefetchState.text = applyFavOverridesToText(prefetchState.text, snapshot.aid);
      }
    }
    refreshFolderCacheSoon();
    setTimeout(() => prefetchFavFolders(true), 1500);
    setPendingFav(anyChecked);
    setTimeout(syncFavButton, 600);

    dialogDirty = false;
    const cur = getFavoriteDialog();
    if (cur && cur.card === dlg.card) closeDialog(cur);
    showToast('已保存收藏并关闭');
    dialogSaving = false;
    saveInProgress = false;
  }

  /* ---------------------------------- 数字键一键收藏 ---------------------------------- */

  function isDialogInViewport(dlg) {
    if (!dlg) return false;
    const rect = dlg.bomb.getBoundingClientRect();
    return (
      rect.width > 10 &&
      rect.height > 10 &&
      rect.bottom > 0 &&
      rect.right > 0 &&
      rect.top < window.innerHeight &&
      rect.left < window.innerWidth
    );
  }

  function handleNumberKey(e, dlg) {
    if (!settings.numberKeys || saveInProgress || dialogSaving) return false;
    if (!isDialogInViewport(dlg)) return false;
    const key = e.key;
    if (key.length !== 1 || key < '0' || key > '9') return false;
    if (e.repeat) return true;
    // 设置视图打开时拦截数字键，避免触发播放器快捷键
    if (dlg.card.classList.contains('bfe-settings')) return true;

    // 1~9 对应第 1~9 个收藏夹，0 对应第 10 个
    const index = key === '0' ? 9 : Number(key) - 1;
    const labels = dlg.card.querySelectorAll('.group-list ul > li > label');
    const label = labels[index];
    if (!label) return true;
    const input = label.querySelector('input[type="checkbox"]');
    if (!input) return true;

    const title = getFullFolderTitle(label) || `第 ${index + 1} 个收藏夹`;
    const wasChecked = !!input.checked;
    const full = label.classList.contains('bfe-full') || label.classList.contains('disable');
    if (!wasChecked && (full || input.disabled)) {
      showToast(`「${title}」已满，无法收藏`);
      return true;
    }
    if (wasChecked && input.disabled) {
      // 已选中的已满收藏夹：临时启用以便取消勾选
      input.disabled = false;
      input.click();
      input.disabled = true;
    } else {
      input.click();
    }
    const nowChecked = !!input.checked;
    if (nowChecked !== wasChecked) {
      showToast(nowChecked ? `已收藏至「${title}」` : `已从「${title}」取消收藏`);
    }
    return true;
  }

  function onKeyDownCapture(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isEditableTarget(e.target)) return;

    if (e.key === 'e' || e.key === 'E') {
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
      return;
    }

    if (settings.numberKeys) {
      const dlg = getFavoriteDialog();
      if (dlg && handleNumberKey(e, dlg)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }
  }
  /* ---------------------------------- 启动 ---------------------------------- */

  function boot() {
    ensureStyle();
    installDealTracker();
    installFetchCache();
    updateBewlyTheme();
    applyLayout();
    syncFavButton();
    prefetchFavFolders(true);

    // 弹窗挂载瞬间先跑一次（微任务，早于首次绘制），避免闪出原版一帧
    const observer = new MutationObserver(scheduleTick);
    observer.observe(document.body, { childList: true, subtree: true });
    const themeObserver = new MutationObserver(() => updateBewlyTheme());
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'data-bewly-theme']
    });
    if (document.body) {
      themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    }
    window.addEventListener('global.themeChange', () => {
      updateBewlyTheme();
      tick();
    });

    setInterval(tick, 250);
    setInterval(() => {
      if (!document.hidden) prefetchFavFolders(false);
    }, 60000);
    window.addEventListener('resize', tick);
    window.addEventListener('focus', () => prefetchFavFolders(false));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) prefetchFavFolders(false);
    });
    window.addEventListener('scroll', tick, { capture: true, passive: true });
    window.addEventListener('scroll', hideTip, { capture: true, passive: true });
    document.addEventListener('click', onDocumentClick, true);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('mousemove', onDocumentMouseMove, { passive: true });
    document.addEventListener(
      'change',
      (e) => {
        if (e.target instanceof Element && e.target.closest('.collection-m-exp')) {
          if (e.target.matches('.group-list input[type="checkbox"]')) dialogDirty = true;
          tick();
        }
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
      },
      prefetch: () => prefetchFavFolders(true),
      get folderCache() {
        return { aid: prefetchState.aid, fresh: !!prefetchState.text, age: prefetchState.time ? Date.now() - prefetchState.time : -1 };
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
