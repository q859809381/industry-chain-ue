/* 产业图谱鸟瞰图（minimap）
 * 在图谱右下角以缩略形式呈现整张画布，用视口框标记当前可见区域；
 * 支持在鸟瞰图上点击定位、拖动视口框快速平移，并与主画布滚动双向同步。
 * 依赖：#chainMap（可滚动画布）与 .graph-board（定位父级）。
 */
(function () {
  'use strict';

  const STAGE_W = 168;
  const STAGE_H = 100;
  let map = null;
  let dock = null;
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
  let minimapTool = null;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function build() {
    if (wrapper) return;
    dock = document.querySelector('.graph-view-dock');
    map = document.getElementById('chainMap');
    if (!dock || !map) return;

    wrapper = document.createElement('div');
    wrapper.className = 'graph-minimap';
    wrapper.setAttribute('aria-label', '图谱鸟瞰图');
    wrapper.innerHTML =
      '<div class="graph-minimap-stage"><canvas class="graph-minimap-canvas" width="' + STAGE_W + '" height="' + STAGE_H + '"></canvas><div class="graph-minimap-viewport"></div></div>';
    dock.insertBefore(wrapper, dock.firstChild);

    stage = wrapper.querySelector('.graph-minimap-stage');
    canvas = wrapper.querySelector('.graph-minimap-canvas');
    viewport = wrapper.querySelector('.graph-minimap-viewport');

    minimapTool = document.getElementById('minimapTool');
    minimapTool?.addEventListener('click', () => setCollapsed(!wrapper.classList.contains('is-collapsed')));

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

  // 展开/收起完全由工具条的鸟瞰图按钮控制
  function setCollapsed(collapsed) {
    build();
    if (!wrapper) return;
    // 无可导航内容时按钮不可用，忽略外部调用（如恢复默认视图）以免误判状态
    if (minimapTool?.disabled && collapsed === false) return;
    wrapper.classList.toggle('is-collapsed', collapsed);
    const label = collapsed ? '展开鸟瞰图' : '收起鸟瞰图';
    if (minimapTool) {
      minimapTool.classList.toggle('is-active', !collapsed);
      minimapTool.setAttribute('aria-label', label);
      minimapTool.setAttribute('title', collapsed ? '鸟瞰图' : '收起鸟瞰图');
    }
    if (!collapsed) refresh();
  }

  function resetView() {
    if (!map) return;
    map.scrollLeft = 0;
    map.scrollTop = 0;
    updateViewport();
  }

  function refresh() {
    build();
    if (!wrapper || !map) return;

    const needsScroll = map.scrollWidth > map.clientWidth + 2 || map.scrollHeight > map.clientHeight + 2;
    const empty = map.classList.contains('is-empty-map');
    wrapper.classList.toggle('is-hidden', empty || !needsScroll);
    // 无内容可导航（空图谱 / 全部环节折叠后无需滚动）时，鸟瞰图按钮置为不可用
    syncToolAvailability(!empty && needsScroll);
    if (empty || !needsScroll) return;

    // 分轴独立缩放比例，用于把主画布坐标映射到鸟瞰图坐标
    scaleX = STAGE_W / map.scrollWidth;
    scaleY = STAGE_H / map.scrollHeight;
    renderContent();
    updateViewport();
  }

  // 鸟瞰图不可用时，工具条按钮禁用并给出说明
  function syncToolAvailability(available) {
    if (!minimapTool) return;
    // 恢复可用时保持原来的展开状态，避免禁用后重新启用变成收起
    if (available) {
      minimapTool.disabled = false;
      minimapTool.classList.remove('is-disabled');
      minimapTool.removeAttribute('aria-disabled');
      const collapsed = wrapper.classList.contains('is-collapsed');
      minimapTool.classList.toggle('is-active', !collapsed);
      minimapTool.setAttribute('aria-label', collapsed ? '展开鸟瞰图' : '收起鸟瞰图');
      minimapTool.setAttribute('title', collapsed ? '鸟瞰图' : '收起鸟瞰图');
      return;
    }
    minimapTool.disabled = true;
    minimapTool.classList.add('is-disabled');
    minimapTool.setAttribute('aria-disabled', 'true');
    minimapTool.classList.remove('is-active');
    minimapTool.setAttribute('aria-label', '暂无可导航内容');
    minimapTool.setAttribute('title', '当前图谱无需鸟瞰导航');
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

  window.WuduMinimap = { refresh, setCollapsed, resetView };
})();
