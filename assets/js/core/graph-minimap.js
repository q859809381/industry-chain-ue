/* 产业图谱鸟瞰图（minimap）
 * 在图谱右下角以缩略形式呈现整张画布，用视口框标记当前可见区域；
 * 支持在鸟瞰图上点击定位、拖动视口框快速平移，并与主画布滚动双向同步。
 * 依赖：#chainMap（可滚动画布）与 .graph-board（定位父级）。
 */
(function () {
  'use strict';

  const STAGE_W = 196;
  const STAGE_H = 120;
  const ICON_COLLAPSE = '<svg class="minimap-icon minimap-icon-collapse" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>';
  const ICON_EXPAND = '<svg class="minimap-icon minimap-icon-expand" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/></svg>';
  let map = null;
  let board = null;
  let wrapper = null;   // .graph-minimap
  let stage = null;     // .graph-minimap-stage
  let canvas = null;    // .graph-minimap-canvas（承载缩略内容）
  let viewport = null;  // .graph-minimap-viewport
  let scaleX = 1;
  let scaleY = 1;
  let dragging = false;
  let grabX = 0;
  let grabY = 0;
  let refreshTimer = 0;
  let syncingScroll = false;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function build() {
    if (wrapper) return;
    board = document.querySelector('.graph-board');
    map = document.getElementById('chainMap');
    if (!board || !map) return;

    wrapper = document.createElement('div');
    wrapper.className = 'graph-minimap';
    wrapper.setAttribute('aria-label', '图谱鸟瞰图');
    wrapper.innerHTML =
      '<div class="graph-minimap-title"><span>鸟瞰图</span><button class="graph-minimap-toggle" type="button" aria-label="收起鸟瞰图" title="收起鸟瞰图">' + ICON_COLLAPSE + ICON_EXPAND + '</button></div>' +
      '<div class="graph-minimap-stage"><canvas class="graph-minimap-canvas" width="' + STAGE_W + '" height="' + STAGE_H + '"></canvas><div class="graph-minimap-viewport"></div></div>';
    board.appendChild(wrapper);

    stage = wrapper.querySelector('.graph-minimap-stage');
    canvas = wrapper.querySelector('.graph-minimap-canvas');
    viewport = wrapper.querySelector('.graph-minimap-viewport');

    const toggle = wrapper.querySelector('.graph-minimap-toggle');
    toggle.addEventListener('click', () => {
      const collapsed = wrapper.classList.toggle('is-collapsed');
      toggle.setAttribute('aria-label', collapsed ? '展开鸟瞰图' : '收起鸟瞰图');
      toggle.setAttribute('title', collapsed ? '展开鸟瞰图' : '收起鸟瞰图');
      if (!collapsed) refresh();
    });

    map.addEventListener('scroll', updateViewport, { passive: true });

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => {
      stage.addEventListener(type, onPointerEnd);
      window.addEventListener(type, onPointerEnd);
    });

    window.addEventListener('resize', () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(refresh, 160);
    });
  }

  // 在 canvas 上绘制简化缩略图：每列一个彩色表头 + 该列节点的密度条
  // （直接缩放真实 DOM 在纵向 7000px→120px 时节点会被压成 1px 以下，无法辨识）
  function renderContent() {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = '#f7fafc';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    const colorByClass = { blue: '#6fa3de', teal: '#5fbcaa', amber: '#d6a053', coral: '#d68f80', violet: '#9f8fd8' };
    Array.from(map.children).forEach((column) => {
      if (!column.classList?.contains('stage-column')) return;
      const left = column.offsetLeft * scaleX;
      const width = Math.max(2, column.offsetWidth * scaleX);
      const color = colorByClass[Array.from(column.classList).find((c) => colorByClass[c])] || '#a9c3d6';
      // 列头色块
      const head = column.querySelector('.stage-heading');
      const headH = head ? Math.max(3, head.offsetHeight * scaleY) : 3;
      ctx.fillStyle = color;
      ctx.fillRect(left, 0, width - 1, headH);
      // 节点卡片密度条
      ctx.fillStyle = '#bcd4e6';
      const cards = column.querySelectorAll('.node-card');
      cards.forEach((card) => {
        const top = (card.offsetTop + (head ? head.offsetHeight : 0)) * scaleY;
        const h = Math.max(1.5, card.offsetHeight * scaleY);
        ctx.fillRect(left + 1, top, width - 3, h);
      });
    });
  }

  function refresh() {
    build();
    if (!wrapper || !map) return;

    const needsScroll = map.scrollWidth > map.clientWidth + 2 || map.scrollHeight > map.clientHeight + 2;
    const empty = map.classList.contains('is-empty-map');
    wrapper.classList.toggle('is-hidden', empty || !needsScroll);
    if (empty || !needsScroll) return;

    // 分轴独立缩放比例，用于把主画布坐标映射到鸟瞰图坐标
    scaleX = STAGE_W / map.scrollWidth;
    scaleY = STAGE_H / map.scrollHeight;
    renderContent();
    updateViewport();
  }

  // 视口框：按当前滚动位置映射到鸟瞰图坐标
  function viewportRect() {
    return {
      left: map.scrollLeft * scaleX,
      top: map.scrollTop * scaleY,
      width: map.clientWidth * scaleX,
      height: map.clientHeight * scaleY
    };
  }

  function updateViewport() {
    if (!viewport || !map) return;
    const r = viewportRect();
    viewport.style.left = r.left + 'px';
    viewport.style.top = r.top + 'px';
    viewport.style.width = r.width + 'px';
    viewport.style.height = r.height + 'px';
  }

  function onPointerDown(event) {
    if (wrapper.classList.contains('is-collapsed')) return;
    event.preventDefault();
    event.stopPropagation();
    dragging = true;
    const rect = stage.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const r = viewportRect();
    const inside = x >= r.left && x <= r.left + r.width && y >= r.top && y <= r.top + r.height;
    // 点击视口框内部则保持相对抓取位置；点击外部则把视口中心移到该点
    grabX = inside ? x - r.left : r.width / 2;
    grabY = inside ? y - r.top : r.height / 2;
    stage.setPointerCapture?.(event.pointerId);
    applyPointer(x, y);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = stage.getBoundingClientRect();
    applyPointer(event.clientX - rect.left, event.clientY - rect.top);
  }

  function onPointerEnd(event) {
    if (!wrapper || !dragging) return;
    dragging = false;
    if (event.pointerId !== undefined && stage.hasPointerCapture?.(event.pointerId)) {
      stage.releasePointerCapture(event.pointerId);
    }
  }

  function applyPointer(x, y) {
    if (!map || !scaleX || !scaleY) return;
    const maxLeft = Math.max(0, map.scrollWidth - map.clientWidth);
    const maxTop = Math.max(0, map.scrollHeight - map.clientHeight);
    syncingScroll = true;
    map.scrollLeft = clamp((x - grabX) / scaleX, 0, maxLeft);
    map.scrollTop = clamp((y - grabY) / scaleY, 0, maxTop);
    updateViewport();
    // 同步标记在下一帧解除，避免本次 scroll 事件重复刷新
    window.requestAnimationFrame(() => { syncingScroll = false; });
  }

  window.WuduMinimap = { refresh };
})();
