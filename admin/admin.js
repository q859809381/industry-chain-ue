/* 五度易链 · 运营管理后台（演示原型）
 * 数据存储：localStorage（与前台共用 wudu-industry-users / wudu-industry-user）
 * 图谱配置键：wudu-admin-graph-config（前台 app.js 读取，控制卡片隐藏/热门标签/排序）
 * 热搜词键：wudu-admin-hot-searches
 */
(function () {
  'use strict';

  const USER_KEY = 'wudu-industry-user';
  const USERS_KEY = 'wudu-industry-users';
  const GRAPH_KEY = 'wudu-admin-graph-config';
  const HOTSEARCH_KEY = 'wudu-admin-hot-searches';
  const ACCOUNTS_KEY = 'wudu-admin-accounts';
  const ROLES_KEY = 'wudu-admin-roles';
  const PRICE_KEY = 'wudu-admin-chain-price';
  const TRIAL_SEED_VERSION_KEY = 'wudu-admin-trial-seed-version';
  const TRIAL_SEED_VERSION = 'v3-four-states';
  // 角色默认值重置开关：改动版本号后，刷新后台即把「试用用户」恢复为新的默认权限
  // v4：试用用户定位为「高于注册用户」，补齐清单筛选/详情/导出与产业分析
  const ROLES_SEED_VERSION_KEY = 'wudu-admin-roles-seed-version';
  const ROLES_SEED_VERSION = 'v4-trial-above-registered';
  // 上链企业清单「查看权限」与环节企业清单对齐的一次性修复开关
  const LIST_VIEW_ALIGN_KEY = 'wudu-admin-roles-listview-aligned';
  const LIST_VIEW_ALIGN_VERSION = 'v1-list-view-aligned';
  // 用户数据重置开关：改动此版本号后，刷新后台即把用户列表恢复为初始种子数据
  const USERS_SEED_VERSION_KEY = 'wudu-admin-users-seed-version';
  const USERS_SEED_VERSION = 'v1-reset-20261208';

  /* ---------- 登录 / 权限守卫 ---------- */
  let currentUser = null;
  try { currentUser = JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch (error) { currentUser = null; }
  if (!currentUser || !currentUser.phone) {
    location.replace('../index.html');
    return;
  }
  if (!currentUser.admin) {
    document.body.innerHTML = '<div class="admin-no-perm"><h2>暂无运营管理权限</h2><p>当前账号未开通运营管理后台功能，请联系平台管理员开通。</p><a class="admin-btn admin-btn-primary" href="../index.html" style="text-decoration:none">返回前台</a></div>';
    return;
  }

  /* ---------- 工具 ---------- */
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  /* ---------- 列表时间列排序：默认 → 正序 → 倒序 → 默认 ---------- */
  const tableSortState = { 'price-updated': 'default', 'user-reg': 'default', 'user-login': 'default', 'account-created': 'default', 'account-login': 'default', 'role-created': 'default', 'role-updated': 'default', 'order-time': 'desc' };
  const tableSortCycle = { default: 'asc', asc: 'desc', desc: 'default' };
  /* 同一表格内多个时间列互斥：激活一项时其余回到默认 */
  const tableSortGroups = {
    'user-reg': 'user', 'user-login': 'user',
    'account-created': 'account', 'account-login': 'account',
    'role-created': 'role', 'role-updated': 'role'
  };
  const sortDirection = (key) => (tableSortState[key] === 'asc' ? 1 : -1);
  function updateTableSortButtons() {
    $$('[data-table-sort]').forEach((button) => {
      const state = tableSortState[button.dataset.tableSort] || 'default';
      button.classList.toggle('is-default', state === 'default');
      button.classList.toggle('is-ascending', state === 'asc');
      button.classList.toggle('is-descending', state === 'desc');
      const th = button.closest('th');
      if (th) th.setAttribute('aria-sort', state === 'default' ? 'none' : state === 'asc' ? 'ascending' : 'descending');
      const label = button.textContent.trim();
      button.title = state === 'default' ? `${label}：默认顺序，点击按时间正序` : state === 'asc' ? `${label}：时间正序，点击倒序` : `${label}：时间倒序，点击恢复默认`;
    });
  }

  function readJson(key, fallback) {
    try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return value == null ? fallback : value; } catch (error) { return fallback; }
  }
  function writeJson(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

  /* ---------- 产业图谱草稿配置（编辑只改草稿，点「保存」后写入、前端才生效） ---------- */
  // 默认热门：「六大未来产业」（最具前景·热门赛道）整组默认热门，后台未保存过配置时生效
  function seedDefaultHot(config) {
    (Array.isArray(nationalIndustryCatalog) ? nationalIndustryCatalog : []).forEach((entry) => {
      if (entry.type === '六大未来产业') config.chainHot[entry.name] = ['热门'];
    });
    return config;
  }
  let graphConfig = readJson(GRAPH_KEY, null);
  if (graphConfig) {
    graphConfig = Object.assign({ hiddenChains: [], hiddenGroups: [], chainHot: {}, chainIcon: {}, chainOrder: {}, groupOrder: [] }, graphConfig);
    // 旧配置迁移：无 hotSeeded 标记（热门功能上线前保存过）也补默认热门
    if (!graphConfig.hotSeeded) seedDefaultHot(graphConfig);
  } else {
    graphConfig = seedDefaultHot({ hiddenChains: [], hiddenGroups: [], chainHot: {}, chainIcon: {}, chainOrder: {}, groupOrder: [] });
  }
  const sortKeys = (obj) => { const out = {}; Object.keys(obj).sort().forEach((key) => { out[key] = obj[key]; }); return out; };
  function configSnapshot(config) {
    return JSON.stringify({
      hiddenChains: [...(config.hiddenChains || [])],
      hiddenGroups: [...(config.hiddenGroups || [])],
      chainHot: sortKeys(config.chainHot || {}),
      chainIcon: sortKeys(config.chainIcon || {}),
      chainOrder: sortKeys(config.chainOrder || {}),
      groupOrder: [...(config.groupOrder || [])]
    });
  }
  let savedGraphConfig = configSnapshot(graphConfig);
  function isGraphDraftDirty() { return configSnapshot(graphConfig) !== savedGraphConfig; }
  function updateGraphSaveState() {
    const button = $('#graphSave');
    if (!button) return;
    const dirty = isGraphDraftDirty();
    button.disabled = !dirty;
    button.title = dirty ? '有未保存的修改' : '';
  }
  function saveGraphChanges() {
    if (!isGraphDraftDirty()) return;
    graphConfig.hotSeeded = true; // 已保存过即以运营配置为准，默认热门不再播种
    writeJson(GRAPH_KEY, graphConfig);
    savedGraphConfig = configSnapshot(graphConfig);
    updateGraphSaveState();
    toast('已保存，前端产业图谱页生效');
  }

  let toastTimer = null;
  function toast(message) {
    const element = $('#adminToast');
    element.textContent = message;
    element.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove('is-visible'), 2200);
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  /* ---------- 顶栏账号 ---------- */
  function resolveAdminName() {
    let accounts = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]');
      if (Array.isArray(parsed)) accounts = parsed;
    } catch (error) { accounts = []; }
    const matched = accounts.find((item) => item.phone && String(item.phone) === String(currentUser.phone))
      || accounts.find((item) => item.account && (item.account === currentUser.account || item.account === currentUser.username));
    return matched?.name || currentUser.name || currentUser.username || currentUser.phone;
  }
  function updateAdminHeader() {
    const name = resolveAdminName();
    $('#adminAccount').textContent = name;
    $('#adminAccount').title = name;
  }
  updateAdminHeader();

  const adminUserMenuBtn = $('#adminUserMenuBtn');
  const adminUserPopover = $('#adminUserPopover');
  function closeAdminUserMenu() {
    adminUserPopover.hidden = true;
    adminUserMenuBtn.setAttribute('aria-expanded', 'false');
  }
  adminUserMenuBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    const willOpen = adminUserPopover.hidden;
    adminUserPopover.hidden = !willOpen;
    adminUserMenuBtn.setAttribute('aria-expanded', String(willOpen));
  });
  document.addEventListener('click', (event) => {
    if (event.target.closest && !event.target.closest('#adminUserMenu')) closeAdminUserMenu();
  });
  $('#adminLogout').addEventListener('click', () => {
    localStorage.removeItem(USER_KEY);
    location.replace('../index.html');
  });

  /* ---------- 导航切换（面包屑 + 页面动作） ---------- */
  const pageTitles = {
    'graph-display': '产业链展示',
    'graph-price': '产业链价格',
    home: '首页管理',
    users: '用户管理',
    orders: '订单管理',
    'account-manage': '管理员账号',
    'role-manage': '角色管理'
  };
  const groupLabels = { graph: '图谱管理', perms: '权限管理' };
  const pageActionRenderers = {
    'graph-display': () => '<button type="button" class="admin-btn admin-btn-primary" id="graphSave" disabled title="">保存</button>',
    'graph-price': () => '',
    home: () => '<button type="button" class="admin-btn admin-btn-primary" id="hotwordSave" disabled title="">保存</button>',
    users: () => '<button type="button" class="admin-btn admin-btn-primary" id="userAdd">+ 添加账号</button>',
    'account-manage': () => '<button type="button" class="admin-btn admin-btn-primary" id="accountAdd">+ 新增账号</button>',
    'role-manage': () => '<button type="button" class="admin-btn admin-btn-primary" id="roleAddBtn">+ 新增角色</button>'
  };
  function bindPageActions(view) {
    const save = $('#graphSave');
    if (save) save.addEventListener('click', saveGraphChanges);
    const hotwordSave = $('#hotwordSave');
    if (hotwordSave) hotwordSave.addEventListener('click', saveHotWords);
    const add = $('#accountAdd');
    if (add) add.addEventListener('click', openAccountDialog);
    const userAdd = $('#userAdd');
    if (userAdd) userAdd.addEventListener('click', openUserAddDialog);
    const roleAdd = $('#roleAddBtn');
    if (roleAdd) roleAdd.addEventListener('click', () => openRoleDialog());
    if (view === 'graph-display') updateGraphSaveState();
    if (view === 'home') updateHotwordSaveState();
  }
  /* 面包屑：二级页面显示「运营管理后台 / 图谱管理 / 产业链展示」或「运营管理后台 / 权限管理 / 管理员账号」 */
  function updateBreadcrumb(view) {
    const breadcrumb = $('#adminBreadcrumb');
    if (!breadcrumb) return;
    const parentView = view.startsWith('graph') ? 'graph' : (view === 'account-manage' || view === 'role-manage') ? 'perms' : '';
    const parts = ['<em>运营管理后台</em>'];
    if (parentView) parts.push(`<i>/</i><span>${escapeHtml(groupLabels[parentView])}</span>`);
    parts.push(`<i>/</i><b>${escapeHtml(pageTitles[view] || '')}</b>`);
    breadcrumb.innerHTML = parts.join('');
  }
  /* 二级菜单分组：点击子项会同步展开父级并高亮 */
  const GROUP_VIEWS = { graph: ['graph-display', 'graph-price'], perms: ['account-manage', 'role-manage'] };
  function activateView(view) {
    $$('[data-admin-view]').forEach((item) => item.classList.toggle('is-active', item.dataset.adminView === view));
    $$('.admin-view').forEach((panel) => panel.classList.toggle('is-active', panel.dataset.adminPanel === view));
    Object.entries(GROUP_VIEWS).forEach(([group, views]) => {
      const parent = $('#adminNav').querySelector(`[data-nav-group="${group}"]`);
      const sub = $(`#${group}SubNav`);
      const active = views.includes(view);
      if (!parent) return;
      parent.classList.toggle('is-active', active);
      // 进入分组下的任一页面时自动展开二级菜单
      if (active) {
        parent.classList.add('is-open');
        parent.setAttribute('aria-expanded', 'true');
        if (sub) sub.hidden = false;
      }
    });
    $('#adminPageTitle').textContent = pageTitles[view] || '';
    updateBreadcrumb(view);
    const actions = $('#adminPageActions');
    if (actions) { actions.innerHTML = (pageActionRenderers[view] || (() => ''))(); bindPageActions(view); }
    if (view === 'graph-price') renderPriceTable();
    if (view === 'orders') renderOrders();
  }
  $$('[data-admin-view]').forEach((button) => {
    button.addEventListener('click', () => activateView(button.dataset.adminView));
  });
  // 一级导航（图谱管理）：折叠 / 展开二级菜单
  $$('.admin-nav-parent').forEach((button) => {
    button.addEventListener('click', () => {
      const group = button.dataset.navGroup;
      if (!group) return;
      // 已展开则收起；收起时若当前就在该分组，不切换页面，仅折叠
      const sub = $(`#${group}SubNav`);
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      button.classList.toggle('is-open', !expanded);
      if (sub) sub.hidden = expanded;
    });
  });
  // 初始页面动作
  (function initPageActions() {
    activateView('graph-display');
  })();

  /* ============================================================
   * 一、产业图谱管理
   * ============================================================ */
  const INDUSTRY_TYPE_ORDER = ['六大未来产业', '六大新兴支柱产业', '六张网'];

  /* 卡片图标：本地上传图片（压缩为 96×96 PNG dataURL 存入配置） */
  const ICON_MAX_INPUT_SIZE = 5 * 1024 * 1024; // 原始文件上限 5MB
  function iconPreviewHtml(value) {
    if (value && String(value).startsWith('data:image/')) return `<img src="${value}" alt="" />`;
    return '<svg viewBox="0 0 24 24" aria-hidden="true"></svg>';
  }
  function compressIconImage(file) {
    return new Promise((resolve, reject) => {
      if (!/^image\//.test(file.type)) return reject(new Error('请选择图片文件'));
      if (file.size > 5 * 1024 * 1024) return reject(new Error('图片文件不能超过 5MB'));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('图片读取失败'));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error('图片解析失败'));
        image.onload = () => {
          const size = 96;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const scale = Math.max(size / image.width, size / image.height);
          const drawWidth = image.width * scale;
          const drawHeight = image.height * scale;
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(image, (size - drawWidth) / 2, (size - drawHeight) / 2, drawWidth, drawHeight);
          resolve(canvas.toDataURL('image/png'));
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function iconCellHtml(name, value, kind) {
    const hasIcon = Boolean(value && String(value).startsWith('data:image/'));
    return `<span class="admin-icon-cell" data-icon-cell="${escapeHtml(name)}" data-icon-kind="${kind}">
      <span class="admin-icon-preview">${iconPreviewHtml(value)}</span>
      <button type="button" class="admin-btn admin-btn-mini" data-icon-upload="${escapeHtml(name)}">上传</button>
      ${hasIcon ? `<button type="button" class="admin-btn admin-btn-mini admin-btn-plain" data-icon-clear="${escapeHtml(name)}" title="清除图标">清除</button>` : ''}
      <input type="file" accept="image/*" hidden data-icon-file="${escapeHtml(name)}" />
    </span>`;
  }
  function bindIconCells(root, kind) {
    $$(`[data-icon-kind="${kind}"]`, root).forEach((cell) => {
      const name = cell.dataset.iconCell;
      const fileInput = $('input[type="file"]', cell);
      $('[data-icon-upload]', cell).addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', async () => {
        const file = fileInput.files && fileInput.files[0];
        fileInput.value = '';
        if (!file) return;
        try {
          graphConfig.chainIcon[name] = await compressIconImage(file);
          updateGraphSaveState();
          renderGraphTables();
          if (kind === 'dialog' && groupChainsLayer.classList.contains('is-open')) renderGroupChainsDialog();
          toast('图标已上传，点击「保存」后生效');
        } catch (error) {
          toast(error.message || '图片处理失败');
        }
      });
      const clear = $('[data-icon-clear]', cell);
      if (clear) {
        clear.addEventListener('click', () => {
          delete graphConfig.chainIcon[name];
          updateGraphSaveState();
          renderGraphTables();
          if (kind === 'dialog' && groupChainsLayer.classList.contains('is-open')) renderGroupChainsDialog();
          toast('已清除图标，点击「保存」后生效');
        });
      }
    });
  }
  // 默认分组数据（与前端图谱页一致的顺序：三大体系 + 21 大类）
  const nationalCatalog = typeof nationalIndustryCatalog !== 'undefined' ? nationalIndustryCatalog : [];
  const categoryData = typeof industryCategoryGroups !== 'undefined' ? industryCategoryGroups : [];
  const defaultGroups = (() => {
    const groups = INDUSTRY_TYPE_ORDER.map((type) => ({ value: type, label: type, kind: 'system', chains: [] }));
    nationalCatalog.forEach((entry) => {
      const group = groups.find((item) => item.value === entry.type);
      if (group && !group.chains.includes(entry.name)) group.chains.push(entry.name);
    });
    categoryData.forEach((category) => {
      groups.push({ value: category.name, label: category.name, kind: 'category', chains: [...new Set(category.chains)] });
    });
    return groups;
  })();

  // 某分类当前的链顺序（未配置过时用默认顺序）
  function chainOrderOf(group) {
    const configured = graphConfig.chainOrder[group.value];
    if (Array.isArray(configured) && configured.length) {
      // 已删除/新增的链并入列表尾部
      return [...configured.filter((name) => group.chains.includes(name)), ...group.chains.filter((name) => !configured.includes(name))];
    }
    return [...group.chains];
  }

  function moveChain(group, name, offset) {
    const order = chainOrderOf(group);
    const index = order.indexOf(name);
    const target = index + offset;
    if (index === -1 || target < 0 || target >= order.length) return;
    order.splice(target, 0, order.splice(index, 1)[0]);
    graphConfig.chainOrder[group.value] = order;
    updateGraphSaveState();
    renderGraphTables();
  }

  // 分类顺序规范化：三大产业体系固定占据前 3 位（内部可互换），其余分类排在其后
  function orderedGroupValues() {
    const configured = Array.isArray(graphConfig.groupOrder) && graphConfig.groupOrder.length
      ? [...graphConfig.groupOrder.filter((v) => defaultGroups.some((g) => g.value === v)), ...defaultGroups.filter((g) => !graphConfig.groupOrder.includes(g.value)).map((g) => g.value)]
      : defaultGroups.map((g) => g.value);
    // 三大产业体系在前 3 位，但内部顺序尊重配置（未配置的体系排在已配置之后）
    const systemValues = [
      ...configured.filter((value) => INDUSTRY_TYPE_ORDER.includes(value)),
      ...INDUSTRY_TYPE_ORDER.filter((value) => !configured.includes(value)),
    ];
    const restValues = configured.filter((value) => !INDUSTRY_TYPE_ORDER.includes(value));
    return [...systemValues, ...restValues];
  }
  function isSystemGroup(value) { return INDUSTRY_TYPE_ORDER.includes(value); }

  function moveGroup(value, offset) {
    const order = orderedGroupValues();
    const index = order.indexOf(value);
    const target = index + offset;
    if (index === -1 || target < 0 || target >= order.length) return;
    // 三大产业体系限定在前 3 位互换；其他分类只能在第 4 位及以后
    if (isSystemGroup(value) && target > INDUSTRY_TYPE_ORDER.length - 1) { toast('三大产业体系固定在前 3 位，不能与其他分类互换'); return; }
    if (!isSystemGroup(value) && target < INDUSTRY_TYPE_ORDER.length) { toast('三大产业体系固定在前 3 位，其他分类不能排到其前面'); return; }
    order.splice(target, 0, order.splice(index, 1)[0]);
    graphConfig.groupOrder = order;
    updateGraphSaveState();
    renderGraphTables();
  }

  // 扁平表格渲染：分类顺序表 + 产业链卡片维护表（无分组大卡片）
  // minIndex/maxIndex 限定可移动范围（不传则按首尾判断）
  function orderBtns(kind, groupValue, name, index, total, minIndex, maxIndex) {
    const min = Number.isInteger(minIndex) ? minIndex : 0;
    const max = Number.isInteger(maxIndex) ? maxIndex : total - 1;
    return `<span class="admin-cell-actions">
      <button type="button" class="admin-row-btn" title="上移" data-${kind}-move="up" data-group="${escapeHtml(groupValue)}" data-name="${escapeHtml(name || '')}" ${index <= min ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
      <button type="button" class="admin-row-btn" title="下移" data-${kind}-move="down" data-group="${escapeHtml(groupValue)}" data-name="${escapeHtml(name || '')}" ${index >= max ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg></button>
    </span>`;
  }

  function renderGraphTables() {
    // 组顺序：三大产业体系固定前 3 位
    const orderedGroups = orderedGroupValues().map((value) => defaultGroups.find((group) => group.value === value)).filter(Boolean);
    const systemCount = INDUSTRY_TYPE_ORDER.length;

    // 分类顺序表：序号 / 分类名称 / 产业链管理(数字+管理图标) / 可见性(开关) / 操作(上移、下移)
    $('#groupTableBody').innerHTML = orderedGroups.map((group, groupIndex) => {
      const hiddenGroup = (graphConfig.hiddenGroups || []).includes(group.value);
      const isSystem = isSystemGroup(group.value);
      // 三大体系只能在 0~2 区间移动，其他分类只能在 systemCount~末尾
      const minIndex = isSystem ? 0 : systemCount;
      const maxIndex = isSystem ? systemCount - 1 : orderedGroups.length - 1;
      return `<tr class="${hiddenGroup ? 'admin-chain-hidden' : ''}">
        <td class="td-sub">${groupIndex + 1}</td>
        <td><strong>${escapeHtml(group.label)}</strong>${isSystem ? '<span class="admin-group-badge">产业体系</span>' : ''}</td>
        <td><span class="admin-count-num">${group.chains.length}</span> 条 <button type="button" class="admin-row-btn" title="管理产业链" data-group-manage="${escapeHtml(group.value)}"><svg viewBox="0 0 24 24"><path d="M4 6h10M4 12h10M4 18h10"/><circle cx="18" cy="6" r="1.6"/><circle cx="18" cy="12" r="1.6"/><circle cx="18" cy="18" r="1.6"/></svg></button></td>
        <td>
          <label class="admin-switch"><input type="checkbox" data-group-visible-switch="${escapeHtml(group.value)}" ${hiddenGroup ? '' : 'checked'} /><i></i></label>
          <span class="admin-switch-label" data-group-switch-label="${escapeHtml(group.value)}">${hiddenGroup ? '隐藏' : '显示'}</span>
        </td>
        <td>${orderBtns('group', group.value, '', groupIndex, orderedGroups.length, minIndex, maxIndex)}</td>
      </tr>`;
    }).join('');

    // 图谱列表（按分类顺序展开为扁平行，仅展示顺序、不提供排序操作）
    let chainSeq = 0;
    $('#chainTableBody').innerHTML = orderedGroups.map((group) => {
      const order = chainOrderOf(group);
      return order.map((name) => {
        chainSeq += 1;
        const hidden = graphConfig.hiddenChains.includes(name);
        const iconId = graphConfig.chainIcon[name] || '';
        const isHot = (graphConfig.chainHot[name] || []).length > 0;
        return `<tr class="${hidden ? 'admin-chain-hidden' : ''}">
          <td class="td-sub">${chainSeq}</td>
          <td><span class="admin-chain-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span></td>
          <td class="td-sub">${escapeHtml(group.label)}</td>
          <td>
            ${iconCellHtml(name, iconId, 'main')}
          </td>
          <td>
            <label class="admin-switch"><input type="checkbox" data-hot-switch="${escapeHtml(name)}" ${isHot ? 'checked' : ''} /><i></i></label>
            <span class="admin-switch-label" data-hot-switch-label="${escapeHtml(name)}">${isHot ? '热门' : '常规'}</span>
          </td>
          <td>
            <label class="admin-switch"><input type="checkbox" data-visible-switch="${escapeHtml(name)}" ${hidden ? '' : 'checked'} /><i></i></label>
            <span class="admin-switch-label" data-switch-label="${escapeHtml(name)}">${hidden ? '隐藏' : '显示'}</span>
          </td>
        </tr>`;
      }).join('');
    }).join('');
    bindGraphEvents();
  }

  // 图谱管理页签切换：分类列表 / 图谱列表
  $$('#graphTabs .admin-tab').forEach((button) => {
    button.addEventListener('click', () => {
      $$('#graphTabs .admin-tab').forEach((item) => item.classList.toggle('is-active', item === button));
      const tab = button.dataset.graphTab;
      $('#graphGroupsBlock').hidden = tab !== 'groups';
      $('#graphChainsBlock').hidden = tab !== 'chains';
    });
  });

  function bindGraphEvents() {
    const chainBody = $('#chainTableBody');
    // 分类排序
    $$('[data-group-move]', $('#groupTableBody')).forEach((button) => {
      button.addEventListener('click', () => moveGroup(button.dataset.group, button.dataset.groupMove === 'up' ? -1 : 1));
    });
    // 分类可见性开关（整组对前端隐藏）
    $$('[data-group-visible-switch]', $('#groupTableBody')).forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        const value = checkbox.dataset.groupVisibleSwitch;
        const list = graphConfig.hiddenGroups || (graphConfig.hiddenGroups = []);
        const hidden = !checkbox.checked;
        if (hidden && !list.includes(value)) list.push(value);
        if (!hidden) {
          const index = list.indexOf(value);
          if (index !== -1) list.splice(index, 1);
        }
        updateGraphSaveState();
        const row = checkbox.closest('tr');
        if (row) row.classList.toggle('admin-chain-hidden', hidden);
        const label = $(`[data-group-switch-label="${CSS.escape(value)}"]`, $('#groupTableBody'));
        if (label) label.textContent = hidden ? '隐藏' : '显示';
      });
    });
    // 分类产业链管理弹窗
    $$('[data-group-manage]', $('#groupTableBody')).forEach((button) => {
      button.addEventListener('click', () => openGroupChainsDialog(button.dataset.groupManage));
    });
    // 图标上传（本地图片）
    bindIconCells(chainBody, 'main');
    // 热门开关（与弹窗、前台热门角标共用 chainHot 数据：有标签即热门）
    $$('[data-hot-switch]', chainBody).forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        const name = checkbox.dataset.hotSwitch;
        if (checkbox.checked) graphConfig.chainHot[name] = ['热门'];
        else delete graphConfig.chainHot[name];
        updateGraphSaveState();
        const label = $(`[data-hot-switch-label="${CSS.escape(name)}"]`, chainBody);
        if (label) label.textContent = checkbox.checked ? '热门' : '常规';
      });
    });
    // 展示 / 隐藏
    $$('[data-visible-switch]', chainBody).forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        const name = checkbox.dataset.visibleSwitch;
        const hidden = !checkbox.checked;
        const list = graphConfig.hiddenChains;
        if (hidden && !list.includes(name)) list.push(name);
        if (!hidden) {
          const index = list.indexOf(name);
          if (index !== -1) list.splice(index, 1);
        }
        updateGraphSaveState();
        const row = checkbox.closest('tr');
        if (row) row.classList.toggle('admin-chain-hidden', hidden);
        const label = $(`[data-switch-label="${CSS.escape(name)}"]`, chainBody);
        if (label) label.textContent = hidden ? '隐藏' : '显示';
      });
    });
  }

  /* 分类产业链管理弹窗：序号 / 链名 / 图标 / 可见性 / 操作 */
  const groupChainsLayer = $('#groupChainsDialogLayer');
  let groupChainsCurrent = '';
  function renderGroupChainsDialog() {
    const group = defaultGroups.find((item) => item.value === groupChainsCurrent);
    if (!group) return;
    const order = chainOrderOf(group);
    $('#groupChainsDialogTitle').textContent = `「${group.label}」产业链管理（${order.length} 条）`;
    $('#groupChainsList').innerHTML = order.map((name, index) => {
      const hidden = graphConfig.hiddenChains.includes(name);
      const iconId = graphConfig.chainIcon[name] || '';
      const isHot = (graphConfig.chainHot[name] || []).length > 0;
      return `<tr class="${hidden ? 'admin-chain-hidden' : ''}">
        <td class="td-sub">${index + 1}</td>
        <td><span class="admin-chain-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span></td>
        <td>
          ${iconCellHtml(name, iconId, 'dialog')}
        </td>
        <td>
          <label class="admin-switch"><input type="checkbox" data-dialog-visible="${escapeHtml(name)}" ${hidden ? '' : 'checked'} /><i></i></label>
          <span class="admin-switch-label" data-dialog-visible-label="${escapeHtml(name)}">${hidden ? '隐藏' : '显示'}</span>
        </td>
        <td>
          <label class="admin-switch"><input type="checkbox" data-dialog-hot="${escapeHtml(name)}" ${isHot ? 'checked' : ''} /><i></i></label>
          <span class="admin-switch-label" data-dialog-hot-label="${escapeHtml(name)}">${isHot ? '热门' : '常规'}</span>
        </td>
        <td>${orderBtns('dialogchain', group.value, name, index, order.length)}</td>
      </tr>`;
    }).join('');
    const dialogBody = $('#groupChainsList');
    // 上移 / 下移
    $$('[data-dialogchain-move]', dialogBody).forEach((button) => {
      button.addEventListener('click', () => {
        moveChain(group, button.dataset.name, button.dataset.dialogchainMove === 'up' ? -1 : 1);
        renderGroupChainsDialog();
      });
    });
    // 图标上传（本地图片）
    bindIconCells(dialogBody, 'dialog');
    // 可见性开关
    $$('[data-dialog-visible]', dialogBody).forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        const name = checkbox.dataset.dialogVisible;
        const hidden = !checkbox.checked;
        const list = graphConfig.hiddenChains;
        if (hidden && !list.includes(name)) list.push(name);
        if (!hidden) {
          const index = list.indexOf(name);
          if (index !== -1) list.splice(index, 1);
        }
        updateGraphSaveState();
        const row = checkbox.closest('tr');
        if (row) row.classList.toggle('admin-chain-hidden', hidden);
        const label = $(`[data-dialog-visible-label="${CSS.escape(name)}"]`, dialogBody);
        if (label) label.textContent = hidden ? '隐藏' : '显示';
        renderGraphTables();
      });
    });
    // 热门标签开关（与主表热门开关、前台热门角标共用 chainHot 数据：有标签即热门）
    $$('[data-dialog-hot]', dialogBody).forEach((checkbox) => {
      checkbox.addEventListener('change', () => {
        const name = checkbox.dataset.dialogHot;
        if (checkbox.checked) graphConfig.chainHot[name] = ['热门'];
        else delete graphConfig.chainHot[name];
        updateGraphSaveState();
        const label = $(`[data-dialog-hot-label="${CSS.escape(name)}"]`, dialogBody);
        if (label) label.textContent = checkbox.checked ? '热门' : '常规';
        renderGraphTables();
      });
    });
  }
  let groupChainsBackup = null; // 打开弹窗时的配置快照，用于「取消」回滚
  function openGroupChainsDialog(value) {
    groupChainsCurrent = value;
    groupChainsBackup = JSON.parse(JSON.stringify(graphConfig));
    renderGroupChainsDialog();
    groupChainsLayer.classList.add('is-open');
    groupChainsLayer.setAttribute('aria-hidden', 'false');
  }
  function closeGroupChainsDialog() {
    groupChainsLayer.classList.remove('is-open');
    groupChainsLayer.setAttribute('aria-hidden', 'true');
    renderGraphTables();
  }
  // 取消：回滚到打开弹窗前的状态
  function cancelGroupChainsDialog() {
    if (groupChainsBackup) {
      graphConfig = JSON.parse(JSON.stringify(groupChainsBackup));
      groupChainsBackup = null;
      updateGraphSaveState();
      toast('已取消本次修改');
    }
    closeGroupChainsDialog();
  }
  // 保存：保留本次弹窗内的修改（仍需主页面右上角「保存」发布）
  function saveGroupChainsDialog() {
    groupChainsBackup = null;
    closeGroupChainsDialog();
    toast('修改已保留，点击右上角「保存」后发布生效');
  }
  $('#groupChainsDialogClose').addEventListener('click', cancelGroupChainsDialog);
  $('#groupChainsDialogCancel').addEventListener('click', cancelGroupChainsDialog);
  $('#groupChainsDialogSave').addEventListener('click', saveGroupChainsDialog);
  groupChainsLayer.addEventListener('click', (event) => { if (event.target === groupChainsLayer) cancelGroupChainsDialog(); });

  renderGraphTables();

  /* ============================================================
   * 二、首页管理（热门搜索词）
   * ============================================================ */
  const DEFAULT_HOT_WORDS = ['集成电路', '航空航天', '量子科技', '生物制造', '具身智能', '低空经济'];
  let hotWords = (() => {
    const config = readJson(HOTSEARCH_KEY, null);
    return config && Array.isArray(config.words) && config.words.length ? [...config.words] : [...DEFAULT_HOT_WORDS];
  })();
  // 草稿模式：编辑只改 hotWords（草稿），点右上角「保存」才发布
  let savedHotWords = JSON.stringify(hotWords);
  function isHotwordDraftDirty() { return JSON.stringify(hotWords) !== savedHotWords; }
  function updateHotwordSaveState() {
    const button = $('#hotwordSave');
    if (!button) return;
    const dirty = isHotwordDraftDirty();
    button.disabled = !dirty;
    button.title = dirty ? '有未保存的修改' : '';
  }

  function renderHotwords() {
    const tbody = $('#hotwordTableBody');
    tbody.innerHTML = hotWords.length ? hotWords.map((word, index) => `
      <tr>
        <td class="td-sub">${index + 1}</td>
        <td><span class="admin-chain-name" title="${escapeHtml(word)}">${escapeHtml(word)}</span></td>
        <td><span class="admin-cell-actions">
          ${orderBtns('hotword', '', word, index, hotWords.length)}
          <button type="button" class="admin-row-btn is-warn" title="删除" data-hotword-remove="${index}"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/></svg></button>
        </span></td>
      </tr>`).join('') : '<tr><td colspan="3" class="admin-empty">暂无热门搜索词，请在下方添加</td></tr>';
    $$('[data-hotword-move]', tbody).forEach((button) => {
      button.addEventListener('click', () => {
        const index = hotWords.indexOf(button.dataset.name);
        const target = index + (button.dataset.hotwordMove === 'up' ? -1 : 1);
        if (index === -1 || target < 0 || target >= hotWords.length) return;
        hotWords.splice(target, 0, hotWords.splice(index, 1)[0]);
        updateHotwordSaveState();
        renderHotwords();
      });
    });
    $$('[data-hotword-remove]', tbody).forEach((button) => {
      button.addEventListener('click', () => {
        hotWords.splice(Number(button.dataset.hotwordRemove), 1);
        updateHotwordSaveState();
        renderHotwords();
      });
    });
  }
  renderHotwords();

  $('#hotwordAdd').addEventListener('click', () => {
    const input = $('#hotwordInput');
    const value = input.value.trim();
    if (!value) return toast('请输入热门搜索词');
    if (hotWords.includes(value)) return toast('该热词已存在');
    if (hotWords.length >= 10) return toast('最多配置 10 个热门搜索词');
    hotWords.push(value);
    input.value = '';
    updateHotwordSaveState();
    renderHotwords();
  });
  $('#hotwordInput').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); $('#hotwordAdd').click(); }
  });
  function saveHotWords() {
    if (!isHotwordDraftDirty()) return;
    if (!hotWords.length) return toast('请至少保留一个热门搜索词');
    writeJson(HOTSEARCH_KEY, { words: [...hotWords], updatedAt: new Date().toISOString() });
    savedHotWords = JSON.stringify(hotWords);
    updateHotwordSaveState();
    toast('已保存，前端首页热门搜索生效');
  }
  /* ============================================================
   * 三、用户管理
   * ============================================================ */
  // 演示种子数据（chainOpenedAt 记录各产业链开通时间）
  const seedUsers = () => ({
    '13800001111': { type: 'registered', status: 'active', createdAt: '2026-10-21T09:20:00+08:00', lastLoginAt: '2026-11-14T10:05:00+08:00' },
    '13911112222': { type: 'paid', status: 'active', chains: ['集成电路', '生物医药'], chainOpenedAt: { '集成电路': '2026-09-02T16:00:00+08:00', '生物医药': '2026-10-11T10:20:00+08:00' }, createdAt: '2026-09-02T15:40:00+08:00', lastLoginAt: '2026-11-15T16:22:00+08:00' },
    '13722223333': { type: 'paid', status: 'disabled', chains: ['航空航天'], chainOpenedAt: { '航空航天': '2026-10-30T14:00:00+08:00' }, createdAt: '2026-10-30T11:12:00+08:00', lastLoginAt: '2026-11-12T09:47:00+08:00' },
    '13633334444': { type: 'registered', status: 'active', username: 'zhangsan2026', createdAt: '2026-11-05T14:08:00+08:00', lastLoginAt: '2026-11-15T20:31:00+08:00' },
    '13566667777': { type: 'paid', status: 'active', username: 'lily_wu', chains: ['集成电路'], chainOpenedAt: { '集成电路': '2026-11-01T09:30:00+08:00' }, createdAt: '2026-11-01T09:12:00+08:00', lastLoginAt: '2026-11-16T08:45:00+08:00' },
    '13455556666': { type: 'registered', status: 'disabled', username: 'demo_user', createdAt: '2026-10-12T18:26:00+08:00', lastLoginAt: '2026-10-19T11:02:00+08:00' }
  });
  let users = readJson(USERS_KEY, {});
  const usersSeedVersion = readJson(USERS_SEED_VERSION_KEY, '');
  if (!Object.keys(users).length || usersSeedVersion !== USERS_SEED_VERSION) {
    users = seedUsers();
    writeJson(USERS_KEY, users);
    writeJson(USERS_SEED_VERSION_KEY, USERS_SEED_VERSION);
    // 用户数据重置后，试用数据版本号也清掉，让 ensureTrialData 重新播种
    localStorage.removeItem(TRIAL_SEED_VERSION_KEY);
  }
  ensureTrialData(); // 试用申请 / 试用服务数据：首次初始化并兼容历史数据

  function saveUsers() { writeJson(USERS_KEY, users); }

  /* 用户ID：格式 U + 6 位数字，按注册时间先后连续编号（注册越早编号越小），持久化在 record.uid */
  function ensureUserIds() {
    const ordered = Object.keys(users).sort((a, b) => {
      const diff = String(users[a].createdAt || '').localeCompare(String(users[b].createdAt || ''));
      return diff || a.localeCompare(b);
    });
    let changed = false;
    ordered.forEach((phone, index) => {
      const uid = `U${100001 + index}`;
      if (users[phone].uid !== uid) {
        users[phone].uid = uid;
        changed = true;
      }
    });
    if (changed) saveUsers();
    return users;
  }
  const userUid = (phone) => String((users[phone] || {}).uid || '') || '—';
  ensureUserIds();

  const USER_PAGE_SIZE = 10;
  let userSearchText = '';
  let userRegStart = '';
  let userRegEnd = '';
  let userLoginStart = '';
  let userLoginEnd = '';
  let userServiceFilter = '';
  let userTypeFilter = '';
  let userPage = 1;
  const userSelection = new Set();

  const userChainList = (record) => (Array.isArray(record.chains) ? record.chains : []);
  const userStatus = (record) => (record.status === 'disabled' ? 'disabled' : 'active');

  function filteredPhones() {
    const list = Object.keys(users).filter((phone) => {
      const record = users[phone];
      if (userSearchText && !(phone.includes(userSearchText) || String(record.username || '').toLowerCase().includes(userSearchText))) return false;
      const created = String(record.createdAt || '').slice(0, 10);
      if (userRegStart && (!created || created < userRegStart)) return false;
      if (userRegEnd && (!created || created > userRegEnd)) return false;
      const loginDay = String(record.lastLoginAt || '').slice(0, 10);
      if (userLoginStart && (!loginDay || loginDay < userLoginStart)) return false;
      if (userLoginEnd && (!loginDay || loginDay > userLoginEnd)) return false;
      // 按「已开通服务」筛选：保留开通了指定服务的用户
      if (userServiceFilter && !userChainList(record).includes(userServiceFilter)) return false;
      // 按「账号类型」筛选
      if (userTypeFilter && accountType(record) !== userTypeFilter) return false;
      return true;
    });
    const byUid = (a, b) => String(users[a].uid || '').localeCompare(String(users[b].uid || ''));
    list.sort(byUid);
    // 注册时间 / 最近登录两列互斥排序
    const regActive = tableSortState['user-reg'] !== 'default';
    const loginActive = tableSortState['user-login'] !== 'default';
    if (regActive || loginActive) {
      const key = loginActive ? 'user-login' : 'user-reg';
      const field = loginActive ? 'lastLoginAt' : 'createdAt';
      const dir = sortDirection(key);
      list.sort((a, b) => dir * String(users[a][field] || '').localeCompare(String(users[b][field] || '')) || byUid(a, b));
    }
    return list;
  }

  function renderUsers() {
    const tbody = $('#userTableBody');
    const phones = filteredPhones();
    const totalPages = Math.max(1, Math.ceil(phones.length / USER_PAGE_SIZE));
    if (userPage > totalPages) userPage = totalPages;
    const pagePhones = phones.slice((userPage - 1) * USER_PAGE_SIZE, userPage * USER_PAGE_SIZE);
    const visiblePhones = new Set(phones);
    [...userSelection].forEach((value) => { if (!visiblePhones.has(value)) userSelection.delete(value); });
    $('#userEmpty').hidden = phones.length > 0;
    tbody.innerHTML = pagePhones.map((phone) => {
      const record = users[phone];
      const chains = userChainList(record);
      const disabled = userStatus(record) === 'disabled';
      const serviceHtml = `<button type="button" class="admin-count-link${chains.length ? '' : ' is-zero'}" data-user-service="${escapeHtml(phone)}" title="查看并管理已开通产业链"><svg viewBox="0 0 24 24"><path d="M10 14a4.5 4.5 0 0 0 6.36.36l3-3a4.5 4.5 0 0 0-6.36-6.36l-1.7 1.7"/><path d="M14 10a4.5 4.5 0 0 0-6.36-.36l-3 3a4.5 4.5 0 0 0 6.36 6.36l1.7-1.7"/></svg>${chains.length} 个</button>`;
      return `<tr>
        <td class="th-check"><input type="checkbox" class="admin-check" data-user-check="${escapeHtml(phone)}" ${userSelection.has(phone) ? 'checked' : ''} aria-label="选择用户${escapeHtml(phone)}" /></td>
        <td class="td-sub">${escapeHtml(userUid(phone))}</td>
        <td>${escapeHtml(phone)}</td>
        <td>${record.username ? escapeHtml(record.username) : '<span class="td-sub">未设置</span>'}</td>
        <td>${accountTypeHtml(record)}</td>
        <td class="td-trial">${trialStatusHtml(phone)}</td>
        <td>${serviceHtml}</td>
        <td class="td-sub td-time">${fmtDate(record.createdAt)}</td>
        <td class="td-sub td-time">${record.lastLoginAt ? fmtDate(record.lastLoginAt) : '<span class="td-sub">从未登录</span>'}</td>
        <td><span class="admin-badge ${disabled ? 'disabled' : 'ok'}">${disabled ? '停用' : '正常'}</span></td>
        <td><span class="admin-cell-actions">
          <button type="button" class="admin-row-btn" title="查看用户详情" data-user-detail="${escapeHtml(phone)}"><svg viewBox="0 0 24 24"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/></svg></button>
          <button type="button" class="admin-row-btn is-warn" title="密码重置" data-user-pwd="${escapeHtml(phone)}"><svg viewBox="0 0 24 24"><circle cx="7.5" cy="16.5" r="3.5"/><path d="M10 14 20 4"/><path d="M15.5 5.5 18 8"/></svg></button>
          <button type="button" class="admin-row-btn${disabled ? '' : ' is-danger'}" title="${disabled ? '启用账号' : '停用账号'}" data-user-status="${escapeHtml(phone)}"><svg viewBox="0 0 24 24">${disabled ? '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 5-5"/>' : '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>'}</svg></button>
        </span></td>
      </tr>`;
    }).join('');

    renderUserPager(phones.length, totalPages);

    $$('[data-user-trial]', tbody).forEach((button) => {
      button.addEventListener('click', () => openTrialDialog(button.dataset.userTrial));
    });
    $$('[data-user-service]', tbody).forEach((button) => {
      button.addEventListener('click', () => openServiceDialog(button.dataset.userService));
    });
    $$('[data-user-detail]', tbody).forEach((button) => {
      button.addEventListener('click', () => openUserDetail(button.dataset.userDetail));
    });
    $$('[data-user-pwd]', tbody).forEach((button) => {
      button.addEventListener('click', () => openPwdResetDialog(button.dataset.userPwd));
    });
    $$('[data-user-status]', tbody).forEach((button) => {
      button.addEventListener('click', () => {
        const phone = button.dataset.userStatus;
        const record = users[phone];
        if (userStatus(record) === 'disabled') {
          record.status = 'active';
          toast(`${phone} 已启用，可正常登录使用`);
        } else {
          record.status = 'disabled';
          toast(`${phone} 已停用，停用后将无法登录前台`);
        }
        saveUsers();
        syncFrontUser(phone);
        renderUsers();
      });
    });
    $$('[data-user-check]', tbody).forEach((box) => {
      box.addEventListener('change', () => {
        if (box.checked) userSelection.add(box.dataset.userCheck);
        else userSelection.delete(box.dataset.userCheck);
        updateUserBatchButtons();
        updateUserCheckAll();
      });
    });
    updateUserBatchButtons();
    updateUserCheckAll();
  }

  /* ============================================================
   * 试用服务：状态变更 / 申请审核 / 管理员开通（用户管理列表共用）
   * 数据结构：record.trialApplications[]、record.trialServices[]
   * 试用状态（重要程度从高到低）：
   *   申请中 → 存在待处理的试用申请（即使同时有生效中服务，也优先显示申请中）
   *   试用中 → 无待处理申请，且存在生效中的试用服务
   *   已结束 → 无待处理申请，有申请/试用历史，但试用服务均已结束
   *   未试用 → 试用申请与试用服务列表均为空
   * ============================================================ */
  const TRIAL_STATE_TEXT = { pending: '申请中', active: '试用中', ended: '已结束', none: '未试用' };
  function trialApps(record) {
    if (!record) return [];
    if (!Array.isArray(record.trialApplications)) record.trialApplications = [];
    return record.trialApplications;
  }
  function trialServices(record) {
    if (!record) return [];
    if (!Array.isArray(record.trialServices)) record.trialServices = [];
    return record.trialServices;
  }
  const trialId = () => `tr${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const trialActive = (service) => {
    const start = new Date(service.startAt).getTime();
    const end = new Date(service.endAt).getTime();
    return Number.isFinite(end) && end > Date.now() && (!Number.isFinite(start) || start <= Date.now());
  };
  function ensureTrialData() {
    const now = Date.now();
    const day = 86400000;
    const offset = (days) => new Date(now + days * day).toISOString();
    // 完整字段的模拟申请：申请人 / 电话 / 公司 / 行业 / 应用场景，便于后台两页签完整展示
    const app = (id, phone, applicant, company, industry, scene, daysAgo, status, chain) => ({
      id, name: chain, appliedAt: offset(daysAgo), status,
      applicant, phone, company, industry, scene,
      note: `${company} · ${scene}`
    });
    const svc = (id, chain, startAgo, days, note, applicationId) => ({
      id, name: chain, startAt: offset(startAgo), endAt: offset(startAgo + days),
      openedAt: offset(startAgo), note, applicationId
    });
    const seeds = {
      '13800001111': {
        apps: [
          app('ta-seed-1', '13800001111', '王建国', '北京云图科技有限公司', '信息技术', '用于低空航线规划与空域管理的数据支撑。', -2, 'pending', '低空经济'),
          app('ta-seed-2', '13800001111', '王建国', '北京云图科技有限公司', '信息技术', '评估人工智能在图像识别场景中的应用价值。', -1, 'pending', '人工智能')
        ],
        services: [
          svc('ts-seed-1', '量子科技', -12, 20, '管理员开通 20 天试用', ''),
          svc('ts-seed-2', '集成电路', -45, 15, '15 天试用已结束', '')
        ]
      },
      '13911112222': {
        apps: [
          app('ta-seed-3', '13911112222', '李明', '上海瀚海信息科技有限公司', '软件与信息服务', '用于招商线索挖掘，需要完整的产业链上下游数据。', -6, 'approved', '集成电路'),
          app('ta-seed-4', '13911112222', '李明', '上海瀚海信息科技有限公司', '软件与信息服务', '对比分析新型储能产业链的竞争格局。', -2, 'pending', '新型储能')
        ],
        services: [
          svc('ts-seed-3', '集成电路', -5, 14, '管理员开通 14 天试用', 'ta-seed-3'),
          svc('ts-seed-4', '生物医药', -20, 10, '10 天试用已结束', '')
        ]
      },
      '13722223333': {
        apps: [
          app('ta-seed-5', '13722223333', '赵敏', '广州天翼航空科技有限公司', '航空航天', '用于航空零部件供应商画像分析。', -8, 'approved', '航空航天')
        ],
        services: [
          svc('ts-seed-5', '低空经济', -1, 7, '管理员开通 7 天试用', ''),
          svc('ts-seed-6', '航空航天', -30, 12, '12 天试用已结束', 'ta-seed-5')
        ]
      },
      '13633334444': {
        apps: [
          app('ta-seed-6', '13633334444', '张伟', '深圳智造未来科技有限公司', '智能制造', '希望试用 1 个月，评估产业链数据能力。', -3, 'pending', '智能机器人'),
          app('ta-seed-7', '13633334444', '张伟', '深圳智造未来科技有限公司', '智能制造', '用于高端装备市场的竞品分析。', -1, 'rejected', '高端装备')
        ],
        services: []
      },
      '13566667777': {
        apps: [
          app('ta-seed-8', '13566667777', '吴晓莉', '杭州绿能科技有限公司', '新能源', '需要光伏产业链的价格与产能数据。', -45, 'approved', '光伏')
        ],
        services: [
          svc('ts-seed-7', '集成电路', -40, 20, '20 天试用已结束', ''),
          svc('ts-seed-8', '光伏', -44, 10, '10 天试用已结束', 'ta-seed-8')
        ]
      },
      '13455556666': {
        apps: [],
        services: []
      }
    };
    // 前台注册的新用户：按手机号确定性生成模拟数据，覆盖四种试用状态，避免后台全是「未试用」
    const autoProfiles = [
      { name: '刘洋', company: '北京星辰科技有限公司', industry: '信息技术', scene: '用于产业链竞争格局分析与招商线索挖掘。' },
      { name: '陈静', company: '上海瀚宇数据服务有限公司', industry: '软件与信息服务', scene: '评估目标产业上下游供应链的稳定性。' },
      { name: '杨帆', company: '广州云启智能科技有限公司', industry: '智能制造', scene: '希望试用产业链图谱，用于市场调研与竞品分析。' },
      { name: '黄磊', company: '深圳前海绿能科技有限公司', industry: '新能源', scene: '用于新型储能产业的项目可行性研究。' },
      { name: '周婷', company: '杭州数创信息科技有限公司', industry: '信息技术', scene: '了解产业链结构，支撑投资决策。' },
      { name: '吴刚', company: '成都天工智造有限公司', industry: '高端装备', scene: '用于高端装备产业链的供应商画像分析。' }
    ];
    const autoChains = ['集成电路', '人工智能', '生物医药', '低空经济', '新型储能', '智能机器人', '量子科技', '光伏', '航空航天', '高端装备'];
    const hashPhone = (phone) => { let h = 0; for (let i = 0; i < phone.length; i += 1) h = (h * 31 + phone.charCodeAt(i)) >>> 0; return h; };
    function autoSeed(phone) {
      const h = hashPhone(phone);
      const profile = autoProfiles[h % autoProfiles.length];
      const chain = autoChains[h % autoChains.length];
      const chain2 = autoChains[(h >>> 3) % autoChains.length];
      const bucket = Number(phone.slice(-2, -1)) % 4; // 0 申请中 / 1 试用中 / 2 已结束 / 3 未试用（按倒数第二位分散状态）
      const apps = [];
      const services = [];
      if (bucket === 0) {
        apps.push(app(`ta-auto-${phone}`, phone, profile.name, profile.company, profile.industry, profile.scene, -3, 'pending', chain));
        if (chain2 !== chain) apps.push(app(`ta-auto2-${phone}`, phone, profile.name, profile.company, profile.industry, profile.scene, -3, 'pending', chain2));
      } else if (bucket === 1) {
        apps.push(app(`ta-auto-${phone}`, phone, profile.name, profile.company, profile.industry, profile.scene, -4, 'approved', chain));
        services.push(svc(`ts-auto-${phone}`, chain, -3, 18, '管理员开通 18 天试用', `ta-auto-${phone}`));
      } else if (bucket === 2) {
        apps.push(app(`ta-auto-${phone}`, phone, profile.name, profile.company, profile.industry, profile.scene, -45, 'approved', chain));
        services.push(svc(`ts-auto-${phone}`, chain, -40, 20, '20 天试用已结束', `ta-auto-${phone}`));
      }
      return { apps, services };
    }
    const version = readJson(TRIAL_SEED_VERSION_KEY, '');
    let changed = false;
    Object.keys(users).forEach((phone) => {
      const record = users[phone];
      if (version !== TRIAL_SEED_VERSION) {
        const seed = seeds[phone] || autoSeed(phone);
        // 保留用户真实提交的申请（非种子 id），仅重置种子数据
        const realApps = (Array.isArray(record.trialApplications) ? record.trialApplications : []).filter((item) => item && !/^(ta-seed|ta-auto)/.test(String(item.id)));
        const realServices = (Array.isArray(record.trialServices) ? record.trialServices : []).filter((item) => item && !/^(ts-seed|ts-auto)/.test(String(item.id)));
        record.trialApplications = [...seed.apps, ...realApps];
        record.trialServices = [...seed.services, ...realServices];
        changed = true;
      } else if (!Array.isArray(record.trialApplications) || !Array.isArray(record.trialServices)) {
        const seed = seeds[phone] || autoSeed(phone);
        if (!Array.isArray(record.trialApplications)) { record.trialApplications = seed.apps.map((item) => ({ ...item })); changed = true; }
        if (!Array.isArray(record.trialServices)) { record.trialServices = seed.services.map((item) => ({ ...item })); changed = true; }
      }
    });
    if (changed) writeJson(USERS_KEY, users);
    if (version !== TRIAL_SEED_VERSION) writeJson(TRIAL_SEED_VERSION_KEY, TRIAL_SEED_VERSION);
  }
  function trialState(record) {
    const apps = trialApps(record);
    const services = trialServices(record);
    // 1) 有待处理的申请 → 申请中（优先级最高）
    if (apps.some((app) => app && app.status === 'pending')) return 'pending';
    // 2) 有生效中的试用服务 → 试用中
    if (services.some(trialActive)) return 'active';
    // 3) 有申请或服务记录，但服务均已结束 → 已结束
    if (services.length || apps.length) return 'ended';
    // 4) 申请与试用服务均为空 → 未试用
    return 'none';
  }
  /* 账号类型（三者互斥，按以下优先级判定）：
   * 1) 已开通服务（chains 非空）→ 收费会员
   * 2) 未开通服务，但试用状态为「试用中 / 已结束」→ 试用用户
   * 3) 其余（申请中 / 未试用）→ 注册用户
   */
  const ACCOUNT_TYPE_TEXT = { paid: '收费会员', trial: '试用用户', registered: '注册用户' };
  function accountType(record) {
    if (!record) return 'registered';
    if (userChainList(record).length) return 'paid';
    const state = trialState(record);
    if (state === 'active' || state === 'ended') return 'trial';
    return 'registered';
  }
  function accountTypeHtml(record) {
    const type = accountType(record);
    return `<span class="admin-badge ${type}">${ACCOUNT_TYPE_TEXT[type]}</span>`;
  }

  function trialStatusHtml(phone) {
    const state = trialState(users[phone]);
    const cls = `trial-${state}`;
    const gear = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.56V21a2 2 0 1 1-4 0v-.04A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1H3a2 2 0 1 1 0-4h.04A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.04A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.04a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.04a1.7 1.7 0 0 0-1.56 1Z"/></svg>';
    return `<span class="admin-trial-cell"><span class="admin-badge ${cls}">${TRIAL_STATE_TEXT[state]}</span><button type="button" class="admin-row-btn" title="查看试用申请与开通服务" data-user-trial="${escapeHtml(phone)}">${gear}</button></span>`;
  }
  const trialPad = (value) => String(value).padStart(2, '0');
  function fmtTrialDateTime(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return `${date.getFullYear()}-${trialPad(date.getMonth() + 1)}-${trialPad(date.getDate())} ${trialPad(date.getHours())}:${trialPad(date.getMinutes())}`;
  }
  function trialInputValue(value) {
    const date = value ? new Date(value) : new Date();
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${trialPad(date.getMonth() + 1)}-${trialPad(date.getDate())}T${trialPad(date.getHours())}:${trialPad(date.getMinutes())}`;
  }
  function trialIsoValue(value) {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toISOString();
  }
  function trialRemainText(service) {
    const diff = new Date(service.endAt).getTime() - Date.now();
    if (!Number.isFinite(diff) || diff <= 0) return '已到期';
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    return days > 0 ? `剩 ${days} 天 ${hours} 小时` : `剩 ${hours} 小时`;
  }
  function trialRemainHtml(service) {
    if (!trialActive(service)) return '<span class="admin-trial-remain is-expired">已到期</span>';
    const diff = new Date(service.endAt).getTime() - Date.now();
    const days = Math.floor(diff / 86400000);
    const cls = days <= 2 ? ' is-soon' : '';
    return `<span class="admin-trial-remain${cls}">${trialRemainText(service)}</span>`;
  }

  const trialLayer = $('#trialDialogLayer');
  const trialOpenLayer = $('#trialOpenDialogLayer');
  const trialEndLayer = $('#trialEndLayer');
  const trialDetailLayer = $('#trialDetailLayer');
  let trialPhone = '';
  let trialTab = 'applications';
  let trialOpenContext = null;
  let trialEndId = '';
  let trialDetailId = '';
  let trialOpenReturnDetail = ''; // 从详情弹窗进入「调整期限」时记录服务 id，关闭后返回详情

  function setTrialTab(tab) {
    trialTab = tab;
    $$('[data-trial-tab]', trialLayer).forEach((button) => {
      const active = button.dataset.trialTab === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    $$('[data-trial-panel]', trialLayer).forEach((panel) => {
      const active = panel.dataset.trialPanel === tab;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    });
  }
  /* ---------- 用户级试用权限角色 ----------
   * 这里选的是「权限管理 · 角色管理 · 前台角色」里的角色，写入用户记录的 trialRole 字段。
   * 前台 front-perms.js 解析角色时优先级：USER_KEY.role > record.role > record.trialRole > 自动识别。
   * 之所以单独开一个字段而不是直接写 record.role：
   *   record.role 是「该用户整体身份」，会覆盖试用身份的自动识别（付费/试用/注册），
   *   而试用权限只应作用于「该用户处于试用期的那几条链」，到期后自动失效、不残留。
   * 因此 trialRole 只在 isTrialChain() 为真的链上生效，其余链仍走原有口径。 */
  // 内置试用角色名：与 front-perms.js 的 TRIAL_ROLE_NAME 保持一致
  const TRIAL_ROLE_NAME = '试用用户';
  /* 归一化：显式存「试用用户」与不存（走默认）在执行上完全等价，
   * 统一收敛为空，避免同一份配置有两种落库形态、后期对不上。 */
  const trialRoleValue = (record) => {
    const value = String((record && record.trialRole) || '');
    return value === TRIAL_ROLE_NAME ? '' : value;
  };

  function frontRoles() {
    return roles.filter((role) => roleScope(role) === 'front' && roleStatus(role) === '正常');
  }

  function renderTrialRoleSelect(record) {
    const select = $('#trialRoleSelect');
    const hint = $('#trialRoleHint');
    if (!select) return;
    /* 选项构成：首项是「默认」（值为空，等价于按内置的「试用用户」角色执行），
     * 其余前台角色逐一列出。内置的「试用用户」不再单独列出——
     * 它和「默认」执行的是同一份配置，列两遍只会让运营以为两者有区别。 */
    const list = frontRoles().filter((role) => role.role !== TRIAL_ROLE_NAME);
    const current = trialRoleValue(record);
    // 已配置的角色若被停用或删除，仍要回显出来，否则运营看不到「这个用户其实还挂着旧配置」
    const orphan = current && current !== TRIAL_ROLE_NAME && !list.some((role) => role.role === current) ? current : '';
    select.innerHTML = [
      `<option value="">默认（${escapeHtml(TRIAL_ROLE_NAME)}）</option>`,
      ...list.map((role) => `<option value="${escapeHtml(role.role)}">${escapeHtml(role.role)}</option>`),
      orphan ? `<option value="${escapeHtml(orphan)}">${escapeHtml(orphan)}（已停用）</option>` : ''
    ].join('');
    select.value = list.some((role) => role.role === current) || orphan ? current : '';
    const effective = select.value;
    // 没有生效中的试用服务时，角色选了也不会立刻生效，明确告诉运营
    const hasActive = trialServices(record).some(trialActive);
    if (hint) {
      hint.classList.toggle('is-warn', Boolean(effective) && !hasActive);
      hint.textContent = !effective
        ? `按内置「${TRIAL_ROLE_NAME}」角色的默认配置执行；该用户在其试用链上应用这份权限`
        : (orphan
          ? `「${effective}」已被停用，该用户将按全权限处理，建议改选其它角色`
          : (hasActive
            ? `该用户在其试用链上套用「${effective}」的权限配置`
            : `「${effective}」已保存，但该用户当前没有生效中的试用服务，开通试用后才会生效`));
    }
  }

  function saveTrialRole(name) {
    const record = users[trialPhone];
    if (!record) return;
    const next = String(name || '');
    const prev = trialRoleValue(record);
    if (next === prev) return;
    if (next) record.trialRole = next;
    else delete record.trialRole;
    saveUsers();
    renderTrialRoleSelect(record);
    toast(next ? `试用权限角色已设为「${next}」` : '已恢复为默认试用角色');
  }

  function renderTrialDialog() {
    const record = users[trialPhone] || {};
    const apps = trialApps(record);
    const services = trialServices(record);
    const state = trialState(record);
    $('#trialDialogUser').innerHTML = `用户：${escapeHtml(trialPhone)}${record.username ? `（${escapeHtml(record.username)}）` : ''}<span class="admin-badge trial-${state} admin-trial-head-badge">${TRIAL_STATE_TEXT[state]}</span>`;
    $('#trialAppCount').textContent = String(apps.length);
    $('#trialServiceCount').textContent = String(services.length);
    renderTrialRoleSelect(record);

    // 申请按批次分组：同一时间提交的 N 条产业链需求合并为一张卡片
    const batches = [];
    const batchMap = new Map();
    apps.forEach((app) => {
      const key = String(app.appliedAt || '');
      if (!batchMap.has(key)) {
        const batch = { appliedAt: app.appliedAt, applicant: app.applicant || record.username || '', phone: app.phone || trialPhone, company: app.company || '', industry: app.industry || '', scene: app.scene || app.note || '', items: [] };
        batchMap.set(key, batch);
        batches.push(batch);
      }
      batchMap.get(key).items.push(app);
    });
    const appList = $('#trialAppList');
    appList.innerHTML = batches.map((batch, index) => {
      const field = (label, value) => `<div class="admin-trial-apply-field"><span>${label}</span><b>${escapeHtml(value || '—')}</b></div>`;
      const rows = batch.items.map((app) => {
        const status = app.status === 'approved' ? '<span class="admin-badge ok">已开通</span>'
          : app.status === 'rejected' ? '<span class="admin-badge off">已忽略</span>'
            : '<span class="admin-badge warn">待处理</span>';
        // 已开通的申请可查看对应试用服务详情（期限 / 备注 / 提前结束）
        const linked = app.status === 'approved'
          ? trialServices(record).find((service) => service.applicationId === app.id)
            || trialServices(record).find((service) => service.name === app.name)
          : null;
        const detailBtn = linked
          ? `<button type="button" class="admin-trial-btn" data-trial-detail="${escapeHtml(linked.id)}">查看详情</button>`
          : '';
        const op = app.status === 'pending'
          ? `<span class="admin-trial-actions"><button type="button" class="admin-trial-btn is-primary" data-trial-app-open="${escapeHtml(app.id)}" data-name="${escapeHtml(app.name)}">开通试用</button><button type="button" class="admin-trial-btn is-danger" data-trial-app-reject="${escapeHtml(app.id)}">忽略</button></span>`
          : `<span class="admin-trial-actions">${detailBtn || '<span class="td-sub">—</span>'}</span>`;
        return `<div class="admin-trial-chain-row"><span class="admin-trial-chain-name"><i class="admin-trial-chain-dot"></i>${escapeHtml(app.name)}</span><span>${status}</span><span>${op}</span></div>`;
      }).join('');
      return `<article class="admin-trial-apply-card">
        <div class="admin-trial-apply-head">
          <span class="admin-trial-apply-head-title"><i class="admin-trial-apply-index">${index + 1}</i>申请基本信息<span class="admin-trial-apply-time"> · ${batch.items.length} 条产业链需求</span></span>
          <span class="admin-trial-apply-time">申请时间：${fmtTrialDateTime(batch.appliedAt)}</span>
        </div>
        <div class="admin-trial-apply-info">
          ${field('申请人', batch.applicant)}${field('联系电话', batch.phone)}${field('公司名称', batch.company)}${field('所属行业', batch.industry)}
        </div>
        <div class="admin-trial-apply-scene"><span>应用场景：</span>${escapeHtml(batch.scene || '—')}</div>
        <div class="admin-trial-chain-head"><span>产业链名称（${batch.items.length} 条需求）</span><span>申请状态</span><span>操作</span></div>
        <div class="admin-trial-chain-body">${rows}</div>
      </article>`;
    }).join('');
    $('#trialAppEmpty').hidden = apps.length > 0;

    const serviceBody = $('#trialServiceBody');
    serviceBody.innerHTML = services.map((service, index) => {
      const active = trialActive(service);
      const status = `<span class="admin-svc-status${active ? '' : ' is-expired'}"><i aria-hidden="true"></i>${active ? '试用中' : '已结束'}</span>`;
      // 已结束的服务保留「调整期限」「结束」按钮位置，但置灰不可点击，保持结构完整
      const op = `<span class="admin-trial-actions"><button type="button" class="admin-trial-btn" data-trial-detail="${escapeHtml(service.id)}">查看详情</button><button type="button" class="admin-trial-btn is-primary" data-trial-service-edit="${escapeHtml(service.id)}" data-name="${escapeHtml(service.name)}"${active ? '' : ' disabled'}>调整期限</button><button type="button" class="admin-trial-btn is-danger" data-trial-service-end="${escapeHtml(service.id)}" data-name="${escapeHtml(service.name)}"${active ? '' : ' disabled'}>结束</button></span>`;
      return `<tr><td class="td-sub">${index + 1}</td><td><span class="admin-trial-name">${escapeHtml(service.name)}</span></td><td class="td-sub">${fmtTrialDateTime(service.startAt)}</td><td class="td-sub">${fmtTrialDateTime(service.endAt)}</td><td>${trialRemainHtml(service)}</td><td>${status}</td><td class="td-scene">${escapeHtml(service.note || '—')}</td><td>${op}</td></tr>`;
    }).join('');
    $('#trialServiceEmpty').hidden = services.length > 0;

    $$('[data-trial-app-open]', appList).forEach((button) => button.addEventListener('click', () => {
      openTrialOpenDialog({ name: button.dataset.name, applicationId: button.dataset.trialAppOpen });
    }));
    $$('[data-trial-app-reject]', appList).forEach((button) => button.addEventListener('click', () => {
      const app = trialApps(users[trialPhone]).find((item) => item.id === button.dataset.trialAppReject);
      if (!app) return;
      app.status = 'rejected';
      saveUsers();
      renderTrialDialog();
      renderUsers();
      toast(`已忽略「${app.name}」的试用申请`);
    }));
    $$('[data-trial-service-edit]', serviceBody).forEach((button) => button.addEventListener('click', () => {
      openTrialOpenDialog({ serviceId: button.dataset.trialServiceEdit, name: button.dataset.name });
    }));
    $$('[data-trial-service-end]', serviceBody).forEach((button) => button.addEventListener('click', () => {
      openTrialEndDialog(button.dataset.trialServiceEnd, button.dataset.name);
    }));
    // 两个页签共用的「查看详情」入口
    $$('[data-trial-detail]', trialLayer).forEach((button) => button.addEventListener('click', () => {
      openTrialDetailDialog(button.dataset.trialDetail);
    }));
  }
  function openTrialDialog(phone) {
    trialPhone = phone;
    setTrialTab('applications');
    renderTrialDialog();
    openDialogLayer(trialLayer);
  }
  function closeTrialDialog() { closeDialogLayer(trialLayer); }

  function openTrialOpenDialog(context) {
    trialOpenContext = Object.assign({ phone: trialPhone, name: '', serviceId: '', applicationId: '' }, context || {});
    const record = users[trialOpenContext.phone];
    if (!record) return;
    const names = serviceCatalog().map((entry) => entry.name);
    // 已有生效试用的产业链不再重复开通；调整期限时保留当前产业链
    const activeNames = new Set(trialServices(record).filter(trialActive).map((item) => item.name));
    const choices = trialOpenContext.serviceId
      ? [...new Set([...names, trialOpenContext.name].filter(Boolean))]
      : names.filter((name) => !activeNames.has(name));
    const current = trialOpenContext.name && choices.includes(trialOpenContext.name) ? trialOpenContext.name : choices[0] || '';
    $('#trialOpenChain').innerHTML = choices.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
    $('#trialOpenChain').value = current;
    // 从申请记录开通 / 调整期限时，产业链已确定，改为只读文本展示名称
    const chainLocked = Boolean(trialOpenContext.serviceId || trialOpenContext.applicationId || trialOpenContext.name);
    $('#trialOpenChain').disabled = chainLocked;
    $('#trialOpenChainField').hidden = chainLocked;
    $('#trialOpenChainStatic').hidden = !chainLocked;
    $('#trialOpenChainName').textContent = current || '—';
    const service = trialOpenContext.serviceId
      ? trialServices(record).find((item) => item.id === trialOpenContext.serviceId) : null;
    const startAt = service ? service.startAt : new Date().toISOString();
    const endAt = service ? service.endAt : new Date(Date.now() + 7 * 86400000).toISOString();
    $('#trialOpenStart').value = trialInputValue(startAt);
    $('#trialOpenEnd').value = trialInputValue(endAt);
    $('#trialOpenNote').value = service ? (service.note || '') : '';
    $('#trialOpenError').hidden = true;
    $('#trialOpenTitle').textContent = service ? '调整试用期限' : '开通试用服务';
    $('#trialOpenSave').textContent = service ? '保存调整' : '确认开通';
    $('#trialOpenUser').textContent = `用户：${trialOpenContext.phone}${record.username ? `（${record.username}）` : ''}`;
    openDialogLayer(trialOpenLayer);
  }
  function closeTrialOpenDialog() {
    closeDialogLayer(trialOpenLayer);
    trialOpenContext = null;
    // 若是从详情弹窗进入的调整期限，关闭后回到详情弹窗
    const backTo = trialOpenReturnDetail;
    trialOpenReturnDetail = '';
    if (backTo) openTrialDetailDialog(backTo);
  }
  function saveTrialOpen() {
    if (!trialOpenContext) return;
    const record = users[trialOpenContext.phone];
    if (!record) return closeTrialOpenDialog();
    const name = $('#trialOpenChain').value;
    const startAt = trialIsoValue($('#trialOpenStart').value);
    const endAt = trialIsoValue($('#trialOpenEnd').value);
    const showError = (message) => { const node = $('#trialOpenError'); node.textContent = message; node.hidden = false; };
    if (!name) return showError($('#trialOpenChain').options.length ? '请选择产业链' : '该用户暂无可开通的产业链');
    if (!startAt || !endAt) return showError('请选择开始时间和结束时间');
    if (new Date(endAt).getTime() <= new Date(startAt).getTime()) return showError('结束时间必须晚于开始时间');
    const note = $('#trialOpenNote').value.trim();
    if (trialOpenContext.serviceId) {
      const service = trialServices(record).find((item) => item.id === trialOpenContext.serviceId);
      if (!service) return closeTrialOpenDialog();
      service.startAt = startAt;
      service.endAt = endAt;
      service.note = note;
      toast(`「${service.name}」试用期限已调整`);
    } else {
      if (trialServices(record).some((item) => item.name === name && trialActive(item))) {
        return showError('该产业链已有生效中的试用服务，无需重复开通');
      }
      const service = { id: trialId(), name, startAt, endAt, openedAt: new Date().toISOString(), note, applicationId: trialOpenContext.applicationId || '' };
      record.trialServices.push(service);
      if (trialOpenContext.applicationId) {
        const app = trialApps(record).find((item) => item.id === trialOpenContext.applicationId);
        if (app) app.status = 'approved';
      }
      toast(`已为 ${trialOpenContext.phone} 开通「${name}」试用服务`);
    }
    saveUsers();
    closeTrialOpenDialog();
    renderTrialDialog();
    renderUsers();
  }
  function openTrialEndDialog(id, name) {
    trialEndId = id;
    $('#trialEndText').innerHTML = `确认结束用户 <b>${escapeHtml(trialPhone)}</b> 的「<b>${escapeHtml(name)}</b>」试用服务？`;
    openDialogLayer(trialEndLayer);
  }
  function closeTrialEndDialog() { closeDialogLayer(trialEndLayer); trialEndId = ''; }

  /* 试用服务详情弹窗：申请列表与服务列表共用，支持修改备注、调整期限、提前结束 */
  function openTrialDetailDialog(serviceId) {
    const service = trialServices(users[trialPhone]).find((item) => item.id === serviceId);
    if (!service) return;
    trialDetailId = serviceId;
    const active = trialActive(service);
    const remainText = active ? trialRemainText(service) : '已到期';
    const row = (label, value) => `<div class="admin-od-row"><span>${label}</span><b>${escapeHtml(value || '—')}</b></div>`;
    $('#trialDetailTitle').textContent = `试用服务详情 · ${service.name}`;
    $('#trialDetailSub').textContent = `用户：${trialPhone}${(users[trialPhone] || {}).username ? `（${users[trialPhone].username}）` : ''}`;
    $('#trialDetailBody').innerHTML = [
      row('产业链名称', service.name),
      row('开通时间', fmtTrialDateTime(service.startAt)),
      row('到期时间', fmtTrialDateTime(service.endAt)),
      row('剩余时间', remainText),
      row('试用状态', active ? '试用中' : '已结束')
    ].join('');
    $('#trialDetailNote').value = service.note || '';
    $('#trialDetailError').hidden = true;
    // 已结束的服务不允许再调整期限或提前结束，仅可查看与修改备注
    $('#trialDetailEdit').hidden = !active;
    $('#trialDetailEnd').hidden = !active;
    $('#trialDetailSave').hidden = false;
    openDialogLayer(trialDetailLayer);
  }
  function closeTrialDetailDialog() {
    closeDialogLayer(trialDetailLayer);
    trialDetailId = '';
  }
  function saveTrialDetailNote() {
    const service = trialServices(users[trialPhone]).find((item) => item.id === trialDetailId);
    if (!service) return closeTrialDetailDialog();
    service.note = $('#trialDetailNote').value.trim();
    saveUsers();
    toast(`「${service.name}」备注已更新`);
    closeTrialDetailDialog();
    renderTrialDialog();
  }
  function editTrialDetailPeriod() {
    const service = trialServices(users[trialPhone]).find((item) => item.id === trialDetailId);
    if (!service) return closeTrialDetailDialog();
    const context = { serviceId: service.id, name: service.name };
    // 先收起详情弹窗，再在同样层级上打开调整期限弹窗；关闭或保存后自动回到详情
    trialOpenReturnDetail = service.id;
    closeDialogLayer(trialDetailLayer);
    openTrialOpenDialog(context);
  }
  function endTrialFromDetail() {
    const service = trialServices(users[trialPhone]).find((item) => item.id === trialDetailId);
    if (!service) return closeTrialDetailDialog();
    openTrialEndDialog(service.id, service.name);
  }

  function confirmTrialEnd() {
    const service = trialServices(users[trialPhone]).find((item) => item.id === trialEndId);
    if (service) {
      service.endAt = new Date().toISOString();
      service.note = service.note ? `${service.note}（提前结束）` : '管理员提前结束';
      saveUsers();
      toast(`「${service.name}」试用服务已结束`);
    }
    closeTrialEndDialog();
    renderTrialDialog();
    renderUsers();
    // 详情弹窗开着时同步刷新（结束后按钮自动收起）
    if (trialDetailId && trialDetailLayer.classList.contains('is-open')) {
      const current = trialDetailId;
      openTrialDetailDialog(current);
    }
  }

  $$('[data-trial-tab]', trialLayer).forEach((button) => button.addEventListener('click', () => setTrialTab(button.dataset.trialTab)));
  // 用户级试用权限角色：选择即保存（切换后立即生效，无需再点保存）
  $('#trialRoleSelect')?.addEventListener('change', (event) => saveTrialRole(event.target.value));
  $('#trialDialogClose').addEventListener('click', closeTrialDialog);
  $('#trialDialogOk').addEventListener('click', closeTrialDialog);
  trialLayer.addEventListener('click', (event) => { if (event.target === trialLayer) closeTrialDialog(); });
  $('#trialAddBtn').addEventListener('click', () => openTrialOpenDialog({}));
  $('#trialOpenDialogClose').addEventListener('click', closeTrialOpenDialog);
  $('#trialOpenCancel').addEventListener('click', closeTrialOpenDialog);
  trialOpenLayer.addEventListener('click', (event) => { if (event.target === trialOpenLayer) closeTrialOpenDialog(); });
  $('#trialOpenSave').addEventListener('click', saveTrialOpen);
  $$('[data-trial-days]').forEach((button) => button.addEventListener('click', () => {
    const start = trialIsoValue($('#trialOpenStart').value) || new Date().toISOString();
    const end = new Date(new Date(start).getTime() + Number(button.dataset.trialDays) * 86400000);
    $('#trialOpenEnd').value = trialInputValue(end.toISOString());
    $('#trialOpenError').hidden = true;
  }));
  $('#trialEndClose').addEventListener('click', closeTrialEndDialog);
  $('#trialEndCancel').addEventListener('click', closeTrialEndDialog);
  $('#trialEndConfirm').addEventListener('click', confirmTrialEnd);
  trialEndLayer.addEventListener('click', (event) => { if (event.target === trialEndLayer) closeTrialEndDialog(); });

  $('#trialDetailClose').addEventListener('click', closeTrialDetailDialog);
  $('#trialDetailSave').addEventListener('click', saveTrialDetailNote);
  $('#trialDetailEdit').addEventListener('click', editTrialDetailPeriod);
  $('#trialDetailEnd').addEventListener('click', endTrialFromDetail);
  trialDetailLayer.addEventListener('click', (event) => { if (event.target === trialDetailLayer) closeTrialDetailDialog(); });

  function updateUserBatchButtons() {
    const count = userSelection.size;
    ['userBatchEnable', 'userBatchDisable', 'userBatchDelete'].forEach((id) => {
      const button = $(`#${id}`);
      if (button) button.disabled = count === 0;
    });
  }

  function updateUserCheckAll() {
    const allBox = $('#userCheckAll');
    if (!allBox) return;
    const phones = filteredPhones().slice((userPage - 1) * USER_PAGE_SIZE, userPage * USER_PAGE_SIZE);
    allBox.checked = phones.length > 0 && phones.every((phone) => userSelection.has(phone));
    allBox.indeterminate = !allBox.checked && phones.some((phone) => userSelection.has(phone));
  }

  function batchUserStatus(status) {
    const targets = [...userSelection].filter((phone) => users[phone]);
    if (!targets.length) return toast('请先选择用户');
    targets.forEach((phone) => {
      users[phone].status = status;
      syncFrontUser(phone);
    });
    saveUsers();
    userSelection.clear();
    renderUsers();
    toast(`已${status === 'disabled' ? '停用' : '启用'} ${targets.length} 个用户`);
  }

  function batchUserDelete() {
    const targets = [...userSelection].filter((phone) => users[phone]);
    if (!targets.length) return toast('请先选择用户');
    const currentPhone = (currentUser && currentUser.phone) || '';
    const deletable = targets.filter((phone) => phone !== currentPhone);
    if (!deletable.length) return toast('不能删除当前登录的用户');
    deletable.forEach((phone) => { delete users[phone]; userSelection.delete(phone); });
    saveUsers();
    renderUsers();
    const skipped = targets.length - deletable.length;
    toast(`已删除 ${deletable.length} 个用户${skipped ? `，跳过当前登录用户 ${skipped} 个` : ''}`);
  }

  $('#userCheckAll').addEventListener('change', (event) => {
    const phones = filteredPhones().slice((userPage - 1) * USER_PAGE_SIZE, userPage * USER_PAGE_SIZE);
    phones.forEach((phone) => {
      if (event.target.checked) userSelection.add(phone);
      else userSelection.delete(phone);
    });
    renderUsers();
  });
  $('#userBatchEnable').addEventListener('click', () => batchUserStatus('active'));
  $('#userBatchDisable').addEventListener('click', () => batchUserStatus('disabled'));
  $('#userBatchDelete').addEventListener('click', batchUserDelete);

  function renderUserPager(total, totalPages) {
    const pager = $('#userPager');
    pager.hidden = total === 0;
    $('#userPagerTotal').textContent = `共 ${total} 条`;
    const buttons = $('#userPagerBtns');
    let html = `<button type="button" class="admin-pager-btn" data-page="prev" ${userPage <= 1 ? 'disabled' : ''}>上一页</button>`;
    for (let p = 1; p <= totalPages; p += 1) {
      html += `<button type="button" class="admin-pager-btn${p === userPage ? ' is-active' : ''}" data-page="${p}">${p}</button>`;
    }
    html += `<button type="button" class="admin-pager-btn" data-page="next" ${userPage >= totalPages ? 'disabled' : ''}>下一页</button>`;
    buttons.innerHTML = html;
    $$('[data-page]', buttons).forEach((button) => {
      button.addEventListener('click', () => {
        if (button.dataset.page === 'prev') userPage -= 1;
        else if (button.dataset.page === 'next') userPage += 1;
        else userPage = Number(button.dataset.page);
        renderUsers();
      });
    });
  }

  function syncFrontUser(phone) {
    // 当前登录账号在被管理时，同步其前台会话数据
    if (currentUser && currentUser.phone === phone) {
      const record = users[phone];
      const merged = { ...currentUser, type: record.type, chains: userChainList(record), status: userStatus(record), admin: currentUser.admin };
      localStorage.setItem(USER_KEY, JSON.stringify(merged));
    }
  }

  $('#userSearchInput').addEventListener('input', (event) => {
    userSearchText = event.target.value.trim().toLowerCase();
    userPage = 1;
    renderUsers();
  });
  $('#userTypeFilter').addEventListener('change', (event) => { userTypeFilter = event.target.value; userPage = 1; renderUsers(); });
  $('#userRegStart').addEventListener('change', (event) => { userRegStart = event.target.value; userPage = 1; renderUsers(); });
  $('#userRegEnd').addEventListener('change', (event) => { userRegEnd = event.target.value; userPage = 1; renderUsers(); });
  $('#userLoginStart').addEventListener('change', (event) => { userLoginStart = event.target.value; userPage = 1; renderUsers(); });
  $('#userLoginEnd').addEventListener('change', (event) => { userLoginEnd = event.target.value; userPage = 1; renderUsers(); });

  /* ---------- 弹窗通用开关 ---------- */
  function openDialogLayer(layer) { layer.classList.add('is-open'); layer.setAttribute('aria-hidden', 'false'); }
  function closeDialogLayer(layer) { layer.classList.remove('is-open'); layer.setAttribute('aria-hidden', 'true'); }

  const INDUSTRY_SYSTEM_CATEGORIES = [
    { name: '六大新兴支柱产业', chains: ['集成电路', '航空航天', '生物医药', '低空经济', '新型储能', '智能机器人'] },
    { name: '六大未来产业', chains: ['量子科技', '生物制造', '绿色氢能和核聚变能', '脑机接口', '具身智能', '6G'] },
    { name: '六张网', chains: ['水网', '新型电网', '算力网', '新一代通信网', '城市地下管网', '物联网'] }
  ];

  /* 原生 date 输入未选值时显示「yyyy/mm/日」，无法用 placeholder 覆盖。
   * 这里给每个日期框加一层中文提示（开始时间 / 截止时间），并在值变化时同步显隐。 */
  (function initDatePlaceholder() {
    $$('.admin-date-range input[type="date"]').forEach((input) => {
      if (input.dataset.datePhReady) return;
      input.dataset.datePhReady = '1';
      const label = String(input.getAttribute('aria-label') || '');
      const text = /起$/.test(label) ? '开始时间' : /止$/.test(label) ? '截止时间' : '选择日期';
      // 外层包裹相对定位容器，便于放置提示层
      const box = document.createElement('span');
      box.className = 'admin-date-cell';
      input.parentNode.insertBefore(box, input);
      box.appendChild(input);
      const mask = document.createElement('span');
      mask.className = 'admin-date-mask';
      mask.textContent = text;
      box.appendChild(mask);
      const sync = () => {
        const empty = !input.value;
        input.classList.toggle('is-empty', empty);
        mask.hidden = !empty;
      };
      input.addEventListener('input', sync);
      input.addEventListener('change', sync);
      input.addEventListener('focus', () => { if (!input.value) mask.hidden = true; });
      input.addEventListener('blur', () => { if (!input.value) mask.hidden = false; });
      sync();
    });
  })();

  /* 用户列表「已开通服务」筛选：两级选择（左侧产业分类 → 右侧具体服务） */
  (function initUserServiceFilter() {
    const picker = $('#userServicePicker');
    const trigger = $('#userServiceTrigger');
    const menu = $('.admin-category-menu', picker);
    const level1 = $('.admin-category-level1', picker);
    const level2 = $('.admin-category-level2', picker);
    const catalogNames = serviceCatalog().map((entry) => entry.name);
    const openedNames = Object.values(users).flatMap((record) => userChainList(record));
    const allNames = [...new Set([...catalogNames, ...openedNames])];
    const serviceGroups = INDUSTRY_SYSTEM_CATEGORIES
      .map((group) => ({ key: group.name, names: group.chains.filter((name) => allNames.includes(name)) }))
      .filter((group) => group.names.length);
    const groupedNames = new Set(serviceGroups.flatMap((group) => group.names));
    const rest = allNames.filter((name) => !groupedNames.has(name));
    if (rest.length) serviceGroups.push({ key: '其他服务', names: rest });

    let activeGroup = '';
    const close = () => {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    };
    const positionMenu = () => {
      const rect = trigger.getBoundingClientRect();
      const width = Math.min(460, window.innerWidth - 48);
      menu.style.left = `${Math.max(24, Math.min(rect.left, window.innerWidth - width - 24))}px`;
      menu.style.top = `${Math.max(24, Math.min(rect.bottom + 4, window.innerHeight - 292))}px`;
      menu.style.width = `${width}px`;
    };
    const renderLevel1 = () => {
      level1.innerHTML = `<button type="button" class="admin-category-option ${!userServiceFilter && !activeGroup ? 'is-active' : ''}" data-service-group="">全部服务</button>`
        + serviceGroups.map((group) => `<button type="button" class="admin-category-option ${activeGroup === group.key ? 'is-active' : ''}" data-service-group="${escapeHtml(group.key)}">${escapeHtml(group.key)}<span>›</span></button>`).join('');
    };
    const renderLevel2 = () => {
      const group = serviceGroups.find((item) => item.key === activeGroup);
      level2.innerHTML = group
        ? group.names.map((name) => `<button type="button" class="admin-category-option ${userServiceFilter === name ? 'is-active' : ''}" data-service-name="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join('')
        : '<div class="admin-category-hint">选择左侧产业分类</div>';
    };
    const applyFilter = (name) => {
      userServiceFilter = name;
      userPage = 1;
      trigger.childNodes[0].textContent = name || '全部服务';
      renderUsers();
      close();
    };
    trigger.addEventListener('click', () => {
      if (!menu.hidden) return close();
      const selectedGroup = serviceGroups.find((group) => group.names.includes(userServiceFilter));
      activeGroup = selectedGroup ? selectedGroup.key : '';
      renderLevel1();
      renderLevel2();
      menu.hidden = false;
      positionMenu();
      trigger.setAttribute('aria-expanded', 'true');
    });
    level1.addEventListener('click', (event) => {
      const button = event.target.closest('[data-service-group]');
      if (!button) return;
      if (!button.dataset.serviceGroup) return applyFilter('');
      activeGroup = button.dataset.serviceGroup;
      renderLevel1();
      renderLevel2();
    });
    level2.addEventListener('click', (event) => {
      const button = event.target.closest('[data-service-name]');
      if (button) applyFilter(button.dataset.serviceName);
    });
    document.addEventListener('click', (event) => { if (!picker.contains(event.target)) close(); }, true);
    window.addEventListener('resize', () => { if (!menu.hidden) positionMenu(); });
    window.addEventListener('scroll', () => { if (!menu.hidden) positionMenu(); }, true);
    renderLevel1();
    renderLevel2();
  })();

  function serviceCatalog() {
    const byName = new Map();
    (typeof nationalIndustryCatalog !== 'undefined' ? nationalIndustryCatalog : []).forEach((entry) => {
      byName.set(entry.name, { ...entry, categories: [`system:${entry.type}`] });
    });
    (typeof industryCategoryGroups !== 'undefined' ? industryCategoryGroups : []).forEach((group) => {
      group.chains.forEach((name) => {
        const entry = byName.get(name) || { name, type: '产业大类', categories: [] };
        const categoryValue = `category:${group.name}`;
        if (!entry.categories.includes(categoryValue)) entry.categories.push(categoryValue);
        byName.set(name, entry);
      });
    });
    return [...byName.values()];
  }
  function categoryGroups() {
    return [
      { key: 'system', label: '三大产业体系', items: INDUSTRY_SYSTEM_CATEGORIES.map((group) => ({ name: group.name, value: `system:${group.name}` })) },
      { key: 'category', label: '产业大类', items: (typeof industryCategoryGroups !== 'undefined' ? industryCategoryGroups : []).map((group) => ({ name: group.name, value: `category:${group.name}` })) }
    ];
  }
  function setupCategoryPicker(pickerId, triggerId, getSelected, onSelect) {
    const picker = $(`#${pickerId}`);
    const trigger = $(`#${triggerId}`);
    const menu = $('.admin-category-menu', picker);
    const level1 = $('.admin-category-level1', picker);
    const level2 = $('.admin-category-level2', picker);
    let activeGroup = '';
    const close = () => {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    };
    const positionMenu = () => {
      const rect = trigger.getBoundingClientRect();
      const width = Math.min(460, window.innerWidth - 48);
      menu.style.position = 'fixed';
      menu.style.left = `${Math.max(24, Math.min(rect.left, window.innerWidth - width - 24))}px`;
      menu.style.top = `${Math.max(24, Math.min(rect.bottom + 4, window.innerHeight - 292))}px`;
      menu.style.width = `${width}px`;
    };
    const updateLabel = () => {
      const value = getSelected();
      const selected = categoryGroups().flatMap((group) => group.items).find((item) => item.value === value);
      trigger.childNodes[0].textContent = selected ? selected.name : '全部分类';
    };
    const renderMenu = () => {
      const groups = categoryGroups();
      level1.innerHTML = `<button type="button" class="admin-category-option ${activeGroup === '' ? 'is-active' : ''}" data-category-group="">全部分类</button>`
        + groups.map((group) => `<button type="button" class="admin-category-option ${activeGroup === group.key ? 'is-active' : ''}" data-category-group="${group.key}">${group.label}<span>›</span></button>`).join('');
      const group = groups.find((item) => item.key === activeGroup);
      level2.innerHTML = group ? group.items.map((item) => `<button type="button" class="admin-category-option ${getSelected() === item.value ? 'is-active' : ''}" data-category-value="${escapeHtml(item.value)}">${escapeHtml(item.name)}</button>`).join('') : '<div class="admin-category-hint">选择分类类型</div>';
    };
    trigger.addEventListener('click', () => {
      if (!menu.hidden) return close();
      const selected = getSelected();
      activeGroup = selected.startsWith('system:') ? 'system' : selected.startsWith('category:') ? 'category' : '';
      renderMenu();
      menu.hidden = false;
      positionMenu();
      trigger.setAttribute('aria-expanded', 'true');
    });
    level1.addEventListener('click', (event) => {
      const button = event.target.closest('[data-category-group]');
      if (!button) return;
      if (!button.dataset.categoryGroup) {
        onSelect('');
        updateLabel();
        close();
        return;
      }
      activeGroup = button.dataset.categoryGroup;
      renderMenu();
    });
    level2.addEventListener('click', (event) => {
      const button = event.target.closest('[data-category-value]');
      if (!button) return;
      onSelect(button.dataset.categoryValue);
      updateLabel();
      close();
    });
    document.addEventListener('click', (event) => { if (!picker.contains(event.target)) close(); }, true);
    window.addEventListener('resize', () => { if (!menu.hidden) positionMenu(); });
    window.addEventListener('scroll', () => { if (!menu.hidden) positionMenu(); }, true);
    updateLabel();
    return updateLabel;
  }
  function renderChainChoices(list, catalog, selected, category, query) {
    const keyword = String(query || '').trim().toLowerCase();
    const visible = catalog.filter((entry) => {
      const isSelected = selected.has(entry.name);
      if (!isSelected && category && !entry.categories.includes(category)) return false;
      return isSelected || !keyword || entry.name.toLowerCase().includes(keyword);
    });
    list.innerHTML = visible.map((entry) => `
      <label><input type="checkbox" value="${escapeHtml(entry.name)}" ${selected.has(entry.name) ? 'checked' : ''} />${escapeHtml(entry.name)}</label>`).join('');
    return visible.length;
  }

  /* ---------- 已开通服务管理抽屉 ---------- */
  const serviceDialogLayer = $('#serviceDialogLayer');
  let serviceTargetPhone = '';
  const serviceFilters = {
    opened: { category: '', query: '', sort: 'desc' },
    catalog: { category: '', query: '', sort: 'graph' }
  };
  let activeServiceTab = 'opened';
  /* ---------- 产业链价格（运营可调整，开通服务与前台展示共用） ---------- */
  // 存储结构：{ [产业链名]: { price: 数字, updatedAt: ISO } }
  let chainPrices = readJson(PRICE_KEY, null);
  if (!chainPrices || typeof chainPrices !== 'object') chainPrices = {};
  function saveChainPrices() { writeJson(PRICE_KEY, chainPrices); }
  // 默认价格：按链名哈希稳定生成，覆盖 6800 ~ 16400 区间
  function defaultServicePrice(name) {
    const hash = [...name].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 7);
    return 6800 + (hash % 9) * 1200;
  }
  function servicePrice(name) {
    const record = chainPrices[name];
    const value = record && Number(record.price);
    return Number.isFinite(value) && value > 0 ? value : defaultServicePrice(name);
  }
  function servicePriceUpdatedAt(name) {
    return chainPrices[name] && chainPrices[name].updatedAt ? chainPrices[name].updatedAt : '';
  }
  function setServicePrice(name, price) {
    chainPrices[name] = { mode: 'price', price: Number(price), updatedAt: new Date().toISOString() };
    saveChainPrices();
  }
  /* 开通方式：未配置、历史数据或明确设为 contact 时一律「仅联系客服」——
   * 产业链价格通常难以固定，默认只走人工沟通；只有运营明确设了固定价格才允许前台在线开通。 */
  function serviceSaleMode(name) {
    const record = chainPrices[name];
    if (record && record.mode === 'price') {
      const value = Number(record.price);
      if (Number.isFinite(value) && value > 0) return { mode: 'price', price: Math.round(value) };
    }
    return { mode: 'contact', price: 0 };
  }
  function setServiceSaleContact(name) {
    chainPrices[name] = { mode: 'contact', price: null, updatedAt: new Date().toISOString() };
    saveChainPrices();
  }
  // 用户管理侧的计费单价与「产业链价格」保持一致：仅联系客服时不生成默认价格
  function serviceBillablePrice(name) {
    const sale = serviceSaleMode(name);
    return sale.mode === 'price' ? sale.price : 0;
  }
  function salePriceHtml(name, price) {
    if (serviceSaleMode(name).mode === 'contact') return '<span class="admin-price-contact">仅联系客服</span>';
    const value = Number(price);
    return money(Number.isFinite(value) && value >= 0 ? value : serviceBillablePrice(name));
  }
  /* 成交单价快照：开通时把当时的单价冻结在 record.chainPrice[链名]。
   * 无论前台付款还是后台人工开通，凡是已开通的服务都必须有成交价记录。 */
  function chainDealPrice(record, name) {
    const saved = record && record.chainPrice ? Number(record.chainPrice[name]) : NaN;
    if (Number.isFinite(saved) && saved > 0) return saved;
    return serviceBillablePrice(name);
  }
  function ensureChainPrice(record, chains) {
    record.chainPrice = record.chainPrice || {};
    let changed = false;
    chains.forEach((name) => {
      const saved = Number(record.chainPrice[name]);
      if (Number.isFinite(saved) && saved > 0) return;
      // 历史数据没有快照：以当前配置价或稳定基准价补齐，保证每条已开通服务都有价格记录
      record.chainPrice[name] = serviceBillablePrice(name) || servicePrice(name);
      changed = true;
    });
    if (changed) saveUsers();
    return record.chainPrice;
  }
  /* 开通用户数：遍历所有用户已开通的产业链统计 */
  function chainOpenedUsers(name) {
    return Object.keys(users)
      .filter((phone) => userChainList(users[phone]).includes(name))
      .map((phone) => ({ phone, record: users[phone] }));
  }
  function serviceCategoryLabel(entry) {
    const names = entry.categories.map((value) => value.replace(/^(system|category):/, ''));
    return names.length ? [...new Set(names)].join('、') : '未分类';
  }
  /* 服务期（年）：记录用户购买的年限，到期日为开通时间顺延相应年数 */
  const SERVICE_TERM_OPTIONS = [1, 2, 3];
  function defaultServiceTerm(name) {
    const hash = [...name].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 11);
    return SERVICE_TERM_OPTIONS[hash % SERVICE_TERM_OPTIONS.length];
  }
  function ensureServiceTerm(record, chains) {
    record.chainTerm = record.chainTerm || {};
    let changed = false;
    chains.forEach((name) => {
      const term = Number(record.chainTerm[name]);
      if (SERVICE_TERM_OPTIONS.includes(term)) return;
      record.chainTerm[name] = defaultServiceTerm(name);
      changed = true;
    });
    if (changed) saveUsers();
    return record.chainTerm;
  }
  function fmtDay(iso) {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }
  function serviceExpireAt(openedAtIso, term) {
    const start = new Date(openedAtIso);
    if (!openedAtIso || Number.isNaN(start.getTime())) return '';
    const expire = new Date(start.getTime());
    expire.setFullYear(expire.getFullYear() + (Number(term) || 1));
    return expire.toISOString();
  }
  function serviceTermHtml(name, openedAt, terms) {
    const term = Number(terms[name]) || defaultServiceTerm(name);
    const expire = serviceExpireAt(openedAt[name], term);
    return `${term} 年${expire ? `<span class="admin-service-expire">（${fmtDay(expire)} 到期）</span>` : ''}`;
  }
  /* 服务状态：按到期时间判断，绿点=生效中、红点=已到期（开通服务管理与用户详情共用同一套样式） */
  function serviceStatusHtml(name, openedAt, terms) {
    const term = Number(terms[name]) || defaultServiceTerm(name);
    const expire = serviceExpireAt(openedAt[name], term);
    const expired = expire ? new Date(expire).getTime() < Date.now() : false;
    return `<span class="admin-svc-status${expired ? ' is-expired' : ''}"><i aria-hidden="true"></i>${expired ? '已到期' : '生效中'}</span>`;
  }
  function ensureOpenedAt(record, chains) {
    record.chainOpenedAt = record.chainOpenedAt || {};
    let changed = false;
    const createdAt = new Date(record.createdAt || Date.now());
    const base = Number.isNaN(createdAt.getTime()) ? new Date() : createdAt;
    chains.forEach((name, index) => {
      if (record.chainOpenedAt[name] && !Number.isNaN(new Date(record.chainOpenedAt[name]).getTime())) return;
      const openedAt = new Date(base.getTime() + (index + 1) * 60 * 60 * 1000);
      record.chainOpenedAt[name] = openedAt.toISOString();
      changed = true;
    });
    if (changed) saveUsers();
    return record.chainOpenedAt;
  }
  function compareServiceTime(a, b, sort, openedAt) {
    const aTime = openedAt[a.name] ? new Date(openedAt[a.name]).getTime() : 0;
    const bTime = openedAt[b.name] ? new Date(openedAt[b.name]).getTime() : 0;
    return sort === 'asc' ? aTime - bTime : bTime - aTime;
  }
  /* 图谱顺序：与「图谱管理 → 图谱列表」完全一致（分类顺序 + 分类内产业链顺序，读运营保存的排序配置） */
  function graphChainOrderIndex() {
    const index = new Map();
    let seq = 0;
    orderedGroupValues().forEach((value) => {
      const group = defaultGroups.find((item) => item.value === value);
      if (!group) return;
      chainOrderOf(group).forEach((name) => {
        if (index.has(name)) return;
        index.set(name, seq);
        seq += 1;
      });
    });
    return index;
  }
  function graphOrderOf(index, name) {
    return index.has(name) ? index.get(name) : Number.MAX_SAFE_INTEGER;
  }
  function currentServiceCategory(tab) { return serviceFilters[tab].category; }
  const updateOpenedCategoryLabel = setupCategoryPicker('serviceOpenedCategoryPicker', 'serviceOpenedCategory', () => currentServiceCategory('opened'), (value) => {
    serviceFilters.opened.category = value;
    renderServiceDialog();
  });
  const updateCatalogCategoryLabel = setupCategoryPicker('serviceCatalogCategoryPicker', 'serviceCatalogCategory', () => currentServiceCategory('catalog'), (value) => {
    serviceFilters.catalog.category = value;
    renderServiceDialog();
  });
  function setServiceTab(tab) {
    activeServiceTab = tab;
    $$('[data-service-tab]').forEach((button) => {
      const active = button.dataset.serviceTab === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    $$('[data-service-panel]').forEach((panel) => {
      const active = panel.dataset.servicePanel === tab;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    });
    $$('[data-service-filter]').forEach((filters) => {
      filters.hidden = filters.dataset.serviceFilter !== tab;
      filters.classList.toggle('is-active', !filters.hidden);
    });
    renderServiceDialog();
    renderServiceFoot();
  }
  /* ---------- 服务勾选与批量操作 ---------- */
  const serviceSelection = { opened: new Set(), catalog: new Set() };
  let serviceOpenTarget = null;    // 单个开通：{ name, term }
  let serviceBatchTerm = 1;        // 批量开通统一服务期
  let serviceCancelTargets = [];   // 取消对象（单个或批量）

  function serviceUserLabel() {
    const record = users[serviceTargetPhone] || {};
    return `用户：${serviceTargetPhone}${record.username ? `（${record.username}）` : ''}`;
  }
  function termPickerHtml(active) {
    return SERVICE_TERM_OPTIONS.map((year) => `<button type="button" class="admin-term-option${year === Number(active) ? ' is-active' : ''}" data-term-option="${year}" role="radio" aria-checked="${year === Number(active)}">${year} 年</button>`).join('');
  }
  function money(value) { return `¥${Number(value).toLocaleString('zh-CN')}`; }

  /* 统一写库：open 为 [{ name, term }]，cancel 为链名数组 */
  function commitServiceChanges(input) {
    const record = users[serviceTargetPhone];
    if (!record) return;
    const chains = userChainList(record);
    record.chainOpenedAt = record.chainOpenedAt || {};
    record.chainTerm = record.chainTerm || {};
    record.chainPrice = record.chainPrice || {};
    const now = new Date().toISOString();
    (input.open || []).forEach((item) => {
      if (!chains.includes(item.name)) chains.push(item.name);
      record.chainOpenedAt[item.name] = now;
      record.chainTerm[item.name] = Number(item.term) || defaultServiceTerm(item.name);
      // 冻结本次成交单价：后续调价不影响这条已开通服务的价格；人工开通必须录入大于 0 的成交价
      const dealPrice = Number(item.price);
      record.chainPrice[item.name] = Number.isFinite(dealPrice) && dealPrice > 0
        ? Math.round(dealPrice)
        : serviceBillablePrice(item.name) || servicePrice(item.name);
    });
    (input.cancel || []).forEach((name) => {
      const index = chains.indexOf(name);
      if (index > -1) chains.splice(index, 1);
      delete record.chainOpenedAt[name];
      delete record.chainTerm[name];
      delete record.chainPrice[name];
    });
    record.chains = chains;
    record.type = chains.length ? 'paid' : 'registered';
    saveUsers();
    syncFrontUser(serviceTargetPhone);
    renderServiceDialog();
    renderUsers();
    // 用户详情抽屉正打开同一用户时，同步刷新概览与开通服务/订单页签
    if (userDetailPhone === serviceTargetPhone && $('#userDetailDialogLayer').classList.contains('is-open')) {
      const detailRecord = users[serviceTargetPhone] || {};
      const detailOrders = userOrders(serviceTargetPhone);
      const detailPaidSum = detailOrders.filter((order) => order.status === 'paid').reduce((sum, order) => sum + (Number(order.amount) || 0), 0);
      $('#userDetailStats').innerHTML = `
      <div class="admin-user-stat is-primary"><span>已开通服务</span><b>${userChainList(detailRecord).length}<em>条</em></b></div>
      <div class="admin-user-stat"><span>累计订单</span><b>${detailOrders.length}<em>笔</em></b></div>
      <div class="admin-user-stat"><span>累计实付</span><b>${money(detailPaidSum)}</b></div>`;
      renderUserDetailChains(detailRecord);
      renderUserDetailOrders(serviceTargetPhone);
    }
  }

  /* 页脚：已选统计 + 批量按钮（按页签切换） */
  function renderServiceFoot() {
    const tab = activeServiceTab;
    const selected = serviceSelection[tab];
    const openButton = $('#serviceBatchOpen');
    const cancelButton = $('#serviceBatchCancel');
    openButton.hidden = tab !== 'catalog';
    cancelButton.hidden = tab !== 'opened';
    const count = selected.size;
    if (tab === 'catalog') {
      const names = [...selected];
      const total = names.reduce((sum, name) => sum + serviceBillablePrice(name) * serviceBatchTerm, 0);
      const needsManual = names.some((name) => serviceSaleMode(name).mode === 'contact');
      openButton.disabled = count === 0;
      openButton.textContent = count ? `批量开通（${count}）` : '批量开通';
      $('#serviceFootInfo').innerHTML = count
        ? `已选 <b>${count}</b> 条产业链，${needsManual ? '<b>需设置开通金额</b>' : `预计开通金额 <b>${money(total)}</b>`}`
        : '勾选产业链后可批量开通，支持统一选择服务期';
    } else {
      cancelButton.disabled = count === 0;
      cancelButton.textContent = count ? `批量取消（${count}）` : '批量取消';
      $('#serviceFootInfo').innerHTML = count
        ? `已选 <b>${count}</b> 条已开通服务，取消后客户立即失去访问权限`
        : '勾选已开通服务后可批量取消';
    }
  }
  function syncSelectionCheckAll(tab, visibleNames) {
    const box = tab === 'opened' ? $('#serviceOpenedCheckAll') : $('#serviceCatalogCheckAll');
    const selected = serviceSelection[tab];
    const chosen = visibleNames.filter((name) => selected.has(name)).length;
    box.checked = visibleNames.length > 0 && chosen === visibleNames.length;
    box.indeterminate = chosen > 0 && chosen < visibleNames.length;
    box.disabled = visibleNames.length === 0;
  }

  /* ---------- 合计金额：价格调整（原价 / 成交价） + 推送订单 ---------- */
  // null 表示未调整；数字表示运营手动改定的合计金额
  let serviceOpenAdjust = null;
  let serviceBatchAdjust = null;
  // 批量开通：每条产业链的开通小计（整体金额均分后可逐条调整）
  let serviceBatchItemAmounts = {};
  const ORDERS_KEY = 'wudu-admin-orders';

  /* 演示订单种子数据：首次进入生成完整订单；已有数据补齐发票申请信息并追加演示订单 */
  (function seedDemoOrders() {
    // A：可合并的申请中组；B：已开票合并组；C：不同抬头（合并候选应排除）
    const applyBase = {
      invoiceType: '普通发票', invoiceFormat: 'PDF格式',
      invoiceAddress: '--', invoicePhone: '--', invoiceBank: '--', invoiceBankNo: '--',
      invoiceRemark: '用户提交多笔订单合并开票申请，请统一开具一张发票。'
    };
    const APPLY_A = Object.assign({}, applyBase, { invoiceCompany: '杭州云图数据服务有限公司', invoiceTaxNo: '91330106MA2KQCT15H' });
    const APPLY_B = Object.assign({}, applyBase, { invoiceCompany: '北京启明数据科技有限公司', invoiceTaxNo: '91110108MA01QCT15H' });
    const APPLY_C = Object.assign({}, applyBase, { invoiceCompany: '上海衡芯信息技术有限公司', invoiceTaxNo: '91310115MA1K3QCT2X', invoiceRemark: '用户单独提交的发票申请。' });
    const GROUP_A = 'INV-REQ-20261028-001';
    const GROUP_B = 'INV-REQ-20260905-002';
    const ISSUED_TIME = '2026-09-12 10:18:36';
    const ISSUED_FILES = ['合并订单电子发票.pdf', '发票明细清单.ofd'];

    const make = (phone, names, pushedAt, status, invoiceStatus, payMethod, discountRate, apply, groupId, invoiceTime, files, salt) => {
      // 年限、单价都以用户实际开通记录为准（成交价在开通时已冻结）
      const record = users[phone] || {};
      const terms = ensureServiceTerm(record, names);
      const dealPrices = ensureChainPrice(record, names);
      const items = names.map((name) => ({ name, term: Number(terms[name]) || defaultServiceTerm(name), price: Number(dealPrices[name]) || servicePrice(name) }));
      const originAmount = items.reduce((sum, item) => sum + item.price * item.term, 0);
      const amount = Math.round(originAmount * (1 - (discountRate || 0)));
      const id = `WD${new Date(pushedAt).getTime()}${String(100 + items.length * 7 + (salt || 0))}`;
      const order = {
        id, phone, username: record.username || '', items, originAmount, amount, status,
        payMethod: status === 'paid' ? payMethod : '',
        invoiceStatus,
        paidAt: status === 'paid' ? pushedAt : '',
        pushedAt,
        source: 'admin'
      };
      if (apply) Object.assign(order, apply);
      if (groupId) order.invoiceGroupId = groupId;
      if (invoiceTime) order.invoiceTime = invoiceTime;
      if (files) order.invoiceFiles = files;
      return order;
    };

    const buildSeeds = () => [
      make('13566667777', ['集成电路'], '2026-11-12T09:30:00+08:00', 'pending', 'none', '', 0.05, null, '', '', null, 11),
      make('13722223333', ['航空航天'], '2026-11-08T14:00:00+08:00', 'paid', 'none', 'offline', 0, null, '', '', null, 12),
      make('13911112222', ['集成电路'], '2026-11-05T11:20:00+08:00', 'paid', 'none', 'wechat', 0, null, '', '', null, 13),
      make('13911112222', ['集成电路'], '2026-10-30T16:00:00+08:00', 'paid', 'pending', 'offline', 0.1, APPLY_A, GROUP_A, '', null, 21),
      make('13722223333', ['生物医药'], '2026-10-25T10:20:00+08:00', 'paid', 'pending', 'wechat', 0, APPLY_A, GROUP_A, '', null, 22),
      make('13566667777', ['航空航天'], '2026-10-20T15:40:00+08:00', 'paid', 'pending', 'offline', 0, APPLY_A, GROUP_A, '', null, 23),
      make('13800001111', ['集成电路'], '2026-10-18T09:10:00+08:00', 'paid', 'pending', 'offline', 0, APPLY_C, '', '', null, 24),
      make('13911112222', ['生物医药'], '2026-09-12T16:00:00+08:00', 'paid', 'done', 'offline', 0, APPLY_B, GROUP_B, ISSUED_TIME, ISSUED_FILES, 31),
      make('13722223333', ['集成电路'], '2026-09-02T10:18:00+08:00', 'paid', 'done', 'wechat', 0, APPLY_B, GROUP_B, ISSUED_TIME, ISSUED_FILES, 32),
      make('13566667777', ['生物医药'], '2026-08-20T13:25:00+08:00', 'paid', 'done', 'offline', 0.1, APPLY_B, '', '2026-08-22 09:36:12', ['订单电子发票.pdf'], 33)
    ];

    const existing = readJson(ORDERS_KEY, null);
    if (Array.isArray(existing) && existing.length) {
      // 旧数据迁移：补齐发票申请信息、开票时间与附件名，保留此前操作结果
      let changed = false;
      existing.forEach((order) => {
        if (!order || typeof order !== 'object') return;
        if (!order.invoiceCompany) {
          Object.assign(order, order.invoiceStatus === 'done' ? APPLY_B : APPLY_A);
          changed = true;
        }
        if (order.invoiceStatus === 'done' && !Array.isArray(order.invoiceFiles)) {
          const legacy = Array.isArray(order.invoiceRecords) ? order.invoiceRecords.map((item) => item && item.fileName).filter(Boolean) : [];
          order.invoiceFiles = legacy.length ? legacy : [`订单${order.id}-电子发票.pdf`];
          order.invoiceTime = order.invoiceTime || fmtDate(order.paidAt || order.pushedAt);
          changed = true;
        }
        if (order.invoiceStatus === 'done' && !order.invoiceGroupId) {
          order.invoiceGroupId = GROUP_B; // 历史已开票订单归为同一合并组，便于演示整组查看
          changed = true;
        }
      });
      // 订单不足 10 笔时追加演示订单，保证「添加合并订单」有可演示候选
      if (existing.length < 10) {
        const extras = buildSeeds().filter((seed) => !existing.some((item) => item && item.id === seed.id));
        existing.push(...extras.slice(0, 10 - existing.length));
        changed = true;
      }
      if (changed) writeJson(ORDERS_KEY, existing);
      return;
    }
    writeJson(ORDERS_KEY, buildSeeds());
  })();

  function renderAdjustTotal(baseTotal, adjust, originEl, totalEl, resetButton) {
    const adjusted = adjust != null && adjust > 0;
    // 调价后原价划线展示，金额没变时不显示划线避免重复
    const changed = adjusted && adjust !== baseTotal;
    originEl.hidden = !changed;
    originEl.textContent = changed ? money(baseTotal) : '';
    totalEl.textContent = money(adjusted ? adjust : baseTotal);
    resetButton.hidden = !adjusted;
    return adjusted ? adjust : baseTotal;
  }
  function manualPrice(value) {
    const amount = Math.round(Number(value));
    if (!Number.isFinite(amount) || amount <= 0) return { error: '请输入大于 0 的有效金额' };
    if (amount > 99999999) return { error: '金额不能超过 99,999,999 元' };
    return { amount };
  }

  /* 推送订单至用户端（用户端订单功能未上线，此处仅落库，不联动开通） */
  function pushServiceOrder(items, amount, originAmount) {
    const orders = readJson(ORDERS_KEY, []);
    const order = {
      id: `WD${Date.now()}${String(Math.floor(Math.random() * 900) + 100)}`,
      phone: serviceTargetPhone,
      username: (users[serviceTargetPhone] || {}).username || '',
      items,
      originAmount: Number(originAmount),
      amount: Number(amount),
      status: 'pending',
      payMethod: '',
      invoiceStatus: 'none',
      operator: resolveAdminName(),
      pushedAt: new Date().toISOString(),
      source: 'admin'
    };
    orders.unshift(order);
    writeJson(ORDERS_KEY, orders);
    return order;
  }

  /* ---------- 单个开通确认弹窗 ---------- */
  function renderServiceOpenDialog() {
    const target = serviceOpenTarget;
    if (!target) return;
    const entry = serviceCatalog().find((item) => item.name === target.name) || { name: target.name, categories: [] };
    const sale = serviceSaleMode(target.name);
    const price = sale.mode === 'price' ? sale.price : 0;
    const nowIso = new Date().toISOString();
    const baseTotal = price * target.term;
    $('#serviceOpenDialogUser').textContent = serviceUserLabel();
    $('#serviceOpenName').textContent = target.name;
    $('#serviceOpenCategory').textContent = serviceCategoryLabel(entry);
    $('#serviceOpenPrice').innerHTML = salePriceHtml(target.name, price);
    $('#serviceOpenExpire').textContent = `${fmtDay(serviceExpireAt(nowIso, target.term))} 到期`;
    $('#serviceOpenTermPicker').innerHTML = termPickerHtml(target.term);
    const manual = sale.mode === 'contact';
    $('#serviceOpenManualTip').hidden = !manual;
    $('#serviceOpenAdjust').textContent = manual ? '设置开通金额' : '价格调整';
    $('#serviceOpenReset').textContent = manual ? '清除金额' : '恢复原价';
    renderAdjustTotal(baseTotal, serviceOpenAdjust, $('#serviceOpenOrigin'), $('#serviceOpenTotal'), $('#serviceOpenReset'));
    if (manual && serviceOpenAdjust == null) $('#serviceOpenTotal').textContent = '请设置开通金额';
    // 人工开通必须录入大于 0 的成交价，未设定前不允许确认/推送订单
    const amount = serviceOpenAdjust != null ? serviceOpenAdjust : baseTotal;
    $('#serviceOpenDialogSave').disabled = !(Number(amount) > 0);
    $('#serviceOpenPushOrder').disabled = !(Number(amount) > 0);
  }
  function openServiceOpenDialog(name) {
    serviceOpenTarget = { name, term: defaultServiceTerm(name) };
    serviceOpenAdjust = null;
    $('#serviceOpenAdjustEditor').hidden = true;
    renderServiceOpenDialog();
    openDialogLayer($('#serviceOpenDialogLayer'));
  }
  function closeServiceOpenDialog() {
    closeDialogLayer($('#serviceOpenDialogLayer'));
    $('#serviceOpenAdjustEditor').hidden = true;
  }
  $('#serviceOpenTermPicker').addEventListener('click', (event) => {
    const button = event.target.closest('[data-term-option]');
    if (!button || !serviceOpenTarget) return;
    serviceOpenTarget.term = Number(button.dataset.termOption);
    // 固定价链：年限变了，手工调价失效；仅联系客服：整体金额由运营设定，不随年限变化
    if (serviceSaleMode(serviceOpenTarget.name).mode === 'price') {
      serviceOpenAdjust = null;
      $('#serviceOpenAdjustEditor').hidden = true;
    }
    renderServiceOpenDialog();
  });
  /* 价格调整：展开行内输入 */
  $('#serviceOpenAdjust').addEventListener('click', () => {
    if (!serviceOpenTarget) return;
    const price = serviceBillablePrice(serviceOpenTarget.name);
    const editor = $('#serviceOpenAdjustEditor');
    editor.hidden = false;
    const input = $('#serviceOpenAdjustInput');
    input.placeholder = price > 0 ? '请输入调整后的合计金额' : '请输入整体开通金额';
    input.value = serviceOpenAdjust != null ? serviceOpenAdjust : (price * serviceOpenTarget.term || '');
    input.focus();
    input.select();
  });
  $('#serviceOpenAdjustCancel').addEventListener('click', () => { $('#serviceOpenAdjustEditor').hidden = true; });
  function applyOpenAdjust() {
    const result = manualPrice($('#serviceOpenAdjustInput').value);
    if (result.error) { toast(result.error); return; }
    serviceOpenAdjust = result.amount;
    $('#serviceOpenAdjustEditor').hidden = true;
    renderServiceOpenDialog();
  }
  $('#serviceOpenAdjustSave').addEventListener('click', applyOpenAdjust);
  $('#serviceOpenAdjustInput').addEventListener('keydown', (event) => { if (event.key === 'Enter') applyOpenAdjust(); });
  $('#serviceOpenReset').addEventListener('click', () => {
    serviceOpenAdjust = null;
    $('#serviceOpenAdjustEditor').hidden = true;
    renderServiceOpenDialog();
    toast(serviceSaleMode(serviceOpenTarget.name).mode === 'contact' ? '已清除设定金额' : '已恢复按单价计算');
  });
  $('#serviceOpenDialogClose').addEventListener('click', closeServiceOpenDialog);
  $('#serviceOpenDialogCancel').addEventListener('click', closeServiceOpenDialog);
  $('#serviceOpenDialogSave').addEventListener('click', () => {
    const target = serviceOpenTarget;
    if (!target) return;
    const baseTotal = serviceBillablePrice(target.name) * target.term;
    const amount = serviceOpenAdjust != null ? serviceOpenAdjust : baseTotal;
    if (!(Number(amount) > 0)) { toast('请先设置开通金额'); return; }
    // 成交单价按实际支付金额折算（手改过合计则折算到单价），冻结后不受后续调价影响
    const dealPrice = Math.round(amount / Math.max(1, target.term));
    commitServiceChanges({ open: [{ name: target.name, term: target.term, price: dealPrice }] });
    closeServiceOpenDialog();
    toast(`已开通「${target.name}」${target.term} 年服务，合计 ${money(amount)}`);
  });
  $('#serviceOpenPushOrder').addEventListener('click', () => {
    const target = serviceOpenTarget;
    if (!target) return;
    const baseTotal = serviceBillablePrice(target.name) * target.term;
    const amount = serviceOpenAdjust != null ? serviceOpenAdjust : baseTotal;
    if (!(Number(amount) > 0)) { toast('请先设置开通金额'); return; }
    const dealPrice = Math.round(amount / Math.max(1, target.term));
    const order = pushServiceOrder([{ name: target.name, term: target.term, price: dealPrice }], amount, baseTotal);
    closeServiceOpenDialog();
    toast(`订单 ${order.id} 已推送至用户端，待用户支付 ${money(amount)}`);
  });

  /* ---------- 批量开通弹窗 ---------- */
  function batchSelectedNames() {
    const graphIndex = graphChainOrderIndex();
    return [...serviceSelection.catalog].sort((a, b) => graphOrderOf(graphIndex, a) - graphOrderOf(graphIndex, b));
  }
  function batchDefaultAmount(name) {
    const amount = serviceBillablePrice(name) * serviceBatchTerm;
    return amount > 0 ? amount : null;
  }
  function resetBatchItemAmounts() {
    serviceBatchItemAmounts = {};
    batchSelectedNames().forEach((name) => {
      const amount = batchDefaultAmount(name);
      if (amount != null) serviceBatchItemAmounts[name] = amount;
    });
  }
  // 整体金额均分：余数依次分给前几条，保证各条之和严格等于整体金额
  function distributeBatchTotal(total, names) {
    if (!names.length || !(total > 0)) return;
    const base = Math.floor(total / names.length);
    const remainder = total - base * names.length;
    serviceBatchItemAmounts = {};
    names.forEach((name, index) => { serviceBatchItemAmounts[name] = base + (index < remainder ? 1 : 0); });
  }
  function batchTotalFromItems(names) {
    return names.reduce((sum, name) => sum + (Number(serviceBatchItemAmounts[name]) || 0), 0);
  }
  function batchAllPriced(names) {
    return names.length > 0 && names.every((name) => Number(serviceBatchItemAmounts[name]) > 0);
  }
  function updateBatchTotalUi() {
    const names = batchSelectedNames();
    const ready = batchAllPriced(names);
    $('#serviceBatchTotal').textContent = ready ? money(batchTotalFromItems(names)) : '请设置开通金额';
    $('#serviceBatchOpenSave').disabled = !ready;
    $('#serviceBatchPushOrder').disabled = !ready;
  }
  function renderServiceBatchOpen() {
    const names = batchSelectedNames();
    $('#serviceBatchOpenUser').textContent = serviceUserLabel();
    $('#serviceBatchTermPicker').innerHTML = termPickerHtml(serviceBatchTerm);
    const baseTotal = names.reduce((sum, name) => sum + serviceBillablePrice(name) * serviceBatchTerm, 0);
    $('#serviceBatchList').innerHTML = names.map((name) => {
      const price = serviceBillablePrice(name);
      const subtotal = Number(serviceBatchItemAmounts[name]) || 0;
      const defaultSubtotal = price * serviceBatchTerm;
      const changed = subtotal > 0 && defaultSubtotal > 0 && subtotal !== defaultSubtotal;
      const subtotalHtml = `<label class="admin-batch-price"><span>¥</span><input type="number" min="1" step="100" data-batch-price="${escapeHtml(name)}" value="${subtotal > 0 ? subtotal : ''}" placeholder="请输入" aria-label="${escapeHtml(name)}开通金额" /></label>${changed ? `<em class="admin-batch-hint">默认 ${money(defaultSubtotal)}</em>` : ''}`;
      return `<tr><td>${escapeHtml(name)}</td><td>${salePriceHtml(name, price)}</td><td>${serviceBatchTerm} 年</td><td class="admin-batch-subtotal">${subtotalHtml}</td></tr>`;
    }).join('');
    const ready = batchAllPriced(names);
    const total = batchTotalFromItems(names);
    $('#serviceBatchReset').textContent = names.every((name) => serviceSaleMode(name).mode === 'contact') ? '清除金额' : '恢复原价';
    $('#serviceBatchOrigin').hidden = !(ready && total !== baseTotal);
    $('#serviceBatchOrigin').textContent = ready && total !== baseTotal ? money(baseTotal) : '';
    $('#serviceBatchReset').hidden = !ready;
    $('#serviceBatchTotal').textContent = ready ? money(total) : '请设置开通金额';
    $('#serviceBatchOpenSave').disabled = !ready;
    $('#serviceBatchPushOrder').disabled = !ready;
    renderServiceFoot();
  }
  function openServiceBatchOpen() {
    if (!serviceSelection.catalog.size) { toast('请先勾选要开通的产业链'); return; }
    serviceBatchAdjust = null;
    $('#serviceBatchAdjustEditor').hidden = true;
    resetBatchItemAmounts();
    renderServiceBatchOpen();
    openDialogLayer($('#serviceBatchOpenLayer'));
  }
  function closeServiceBatchOpen() {
    closeDialogLayer($('#serviceBatchOpenLayer'));
    $('#serviceBatchAdjustEditor').hidden = true;
  }
  $('#serviceBatchTermPicker').addEventListener('click', (event) => {
    const button = event.target.closest('[data-term-option]');
    if (!button) return;
    serviceBatchTerm = Number(button.dataset.termOption);
    serviceBatchAdjust = null;
    $('#serviceBatchAdjustEditor').hidden = true;
    // 已录入整体金额则不随年限变化，否则按新年限重算有配置价产业链的默认小计
    if (serviceBatchAdjust == null) resetBatchItemAmounts();
    renderServiceBatchOpen();
  });
  $('#serviceBatchAdjust').addEventListener('click', () => {
    const names = batchSelectedNames();
    const editor = $('#serviceBatchAdjustEditor');
    editor.hidden = false;
    const input = $('#serviceBatchAdjustInput');
    input.placeholder = names.length > 1 ? '输入总价后均分到各产业链，可再单独调整' : '请输入开通金额';
    input.value = serviceBatchAdjust != null ? serviceBatchAdjust : (batchTotalFromItems(names) || '');
    input.focus();
    input.select();
  });
  $('#serviceBatchAdjustCancel').addEventListener('click', () => { $('#serviceBatchAdjustEditor').hidden = true; });
  function applyBatchAdjust() {
    const result = manualPrice($('#serviceBatchAdjustInput').value);
    if (result.error) { toast(result.error); return; }
    serviceBatchAdjust = result.amount;
    distributeBatchTotal(serviceBatchAdjust, batchSelectedNames());
    $('#serviceBatchAdjustEditor').hidden = true;
    renderServiceBatchOpen();
  }
  $('#serviceBatchAdjustSave').addEventListener('click', applyBatchAdjust);
  $('#serviceBatchAdjustInput').addEventListener('keydown', (event) => { if (event.key === 'Enter') applyBatchAdjust(); });
  $('#serviceBatchReset').addEventListener('click', () => {
    serviceBatchAdjust = null;
    $('#serviceBatchAdjustEditor').hidden = true;
    resetBatchItemAmounts();
    renderServiceBatchOpen();
    toast('已恢复默认金额');
  });
  // 逐条调整金额：只更新合计与按钮状态，不重绘输入框以免打断输入
  $('#serviceBatchList').addEventListener('input', (event) => {
    const input = event.target.closest('[data-batch-price]');
    if (!input) return;
    const name = input.dataset.batchPrice;
    const amount = Math.round(Number(input.value));
    if (Number.isFinite(amount) && amount > 0) serviceBatchItemAmounts[name] = amount;
    else delete serviceBatchItemAmounts[name];
    serviceBatchAdjust = batchTotalFromItems(batchSelectedNames()) || null;
    updateBatchTotalUi();
  });
  $('#serviceBatchOpenClose').addEventListener('click', closeServiceBatchOpen);
  $('#serviceBatchOpenCancel').addEventListener('click', closeServiceBatchOpen);
  $('#serviceBatchOpenSave').addEventListener('click', () => {
    const names = batchSelectedNames();
    if (!names.length) return;
    const invalid = names.find((name) => !(Number(serviceBatchItemAmounts[name]) > 0));
    if (invalid) { toast(`请为「${invalid}」设置开通金额`); return; }
    const amount = batchTotalFromItems(names);
    serviceSelection.catalog.clear();
    // 每条产业链按自身开通金额折算并冻结成交单价，保证所有开通服务都有价格记录
    commitServiceChanges({ open: names.map((name) => ({
      name,
      term: serviceBatchTerm,
      price: Math.round(Number(serviceBatchItemAmounts[name]) / Math.max(1, serviceBatchTerm))
    })) });
    closeServiceBatchOpen();
    toast(`已批量开通 ${names.length} 条产业链，合计 ${money(amount)}`);
  });
  $('#serviceBatchPushOrder').addEventListener('click', () => {
    const names = batchSelectedNames();
    if (!names.length) return;
    if (!batchAllPriced(names)) { toast('请先为每条产业链设置开通金额'); return; }
    const baseTotal = names.reduce((sum, name) => sum + serviceBillablePrice(name) * serviceBatchTerm, 0);
    const amount = batchTotalFromItems(names);
    const items = names.map((name) => ({
      name,
      term: serviceBatchTerm,
      price: Math.round(Number(serviceBatchItemAmounts[name]) / Math.max(1, serviceBatchTerm))
    }));
    const order = pushServiceOrder(items, amount, baseTotal);
    serviceSelection.catalog.clear();
    closeServiceBatchOpen();
    renderServiceDialog();
    toast(`订单 ${order.id} 已推送至用户端（${names.length} 条产业链），待用户支付 ${money(amount)}`);
  });

  /* ---------- 取消服务确认弹窗（单个 / 批量共用） ---------- */
  function renderServiceCancelDialog() {
    const names = serviceCancelTargets;
    const record = users[serviceTargetPhone] || {};
    const openedAt = record.chainOpenedAt || {};
    const terms = record.chainTerm || {};
    $('#serviceCancelTitle').textContent = names.length > 1 ? `批量取消服务（${names.length} 条）` : '确认取消服务';
    $('#serviceCancelUser').textContent = serviceUserLabel();
    $('#serviceCancelText').textContent = names.length > 1
      ? '取消后客户将立即失去以上产业链的查看权限，操作不可撤销。'
      : '取消后客户将立即失去该产业链的查看权限，操作不可撤销。';
    $('#serviceCancelList').innerHTML = names.map((name) => {
      const entry = serviceCatalog().find((item) => item.name === name);
      const term = Number(terms[name]) || defaultServiceTerm(name);
      return `<div class="admin-cancel-item">
        <div><b>${escapeHtml(name)}</b><span>${escapeHtml(entry ? serviceCategoryLabel(entry) : '未分类')}</span></div>
        <div class="admin-cancel-meta">${term} 年${openedAt[name] ? `（${fmtDay(openedAt[name])} 开通）` : ''}</div>
      </div>`;
    }).join('');
    $('#serviceCancelConfirm').textContent = names.length > 1 ? `确认取消（${names.length}）` : '确认取消';
  }
  function openServiceCancelDialog(names) {
    serviceCancelTargets = names.filter(Boolean);
    if (!serviceCancelTargets.length) return;
    renderServiceCancelDialog();
    openDialogLayer($('#serviceCancelLayer'));
  }
  function closeServiceCancelDialog() { closeDialogLayer($('#serviceCancelLayer')); }
  $('#serviceCancelClose').addEventListener('click', closeServiceCancelDialog);
  $('#serviceCancelBack').addEventListener('click', closeServiceCancelDialog);
  $('#serviceCancelConfirm').addEventListener('click', () => {
    const names = [...serviceCancelTargets];
    if (!names.length) return;
    serviceSelection.opened.clear();
    serviceSelection.catalog.clear();
    commitServiceChanges({ cancel: names });
    closeServiceCancelDialog();
    toast(names.length > 1 ? `已批量取消 ${names.length} 条产业链服务` : `已取消「${names[0]}」服务`);
  });

  /* 表格行内操作：开通走确认弹窗，取消走二次确认 */
  function bindServiceActions(root) {
    $$('[data-service-action]', root).forEach((button) => button.addEventListener('click', () => {
      const name = button.dataset.serviceAction;
      if (button.dataset.serviceOpen === 'true') openServiceOpenDialog(name);
      else openServiceCancelDialog([name]);
    }));
  }
  /* 行勾选 */
  function bindServiceChecks(root, tab) {
    $$('[data-service-check]', root).forEach((box) => box.addEventListener('change', () => {
      const name = box.dataset.serviceCheck;
      if (box.checked) serviceSelection[tab].add(name);
      else serviceSelection[tab].delete(name);
      renderServiceFoot();
      // 已开通行不可勾选，全选的比较基准只取可选行
      syncSelectionCheckAll(tab, tab === 'opened' ? openedVisibleNames : catalogSelectableNames);
    }));
  }
  let openedVisibleNames = [];
  let catalogVisibleNames = [];
  let catalogSelectableNames = [];
  function renderServiceDialog() {
    const record = users[serviceTargetPhone] || {};
    const chains = userChainList(record);
    const openedAt = ensureOpenedAt(record, chains);
    const terms = ensureServiceTerm(record, chains);
    ensureChainPrice(record, chains);
    const catalog = serviceCatalog();
    const byName = new Map(catalog.map((entry) => [entry.name, entry]));
    const openedSet = new Set(chains);
    $('#serviceDialogUser').textContent = `用户：${serviceTargetPhone}${record.username ? `（${record.username}）` : ''}`;

    const openedFilter = serviceFilters.opened;
    const openedItems = chains.map((name) => byName.get(name) || { name, categories: [] })
      .filter((entry) => (!openedFilter.category || entry.categories.includes(openedFilter.category)) && (!openedFilter.query || entry.name.toLowerCase().includes(openedFilter.query.trim().toLowerCase())))
      .sort((a, b) => compareServiceTime(a, b, openedFilter.sort, openedAt));
    // 勾选集合同步：过滤/取消后清掉已不可见的选中项
    openedVisibleNames = openedItems.map((entry) => entry.name);
    [...serviceSelection.opened].forEach((name) => { if (!openedVisibleNames.includes(name)) serviceSelection.opened.delete(name); });
    $('#serviceOpenedList').innerHTML = openedItems.map((entry, index) => {
      // 已开通服务展示成交价：前台付款或后台人工开通，均保留开通时的价格记录
      const sale = serviceSaleMode(entry.name);
      const dealPrice = chainDealPrice(record, entry.name);
      const nowPrice = sale.mode === 'price' ? sale.price : 0;
      const priceCell = nowPrice > 0 && nowPrice !== dealPrice
        ? `<span class="admin-deal-price">${money(dealPrice)}</span><em class="admin-deal-now" title="原价">原价 ${money(nowPrice)}</em>`
        : `${money(dealPrice)}${sale.mode === 'contact' ? '<em class="admin-deal-now" title="开通时冻结的成交价">成交价</em>' : ''}`;
      return `<tr>
      <td class="th-check"><input type="checkbox" class="admin-check" data-service-check="${escapeHtml(entry.name)}" ${serviceSelection.opened.has(entry.name) ? 'checked' : ''} aria-label="选择${escapeHtml(entry.name)}" /></td>
      <td class="td-sub">${index + 1}</td><td>${escapeHtml(entry.name)}</td><td>${escapeHtml(serviceCategoryLabel(entry))}</td>
      <td class="admin-deal-cell">${priceCell}</td>
      <td>${serviceStatusHtml(entry.name, openedAt, terms)}</td>
      <td class="admin-service-term">${serviceTermHtml(entry.name, openedAt, terms)}</td>
      <td class="td-sub">${fmtDate(openedAt[entry.name])}</td>
      <td><button type="button" class="admin-service-action is-danger" data-service-action="${escapeHtml(entry.name)}" data-service-open="false">取消</button></td>
    </tr>`;
    }).join('');
    $('#serviceOpenedEmpty').hidden = openedItems.length > 0;
    $('#serviceOpenedSummary').textContent = `共 ${chains.length} 条已开通服务`;
    updateOpenedCategoryLabel();
    $('#serviceOpenedSearch').value = openedFilter.query;
    updateServiceSortButton('serviceOpenedSort', openedFilter.sort);
    bindServiceActions($('#serviceOpenedList'));
    bindServiceChecks($('#serviceOpenedList'), 'opened');
    syncSelectionCheckAll('opened', openedVisibleNames);

    const catalogFilter = serviceFilters.catalog;
    const graphIndex = graphChainOrderIndex();
    const catalogItems = catalog.filter((entry) => (!catalogFilter.category || entry.categories.includes(catalogFilter.category)) && (!catalogFilter.query || entry.name.toLowerCase().includes(catalogFilter.query.trim().toLowerCase())))
      .sort((a, b) => {
        const graphDiff = graphOrderOf(graphIndex, a.name) - graphOrderOf(graphIndex, b.name);
        // 默认按「图谱管理 → 图谱列表」的分类与链顺序排列
        if (catalogFilter.sort === 'graph') return graphDiff;
        return compareServiceTime(a, b, catalogFilter.sort, openedAt) || graphDiff;
      });
    catalogVisibleNames = catalogItems.map((entry) => entry.name);
    [...serviceSelection.catalog].forEach((name) => { if (!catalogVisibleNames.includes(name)) serviceSelection.catalog.delete(name); });
    $('#serviceCatalogList').innerHTML = catalogItems.map((entry, index) => {
      const isOpened = openedSet.has(entry.name);
      const checked = serviceSelection.catalog.has(entry.name);
      // 已开通的行不参与批量开通，勾选位展示为不可选的复选框
      const checkCell = isOpened
        ? `<td class="th-check"><input type="checkbox" class="admin-check" disabled aria-label="${escapeHtml(entry.name)}已开通，不可选择" /></td>`
        : `<td class="th-check"><input type="checkbox" class="admin-check" data-service-check="${escapeHtml(entry.name)}" ${checked ? 'checked' : ''} aria-label="选择${escapeHtml(entry.name)}" /></td>`;
      return `<tr>${checkCell}<td class="td-sub">${index + 1}</td><td>${escapeHtml(entry.name)}</td><td>${escapeHtml(serviceCategoryLabel(entry))}</td>
        <td>${salePriceHtml(entry.name, serviceBillablePrice(entry.name))}</td>
        <td><span class="admin-service-status${isOpened ? ' is-opened' : ''}">${isOpened ? '已开通' : '未开通'}</span></td>
        <td class="td-sub">${isOpened ? fmtDate(openedAt[entry.name]) : '—'}</td>
        <td><button type="button" class="admin-service-action${isOpened ? ' is-danger' : ''}" data-service-action="${escapeHtml(entry.name)}" data-service-open="${!isOpened}">${isOpened ? '取消' : '开通'}</button></td></tr>`;
    }).join('');
    $('#serviceCatalogEmpty').hidden = catalogItems.length > 0;
    $('#serviceCatalogSummary').textContent = `共 ${catalogItems.length} 条产业链，已开通 ${chains.length} 条`;
    updateCatalogCategoryLabel();
    $('#serviceCatalogSearch').value = catalogFilter.query;
    updateServiceSortButton('serviceCatalogSort', catalogFilter.sort);
    bindServiceActions($('#serviceCatalogList'));
    bindServiceChecks($('#serviceCatalogList'), 'catalog');
    catalogSelectableNames = catalogItems.filter((entry) => !openedSet.has(entry.name)).map((entry) => entry.name);
    syncSelectionCheckAll('catalog', catalogSelectableNames);
    renderServiceFoot();
  }
  function openServiceDialog(phone) {
    serviceTargetPhone = phone;
    activeServiceTab = 'opened';
    serviceSelection.opened.clear();
    serviceSelection.catalog.clear();
    serviceBatchTerm = 1;
    Object.assign(serviceFilters.opened, { category: '', query: '', sort: 'desc' });
    Object.assign(serviceFilters.catalog, { category: '', query: '', sort: 'graph' });
    renderServiceDialog();
    setServiceTab('opened');
    openDialogLayer(serviceDialogLayer);
  }
  function closeServiceDialog() {
    closeDialogLayer(serviceDialogLayer);
    closeServiceOpenDialog();
    closeServiceBatchOpen();
    closeServiceCancelDialog();
  }
  $$('[data-service-tab]').forEach((button) => button.addEventListener('click', () => setServiceTab(button.dataset.serviceTab)));
  $('#serviceOpenedSearch').addEventListener('input', (event) => { serviceFilters.opened.query = event.target.value; renderServiceDialog(); });
  $('#serviceCatalogSearch').addEventListener('input', (event) => { serviceFilters.catalog.query = event.target.value; renderServiceDialog(); });
  function updateServiceSortButton(id, direction) {
    const button = $('#' + id);
    const ascending = direction === 'asc';
    const byGraph = direction === 'graph';
    button.classList.toggle('is-ascending', ascending);
    button.classList.toggle('is-graph', byGraph);
    button.closest('th').setAttribute('aria-sort', byGraph ? 'none' : ascending ? 'ascending' : 'descending');
    button.setAttribute('aria-label', `开通时间：${byGraph ? '当前按图谱顺序排列' : ascending ? '最早优先' : '最新优先'}，点击切换排序`);
    button.title = byGraph ? '当前按图谱顺序排列，点击按开通时间最新优先' : ascending ? '当前最早优先，点击恢复图谱顺序' : '当前最新优先，点击最早优先';
  }
  $('#serviceOpenedSort').addEventListener('click', () => { serviceFilters.opened.sort = serviceFilters.opened.sort === 'desc' ? 'asc' : 'desc'; renderServiceDialog(); });
  // 服务列表：图谱顺序（默认）→ 最新优先 → 最早优先 → 图谱顺序
  $('#serviceCatalogSort').addEventListener('click', () => {
    const next = { graph: 'desc', desc: 'asc', asc: 'graph' };
    serviceFilters.catalog.sort = next[serviceFilters.catalog.sort] || 'desc';
    renderServiceDialog();
  });
  $('#serviceDialogClose').addEventListener('click', closeServiceDialog);
  // 关闭按钮已移除，改为页脚的批量操作；点击遮罩仍可关闭
  serviceDialogLayer.addEventListener('click', (event) => { if (event.target === serviceDialogLayer) closeServiceDialog(); });

  /* 全选 / 批量按钮 */
  $('#serviceOpenedCheckAll').addEventListener('change', (event) => {
    if (event.target.checked) openedVisibleNames.forEach((name) => serviceSelection.opened.add(name));
    else serviceSelection.opened.clear();
    renderServiceDialog();
  });
  $('#serviceCatalogCheckAll').addEventListener('change', (event) => {
    if (event.target.checked) catalogSelectableNames.forEach((name) => serviceSelection.catalog.add(name));
    else serviceSelection.catalog.clear();
    renderServiceDialog();
  });
  $('#serviceBatchOpen').addEventListener('click', openServiceBatchOpen);
  $('#serviceBatchCancel').addEventListener('click', () => {
    if (!serviceSelection.opened.size) { toast('请先勾选要取消的已开通服务'); return; }
    openServiceCancelDialog([...serviceSelection.opened]);
  });

  /* ---------- 产业链价格 ---------- */
  let priceDialogTarget = '';
  function renderPriceTable() {
    const body = $('#priceTableBody');
    if (!body) return;
    // 严格按「图谱管理 → 图谱列表」顺序
    const graphIndex = graphChainOrderIndex();
    const rows = [...graphIndex.entries()].sort((a, b) => a[1] - b[1]).map(([name]) => name);
    if (tableSortState['price-updated'] !== 'default') {
      const dir = sortDirection('price-updated');
      rows.sort((a, b) => dir * String(servicePriceUpdatedAt(a) || '').localeCompare(String(servicePriceUpdatedAt(b) || '')) || a.localeCompare(b, 'zh-Hans-CN'));
    }
    // 所属分类：与「图谱列表」的分类归属保持一致（取图谱顺序中第一个包含该链的分类）
    const categoryOf = new Map();
    orderedGroupValues().forEach((value) => {
      const group = defaultGroups.find((item) => item.value === value);
      if (!group) return;
      chainOrderOf(group).forEach((name) => {
        if (!categoryOf.has(name)) categoryOf.set(name, group.label);
      });
    });
    body.innerHTML = rows.map((name, index) => {
      const sale = serviceSaleMode(name);
      const updatedAt = servicePriceUpdatedAt(name);
      const count = chainOpenedUsers(name).length;
      const category = categoryOf.get(name) || '未分类';
      const saleText = sale.mode === 'contact'
        ? '<span class="admin-price-contact">仅联系客服</span>'
        : `¥${sale.price.toLocaleString('zh-CN')} <small>/ 年</small>`;
      return `<tr>
        <td class="td-sub">${index + 1}</td>
        <td>${escapeHtml(name)}</td>
        <td class="td-sub admin-price-category">${escapeHtml(category)}</td>
        <td class="admin-price-value">${saleText}</td>
        <td class="td-sub">${updatedAt ? fmtDate(updatedAt) : '<span class="admin-price-none">默认</span>'}</td>
        <td>${count ? `<button type="button" class="admin-count-link" data-price-users="${escapeHtml(name)}">${count} 位</button>` : '<span class="admin-price-none">0 位</span>'}</td>
        <td><button type="button" class="admin-service-action" data-price-edit="${escapeHtml(name)}">开通方式</button></td>
      </tr>`;
    }).join('');
    $('#priceEmpty').hidden = rows.length > 0;
    const contactCount = rows.filter((name) => serviceSaleMode(name).mode === 'contact').length;
    $('#priceSummary').textContent = `共 ${rows.length} 条产业链，其中 ${contactCount} 条仅联系客服，已开通用户合计 ${Object.keys(users).filter((phone) => userChainList(users[phone]).length).length} 位`;
    $$('[data-price-edit]', body).forEach((button) => button.addEventListener('click', () => openPriceDialog(button.dataset.priceEdit)));
    $$('[data-price-users]', body).forEach((button) => button.addEventListener('click', () => openPriceUsersDialog(button.dataset.priceUsers)));
  }

  /* 价格调整弹窗 */
  function openPriceDialog(name) {
    priceDialogTarget = name;
    const sale = serviceSaleMode(name);
    const contact = sale.mode === 'contact';
    $('#priceDialogName').textContent = name;
    $('#priceDialogCurrent').textContent = contact ? '仅联系客服' : money(sale.price);
    $('#priceDialogModeContact').checked = contact;
    $('#priceDialogModePrice').checked = !contact;
    $('#priceDialogInput').value = contact ? '' : sale.price;
    $('#priceDialogError').hidden = true;
    // 说明影响范围：已开通/已下单的价格不变，只有后续购买走新价
    const affected = chainOpenedUsers(name).length;
    $('#priceDialogNote').innerHTML = affected
      ? `已开通该产业链的 <b>${affected}</b> 位用户按原成交价保持不变，调整仅对之后的新开通与续费生效。`
      : '调整仅对之后的新开通与续费生效。';
    syncPriceDialogMode();
    openDialogLayer($('#priceDialogLayer'));
    if (!contact) setTimeout(() => { const input = $('#priceDialogInput'); input.focus(); input.select(); }, 60);
  }
  function closePriceDialog() { closeDialogLayer($('#priceDialogLayer')); priceDialogTarget = ''; }
  // 按开通方式切换输入区：仅联系客服时隐藏价格输入、不做价格校验
  function syncPriceDialogMode() {
    const contact = $('#priceDialogModeContact').checked;
    $('#priceDialogPriceRow').hidden = contact;
    $('#priceDialogError').hidden = true;
    if (contact) {
      $('#priceDialogPreview').textContent = '该产业链仅支持联系客服沟通开通，前台不展示价格，也不提供在线开通按钮。';
    } else {
      syncPricePreview();
    }
  }
  function syncPricePreview() {
    if ($('#priceDialogModeContact').checked) return;
    const value = Number($('#priceDialogInput').value);
    const valid = Number.isFinite(value) && value > 0;
    const current = priceDialogTarget ? serviceSaleMode(priceDialogTarget).price : 0;
    const diffText = !current ? '首次设置价格'
      : diffTextOf(value - current, current);
    $('#priceDialogPreview').innerHTML = valid
      ? `调整后将按 <b>${money(value)}</b> / 年计费，${diffText}`
      : '<span class="admin-price-warn">请输入大于 0 的价格</span>';
  }
  function diffTextOf(diff, current) {
    if (!current) return '首次设置价格';
    return diff === 0 ? '与当前一致'
      : diff > 0 ? `较当前上调 ${money(diff)}（+${((diff / current) * 100).toFixed(1)}%）`
        : `较当前下调 ${money(-diff)}（${((diff / current) * 100).toFixed(1)}%）`;
  }

  /* 开通用户列表弹窗 */
  function openPriceUsersDialog(name) {
    const openedAtOf = (record) => (record.chainOpenedAt && record.chainOpenedAt[name]) || '';
    const list = chainOpenedUsers(name)
      .sort((a, b) => new Date(openedAtOf(b.record) || 0) - new Date(openedAtOf(a.record) || 0));
    $('#priceUsersTitle').textContent = `${name} · 开通用户`;
    $('#priceUsersSub').textContent = `共 ${list.length} 位用户已开通，按开通时间倒序`;
    const sale = serviceSaleMode(name);
    const nowPrice = sale.mode === 'price' ? sale.price : 0;
    $('#priceUsersList').innerHTML = list.length
      ? list.map((item) => {
        const term = (item.record.chainTerm && item.record.chainTerm[name]) || defaultServiceTerm(name);
        const disabled = userStatus(item.record) === 'disabled';
        // 每位用户的成交单价（开通时冻结），调价后这里仍然是原成交价；后台人工开通也有价格记录
        const dealPrice = chainDealPrice(item.record, name);
        const priceTag = dealPrice === nowPrice
          ? `<span class="admin-price-user-price">${money(dealPrice)}</span>`
          : `<span class="admin-price-user-price is-frozen" title="开通时冻结的成交单价">${money(dealPrice)}</span>`;
        const sourceTag = sale.mode === 'contact' && dealPrice > 0 ? '<em class="admin-price-user-tag">成交价</em>' : '';
        return `<div class="admin-price-user">
          <div class="admin-price-user-main"><b>${escapeHtml(item.phone)}</b><span>${item.record.username ? escapeHtml(item.record.username) : '未设用户名'}</span>${disabled ? '<em class="admin-price-user-tag">已停用</em>' : ''}</div>
          <div class="admin-price-user-meta">${priceTag}${sourceTag}<span class="admin-price-user-term">${term} 年</span><span>${openedAtOf(item.record) ? fmtDate(openedAtOf(item.record)) : '—'} 开通</span></div>
        </div>`;
      }).join('')
      : '<p class="admin-empty">暂无用户开通该产业链</p>';
    openDialogLayer($('#priceUsersLayer'));
  }
  function closePriceUsersDialog() { closeDialogLayer($('#priceUsersLayer')); }
  $('#priceDialogClose').addEventListener('click', closePriceDialog);
  $('#priceDialogCancel').addEventListener('click', closePriceDialog);
  $('#priceDialogInput').addEventListener('input', syncPricePreview);
  $('#priceDialogModeContact').addEventListener('change', syncPriceDialogMode);
  $('#priceDialogModePrice').addEventListener('change', syncPriceDialogMode);
  $('#priceDialogSave').addEventListener('click', () => {
    const name = priceDialogTarget;
    if (!name) return;
    if ($('#priceDialogModeContact').checked) {
      setServiceSaleContact(name);
      closePriceDialog();
      renderPriceTable();
      toast(`「${name}」已设为仅联系客服，前台只展示联系客服入口`);
      return;
    }
    const value = Number($('#priceDialogInput').value);
    if (!Number.isFinite(value) || value <= 0) {
      $('#priceDialogError').hidden = false;
      $('#priceDialogError').textContent = '请输入大于 0 的有效价格';
      return;
    }
    if (value > 9999999) {
      $('#priceDialogError').hidden = false;
      $('#priceDialogError').textContent = '价格不能超过 9,999,999 元/年';
      return;
    }
    setServicePrice(name, Math.round(value));
    closePriceDialog();
    renderPriceTable();
    toast(`「${name}」价格已调整为 ${money(Math.round(value))} / 年，前台可在线开通`);
  });
  $('#priceUsersClose').addEventListener('click', closePriceUsersDialog);
  $('#priceUsersOk').addEventListener('click', closePriceUsersDialog);
  $('#priceUsersLayer').addEventListener('click', (event) => { if (event.target === $('#priceUsersLayer')) closePriceUsersDialog(); });
  $('#priceDialogLayer').addEventListener('click', (event) => { if (event.target === $('#priceDialogLayer')) closePriceDialog(); });
  /* ---------- 用户详情弹窗 ---------- */
  const userDetailDialogLayer = $('#userDetailDialogLayer');

  /* 订单支付方式 / 发票状态的展示映射（订单落库时可能为空，给出演示默认值） */
  const PAY_METHOD_LABEL = {
    wechat: '微信支付',
    offline: '线下支付',
    // 兼容历史数据：旧值统一归入「线下支付」
    alipay: '线下支付',
    bank: '线下支付'
  };
  const orderPayMethod = (order) => {
    const raw = order.payMethod || '';
    if (!raw) return '';
    return raw === 'wechat' ? 'wechat' : 'offline';
  };
  const PAY_STATUS_LABEL = {
    pending: { text: '待支付', cls: 'warn' },
    paid: { text: '已支付', cls: 'ok' },
    closed: { text: '已关闭', cls: 'off' },
    refunded: { text: '已退款', cls: 'off' }
  };
  const INVOICE_STATUS_LABEL = {
    none: { text: '未申请', cls: 'off' },
    pending: { text: '申请中', cls: 'warn' },
    done: { text: '已开票', cls: 'off' }
  };

  function userOrders(phone) {
    const all = readJson(ORDERS_KEY, []);
    if (!Array.isArray(all)) return [];
    return all
      .filter((order) => order && order.phone === phone)
      .sort((a, b) => String(b.pushedAt || '').localeCompare(String(a.pushedAt || '')));
  }

  /* 用户详情抽屉：当前用户 / 当前页签 / 已开通列表展开状态与搜索词 */
  let userDetailPhone = '';
  let userDetailTab = 'basic';
  let userDetailChainExpanded = false;
  let userDetailChainQuery = '';
  const USER_CHAIN_PREVIEW = 6;

  function setUserTab(tab) {
    userDetailTab = tab;
    $$('[data-user-tab]').forEach((button) => {
      const active = button.dataset.userTab === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    $$('[data-user-panel]').forEach((panel) => {
      const active = panel.dataset.userPanel === tab;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    });
    $$('[data-user-filter]').forEach((filters) => {
      filters.hidden = filters.dataset.userFilter !== tab;
      filters.classList.toggle('is-active', !filters.hidden);
    });
  }
  $$('[data-user-tab]').forEach((button) => button.addEventListener('click', () => setUserTab(button.dataset.userTab)));
  $('#userDetailChainSearch').addEventListener('input', (event) => {
    userDetailChainQuery = event.target.value;
    userDetailChainExpanded = false;
    renderUserDetailChains(users[userDetailPhone] || {});
  });

  function renderUserDetailChains(record) {
    const allChains = userChainList(record);
    const openedAt = record.chainOpenedAt || {};
    const terms = ensureServiceTerm(record, allChains);
    ensureChainPrice(record, allChains);
    const byName = new Map(serviceCatalog().map((entry) => [entry.name, entry]));
    const query = userDetailChainQuery.trim().toLowerCase();
    const chains = query ? allChains.filter((name) => name.toLowerCase().includes(query)) : allChains;
    // 数量过多时默认只展示前 N 条，其余折叠，避免抽屉被拉得过长
    const collapsible = !query && chains.length > USER_CHAIN_PREVIEW;
    const visible = collapsible && !userDetailChainExpanded ? chains.slice(0, USER_CHAIN_PREVIEW) : chains;

    $('#userDetailChainCount').textContent = String(allChains.length);
    const tip = $('#userDetailChainTip');
    if (collapsible) {
      tip.hidden = false;
      tip.innerHTML = `该用户共开通 <b>${chains.length}</b> 条产业链，${userDetailChainExpanded ? '已展开全部' : `默认展示前 ${USER_CHAIN_PREVIEW} 条`}。`;
    } else {
      tip.hidden = true;
      tip.innerHTML = '';
    }

    const rows = visible.map((name, index) => {
      const entry = byName.get(name) || { name, categories: [] };
      const expire = serviceExpireAt(openedAt[name], Number(terms[name]) || defaultServiceTerm(name));
      // 展示项与「开通服务管理」保持一致：产业分类 / 价格（成交价）/ 状态 / 服务期 / 开通时间 / 操作
      const sale = serviceSaleMode(name);
      const dealPrice = chainDealPrice(record, name);
      const nowPrice = sale.mode === 'price' ? sale.price : 0;
      const priceCell = nowPrice > 0 && nowPrice !== dealPrice
        ? `<span class="admin-deal-price">${money(dealPrice)}</span><em class="admin-deal-now" title="原价">原价 ${money(nowPrice)}</em>`
        : `${money(dealPrice)}${sale.mode === 'contact' ? '<em class="admin-deal-now" title="开通时冻结的成交价">成交价</em>' : ''}`;
      return `<tr>
        <td class="td-sub">${index + 1}</td>
        <td class="admin-chain-name">${escapeHtml(name)}</td>
        <td class="td-sub">${escapeHtml(serviceCategoryLabel(entry))}</td>
        <td>${priceCell}</td>
        <td>${serviceStatusHtml(name, openedAt, terms)}</td>
        <td>${serviceTermHtml(name, openedAt, terms)}</td>
        <td class="td-sub">${fmtDate(openedAt[name])}</td>
        <td><button type="button" class="admin-service-action is-danger" data-user-service-cancel="${escapeHtml(name)}">取消</button></td>
      </tr>`;
    }).join('');

    // 折叠/展开控制行
    let moreRow = '';
    if (collapsible) {
      const rest = chains.length - USER_CHAIN_PREVIEW;
      moreRow = `<tr class="admin-chain-more-row"><td colspan="8">
        <button type="button" class="admin-chain-more${userDetailChainExpanded ? ' is-collapse' : ''}" id="userDetailChainMore">
          <span>${userDetailChainExpanded ? '收起，只看前 ' + USER_CHAIN_PREVIEW + ' 条' : `展开全部 ${chains.length} 条（还有 ${rest} 条）`}</span>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
        </button></td></tr>`;
    }
    $('#userDetailChainBody').innerHTML = (rows || '') + moreRow;
    const moreButton = $('#userDetailChainMore');
    if (moreButton) {
      moreButton.addEventListener('click', () => {
        userDetailChainExpanded = !userDetailChainExpanded;
        renderUserDetailChains(users[userDetailPhone] || {});
      });
    }
    // 详情页取消开通：与「开通服务管理」同一确认流程，目标用户切换为当前详情用户
    $$('[data-user-service-cancel]').forEach((button) => button.addEventListener('click', () => {
      serviceTargetPhone = userDetailPhone;
      openServiceCancelDialog([button.dataset.userServiceCancel]);
    }));
    // 空态：既包括用户没开通服务，也包括搜索无结果
    const emptyEl = $('#userDetailChainEmpty');
    emptyEl.hidden = visible.length > 0;
    emptyEl.textContent = query ? '没有匹配的已开通产业链' : '暂未开通产业链服务';
  }

  function renderUserDetailOrders(phone) {
    const orders = userOrders(phone);
    $('#userDetailOrderCount').textContent = String(orders.length);
    $('#userDetailOrderEmpty').hidden = orders.length > 0;
    $('#userDetailOrderBody').innerHTML = orders.map((order) => {
      const items = Array.isArray(order.items) ? order.items : [];
      const tags = items.slice(0, 2).map((item) => `<span class="admin-svc-tag">${escapeHtml(item.name)}</span>`).join('');
      const more = items.length > 2 ? `<span class="admin-svc-tag is-more">+${items.length - 2}</span>` : '';
      const chainCell = items.length
        ? `<div class="admin-svc-tags" title="${escapeHtml(items.map((item) => item.name).join('、'))}">${tags}${more}</div>`
        : '<span class="admin-detail-none">—</span>';
      const terms = [...new Set(items.map((item) => Number(item.term) || 0))].filter((term) => term > 0);
      const termCell = terms.length ? (terms.length === 1 ? `${terms[0]} 年` : `${terms.join(' / ')} 年`) : '—';
      const origin = Number(order.originAmount) || Number(order.amount) || 0;
      const paid = Number(order.amount) || 0;
      const pay = PAY_METHOD_LABEL[orderPayMethod(order)] || '<span class="admin-detail-none">—</span>';
      const payStatus = PAY_STATUS_LABEL[order.status] || PAY_STATUS_LABEL.pending;
      const invoice = INVOICE_STATUS_LABEL[order.invoiceStatus] || INVOICE_STATUS_LABEL.none;
      const discount = origin > paid ? `<em class="admin-order-off">已优惠 ${money(origin - paid)}</em>` : '';
      return `<tr>
        <td class="admin-order-id">${escapeHtml(order.id || '—')}</td>
        <td>${chainCell}</td>
        <td>${termCell}</td>
        <td class="admin-order-money">${money(origin)}${discount}</td>
        <td class="admin-order-paid">${money(paid)}</td>
        <td>${pay}</td>
        <td><span class="admin-badge ${payStatus.cls}">${payStatus.text}</span></td>
        <td><span class="admin-badge ${invoice.cls}">${invoice.text}</span></td>
        <td class="td-sub">${fmtDate(order.pushedAt)}</td>
        <td><button type="button" class="admin-order-link" data-order-detail="${escapeHtml(order.id || '')}">查看详情</button></td>
      </tr>`;
    }).join('');
    $$('[data-order-detail]', $('#userDetailOrderBody')).forEach((button) => {
      button.addEventListener('click', () => openOrderDetail(button.dataset.orderDetail));
    });
  }

  /* ---------- 订单详情弹窗 ---------- */
  const orderDetailDialogLayer = $('#orderDetailDialogLayer');
  function openOrderDetail(orderId) {
    const order = userOrders(userDetailPhone).find((item) => item.id === orderId);
    if (!order) return;
    const items = Array.isArray(order.items) ? order.items : [];
    const origin = Number(order.originAmount) || Number(order.amount) || 0;
    const paid = Number(order.amount) || 0;
    const payStatus = PAY_STATUS_LABEL[order.status] || PAY_STATUS_LABEL.pending;
    const invoice = INVOICE_STATUS_LABEL[order.invoiceStatus] || INVOICE_STATUS_LABEL.none;
    const pay = PAY_METHOD_LABEL[orderPayMethod(order)] || '—';
    $('#orderDetailSub').textContent = `${order.phone || userDetailPhone}${order.username ? `（${order.username}）` : ''}`;
    const rows = items.map((item) => {
      const term = Number(item.term) || 1;
      const price = Number(item.price) || 0;
      return `<tr>
        <td>${escapeHtml(item.name || '—')}</td>
        <td class="is-num">${term} 年</td>
        <td class="is-num">${money(price)}</td>
        <td class="is-num">${money(price * term)}</td>
      </tr>`;
    }).join('');
    const discount = origin > paid
      ? `<span>原价 <del>${money(origin)}</del>，已优惠 ${money(origin - paid)}</span>`
      : '';
    $('#orderDetailBody').innerHTML = `
      <div class="admin-od-summary">
        <div class="admin-od-row"><span>订单编号</span><b class="is-mono">${escapeHtml(order.id || '—')}</b></div>
        <div class="admin-od-row"><span>用户ID</span><b class="is-mono">${escapeHtml((users[order.phone] || {}).uid || '—')}</b></div>
        <div class="admin-od-row"><span>订单时间</span><b>${fmtDate(order.pushedAt)}</b></div>
        <div class="admin-od-row"><span>支付方式</span><b>${escapeHtml(pay)}</b></div>
        <div class="admin-od-row"><span>经办人</span><b>${orderPayMethod(order) === 'offline' ? escapeHtml(orderOperator(order)) : '—'}</b></div>
        <div class="admin-od-row"><span>支付状态</span><b><span class="admin-badge ${payStatus.cls}">${payStatus.text}</span></b></div>
        <div class="admin-od-row"><span>发票状态</span><b><span class="admin-badge ${invoice.cls}">${invoice.text}</span></b></div>
        ${order.paidAt ? `<div class="admin-od-row"><span>支付时间</span><b>${fmtDate(order.paidAt)}</b></div>` : ''}
      </div>
      <h4 class="admin-od-title">服务明细<span>${items.length} 项</span></h4>
      <table class="admin-table admin-od-table">
        <thead><tr><th>产业链名称</th><th class="is-num">服务年限</th><th class="is-num">成交单价</th><th class="is-num">小计</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4" class="admin-detail-empty">该订单无服务明细</td></tr>'}</tbody>
      </table>
      <div class="admin-od-total">${discount}<span>实付金额</span><b class="admin-od-paid">${money(paid)}</b></div>`;
    // 申请中的订单可在详情底部直接发起发票开具，其他状态仅提供关闭
    const uploadBtn = $('#orderDetailUploadInvoice');
    uploadBtn.hidden = (order.invoiceStatus || 'none') !== 'pending';
    uploadBtn.onclick = () => openInvoiceIssue(order.id);
    openDialogLayer(orderDetailDialogLayer);
  }
  function closeOrderDetail() { closeDialogLayer(orderDetailDialogLayer); }
  $('#orderDetailClose').addEventListener('click', closeOrderDetail);
  $('#orderDetailOk').addEventListener('click', closeOrderDetail);
  orderDetailDialogLayer.addEventListener('click', (event) => { if (event.target === orderDetailDialogLayer) closeOrderDetail(); });

  /* ---------- 订单管理：筛选 / 统计 / 列表 / 导出 ---------- */
  const ORDER_PAGE_SIZE = 10;
  const orderFilters = { pay: '', status: '', invoice: '', start: '', end: '', keyword: '' };
  let orderPage = 1;
  // 经办人：订单落库时未记录操作人，按来源演示回填；后续新订单由开通时写入 operator
  const orderOperator = (order) => order.operator || (order.source === 'admin' ? '管理员' : '用户');

  function allOrders() {
    const all = readJson(ORDERS_KEY, []);
    return Array.isArray(all) ? all : [];
  }

  function filteredOrders() {
    const key = orderFilters.keyword;
    const list = allOrders().filter((order) => {
      if (!order) return false;
      if (orderFilters.pay && orderPayMethod(order) !== orderFilters.pay) return false;
      if (orderFilters.status && (order.status || 'pending') !== orderFilters.status) return false;
      if (orderFilters.invoice && (order.invoiceStatus || 'none') !== orderFilters.invoice) return false;
      const day = String(order.pushedAt || '').slice(0, 10);
      if (orderFilters.start && (!day || day < orderFilters.start)) return false;
      if (orderFilters.end && (!day || day > orderFilters.end)) return false;
      if (key) {
        const uid = String((users[order.phone] || {}).uid || '');
        const haystack = [order.id, order.phone, uid, orderOperator(order), order.username].join(' ').toLowerCase();
        if (!haystack.includes(key)) return false;
      }
      return true;
    });
    if (tableSortState['order-time'] !== 'default') {
      const dir = sortDirection('order-time');
      list.sort((a, b) => dir * String(a.pushedAt || '').localeCompare(String(b.pushedAt || '')));
    } else {
      list.sort((a, b) => String(b.pushedAt || '').localeCompare(String(a.pushedAt || '')));
    }
    return list;
  }

  function renderOrderSummary(list) {
    const total = list.reduce((sum, order) => sum + (Number(order.originAmount) || Number(order.amount) || 0), 0);
    const paid = list.reduce((sum, order) => sum + (order.status === 'paid' ? (Number(order.amount) || 0) : 0), 0);
    $('#orderSummary').innerHTML = `
      <div class="admin-order-stat"><span>订单金额</span><b>${money(total)}<em>元</em></b></div>
      <div class="admin-order-stat is-paid"><span>实付金额</span><b>${money(paid)}<em>元</em></b></div>
      <div class="admin-order-stat"><span>订单笔数</span><b>${list.length}<em>笔</em></b></div>`;
  }

  function renderOrders() {
    const tbody = $('#orderTableBody');
    if (!tbody) return;
    const list = filteredOrders();
    const totalPages = Math.max(1, Math.ceil(list.length / ORDER_PAGE_SIZE));
    if (orderPage > totalPages) orderPage = totalPages;
    const pageRows = list.slice((orderPage - 1) * ORDER_PAGE_SIZE, orderPage * ORDER_PAGE_SIZE);
    renderOrderSummary(list);
    $('#orderEmpty').hidden = list.length > 0;
    tbody.innerHTML = pageRows.map((order) => {
      const pay = PAY_METHOD_LABEL[orderPayMethod(order)] || '—';
      const status = PAY_STATUS_LABEL[order.status] || PAY_STATUS_LABEL.pending;
      const invoice = INVOICE_STATUS_LABEL[order.invoiceStatus] || INVOICE_STATUS_LABEL.none;
      const origin = Number(order.originAmount) || Number(order.amount) || 0;
      const paid = Number(order.amount) || 0;
      const discount = origin > paid ? `<em class="admin-order-off">已优惠 ${money(origin - paid)}</em>` : '';
      const operatorCell = orderPayMethod(order) === 'offline' ? escapeHtml(orderOperator(order)) : '—';
      const invoiceState = order.invoiceStatus || 'none';
      let invoiceActions = '';
      if (invoiceState === 'pending') {
        invoiceActions = `<button type="button" class="admin-invoice-icon" title="上传发票" data-order-invoice-issue="${escapeHtml(order.id || '')}"><svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg></button>`;
      } else if (invoiceState === 'done') {
        invoiceActions = `<button type="button" class="admin-invoice-icon" title="查看发票" data-order-invoice-view="${escapeHtml(order.id || '')}"><svg viewBox="0 0 24 24"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/></svg></button>`;
      }
      return `<tr>
        <td class="admin-order-id">${escapeHtml(order.id || '—')}</td>
        <td class="td-sub">${escapeHtml((users[order.phone] || {}).uid || '—')}</td>
        <td>${escapeHtml(order.phone || '—')}${order.username ? `<span class="admin-cell-sub">${escapeHtml(order.username)}</span>` : ''}</td>
        <td class="admin-order-money">${money(origin)}</td>
        <td class="admin-order-paid">${money(paid)}${discount}</td>
        <td class="td-sub">${fmtDate(order.pushedAt)}</td>
        <td>${pay}</td>
        <td>${operatorCell}</td>
        <td><span class="admin-badge ${status.cls}">${status.text}</span></td>
        <td><span class="admin-invoice-cell"><span class="admin-badge ${invoice.cls}">${invoice.text}</span>${invoiceActions}</span></td>
        <td><button type="button" class="admin-order-link" data-order-manage-detail="${escapeHtml(order.id || '')}">详情</button></td>
      </tr>`;
    }).join('');
    $$('[data-order-manage-detail]', tbody).forEach((button) => {
      button.addEventListener('click', () => {
        const order = allOrders().find((item) => item && item.id === button.dataset.orderManageDetail);
        if (!order) return;
        // 复用用户详情的订单详情弹窗
        userDetailPhone = order.phone || userDetailPhone;
        openOrderDetail(order.id);
      });
    });
    $$('[data-order-invoice-issue]', tbody).forEach((button) => {
      button.addEventListener('click', () => openInvoiceIssue(button.dataset.orderInvoiceIssue));
    });
    $$('[data-order-invoice-view]', tbody).forEach((button) => {
      button.addEventListener('click', () => openInvoiceView(button.dataset.orderInvoiceView));
    });
    renderOrderPager(list.length, totalPages);
  }

  function renderOrderPager(total, totalPages) {
    const pager = $('#orderPager');
    if (!pager) return;
    pager.hidden = total === 0;
    $('#orderPagerTotal').textContent = `共 ${total} 条`;
    const buttons = $('#orderPagerBtns');
    let html = `<button type="button" class="admin-pager-btn" data-order-page="prev" ${orderPage <= 1 ? 'disabled' : ''}>上一页</button>`;
    for (let p = 1; p <= totalPages; p += 1) {
      html += `<button type="button" class="admin-pager-btn${p === orderPage ? ' is-active' : ''}" data-order-page="${p}">${p}</button>`;
    }
    html += `<button type="button" class="admin-pager-btn" data-order-page="next" ${orderPage >= totalPages ? 'disabled' : ''}>下一页</button>`;
    buttons.innerHTML = html;
    $$('[data-order-page]', buttons).forEach((button) => {
      button.addEventListener('click', () => {
        if (button.dataset.orderPage === 'prev') orderPage -= 1;
        else if (button.dataset.orderPage === 'next') orderPage += 1;
        else orderPage = Number(button.dataset.orderPage);
        renderOrders();
      });
    });
  }

  function exportOrders() {
    const list = filteredOrders();
    if (!list.length) return toast('暂无可导出的订单');
    const header = ['订单编号', '用户ID', '账号/手机号', '用户名', '订单金额(元)', '实付金额(元)', '订单时间', '支付方式', '经办人', '支付状态', '发票状态', '开通服务'];
    const rows = list.map((order) => {
      const names = (Array.isArray(order.items) ? order.items : []).map((item) => `${item.name}(${item.term}年)`).join('、');
      return [
        order.id, (users[order.phone] || {}).uid || '', order.phone || '', order.username || '',
        Number((Number(order.originAmount) || Number(order.amount) || 0).toFixed(2)),
        Number((Number(order.amount) || 0).toFixed(2)),
        fmtDate(order.pushedAt), PAY_METHOD_LABEL[orderPayMethod(order)] || '',
        orderPayMethod(order) === 'offline' ? orderOperator(order) : '—',
        (PAY_STATUS_LABEL[order.status] || PAY_STATUS_LABEL.pending).text,
        (INVOICE_STATUS_LABEL[order.invoiceStatus] || INVOICE_STATUS_LABEL.none).text, names
      ];
    });
    if (!window.WuduXlsx) return toast('导出组件未加载，请刷新页面重试');
    const stamp = new Date().toISOString().slice(0, 10);
    window.WuduXlsx.download(`订单清单_${stamp}.xlsx`, {
      name: '订单清单',
      header,
      rows,
      widths: [22, 10, 16, 14, 14, 14, 22, 12, 12, 12, 12, 30]
    });
    toast(`已导出 ${list.length} 条订单`);
  }

  $('#orderPayFilter').addEventListener('change', (event) => { orderFilters.pay = event.target.value; orderPage = 1; renderOrders(); });
  $('#orderStatusFilter').addEventListener('change', (event) => { orderFilters.status = event.target.value; orderPage = 1; renderOrders(); });
  $('#orderInvoiceFilter').addEventListener('change', (event) => { orderFilters.invoice = event.target.value; orderPage = 1; renderOrders(); });
  $('#orderStart').addEventListener('change', (event) => { orderFilters.start = event.target.value; orderPage = 1; renderOrders(); });
  $('#orderEnd').addEventListener('change', (event) => { orderFilters.end = event.target.value; orderPage = 1; renderOrders(); });
  $('#orderSearchInput').addEventListener('input', (event) => { orderFilters.keyword = event.target.value.trim().toLowerCase(); orderPage = 1; renderOrders(); });
  $('#orderExport').addEventListener('click', exportOrders);

  /* ---------- 发票：开具 / 合并订单 / 查看发票 ---------- */
  const invoiceIssueLayer = $('#invoiceIssueDialogLayer');
  const invoiceMergeLayer = $('#invoiceMergeDialogLayer');
  const invoiceViewLayer = $('#invoiceViewDialogLayer');
  let invoiceIssueOrders = []; // 当前发票开具弹窗关联订单
  let invoiceIssueFiles = [];  // 已选择的附件

  function findOrder(orderId) {
    return allOrders().find((item) => item && item.id === orderId);
  }
  function invoiceMoney(value) {
    return Number(value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function invoiceStamp(iso) {
    const d = new Date(iso || Date.now());
    if (Number.isNaN(d.getTime())) return fmtDate(iso);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
  const invoiceStatusOf = (order) => order.invoiceStatus || 'none';
  function uniqueOrders(orders) {
    const seen = new Set();
    return (Array.isArray(orders) ? orders : [orders]).filter((o) => {
      if (!o || seen.has(o.id)) return false;
      seen.add(o.id);
      return true;
    });
  }
  function invoiceApplyOf(order) {
    return {
      type: order.invoiceType || '普通发票',
      company: order.invoiceCompany || '未填写',
      taxNo: order.invoiceTaxNo || '—',
      format: order.invoiceFormat || 'PDF格式',
      address: order.invoiceAddress || '--',
      phone: order.invoicePhone || '--',
      bank: order.invoiceBank || '--',
      bankNo: order.invoiceBankNo || '--',
      remark: order.invoiceRemark || '--'
    };
  }
  function invoiceApplyKey(order) {
    const a = invoiceApplyOf(order);
    return [a.company, a.taxNo, a.format].join('|');
  }
  const invoiceAmount = (order) => Number(order.amount) || Number(order.originAmount) || 0;
  const invoiceGroupAmount = (orders) => orders.reduce((sum, o) => sum + invoiceAmount(o), 0);
  function invoiceServiceLabel(order) {
    const items = Array.isArray(order.items) ? order.items : [];
    return items.map((item) => item.name).join('、') || '—';
  }
  function invoiceGroupOrders(order) {
    if (invoiceStatusOf(order) !== 'done' || !order.invoiceGroupId) return [order];
    const group = allOrders().filter((item) => item.invoiceGroupId === order.invoiceGroupId && invoiceStatusOf(item) === 'done');
    return group.length > 1 ? group : [order];
  }
  function invoiceFileNamesOf(orders) {
    const withFiles = orders.find((o) => Array.isArray(o.invoiceFiles) && o.invoiceFiles.length);
    return withFiles ? withFiles.invoiceFiles : [`订单${orders[0] ? orders[0].id : ''}-电子发票.pdf`];
  }
  function invoiceIssuedTimeOf(orders) {
    const issued = orders.find((o) => o.invoiceTime);
    if (issued) return issued.invoiceTime;
    const paid = orders.find((o) => o.paidAt);
    return paid ? fmtDate(paid.paidAt) : fmtDate(orders[0] && orders[0].pushedAt);
  }
  const invoiceInfoRow = (label, value) => `<div class="admin-invoice-info-row"><span>${escapeHtml(label)}</span><b>${escapeHtml(value || '—')}</b></div>`;
  function invoiceApplyInfoHtml(orders, mode) {
    const apply = invoiceApplyOf(orders[0] || {});
    return `
      ${mode === 'view' ? `<div class="admin-invoice-issued-time">开票时间：${escapeHtml(invoiceIssuedTimeOf(orders))}</div>` : ''}
      <section class="admin-invoice-panel">
        <h4 class="admin-invoice-section-title">发票申请信息</h4>
        <div class="admin-invoice-info-grid">
          ${invoiceInfoRow('发票类型', apply.type)}
          ${invoiceInfoRow('公司名称', apply.company)}
          ${invoiceInfoRow('纳税人识别号', apply.taxNo)}
          ${invoiceInfoRow('发票格式', apply.format)}
          <details class="admin-invoice-extra">
            <summary><span>选填信息</span><em>地址、电话、备注等</em><i><svg viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg></i></summary>
            <div class="admin-invoice-extra-grid">
              ${invoiceInfoRow('公司地址', apply.address)}
              ${invoiceInfoRow('公司电话', apply.phone)}
              ${invoiceInfoRow('开户行', apply.bank)}
              ${invoiceInfoRow('开户行账号', apply.bankNo)}
              ${invoiceInfoRow('备注', apply.remark)}
            </div>
          </details>
        </div>
        <div class="admin-invoice-amount-row"><span>开票金额：</span><b>¥${invoiceMoney(invoiceGroupAmount(orders))}</b><em>共1张发票${orders.length > 1 ? ` · 关联${orders.length}笔订单` : ''}</em></div>
      </section>`;
  }
  function invoiceOrderTableHtml(orders) {
    const rows = orders.map((o) => `<tr>
      <td class="is-mono">${escapeHtml(o.id || '—')}</td>
      <td>${escapeHtml(invoiceServiceLabel(o))}</td>
      <td class="is-amount">¥${invoiceMoney(invoiceAmount(o))}</td>
    </tr>`).join('');
    const totalRow = orders.length > 1 ? `<tr class="is-total"><td colspan="2">合计</td><td class="is-amount">¥${invoiceMoney(invoiceGroupAmount(orders))}</td></tr>` : '';
    return `<div class="admin-invoice-table-wrap"><table class="admin-table admin-invoice-order-table">
      <thead><tr><th>订单编号</th><th>已开通服务</th><th>实付金额</th></tr></thead>
      <tbody>${rows}${totalRow}</tbody>
    </table></div>`;
  }
  function invoiceMergeCandidates(orders) {
    const selected = new Set(orders.map((o) => o.id));
    const key = invoiceApplyKey(orders[0] || {});
    return allOrders().filter((o) => !selected.has(o.id) && invoiceStatusOf(o) === 'pending' && invoiceApplyKey(o) === key);
  }
  function invoiceMergeButtonHtml(orders) {
    const count = invoiceMergeCandidates(orders).length;
    return `<div class="admin-invoice-order-head">
      <h4 class="admin-invoice-section-title">关联订单</h4>
      <button type="button" class="admin-invoice-merge-btn" id="invoiceIssueMergeBtn">+ 添加合并订单${count ? `<span>${count}笔可选</span>` : ''}</button>
    </div>`;
  }
  function invoiceAttachmentListHtml(orders) {
    return `<div class="admin-invoice-attachment-list">${invoiceFileNamesOf(orders).map((name, index) => `
      <div class="admin-invoice-attachment-row">
        <span class="admin-invoice-file-icon"><svg viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6"/></svg></span>
        <span class="admin-invoice-attachment-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
        <span class="admin-invoice-attachment-actions">
          <button type="button" class="admin-invoice-file-action" data-invoice-preview="${index}" title="预览"><svg viewBox="0 0 24 24"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/></svg></button>
          <button type="button" class="admin-invoice-file-action" data-invoice-download="${index}" title="下载"><svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5"/><path d="M4 19h16"/></svg></button>
        </span>
      </div>`).join('')}</div>`;
  }
  function invoiceUploadPanelHtml() {
    return `<section class="admin-invoice-panel">
      <div class="admin-invoice-upload-head"><h4 class="admin-invoice-section-title">附件回执</h4><button type="button" class="admin-btn admin-btn-mini" id="invoiceIssueAddFile" hidden>上传附件</button></div>
      <p class="admin-invoice-requirement">请按用户提交的发票信息开具，可上传发票及随票票据，附件支持 PDF、XML、OFD 格式。</p>
      <input type="file" id="invoiceIssueFile" accept=".pdf,.xml,.ofd" multiple hidden />
      <div class="admin-invoice-upload-box" id="invoiceIssueDrop">
        <span class="admin-invoice-upload-plus"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>
        <span class="admin-invoice-upload-text" id="invoiceIssueFileName">点击添加，或拖拽至此处</span>
        <em>可上传多个文件，支持 PDF、XML、OFD 格式</em>
      </div>
      <div class="admin-invoice-file-list" id="invoiceIssueFileList"></div>
    </section>`;
  }
  function renderInvoiceIssueBody() {
    $('#invoiceIssueBody').innerHTML = `<div class="admin-invoice-layout">
      ${invoiceApplyInfoHtml(invoiceIssueOrders, 'issue')}
      ${invoiceMergeButtonHtml(invoiceIssueOrders)}
      ${invoiceOrderTableHtml(invoiceIssueOrders)}
      ${invoiceUploadPanelHtml()}
    </div>`;
    $('#invoiceIssueMergeBtn').addEventListener('click', openInvoiceMerge);
    bindInvoiceUploadControls();
  }
  function bindInvoiceUploadControls() {
    const fileInput = $('#invoiceIssueFile');
    const drop = $('#invoiceIssueDrop');
    const addBtn = $('#invoiceIssueAddFile');
    const renderFiles = () => {
      $('#invoiceIssueFileList').innerHTML = invoiceIssueFiles.map((file, index) => `
        <div class="admin-invoice-file-row">
          <span class="admin-invoice-file-icon"><svg viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6"/></svg></span>
          <span class="admin-invoice-file-name">${escapeHtml(file.name)}</span>
          <button type="button" class="admin-invoice-file-remove" data-invoice-file-remove="${index}" title="删除附件"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/></svg></button>
        </div>`).join('');
      $('#invoiceIssueFileName').textContent = invoiceIssueFiles.length ? `已选择 ${invoiceIssueFiles.length} 个文件` : '点击添加，或拖拽至此处';
      drop.hidden = invoiceIssueFiles.length > 0;
      addBtn.hidden = invoiceIssueFiles.length === 0;
    };
    const addFiles = (files) => {
      const incoming = Array.from(files || []);
      const valid = incoming.filter((file) => /\.(pdf|xml|ofd)$/i.test(file.name || ''));
      if (incoming.length && valid.length !== incoming.length) toast('仅支持 PDF、XML、OFD 格式');
      invoiceIssueFiles = invoiceIssueFiles.concat(valid.map((file) => ({ name: file.name, size: file.size })));
      renderFiles();
      if (fileInput) fileInput.value = '';
    };
    fileInput.addEventListener('change', () => addFiles(fileInput.files));
    drop.addEventListener('click', () => fileInput.click());
    addBtn.addEventListener('click', () => fileInput.click());
    $('#invoiceIssueFileList').addEventListener('click', (event) => {
      const btn = event.target.closest('[data-invoice-file-remove]');
      if (!btn) return;
      invoiceIssueFiles.splice(Number(btn.dataset.invoiceFileRemove), 1);
      renderFiles();
    });
    ['dragenter', 'dragover'].forEach((type) => drop.addEventListener(type, (event) => { event.preventDefault(); drop.classList.add('is-dragover'); }));
    ['dragleave', 'drop'].forEach((type) => drop.addEventListener(type, (event) => { event.preventDefault(); drop.classList.remove('is-dragover'); }));
    drop.addEventListener('drop', (event) => addFiles(event.dataTransfer && event.dataTransfer.files));
    renderFiles();
  }
  function openInvoiceIssue(target) {
    const orders = Array.isArray(target) ? uniqueOrders(target) : uniqueOrders([findOrder(target)]);
    if (!orders.length) return toast('订单不存在');
    invoiceIssueOrders = orders;
    invoiceIssueFiles = [];
    renderInvoiceIssueBody();
    openDialogLayer(invoiceIssueLayer);
  }
  function closeInvoiceIssue() { closeDialogLayer(invoiceIssueLayer); invoiceIssueOrders = []; invoiceIssueFiles = []; }
  function renderUserDetailOrdersIfOpen() {
    if (userDetailDialogLayer.classList.contains('is-open') && userDetailPhone) renderUserDetailOrders(userDetailPhone);
  }
  function submitInvoiceIssue() {
    if (!invoiceIssueFiles.length) return toast('请选择发票附件');
    const orders = allOrders();
    const groupId = invoiceIssueOrders.length > 1
      ? (invoiceIssueOrders.find((o) => o.invoiceGroupId) || {}).invoiceGroupId || `INV-MERGE-${String(Date.now()).slice(-8)}`
      : '';
    const apply = invoiceApplyOf(invoiceIssueOrders[0]);
    const fileNames = invoiceIssueFiles.map((file) => file.name);
    const time = invoiceStamp(new Date().toISOString());
    invoiceIssueOrders.forEach((linked) => {
      const order = orders.find((item) => item && item.id === linked.id);
      if (!order) return;
      order.invoiceStatus = 'done';
      order.invoiceTime = time;
      order.invoiceFiles = [...fileNames];
      Object.assign(order, {
        invoiceType: apply.type, invoiceCompany: apply.company, invoiceTaxNo: apply.taxNo,
        invoiceFormat: apply.format, invoiceAddress: apply.address, invoicePhone: apply.phone,
        invoiceBank: apply.bank, invoiceBankNo: apply.bankNo, invoiceRemark: apply.remark
      });
      if (groupId) order.invoiceGroupId = groupId;
    });
    writeJson(ORDERS_KEY, orders);
    closeInvoiceIssue();
    renderOrders();
    renderUserDetailOrdersIfOpen();
    toast('发票已上传');
  }
  function openInvoiceMerge() {
    const candidates = invoiceMergeCandidates(invoiceIssueOrders);
    $('#invoiceMergeTableBody').innerHTML = candidates.length ? candidates.map((o) => `
      <tr>
        <td class="th-check"><input type="checkbox" class="admin-check" data-invoice-merge-check="${escapeHtml(o.id)}" aria-label="选择订单 ${escapeHtml(o.id)}" /></td>
        <td class="is-mono">${escapeHtml(o.id)}</td>
        <td>${escapeHtml(o.phone || '—')}</td>
        <td>${escapeHtml(invoiceServiceLabel(o))}</td>
        <td class="is-amount">¥${invoiceMoney(invoiceAmount(o))}</td>
        <td class="td-sub">${fmtDate(o.pushedAt)}</td>
      </tr>`).join('') : '<tr><td colspan="6" class="admin-detail-empty">暂无可合并订单</td></tr>';
    openDialogLayer(invoiceMergeLayer);
  }
  function closeInvoiceMerge() { closeDialogLayer(invoiceMergeLayer); }
  function confirmInvoiceMerge() {
    const selected = $$('[data-invoice-merge-check]:checked', $('#invoiceMergeTableBody'))
      .map((box) => findOrder(box.dataset.invoiceMergeCheck)).filter(Boolean);
    if (!selected.length) return toast('请选择需要合并的订单');
    invoiceIssueOrders = uniqueOrders(invoiceIssueOrders.concat(selected));
    closeInvoiceMerge();
    renderInvoiceIssueBody();
  }
  function openInvoiceView(orderId) {
    const order = findOrder(orderId);
    if (!order) return toast('订单不存在');
    const orders = invoiceGroupOrders(order);
    $('#invoiceViewBody').innerHTML = `<div class="admin-invoice-layout">
      ${invoiceApplyInfoHtml(orders, 'view')}
      <section class="admin-invoice-panel">
        <div class="admin-invoice-order-head"><h4 class="admin-invoice-section-title">关联订单</h4></div>
        ${invoiceOrderTableHtml(orders)}
      </section>
      <section class="admin-invoice-panel">
        <h4 class="admin-invoice-section-title">发票附件</h4>
        ${invoiceAttachmentListHtml(orders)}
      </section>
    </div>`;
    $$('[data-invoice-preview]', $('#invoiceViewBody')).forEach((button) => button.addEventListener('click', () => toast('发票预览已打开')));
    $$('[data-invoice-download]', $('#invoiceViewBody')).forEach((button) => button.addEventListener('click', () => toast('发票下载任务已创建')));
    openDialogLayer(invoiceViewLayer);
  }
  function closeInvoiceView() { closeDialogLayer(invoiceViewLayer); }

  $('#invoiceIssueClose').addEventListener('click', closeInvoiceIssue);
  $('#invoiceIssueCancel').addEventListener('click', closeInvoiceIssue);
  $('#invoiceIssueConfirm').addEventListener('click', submitInvoiceIssue);
  invoiceIssueLayer.addEventListener('click', (event) => { if (event.target === invoiceIssueLayer) closeInvoiceIssue(); });
  $('#invoiceMergeClose').addEventListener('click', closeInvoiceMerge);
  $('#invoiceMergeCancel').addEventListener('click', closeInvoiceMerge);
  $('#invoiceMergeConfirm').addEventListener('click', confirmInvoiceMerge);
  invoiceMergeLayer.addEventListener('click', (event) => { if (event.target === invoiceMergeLayer) closeInvoiceMerge(); });
  $('#invoiceViewClose').addEventListener('click', closeInvoiceView);
  $('#invoiceViewOk').addEventListener('click', closeInvoiceView);
  invoiceViewLayer.addEventListener('click', (event) => { if (event.target === invoiceViewLayer) closeInvoiceView(); });

  function openUserDetail(phone) {
    const record = users[phone] || {};
    const disabled = userStatus(record) === 'disabled';
    userDetailPhone = phone;
    userDetailChainExpanded = false;
    userDetailChainQuery = '';
    $('#userDetailChainSearch').value = '';
    $('#userDetailSub').textContent = `${phone}${record.username ? `（${record.username}）` : ''}`;
    // 顶部概览：开通服务数 / 累计订单 / 累计实付
    const chainsCount = userChainList(record).length;
    const orders = userOrders(phone);
    const paidSum = orders.filter((order) => order.status === 'paid').reduce((sum, order) => sum + (Number(order.amount) || 0), 0);
    $('#userDetailStats').innerHTML = `
      <div class="admin-user-stat is-primary"><span>已开通服务</span><b>${chainsCount}<em>条</em></b></div>
      <div class="admin-user-stat"><span>累计订单</span><b>${orders.length}<em>笔</em></b></div>
      <div class="admin-user-stat"><span>累计实付</span><b>${money(paidSum)}</b></div>`;
    $('#userDetailList').innerHTML = `
      <div class="admin-detail-row"><span>用户ID</span><b>${escapeHtml(userUid(phone))}</b></div>
      <div class="admin-detail-row"><span>手机号</span><b>${escapeHtml(phone)}</b></div>
      <div class="admin-detail-row"><span>用户名</span><b>${record.username ? escapeHtml(record.username) : '未设置'}</b></div>
      <div class="admin-detail-row"><span>账号类型</span><b>${ACCOUNT_TYPE_TEXT[accountType(record)]}</b></div>
      <div class="admin-detail-row"><span>状态</span><b>${disabled ? '停用' : '正常'}</b></div>
      <div class="admin-detail-row"><span>注册时间</span><b>${fmtDate(record.createdAt)}</b></div>
      <div class="admin-detail-row"><span>最近登录</span><b>${fmtDate(record.lastLoginAt)}</b></div>`;
    renderUserDetailChains(record);
    renderUserDetailOrders(phone);
    setUserTab('basic');
    openDialogLayer(userDetailDialogLayer);
  }
  function closeUserDetailDialog() { closeDialogLayer(userDetailDialogLayer); }
  $('#userDetailDialogClose').addEventListener('click', closeUserDetailDialog);
  $('#userDetailDialogOk').addEventListener('click', closeUserDetailDialog);
  userDetailDialogLayer.addEventListener('click', (event) => { if (event.target === userDetailDialogLayer) closeUserDetailDialog(); });

  /* ---------- 密码重置确认弹窗 ---------- */
  const pwdResetDialogLayer = $('#pwdResetDialogLayer');
  let pwdResetTarget = '';
  function openPwdResetDialog(phone) {
    pwdResetTarget = phone;
    const record = users[phone] || {};
    $('#pwdResetDialogText').innerHTML = `确认将用户 <b>${escapeHtml(record.username || phone)}</b>（${escapeHtml(phone)}）的登录密码重置为初始密码？重置后请及时通知客户重新登录并修改密码。`;
    openDialogLayer(pwdResetDialogLayer);
  }
  function closePwdResetDialog() { closeDialogLayer(pwdResetDialogLayer); }
  $('#pwdResetDialogClose').addEventListener('click', closePwdResetDialog);
  $('#pwdResetDialogCancel').addEventListener('click', closePwdResetDialog);
  pwdResetDialogLayer.addEventListener('click', (event) => { if (event.target === pwdResetDialogLayer) closePwdResetDialog(); });
  // 重置为随机初始密码（2 位大写字母 + @ + 6 位数字），仅在重置成功提示中出现一次
  function randomResetPwd() {
    const letter = () => String.fromCharCode(65 + Math.floor(Math.random() * 26));
    const digit = () => String.fromCharCode(48 + Math.floor(Math.random() * 10));
    return `${letter()}${letter()}@${digit()}${digit()}${digit()}${digit()}${digit()}${digit()}`;
  }
  $('#pwdResetDialogSave').addEventListener('click', () => {
    const record = users[pwdResetTarget];
    if (!record) return closePwdResetDialog();
    const initialPwd = randomResetPwd();
    record.password = initialPwd;
    saveUsers();
    closePwdResetDialog();
    toast(`密码已重置为初始密码：${initialPwd}`);
  });

  /* ---------- 添加账号弹窗 ---------- */
  const userAddDialogLayer = $('#userAddDialogLayer');
  function showUserAddError(message) {
    const box = $('#userAddError');
    box.hidden = false;
    box.textContent = message;
  }
  let userAddSelectedChains = new Set();
  let userAddCategory = '';
  let userAddQuery = '';
  const updateUserAddCategoryLabel = setupCategoryPicker('userAddCategoryPicker', 'userAddChainCategory', () => userAddCategory, (value) => {
    userAddCategory = value;
    renderUserAddChoices();
  });
  function renderUserAddChoices() {
    const catalog = serviceCatalog();
    const visibleCount = renderChainChoices($('#userAddChainList'), catalog, userAddSelectedChains, userAddCategory, userAddQuery);
    $('#userAddChainEmpty').hidden = visibleCount > 0;
    $('#userAddPriceRow').hidden = userAddSelectedChains.size === 0;
  }
  function openUserAddDialog() {
    $('#userAddPhone').value = '';
    $('#userAddUsername').value = '';
    $('#userAddPwd').value = randomResetPwd();
    $('#userAddError').hidden = true;
    $('#userAddError').textContent = '';
    userAddSelectedChains = new Set();
    userAddCategory = '';
    userAddQuery = '';
    $('#userAddTotalPrice').value = '';
    updateUserAddCategoryLabel();
    $('#userAddChainSearch').value = '';
    renderUserAddChoices();
    openDialogLayer(userAddDialogLayer);
    setTimeout(() => $('#userAddPhone').focus(), 60);
  }
  function closeUserAddDialog() { closeDialogLayer(userAddDialogLayer); }
  $('#userAddDialogClose').addEventListener('click', closeUserAddDialog);
  $('#userAddDialogCancel').addEventListener('click', closeUserAddDialog);
  $('#userAddChainSearch').addEventListener('input', (event) => {
    userAddQuery = event.target.value;
    renderUserAddChoices();
  });
  $('#userAddChainList').addEventListener('change', (event) => {
    const box = event.target.closest('input[type="checkbox"]');
    if (!box) return;
    if (box.checked) userAddSelectedChains.add(box.value);
    else userAddSelectedChains.delete(box.value);
    renderUserAddChoices();
  });
  userAddDialogLayer.addEventListener('click', (event) => { if (event.target === userAddDialogLayer) closeUserAddDialog(); });
  $('#userAddDialogSave').addEventListener('click', () => {
    const phone = $('#userAddPhone').value.trim();
    const username = $('#userAddUsername').value.trim();
    const pwdInput = $('#userAddPwd').value.trim();
    if (!/^1\d{10}$/.test(phone)) return showUserAddError('请输入有效的11位手机号');
    if (users[phone]) return showUserAddError('该手机号已存在，请勿重复添加');
    if (username) {
      if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return showUserAddError('用户名需为3-16位字母、数字或下划线');
      const duplicated = Object.keys(users).some((item) => String(users[item].username || '').toLowerCase() === username.toLowerCase());
      if (duplicated) return showUserAddError('该用户名已被使用，请更换');
    }
    if (pwdInput && (pwdInput.length < 6 || pwdInput.length > 18)) return showUserAddError('初始密码长度需为 6-18 位');
    const chains = [...userAddSelectedChains];
    // 添加账号时若同时开通服务，必须录入整体开通金额；多条产业链均分，逐条保留成交价
    let addPrices = {};
    if (chains.length) {
      const result = manualPrice($('#userAddTotalPrice').value);
      if (result.error) return showUserAddError(result.error);
      const base = Math.floor(result.amount / chains.length);
      const remainder = result.amount - base * chains.length;
      chains.forEach((name, index) => { addPrices[name] = base + (index < remainder ? 1 : 0); });
    }
    const now = new Date().toISOString();
    const record = { type: chains.length ? 'paid' : 'registered', status: 'active', createdAt: now, password: pwdInput || randomResetPwd() };
    if (username) record.username = username;
    if (chains.length) {
      record.chains = chains;
      record.chainOpenedAt = {};
      record.chainTerm = {};
      record.chainPrice = {};
      chains.forEach((name) => {
        record.chainOpenedAt[name] = now;
        record.chainTerm[name] = defaultServiceTerm(name);
        // 开通即冻结当次成交单价，所有已开通服务均有价格记录
        record.chainPrice[name] = Math.max(1, Math.round(addPrices[name] / Math.max(1, record.chainTerm[name])));
      });
    }
    users[phone] = record;
    ensureUserIds();
    saveUsers();
    closeUserAddDialog();
    renderUsers();
    toast(`已添加账号 ${phone}${chains.length ? `，并开通 ${chains.length} 条产业链` : ''}，用户ID ${userUid(phone)}，初始密码：${record.password}`);
  });

  renderUsers();

  /* ============================================================
   * 四、权限管理
   * ============================================================ */
  let adminAccounts = readJson(ACCOUNTS_KEY, null);
  if (!Array.isArray(adminAccounts)) {
    adminAccounts = [
      { name: '宋家辉', phone: '13800138000', account: 'admin', role: '超级管理员', status: '启用', builtin: true, createdAt: '2026-11-01T09:12:40+08:00', lastLoginAt: '2026-11-16T09:30:00+08:00' },
      { name: '运营专员', phone: '13900139000', account: 'yunying01', role: '运营', status: '启用', createdAt: '2026-11-05T14:23:10+08:00', lastLoginAt: '2026-11-15T18:04:00+08:00' },
      { name: '客服小五', phone: '13700137000', account: 'kefu05', role: '客服', status: '停用', createdAt: '2026-11-08T11:45:17+08:00', lastLoginAt: '2026-11-08T11:26:00+08:00' }
    ];
    writeJson(ACCOUNTS_KEY, adminAccounts);
  } else {
    // 兼容旧数据：默认超级管理员唯一且不可删除，取现有第一条超管标记；账号固定为 admin
    let defaultSuper = adminAccounts.find((item) => item.builtin) || adminAccounts.find((item) => item.role === '超级管理员');
    let changed = false;
    if (defaultSuper && !defaultSuper.builtin) { defaultSuper.builtin = true; changed = true; }
    if (defaultSuper && defaultSuper.account !== 'admin' && !adminAccounts.some((item) => item !== defaultSuper && item.account === 'admin')) {
      defaultSuper.account = 'admin';
      changed = true;
    }
    // 兼容旧数据：补全创建时间（老数据无该字段，按登录时间往前推，保证早于最近登录）
    adminAccounts.forEach((account, index) => {
      if (account.createdAt) return;
      const loginTime = account.lastLoginAt ? new Date(account.lastLoginAt).getTime() : NaN;
      const base = Number.isNaN(loginTime) ? Date.now() - (20 + index * 5) * 86400000 : loginTime - (3 + index) * 86400000;
      account.createdAt = new Date(base).toISOString();
      changed = true;
    });
    if (changed) writeJson(ACCOUNTS_KEY, adminAccounts);
  }
  /* 权限树：六个业务模块，每个模块划分「仅查看 / 可管理」两级 */
  const PERM_MODULES = [
    { id: 'graph-display', label: '产业链展示', manageDesc: '含产业链管理、可见性、移动、标签管理、保存等操作' },
    { id: 'graph-price', label: '产业链价格', manageDesc: '含价格调整等操作' },
    { id: 'home', label: '首页管理', manageDesc: '含添加热词、移动、删除等操作' },
    { id: 'users', label: '用户管理', manageDesc: '含账号新增、编辑、删除等操作' },
    { id: 'account-manage', label: '管理员账号', manageDesc: '含账号新增、编辑、删除等操作' },
    { id: 'role-manage', label: '角色管理', manageDesc: '含角色新增、编辑、删除等操作' }
  ];
  const PERM_TREE = PERM_MODULES.map((module) => ({
    id: module.id,
    label: module.label,
    children: [
      { id: `${module.id}-view`, label: '仅查看' },
      { id: `${module.id}-manage`, label: '可管理', desc: module.manageDesc }
    ]
  }));
  const PERM_LEAVES_BY_MODULE = Object.fromEntries(PERM_MODULES.map((module) => [module.id, [`${module.id}-view`, `${module.id}-manage`]]));
  const PERM_LEAVES = PERM_MODULES.flatMap((module) => PERM_LEAVES_BY_MODULE[module.id]);
  const leavesOfModules = (...ids) => ids.flatMap((id) => PERM_LEAVES_BY_MODULE[id] || []);
  // 旧版本按模块/功能点授权，统一升级为对应模块的「仅查看 + 可管理」
  const legacyPermMap = {
    '产业图谱管理': ['graph-display', 'graph-price'], graph: ['graph-display', 'graph-price'],
    '产业链展示': ['graph-display'], 'graph-display': ['graph-display'],
    '产业链价格': ['graph-price'], 'graph-price': ['graph-price'],
    '首页管理': ['home'], home: ['home'], 'home-hot': ['home'],
    '用户管理': ['users'], users: ['users'],
    'users-list': ['users'], 'users-detail': ['users'], 'users-pwd': ['users'],
    'users-status': ['users'], 'users-service': ['users'], 'users-export': ['users'], 'users-orders': ['users'],
    '权限管理': ['account-manage', 'role-manage'], perms: ['account-manage', 'role-manage'],
    '管理员账号': ['account-manage'], 'account-manage': ['account-manage'], accounts: ['account-manage'],
    '角色管理': ['role-manage'], 'role-manage': ['role-manage'], roles: ['role-manage']
  };
  const legacyPermToLeaves = (item) => {
    if (PERM_LEAVES.includes(item)) return [item];
    return leavesOfModules(...(legacyPermMap[item] || []));
  };

  /* ---------- 前台角色权限：产业图谱（图谱展示 / 产业分析 / 上链企业清单）+ AI 助手 ----------
   * 结构：
   *   图谱展示    → 展示形态（完整/折叠，单选互斥）、环节企业清单（入口 + 数据范围 + 查看/操作权限）
   *   产业分析    → 使用权限（可使用/不可用）、操作权限（能否操作地图与筛选）
   *   上链企业清单 → 入口 + 数据范围 + 查看/操作权限（与环节清单同构，各自独立配置）
   *   AI 助手     → 使用开关 + 功能权限（生成/导出/历史）
   * 存储仍是扁平 perms 数组 + limits，读取/写入时与结构化配置互转。
   */
  const FRONT_PERM_TREE = [
    {
      id: 'fg-graph',
      label: '产业图谱',
      children: [
        { id: 'fg-view', label: '查看产业图谱', desc: '图谱主体内容与环节节点的展示' },
        { id: 'fg-collapse', label: '环节收起 / 展开', desc: '允许收起或展开产业链环节' },
        { id: 'fg-analysis', label: '产业分析页签', desc: '区域分布、注册资本、融资与资质等分析' },
        { id: 'fg-analysis-op', label: '产业分析操作', desc: '产业环节、地区、地图穿透等筛选操作' },
        { id: 'fg-company-list', label: '上链企业清单页签', desc: '查看整条产业链的上链企业清单' },
        { id: 'fg-node-companies', label: '环节企业清单', desc: '点击图谱环节查看该环节企业' },
        { id: 'fg-filter', label: '筛选功能', desc: '企业筛选、更多筛选与清空筛选' },
        { id: 'fg-export', label: '下载导出', desc: '导出企业清单、导出 Excel' },
        { id: 'fg-company-detail', label: '查看企业详情', desc: '查看企业工商、知识产权、诉讼与经营信息' },
        { id: 'fg-company-action', label: '企业操作', desc: '收藏、对比等业务操作按钮' },
        { id: 'fg-node-export', label: '环节清单下载', desc: '环节企业清单的导出能力' },
        { id: 'fg-node-filter', label: '环节清单筛选', desc: '环节企业清单的筛选能力' },
        { id: 'fg-node-detail', label: '环节清单企业详情', desc: '环节企业清单内查看企业详情' },
        { id: 'fg-list-export', label: '上链清单下载', desc: '上链企业清单的导出能力' },
        { id: 'fg-list-filter', label: '上链清单筛选', desc: '上链企业清单的筛选能力' },
        { id: 'fg-list-detail', label: '上链清单企业详情', desc: '上链企业清单内查看企业详情' }
      ]
    },
    {
      id: 'fg-ai',
      label: 'AI 助手',
      children: [
        { id: 'fa-chat', label: '智能对话', desc: '与 AI 助手对话，查询企业与产业信息' },
        { id: 'fa-chain', label: '智能上链', desc: 'AI 一键生成产业链图谱与上链企业清单，含导出与历史任务' }
      ]
    }
  ];
  const FRONT_PERM_LEAVES = FRONT_PERM_TREE.flatMap((node) => node.children.map((child) => child.id));
  // AI 助手两个模块的叶子：独立于图谱权限，未开图谱查看时也可单独授权
  const AI_PERM_LEAVES = ['fa-chat', 'fa-chain'];
  // 拆分前的旧 AI 叶子：统一迁移为「智能上链」（它们本就是智能上链内部的生成/导出/历史能力）
  // fa-use 是智能上链入口总开关，同样并入 fa-chain
  const LEGACY_AI_LEAVES = ['fa-use', 'fa-graph', 'fa-export', 'fa-history'];
  // 两个企业清单各自的可见条数：0 表示不限制
  const NODE_LIMIT_KEY = 'nodeCompanyLimit';
  const LIST_LIMIT_KEY = 'listCompanyLimit';
  const FRONT_LIMIT_DEFAULT = 3;
  const FRONT_LIMIT_UNLIMITED = 0;
  // 两个清单各自的操作权限叶子（下载 / 筛选 / 企业详情），互不影响
  const NODE_OP_LEAVES = { export: 'fg-node-export', filter: 'fg-node-filter', detail: 'fg-node-detail' };
  const LIST_OP_LEAVES = { export: 'fg-list-export', filter: 'fg-list-filter', detail: 'fg-list-detail' };
  const OP_KEYS = ['export', 'filter', 'detail'];

  const ROLE_SCOPES = { admin: '运营角色', front: '前台角色' };
  const roleScope = (role) => (role && role.scope === 'front' ? 'front' : 'admin');
  const readLimit = (role, key) => {
    const raw = role && role.limits ? role.limits[key] : undefined;
    const value = raw === undefined || raw === null ? FRONT_LIMIT_DEFAULT : Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : FRONT_LIMIT_UNLIMITED;
  };

  /* 把角色的 perms + limits 还原成结构化配置
   * data 三态：unlimited（无限制）/ all（有限制但不限条数）/ limit（仅 N 条）
   */
  function readFrontConfig(role) {
    const perms = new Set(Array.isArray(role && role.perms) ? role.perms : []);
    const roleLimits = (role && role.limits) || {};
    const nodeRaw = readLimit(role, NODE_LIMIT_KEY);
    const listRaw = readLimit(role, LIST_LIMIT_KEY);

    // 数据范围三态：unlimited（无限制）/ limited（有限制）；limited 下再看查看范围是全部还是仅 N 条
    const dataOf = (unlimitedFlag, limitedFlag, limitValue) => {
      if (unlimitedFlag) return 'unlimited';
      if (limitedFlag) return 'limited';
      return limitValue === FRONT_LIMIT_UNLIMITED ? 'unlimited' : 'limited';
    };
    const nodeData = dataOf(roleLimits.nodeUnlimited, roleLimits.nodeLimited, nodeRaw);
    const listData = dataOf(roleLimits.listUnlimited, roleLimits.listLimited, listRaw);

    const readOps = (leaves) => {
      const enabled = OP_KEYS.some((key) => perms.has(leaves[key]));
      const out = { op: enabled };
      OP_KEYS.forEach((key) => { out[key] = enabled && perms.has(leaves[key]); });
      return out;
    };
    const nodeOps = readOps(NODE_OP_LEAVES);
    const listOps = readOps(LIST_OP_LEAVES);

    // 「开启查看权限」是独立开关：有限制时才可能被勾选，无限制下不参与
    const viewOf = (unlimited, flag) => !unlimited && flag !== false;
    const config = {
      // 图谱展示：完整图谱允许收起/展开
      mode: perms.has('fg-collapse') ? 'full' : 'collapsed',
      nodeAccess: perms.has('fg-node-companies'),
      nodeData,
      nodeView: viewOf(nodeData === 'unlimited', roleLimits.nodeView),
      nodeScope: (roleLimits.nodeAll === true || nodeRaw === FRONT_LIMIT_UNLIMITED) ? 'all' : 'limit',
      nodeLimit: nodeRaw > 0 ? nodeRaw : FRONT_LIMIT_DEFAULT,
      nodeOp: nodeOps.op,
      nodeExport: nodeOps.export,
      nodeFilter: nodeOps.filter,
      nodeDetail: nodeOps.detail,
      // 产业分析
      analysisUse: perms.has('fg-analysis'),
      analysisOp: perms.has('fg-analysis-op'),
      // 上链企业清单
      listAccess: perms.has('fg-company-list'),
      listData,
      listView: viewOf(listData === 'unlimited', roleLimits.listView),
      listScope: (roleLimits.listAll === true || listRaw === FRONT_LIMIT_UNLIMITED) ? 'all' : 'limit',
      listLimit: listRaw > 0 ? listRaw : FRONT_LIMIT_DEFAULT,
      listOp: listOps.op,
      listExport: listOps.export,
      listFilter: listOps.filter,
      listDetail: listOps.detail,
      // AI 助手：两个模块独立勾选，默认均未勾选
      aiChat: perms.has('fa-chat'),
      aiChain: perms.has('fa-chain')
    };
    return config;
  }

  /* 结构化配置 → perms 数组 + limits */
  function writeFrontConfig(config) {
    const perms = ['fg-view'];
    const add = (id) => { if (!perms.includes(id)) perms.push(id); };
    // 图谱展示形态：完整图谱允许收起/展开
    if (config.mode === 'full') add('fg-collapse');

    // 环节企业清单：无限制时清单直接可用；有限制时需开启查看权限才能查看清单
    const nodeUnlimited = config.nodeData === 'unlimited';
    if (nodeUnlimited || config.nodeView) add('fg-node-companies');
    if (nodeUnlimited) {
      // 无限制：三项操作能力全部放开
      OP_KEYS.forEach((key) => add(NODE_OP_LEAVES[key]));
    } else if (config.nodeOp) {
      OP_KEYS.forEach((key) => { if (config[`node${key[0].toUpperCase()}${key.slice(1)}`]) add(NODE_OP_LEAVES[key]); });
    }

    // 产业分析
    if (config.analysisUse) {
      add('fg-analysis');
      if (config.analysisOp) add('fg-analysis-op');
    }

    // 上链企业清单：无限制时页签直接可用；有限制时需开启查看权限才能查看
    const listUnlimited = config.listData === 'unlimited';
    if (listUnlimited || config.listView) add('fg-company-list');
    if (listUnlimited) {
      OP_KEYS.forEach((key) => add(LIST_OP_LEAVES[key]));
    } else if (config.listOp) {
      OP_KEYS.forEach((key) => { if (config[`list${key[0].toUpperCase()}${key.slice(1)}`]) add(LIST_OP_LEAVES[key]); });
    }

    // AI 助手：两个模块各自独立；智能上链包含其内部的生成、导出与历史任务能力
    if (config.aiChat) add('fa-chat');
    if (config.aiChain) add('fa-chain');

    // 条数：无限制写 0；有限制下「仅可查看 N 条」写 N，「允许查看全部」也写 0
    const nodeLimit = config.nodeData === 'limited' && config.nodeView && config.nodeScope === 'limit'
      ? Math.max(1, Number(config.nodeLimit) || FRONT_LIMIT_DEFAULT) : FRONT_LIMIT_UNLIMITED;
    const listLimit = config.listData === 'limited' && config.listView && config.listScope === 'limit'
      ? Math.max(1, Number(config.listLimit) || FRONT_LIMIT_DEFAULT) : FRONT_LIMIT_UNLIMITED;
    return {
      perms,
      limits: {
        [NODE_LIMIT_KEY]: nodeLimit,
        [LIST_LIMIT_KEY]: listLimit,
        nodeUnlimited,
        listUnlimited,
        nodeView: Boolean(config.nodeView),
        listView: Boolean(config.listView),
        nodeAll: config.nodeData === 'limited' && config.nodeScope === 'all',
        listAll: config.listData === 'limited' && config.listScope === 'all',
        nodeLimited: config.nodeData === 'limited',
        listLimited: config.listData === 'limited'
      }
    };
  }
  let roles = readJson(ROLES_KEY, null);
  if (!Array.isArray(roles)) {
    roles = [
      { role: '超级管理员', scope: 'admin', perms: [...PERM_LEAVES], status: '正常', createdAt: '2026-11-01T09:12:40+08:00', updatedAt: '2026-11-14T10:24:36+08:00', builtin: true },
      { role: '运营', scope: 'admin', perms: leavesOfModules('graph-display', 'graph-price', 'home', 'users'), status: '正常', createdAt: '2026-11-05T14:23:10+08:00', updatedAt: '2026-11-13T09:41:52+08:00' },
      { role: '客服', scope: 'admin', perms: leavesOfModules('users'), status: '正常', createdAt: '2026-11-08T11:45:17+08:00', updatedAt: '2026-11-08T11:45:17+08:00' },
      { role: '数据维护', scope: 'admin', perms: leavesOfModules('graph-display', 'graph-price'), status: '正常', createdAt: '2026-11-10T16:30:21+08:00', updatedAt: '2026-11-15T15:07:44+08:00' },
      // 前台角色：默认仅「试用用户」——完整图谱可收起展开，两个清单均为有限制仅可查看 3 条
      // 试用用户高于注册用户：开放图谱查看、收展、两个企业清单及其筛选/详情/导出、产业分析
      {
        role: '试用用户', scope: 'front', status: '正常', createdAt: '2026-11-12T10:08:00+08:00', updatedAt: '2026-11-12T10:08:00+08:00', builtin: true,
        perms: ['fg-view', 'fg-collapse', 'fg-analysis', 'fg-company-list', 'fg-node-companies',
          'fg-node-filter', 'fg-node-detail', 'fg-node-export',
          'fg-list-filter', 'fg-list-detail', 'fg-list-export'],
        limits: {
          [NODE_LIMIT_KEY]: FRONT_LIMIT_DEFAULT, [LIST_LIMIT_KEY]: FRONT_LIMIT_DEFAULT,
          nodeLimited: true, nodeUnlimited: false, nodeView: true, nodeAll: false,
          listLimited: true, listUnlimited: false, listView: true, listAll: false
        }
      }
    ];
    writeJson(ROLES_KEY, roles);
  } else {
    // 兼容旧数据：旧权限 id 展开为新叶子 id；可管理自动补齐仅查看；补状态、创建时间与角色分类
    let changed = false;
    roles.forEach((role, index) => {
      if (!role.scope) { role.scope = 'admin'; changed = true; }
      if (role.scope === 'front') {
        // AI 助手权限模型收敛为「智能对话 / 智能上链」两个模块。
        // 必须在过滤前判断：旧叶子（fa-use / fa-graph / fa-export / fa-history）不在新前台树里，
        // 若先过滤就会被静默丢弃，导致升级后 AI 能力被意外收回。
        const rawPerms = Array.isArray(role.perms) ? role.perms : [];
        const hasLegacyAi = LEGACY_AI_LEAVES.some((id) => rawPerms.includes(id));
        const migratedPerms = hasLegacyAi
          ? rawPerms.filter((id) => !LEGACY_AI_LEAVES.includes(id)).concat('fa-chain')
          : rawPerms;
        // 前台角色：过滤掉不属于前台权限树的旧 id
        const perms = migratedPerms.filter((id) => FRONT_PERM_LEAVES.includes(id));
        if (!perms.length) perms.push('fg-view', 'fg-collapse');
        // 拆分前的旧叶子补齐：历史角色只配了 fg-export / fg-filter / fg-company-detail 时，
        // 迁移为两个清单各自的操作叶子，避免升级后被静默拦截
        const legacyMap = { 'fg-export': ['fg-node-export', 'fg-list-export'], 'fg-filter': ['fg-node-filter', 'fg-list-filter'], 'fg-company-detail': ['fg-node-detail', 'fg-list-detail'] };
        Object.keys(legacyMap).forEach((legacy) => {
          if (perms.includes(legacy)) legacyMap[legacy].forEach((leaf) => { if (!perms.includes(leaf)) perms.push(leaf); });
        });
        if (perms.join('|') !== (role.perms || []).join('|')) { role.perms = perms; changed = true; }
        // 旧数据只有 companyLimit：迁移为两个清单各自的条数
        const limits = role.limits || {};
        if (limits[NODE_LIMIT_KEY] === undefined || limits[LIST_LIMIT_KEY] === undefined) {
          const legacy = Number(limits.companyLimit);
          const value = Number.isFinite(legacy) && legacy >= 0 ? Math.floor(legacy) : FRONT_LIMIT_DEFAULT;
          // 两个清单保持一致：同为「有限制 + 开启查看权限 + 仅可查看 N 条」
          role.limits = Object.assign({}, limits, {
            [NODE_LIMIT_KEY]: value,
            [LIST_LIMIT_KEY]: value,
            nodeLimited: value > 0,
            nodeUnlimited: value === 0,
            nodeView: value > 0,
            listLimited: value > 0,
            listUnlimited: value === 0,
            listView: value > 0
          });
          changed = true;
        }
        return;
      }
      const expanded = [];
      (role.perms || []).forEach((item) => {
        legacyPermToLeaves(item).forEach((leaf) => { if (!expanded.includes(leaf)) expanded.push(leaf); });
      });
      PERM_MODULES.forEach((module) => {
        const view = `${module.id}-view`;
        if (expanded.includes(`${module.id}-manage`) && !expanded.includes(view)) expanded.push(view);
      });
      if (expanded.join('|') !== (role.perms || []).join('|')) { role.perms = expanded; changed = true; }
      if (!role.status) { role.status = '正常'; changed = true; }
      if (!role.createdAt) { role.createdAt = new Date(Date.now() - (roles.length - index) * 86400000).toISOString(); changed = true; }
      // 兼容旧数据：补全更新时间（旧数据无该字段时以创建时间兜底）
      if (!role.updatedAt) { role.updatedAt = role.createdAt || new Date().toISOString(); changed = true; }
    });
    const superRole = roles.find((item) => item.role === '超级管理员');
    if (superRole) {
      if (!superRole.builtin) { superRole.builtin = true; changed = true; }
      if (superRole.perms.join('|') !== PERM_LEAVES.join('|')) { superRole.perms = [...PERM_LEAVES]; changed = true; }
      if (superRole.status !== '正常') { superRole.status = '正常'; changed = true; }
    }
    // 保证前台至少存在一个默认「试用用户」角色
    if (!roles.some((role) => roleScope(role) === 'front')) {
      const seedNow = new Date().toISOString();
      roles.push({
        role: '试用用户', scope: 'front', status: '正常', createdAt: seedNow, updatedAt: seedNow, builtin: true,
        perms: ['fg-view', 'fg-collapse', 'fg-analysis', 'fg-company-list', 'fg-node-companies',
          'fg-node-filter', 'fg-node-detail', 'fg-node-export',
          'fg-list-filter', 'fg-list-detail', 'fg-list-export'],
        limits: {
          [NODE_LIMIT_KEY]: FRONT_LIMIT_DEFAULT, [LIST_LIMIT_KEY]: FRONT_LIMIT_DEFAULT,
          nodeLimited: true, nodeUnlimited: false, nodeView: true, nodeAll: false,
          listLimited: true, listUnlimited: false, listView: true, listAll: false
        }
      });
      changed = true;
    }
    /* 一次性迁移：把默认「试用用户」角色补齐为「高于注册用户」的权限。
     * 试用用户的本意是：注册用户能用的它都能用，另外对已开通试用服务的产业链
     * 放开完整图谱与企业清单。因此这里只做「补」不做「删」——
     * 运营人员若已裁剪过某项权限，不会因为这次迁移被重新打开。 */
    if (readJson(ROLES_SEED_VERSION_KEY, '') !== ROLES_SEED_VERSION) {
      const TRIAL_UPGRADE_PERMS = [
        'fg-view', 'fg-collapse', 'fg-analysis',
        'fg-company-list', 'fg-node-companies',
        'fg-node-filter', 'fg-node-detail', 'fg-node-export',
        'fg-list-filter', 'fg-list-detail', 'fg-list-export'
      ];
      roles.forEach((role) => {
        if (roleScope(role) !== 'front' || !role.builtin) return;
        const perms = Array.isArray(role.perms) ? role.perms.slice() : [];
        // 上一版迁移误加的「操作权限」保持移除：产业分析默认可使用但不可操作
        const cleaned = perms.filter((id) => id !== 'fg-analysis-op');
        const merged = cleaned.slice();
        TRIAL_UPGRADE_PERMS.forEach((id) => { if (!merged.includes(id)) merged.push(id); });
        if (merged.join('|') !== perms.join('|')) { role.perms = merged; changed = true; }
      });
      writeJson(ROLES_SEED_VERSION_KEY, ROLES_SEED_VERSION);
      changed = true;
    }
    // 一次性修复：上链企业清单的「查看权限」与「环节企业清单」保持一致。
    // 旧迁移逻辑曾把 listLimited / listView 写成 false，导致上链清单默认不开放查看权限，
    // 与环节清单的默认值不一致；这里仅在「环节已开放查看、上链却未开放」时对齐一次，
    // 不覆盖运营人员已主动配置过的清单。
    if (readJson(LIST_VIEW_ALIGN_KEY, '') !== LIST_VIEW_ALIGN_VERSION) {
      roles.forEach((role) => {
        if (roleScope(role) !== 'front') return;
        const limits = role.limits || {};
        const nodeUnlimited = limits.nodeUnlimited === true;
        const nodeLimited = limits.nodeLimited === true || (!nodeUnlimited && Number(limits[NODE_LIMIT_KEY]) > 0);
        const nodeViewOn = nodeUnlimited || (nodeLimited && limits.nodeView !== false);
        const listViewOn = limits.listUnlimited === true || (limits.listLimited === true && limits.listView !== false);
        if (!nodeViewOn || listViewOn) return;
        role.limits = Object.assign({}, limits, {
          listUnlimited: nodeUnlimited,
          listLimited: nodeLimited,
          listView: true
        });
        const nodeLimitValue = Number(limits[NODE_LIMIT_KEY]);
        if (nodeLimited && Number.isFinite(nodeLimitValue) && nodeLimitValue > 0) {
          role.limits[LIST_LIMIT_KEY] = nodeLimitValue;
        }
        changed = true;
      });
      writeJson(LIST_VIEW_ALIGN_KEY, LIST_VIEW_ALIGN_VERSION);
      changed = true;
    }
    if (changed) writeJson(ROLES_KEY, roles);
  }

  const accountFilters = { keyword: '', role: '', status: '', loginStart: '', loginEnd: '', createdStart: '', createdEnd: '' };
  const accountSelection = new Set();
  function syncAccountRoleFilter() {
    const select = $('#accountRoleFilter');
    if (!select) return;
    const current = select.value;
    select.innerHTML = '<option value="">全部角色</option>' + roles.filter((role) => roleScope(role) === 'admin').map((role) => `<option value="${escapeHtml(role.role)}">${escapeHtml(role.role)}</option>`).join('');
    if ([...select.options].some((option) => option.value === current)) select.value = current;
    else { select.value = ''; accountFilters.role = ''; }
  }
  function filteredAccounts() {
    const list = adminAccounts.filter((account) => {
      if (accountFilters.keyword && ![account.name, account.phone, account.account].some((value) => String(value || '').toLowerCase().includes(accountFilters.keyword))) return false;
      if (accountFilters.role && account.role !== accountFilters.role) return false;
      if (accountFilters.status && (account.status || '启用') !== accountFilters.status) return false;
      const loginDay = String(account.lastLoginAt || '').slice(0, 10);
      if (accountFilters.loginStart && (!loginDay || loginDay < accountFilters.loginStart)) return false;
      if (accountFilters.loginEnd && (!loginDay || loginDay > accountFilters.loginEnd)) return false;
      const createdDay = String(account.createdAt || '').slice(0, 10);
      if (accountFilters.createdStart && (!createdDay || createdDay < accountFilters.createdStart)) return false;
      if (accountFilters.createdEnd && (!createdDay || createdDay > accountFilters.createdEnd)) return false;
      return true;
    });
    // 创建时间 / 最近登录两列互斥排序
    const createdActive = tableSortState['account-created'] !== 'default';
    const loginActive = tableSortState['account-login'] !== 'default';
    if (createdActive || loginActive) {
      const key = loginActive ? 'account-login' : 'account-created';
      const field = loginActive ? 'lastLoginAt' : 'createdAt';
      const dir = sortDirection(key);
      list.sort((a, b) => dir * String(a[field] || '').localeCompare(String(b[field] || '')));
    }
    return list;
  }

  function renderAccounts() {
    const tbody = $('#accountTableBody');
    const list = filteredAccounts();
    const visibleAccounts = new Set(list.map((account) => account.account));
    [...accountSelection].forEach((value) => { if (!visibleAccounts.has(value)) accountSelection.delete(value); });
    $('#accountEmpty').hidden = list.length > 0;
    tbody.innerHTML = list.map((account) => {
      const index = adminAccounts.indexOf(account);
      const locked = !!account.builtin;
      return `
      <tr>
        <td class="th-check"><input type="checkbox" class="admin-check" data-account-check="${escapeHtml(account.account)}" ${accountSelection.has(account.account) ? 'checked' : ''} ${locked ? 'disabled title="默认超级管理员不可批量操作"' : ''} aria-label="选择账号${escapeHtml(account.account)}" /></td>
        <td>${escapeHtml(account.name)}</td>
        <td>${account.phone ? escapeHtml(account.phone) : '<span class="td-sub">未绑定</span>'}</td>
        <td>${escapeHtml(account.account)}</td>
        <td>${escapeHtml(account.role)}</td>
        <td><span class="admin-badge ${account.status === '启用' ? 'ok' : 'disabled'}">${escapeHtml(account.status)}</span></td>
        <td class="td-sub">${fmtDate(account.createdAt)}</td>
        <td class="td-sub">${account.lastLoginAt ? fmtDate(account.lastLoginAt) : '<span class="td-sub">从未登录</span>'}</td>
        <td><span class="admin-cell-actions">
          <button type="button" class="admin-row-btn" title="编辑" data-account-edit="${index}"><svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>
          <button type="button" class="admin-row-btn" title="${account.builtin ? '默认超级管理员不可停用' : (account.status === '启用' ? '停用' : '启用')}" data-account-toggle="${index}" ${account.builtin ? 'disabled' : ''}><svg viewBox="0 0 24 24">${account.status === '启用' ? '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>' : '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 5-5"/>'}</svg></button>
          <button type="button" class="admin-row-btn" title="修改密码" data-account-pwd="${index}"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg></button>
          <button type="button" class="admin-row-btn is-danger" title="${account.builtin ? '默认超级管理员不可删除' : '删除'}" data-account-remove="${index}" ${account.builtin ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/></svg></button>
        </span></td>
      </tr>`;
    }).join('');
    $$('[data-account-edit]', tbody).forEach((button) => {
      button.addEventListener('click', () => openAccountDialog(Number(button.dataset.accountEdit)));
    });
    $$('[data-account-pwd]', tbody).forEach((button) => {
      button.addEventListener('click', () => openAccountPwdDialog(Number(button.dataset.accountPwd)));
    });
    $$('[data-account-toggle]', tbody).forEach((button) => {
      button.addEventListener('click', () => {
        const account = adminAccounts[Number(button.dataset.accountToggle)];
        account.status = account.status === '启用' ? '停用' : '启用';
        writeJson(ACCOUNTS_KEY, adminAccounts);
        renderAccounts();
        toast(`账号「${account.account}」已${account.status}`);
      });
    });
    $$('[data-account-remove]', tbody).forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.accountRemove);
        const account = adminAccounts[index];
        // 仅默认超级管理员不可删除；后建的超管（含后赋予超管角色）可正常删除
        if (account.builtin) return toast('默认超级管理员账号不可删除');
        adminAccounts.splice(index, 1);
        writeJson(ACCOUNTS_KEY, adminAccounts);
        renderAccounts();
        toast(`账号「${account.account}」已删除`);
      });
    });
    $$('[data-account-check]', tbody).forEach((box) => {
      box.addEventListener('change', () => {
        if (box.checked) accountSelection.add(box.dataset.accountCheck);
        else accountSelection.delete(box.dataset.accountCheck);
        updateAccountBatchButtons();
        updateAccountCheckAll();
      });
    });
    updateAccountBatchButtons();
    updateAccountCheckAll();
    updateAdminHeader();
  }

  function updateAccountBatchButtons() {
    const count = accountSelection.size;
    ['accountBatchEnable', 'accountBatchDisable', 'accountBatchDelete'].forEach((id) => {
      const button = $(`#${id}`);
      if (button) button.disabled = count === 0;
    });
  }

  function updateAccountCheckAll() {
    const allBox = $('#accountCheckAll');
    if (!allBox) return;
    const selectable = filteredAccounts().filter((account) => !account.builtin).map((account) => account.account);
    allBox.checked = selectable.length > 0 && selectable.every((name) => accountSelection.has(name));
    allBox.indeterminate = !allBox.checked && selectable.some((name) => accountSelection.has(name));
  }

  function batchAccountStatus(status) {
    const targets = adminAccounts.filter((account) => !account.builtin && accountSelection.has(account.account));
    if (!targets.length) return toast('请先选择可操作的账号');
    targets.forEach((account) => { account.status = status; });
    writeJson(ACCOUNTS_KEY, adminAccounts);
    accountSelection.clear();
    renderAccounts();
    toast(`已${status === '停用' ? '停用' : '启用'} ${targets.length} 个账号`);
  }

  function batchAccountDelete() {
    const targets = adminAccounts.filter((account) => !account.builtin && accountSelection.has(account.account));
    if (!targets.length) return toast('请先选择可删除的账号');
    adminAccounts = adminAccounts.filter((account) => !targets.includes(account));
    targets.forEach((account) => accountSelection.delete(account.account));
    writeJson(ACCOUNTS_KEY, adminAccounts);
    syncAccountRoleFilter();
    syncRoleSelect();
    renderAccounts();
    toast(`已删除 ${targets.length} 个账号`);
  }

  $('#accountCheckAll').addEventListener('change', (event) => {
    const selectable = filteredAccounts().filter((account) => !account.builtin).map((account) => account.account);
    selectable.forEach((name) => {
      if (event.target.checked) accountSelection.add(name);
      else accountSelection.delete(name);
    });
    renderAccounts();
  });
  $('#accountBatchEnable').addEventListener('click', () => batchAccountStatus('启用'));
  $('#accountBatchDisable').addEventListener('click', () => batchAccountStatus('停用'));
  $('#accountBatchDelete').addEventListener('click', batchAccountDelete);
  syncAccountRoleFilter();
  $('#accountSearchInput').addEventListener('input', (event) => { accountFilters.keyword = event.target.value.trim().toLowerCase(); renderAccounts(); });
  $('#accountRoleFilter').addEventListener('change', (event) => { accountFilters.role = event.target.value; renderAccounts(); });
  $('#accountStatusFilter').addEventListener('change', (event) => { accountFilters.status = event.target.value; renderAccounts(); });
  $('#accountLoginStart').addEventListener('change', (event) => { accountFilters.loginStart = event.target.value; renderAccounts(); });
  $('#accountLoginEnd').addEventListener('change', (event) => { accountFilters.loginEnd = event.target.value; renderAccounts(); });
  $('#accountCreatedStart').addEventListener('change', (event) => { accountFilters.createdStart = event.target.value; renderAccounts(); });
  $('#accountCreatedEnd').addEventListener('change', (event) => { accountFilters.createdEnd = event.target.value; renderAccounts(); });
  renderAccounts();

  /* ---------- 角色管理：筛选 / 勾选 / 增删改 ---------- */
  const roleSelection = new Set();
  let roleSearchText = '';
  let roleStatusFilter = '';
  let roleStart = '';
  let roleEnd = '';
  let roleUpdatedStart = '';
  let roleUpdatedEnd = '';
  let roleScopeTab = 'admin';

  const roleStatus = (role) => (role.status === '停用' ? '停用' : '正常');
  const roleCreated = (role) => String(role.createdAt || '').slice(0, 10);
  const roleUpdated = (role) => String(role.updatedAt || role.createdAt || '').slice(0, 10);

  function filteredRoles() {
    const list = roles.filter((role) => {
      if (roleScope(role) !== roleScopeTab) return false;
      if (roleSearchText && !role.role.toLowerCase().includes(roleSearchText)) return false;
      if (roleStatusFilter && roleStatus(role) !== roleStatusFilter) return false;
      const created = roleCreated(role);
      if (roleStart && (!created || created < roleStart)) return false;
      if (roleEnd && (!created || created > roleEnd)) return false;
      const updated = roleUpdated(role);
      if (roleUpdatedStart && (!updated || updated < roleUpdatedStart)) return false;
      if (roleUpdatedEnd && (!updated || updated > roleUpdatedEnd)) return false;
      return true;
    });
    // 创建时间 / 更新时间两列互斥排序
    const createdActive = tableSortState['role-created'] !== 'default';
    const updatedActive = tableSortState['role-updated'] !== 'default';
    if (createdActive || updatedActive) {
      const key = updatedActive ? 'role-updated' : 'role-created';
      const valueOf = updatedActive ? roleUpdated : roleCreated;
      const dir = sortDirection(key);
      list.sort((a, b) => dir * valueOf(a).localeCompare(valueOf(b)));
    }
    return list;
  }

  function setRoleScope(scope) {
    roleScopeTab = scope === 'front' ? 'front' : 'admin';
    roleSelection.clear();
    $$('[data-role-scope]').forEach((button) => {
      const active = button.dataset.roleScope === roleScopeTab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    renderRoles();
  }
  function updateRoleScopeCounts() {
    const adminCount = roles.filter((role) => roleScope(role) === 'admin').length;
    const frontCount = roles.filter((role) => roleScope(role) === 'front').length;
    const adminNode = $('#roleAdminCount');
    const frontNode = $('#roleFrontCount');
    if (adminNode) adminNode.textContent = String(adminCount);
    if (frontNode) frontNode.textContent = String(frontCount);
  }

  function renderRoles() {
    const tbody = $('#roleTableBody');
    const list = filteredRoles();
    const visibleNames = list.map((role) => role.role);
    [...roleSelection].forEach((name) => { if (!visibleNames.includes(name)) roleSelection.delete(name); });
    $('#roleEmpty').hidden = list.length > 0;
    updateRoleScopeCounts();
    tbody.innerHTML = list.map((role) => {
      const disabled = roleStatus(role) === '停用';
      return `<tr>
        <td class="th-check"><input type="checkbox" class="admin-check" data-role-check="${escapeHtml(role.role)}" ${roleSelection.has(role.role) ? 'checked' : ''} aria-label="选择${escapeHtml(role.role)}" /></td>
        <td><strong>${escapeHtml(role.role)}</strong>${role.builtin ? '<span class="admin-form-hint" style="margin-left:6px">默认</span>' : ''}</td>
        <td><span class="admin-badge ${disabled ? 'disabled' : 'ok'}">${escapeHtml(roleStatus(role))}</span></td>
        <td class="td-sub td-time">${fmtDate(role.createdAt)}</td>
        <td class="td-sub td-time">${fmtDate(role.updatedAt || role.createdAt)}</td>
        <td class="admin-role-actions">
          <span class="admin-cell-actions">
            <button type="button" class="admin-row-btn" title="编辑" data-role-edit="${escapeHtml(role.role)}"><svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>
            <button type="button" class="admin-row-btn" title="${role.builtin ? '默认角色不可停用' : (disabled ? '启用' : '停用')}" data-role-toggle="${escapeHtml(role.role)}" ${role.builtin ? 'disabled' : ''}><svg viewBox="0 0 24 24">${disabled ? '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 5-5"/>' : '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>'}</svg></button>
            <button type="button" class="admin-row-btn is-danger" title="${role.builtin ? '默认角色不可删除' : '删除'}" data-role-remove="${escapeHtml(role.role)}" ${role.builtin ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/></svg></button>
          </span>
        </td>
      </tr>`;
    }).join('');
    const allBox = $('#roleCheckAll');
    allBox.checked = list.length > 0 && list.every((role) => roleSelection.has(role.role));
    allBox.indeterminate = !allBox.checked && list.some((role) => roleSelection.has(role.role));
    updateRoleBatchButtons();

    $$('[data-role-check]', tbody).forEach((box) => {
      box.addEventListener('change', () => {
        if (box.checked) roleSelection.add(box.dataset.roleCheck);
        else roleSelection.delete(box.dataset.roleCheck);
        renderRoles();
      });
    });
    $$('[data-role-edit]', tbody).forEach((button) => {
      button.addEventListener('click', () => openRoleDialog(button.dataset.roleEdit));
    });
    $$('[data-role-toggle]', tbody).forEach((button) => {
      button.addEventListener('click', () => {
        const target = roles.find((item) => item.role === button.dataset.roleToggle);
        if (!target || target.builtin) return;
        target.status = roleStatus(target) === '正常' ? '停用' : '正常';
        target.updatedAt = new Date().toISOString();
        writeJson(ROLES_KEY, roles);
        syncRoleSelect();
        renderRoles();
        toast(`角色「${target.role}」已${target.status}`);
      });
    });
    $$('[data-role-remove]', tbody).forEach((button) => {
      button.addEventListener('click', () => {
        const name = button.dataset.roleRemove;
        const target = roles.find((item) => item.role === name);
        if (!target || target.builtin) return;
        const used = adminAccounts.filter((account) => account.role === name);
        if (used.length) return toast(`角色「${name}」下仍有 ${used.length} 个管理员账号，不可删除`);
        roles = roles.filter((item) => item.role !== name);
        roleSelection.delete(name);
        writeJson(ROLES_KEY, roles);
        syncRoleSelect();
        renderRoles();
        toast(`角色「${name}」已删除`);
      });
    });
  }

  function updateRoleBatchButtons() {
    const selected = [...roleSelection];
    const editable = selected.filter((name) => {
      const role = roles.find((item) => item.role === name);
      return role && !role.builtin;
    });
    $('#roleBatchEnable').disabled = !editable.some((name) => roleStatus(roles.find((r) => r.role === name)) === '停用');
    $('#roleBatchDisable').disabled = !editable.some((name) => roleStatus(roles.find((r) => r.role === name)) === '正常');
    $('#roleBatchDelete').disabled = !editable.some((name) => !adminAccounts.some((account) => account.role === name));
  }

  function batchRoleStatus(status) {
    const targets = roles.filter((role) => roleSelection.has(role.role) && !role.builtin && roleStatus(role) !== status);
    if (!targets.length) return toast(`所选角色均已${status}`);
    const now = new Date().toISOString();
    targets.forEach((role) => { role.status = status; role.updatedAt = now; });
    writeJson(ROLES_KEY, roles);
    renderRoles();
    toast(`已${status} ${targets.length} 个角色`);
  }

  $('#roleCheckAll').addEventListener('change', (event) => {
    const list = filteredRoles();
    list.forEach((role) => {
      if (event.target.checked) roleSelection.add(role.role);
      else roleSelection.delete(role.role);
    });
    renderRoles();
  });
  $('#roleBatchEnable').addEventListener('click', () => batchRoleStatus('正常'));
  $('#roleBatchDisable').addEventListener('click', () => batchRoleStatus('停用'));
  $('#roleBatchDelete').addEventListener('click', () => {
    const deletable = roles.filter((role) => roleSelection.has(role.role) && !role.builtin && !adminAccounts.some((account) => account.role === role.role));
    if (!deletable.length) return toast('所选角色不可删除（默认角色或仍有账号使用）');
    deletable.forEach((role) => { roleSelection.delete(role.role); });
    roles = roles.filter((role) => !deletable.includes(role));
    writeJson(ROLES_KEY, roles);
    syncRoleSelect();
    renderRoles();
    toast(`已删除 ${deletable.length} 个角色`);
  });
  $('#roleSearchInput').addEventListener('input', (event) => { roleSearchText = event.target.value.trim().toLowerCase(); renderRoles(); });
  // 角色分类切换：运营角色 / 前台角色
  $$('[data-role-scope]').forEach((button) => button.addEventListener('click', () => setRoleScope(button.dataset.roleScope)));
  $('#roleStatusSelect').addEventListener('change', (event) => { roleStatusFilter = event.target.value; renderRoles(); });
  $('#roleStart').addEventListener('change', (event) => { roleStart = event.target.value; renderRoles(); });
  $('#roleEnd').addEventListener('change', (event) => { roleEnd = event.target.value; renderRoles(); });
  $('#roleUpdatedStart').addEventListener('change', (event) => { roleUpdatedStart = event.target.value; renderRoles(); });
  $('#roleUpdatedEnd').addEventListener('change', (event) => { roleUpdatedEnd = event.target.value; renderRoles(); });
  renderRoles();

  /* ---------- 角色弹窗：树形权限配置 ---------- */
  const roleDialogLayer = $('#roleDialogLayer');
  const rolePermTree = $('#rolePermTree');
  let roleEditName = null;
  let roleDialogScope = 'admin';
  const collapsedNodes = new Set();
  // 权限勾选的唯一数据源：叶子 id 集合。用独立的 Set 而非 DOM checked 作为来源，
  // 否则取消子节点勾选时，父节点在 DOM 中仍为 checked，重绘会把子节点又勾回来（只能勾不能取消）。
  let rolePermSelected = new Set();
  let rolePermLocked = false;
  // 当前弹窗对应的权限树：运营角色用后台模块树，前台角色用产业图谱 + AI 助手树
  const activePermTree = () => (roleDialogScope === 'front' ? FRONT_PERM_TREE : PERM_TREE);

  function allLeafIds(node) {
    if (!node.children) return [node.id];
    return node.children.reduce((ids, child) => ids.concat(allLeafIds(child)), []);
  }
  // 「可管理」是「仅查看」的超集：勾选管理自动带上查看，取消查看同步取消管理
  function normalizeRolePerms(selected) {
    if (roleDialogScope === 'front') {
      // 前台角色：未开放图谱查看时，图谱细化能力一并失效；AI 助手两个模块独立，不受此约束
      if (!selected.has('fg-view')) {
        FRONT_PERM_LEAVES.forEach((id) => { if (!AI_PERM_LEAVES.includes(id)) selected.delete(id); });
      }
      return selected;
    }
    PERM_MODULES.forEach((module) => {
      if (selected.has(`${module.id}-manage`)) selected.add(`${module.id}-view`);
    });
    return selected;
  }
  function renderPermTree() {
    if (roleDialogScope === 'front') { rolePermTree.innerHTML = ''; return; }
    const tree = activePermTree();
    const renderNode = (node, depth) => {
      const leaves = allLeafIds(node);
      const checkedCount = leaves.filter((id) => rolePermSelected.has(id)).length;
      const checked = rolePermLocked || checkedCount === leaves.length;
      const partial = !rolePermLocked && checkedCount > 0 && !checked;
      const collapsed = collapsedNodes.has(node.id);
      return `<div class="admin-role-tree-group">
        <div class="admin-role-tree-row ${depth === 0 ? 'is-module' : ''}">
          ${node.children ? `<svg class="admin-role-tree-caret ${collapsed ? 'is-collapsed' : ''}" data-perm-toggle="${node.id}" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg>` : '<span style="width:14px"></span>'}
          <input type="checkbox" class="admin-check" data-perm-check="${node.id}" ${checked ? 'checked' : ''} ${partial ? 'data-partial="true"' : ''} ${rolePermLocked ? 'data-locked="true"' : ''} aria-label="${escapeHtml(node.label)}" />
          <span class="admin-role-tree-name">${escapeHtml(node.label)}${node.desc ? `<i>${escapeHtml(node.desc)}</i>` : ''}</span>
        </div>
        ${node.children ? `<div class="admin-role-tree-children" data-perm-children="${node.id}" ${collapsed ? 'hidden' : ''}>${node.children.map((child) => renderNode(child, depth + 1)).join('')}</div>` : ''}
      </div>`;
    };
    rolePermTree.innerHTML = tree.map((node) => renderNode(node, 0)).join('');
    $$('[data-partial]', rolePermTree).forEach((box) => { box.indeterminate = true; });
  }

  function openRoleDialog(name = null) {
    roleEditName = name;
    const editing = name !== null;
    const target = editing ? roles.find((item) => item.role === name) : null;
    // 新增角色默认落在当前页签所属分类
    roleDialogScope = editing ? roleScope(target) : roleScopeTab;
    $('#roleDialogTitle').textContent = editing ? '编辑角色' : `新增${ROLE_SCOPES[roleDialogScope]}`;
    $('#roleNameInput').value = editing ? target.role : '';
    $('#roleNameInput').disabled = editing;
    $('#roleNameCount').textContent = `${(target?.role || '').length} / 20`;
    // 仅超级管理员锁定为全权限且不可取消；前台默认角色仍可编辑权限，但不可停用
    rolePermLocked = editing && !!target?.builtin && roleScope(target) === 'admin';
    rolePermSelected = new Set();
    (editing ? target.perms : []).forEach((id) => {
      const node = findPermNode(activePermTree(), id);
      (node ? allLeafIds(node) : [id]).forEach((leaf) => rolePermSelected.add(leaf));
    });
    normalizeRolePerms(rolePermSelected);
    $('#roleStatusField').hidden = editing && !!target?.builtin;
    $(`input[name="roleStatus"][value="${editing ? roleStatus(target) : '正常'}"]`).checked = true;
    renderPermTree();
    // 前台角色：切换到结构化页签式配置，并回填已有配置
    syncRolePermissionMode(editing ? target : null);
    roleDialogLayer.classList.add('is-open');
    roleDialogLayer.setAttribute('aria-hidden', 'false');
  }
  function closeRoleDialog() {
    roleDialogLayer.classList.remove('is-open');
    roleDialogLayer.setAttribute('aria-hidden', 'true');
  }
  $('#roleDialogClose').addEventListener('click', closeRoleDialog);
  $('#roleDialogCancel').addEventListener('click', closeRoleDialog);
  roleDialogLayer.addEventListener('click', (event) => { if (event.target === roleDialogLayer) closeRoleDialog(); });
  $('#roleNameInput').addEventListener('input', (event) => { $('#roleNameCount').textContent = `${event.target.value.length} / 20`; });

  rolePermTree.addEventListener('click', (event) => {
    const caret = event.target.closest('[data-perm-toggle]');
    if (!caret) return;
    const id = caret.dataset.permToggle;
    if (collapsedNodes.has(id)) collapsedNodes.delete(id);
    else collapsedNodes.add(id);
    const children = $(`[data-perm-children="${id}"]`, rolePermTree);
    if (children) children.hidden = collapsedNodes.has(id);
    caret.classList.toggle('is-collapsed', collapsedNodes.has(id));
  });

  rolePermTree.addEventListener('change', (event) => {
    const box = event.target.closest('[data-perm-check]');
    if (!box) return;
    if (box.hasAttribute('data-locked')) { box.checked = true; return; }
    const node = findPermNode(activePermTree(), box.dataset.permCheck) || { id: box.dataset.permCheck };
    const leaves = allLeafIds(node);
    if (box.checked) {
      leaves.forEach((id) => rolePermSelected.add(id));
      PERM_MODULES.forEach((module) => { if (leaves.includes(`${module.id}-manage`)) rolePermSelected.add(`${module.id}-view`); });
      // 前台角色：勾选「查看产业图谱」后，环节清单与收起展开默认可用的基础能力一并带上
      if (roleDialogScope === 'front' && leaves.includes('fg-view')) rolePermSelected.add('fg-view');
    } else {
      leaves.forEach((id) => rolePermSelected.delete(id));
      PERM_MODULES.forEach((module) => { if (leaves.includes(`${module.id}-view`)) rolePermSelected.delete(`${module.id}-manage`); });
    }
    normalizeRolePerms(rolePermSelected);
    renderPermTree();
  });
  function findPermNode(nodes, id) {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) { const found = findPermNode(node.children, id); if (found) return found; }
    }
    return null;
  }

  /* ---------- 前台角色：页签式结构化配置 ---------- */
  const frontConfigRoot = $('#roleFrontConfig');
  let frontTab = 'graph';
  let graphTab = 'display';
  // 弹窗内的结构化配置暂存（保存时再转成 perms + limits）
  let frontConfig = readFrontConfig(null);

  function setFrontTab(tab) {
    frontTab = tab === 'ai' ? 'ai' : 'graph';
    $$('[data-front-tab]', frontConfigRoot).forEach((btn) => {
      const active = btn.dataset.frontTab === frontTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    $$('[data-front-pane]', frontConfigRoot).forEach((pane) => {
      pane.classList.toggle('is-active', pane.dataset.frontPane === frontTab);
    });
  }

  /* 产业图谱下的二级页签：图谱展示 / 产业分析 / 上链企业清单 */
  function setGraphTab(tab) {
    graphTab = ['display', 'analysis', 'companies'].includes(tab) ? tab : 'display';
    $$('[data-role-graph-tab]', frontConfigRoot).forEach((btn) => {
      const active = btn.dataset.roleGraphTab === graphTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    $$('[data-role-graph-pane]', frontConfigRoot).forEach((pane) => {
      pane.classList.toggle('is-active', pane.dataset.roleGraphPane === graphTab);
    });
  }

  /* 依赖联动：
   * 数据范围「无限制」→ 查看权限 / 操作权限整行隐藏并按放开处理
   * 数据范围「有限制」→ 显示查看权限与操作权限，未勾选「开启」时其细分项禁选
   * 产业分析「不可用」→ 操作权限禁用
   * AI 使用权限关闭 → AI 功能权限禁选
   */
  function setChoiceDisabled(el, disabled) {
    if (!el) return;
    el.disabled = disabled;
    el.closest('.admin-choice')?.classList.toggle('is-disabled', disabled);
  }

  function toggleChildren(group, visible) {
    $$(`[data-${group}-children]`, frontConfigRoot).forEach((el) => { el.hidden = !visible; });
  }

  // 展示形态提示文案：跟随当前选中项
  function paintModeHint() {
    const hint = $('[data-mode-hint]', frontConfigRoot);
    if (!hint) return;
    hint.textContent = frontConfig.mode === 'collapsed'
      ? '默认折叠展示，用户不可展开和收起环节'
      : '默认完整展示，用户可自行展开和收起环节';
  }

  // 某个清单是否至少勾选了一项操作权限
  function nodeOpAnySelected(prefix) {
    const keys = prefix === 'list' ? ['listExport', 'listFilter', 'listDetail'] : ['nodeExport', 'nodeFilter', 'nodeDetail'];
    return keys.some((key) => !!frontConfig[key]);
  }

  /* 「可下载」的前置条件：查看范围必须为「允许查看全部」，
   * 否则下载会绕开条数限制，故灰显并提示运营人员 */
  const EXPORT_GATE_TIP = '允许查看全部的情况下才能够被勾选';

  function exportAllowed(prefix) {
    const scopeKey = prefix === 'list' ? 'listScope' : 'nodeScope';
    const viewKey = prefix === 'list' ? 'listView' : 'nodeView';
    return !!frontConfig[viewKey] && frontConfig[scopeKey] === 'all';
  }

  function applyExportGate(prefix) {
    const label = $(`[data-export-gate="${prefix}"]`, frontConfigRoot);
    if (!label) return;
    const input = $('input[data-front-check]', label);
    const opKey = prefix === 'list' ? 'listOp' : 'nodeOp';
    const itemKey = prefix === 'list' ? 'listExport' : 'nodeExport';
    // 操作权限总开关未开时，整组已由上层逻辑禁用，这里只管「全部查看」这一层前置条件
    const gated = !!frontConfig[opKey] && !exportAllowed(prefix);
    label.classList.toggle('is-locked', gated);
    label.dataset.gateTip = gated ? EXPORT_GATE_TIP : '';
    if (input) {
      // 不满足前置条件时禁选；已勾选的残留值同步清掉，避免带着无效权限保存
      input.disabled = gated || !frontConfig[opKey];
      if (gated && frontConfig[itemKey]) frontConfig[itemKey] = false;
    }
  }

  function refreshFrontConfigState() {
    // ---- 环节企业清单 ----
    const nodeLimited = frontConfig.nodeData === 'limited';
    $$('[data-node-limited-row]', frontConfigRoot).forEach((row) => { row.hidden = !nodeLimited; });
    if (nodeLimited) {
      const viewOn = !!frontConfig.nodeView;
      // 查看权限：未勾选「开启」时隐藏下级单选
      toggleChildren('node-view', viewOn);
      $$('input[name="nodeScope"]', frontConfigRoot).forEach((el) => setChoiceDisabled(el, !viewOn));
      const nodeInput = $('#nodeLimitInput');
      if (nodeInput) {
        const activeLimit = viewOn && frontConfig.nodeScope === 'limit';
        nodeInput.disabled = !activeLimit;
        nodeInput.closest('.admin-choice')?.classList.toggle('is-disabled', !activeLimit);
      }
      // 操作权限：未勾选「开启」时隐藏下级操作项
      const opOn = !!frontConfig.nodeOp;
      toggleChildren('node-op', opOn);
      ['nodeExport', 'nodeFilter', 'nodeDetail'].forEach((key) => setChoiceDisabled($(`[data-front-check="${key}"]`, frontConfigRoot), !opOn));
      // 「可下载」额外受「允许查看全部」前置条件约束
      applyExportGate('node');
      // 开启操作权限但一项未选时给出提示态
      $('[data-node-op-hint]', frontConfigRoot)?.classList.toggle('is-error', opOn && !nodeOpAnySelected('node'));
    }

    // ---- 上链企业清单 ----
    const listLimited = frontConfig.listData === 'limited';
    $$('[data-list-limited-row]', frontConfigRoot).forEach((row) => { row.hidden = !listLimited; });
    if (listLimited) {
      const viewOn = !!frontConfig.listView;
      toggleChildren('list-view', viewOn);
      $$('input[name="listScope"]', frontConfigRoot).forEach((el) => setChoiceDisabled(el, !viewOn));
      const listInput = $('#listLimitInput');
      if (listInput) {
        const activeLimit = viewOn && frontConfig.listScope === 'limit';
        listInput.disabled = !activeLimit;
        listInput.closest('.admin-choice')?.classList.toggle('is-disabled', !activeLimit);
      }
      const opOn = !!frontConfig.listOp;
      toggleChildren('list-op', opOn);
      ['listExport', 'listFilter', 'listDetail'].forEach((key) => setChoiceDisabled($(`[data-front-check="${key}"]`, frontConfigRoot), !opOn));
      applyExportGate('list');
      $('[data-list-op-hint]', frontConfigRoot)?.classList.toggle('is-error', opOn && !nodeOpAnySelected('list'));
    }

    // ---- 产业分析 ----
    const analysisOn = frontConfig.analysisUse !== false;
    setChoiceDisabled($('[data-front-check="analysisOp"]', frontConfigRoot), !analysisOn);
    $('[data-front-check="analysisOp"]', frontConfigRoot)?.closest('.admin-config-row')?.classList.toggle('is-disabled', !analysisOn);

    // ---- AI 助手：两个模块独立勾选，无上下级联动 ----

    paintModeHint();
  }

  /* 把 frontConfig 回填到 DOM 控件 */
  function paintFrontConfig() {
    if (!frontConfigRoot) return;
    // 展示形态
    $$('input[name="rgMode"]', frontConfigRoot).forEach((el) => { el.checked = el.value === frontConfig.mode; });
    // 环节企业清单
    $$('input[name="nodeData"]', frontConfigRoot).forEach((el) => { el.checked = el.value === frontConfig.nodeData; });
    $$('input[name="nodeScope"]', frontConfigRoot).forEach((el) => { el.checked = el.value === frontConfig.nodeScope; });
    const nodeInput = $('#nodeLimitInput');
    if (nodeInput) nodeInput.value = String(frontConfig.nodeLimit || FRONT_LIMIT_DEFAULT);
    // 产业分析
    $$('input[name="rgAnalysis"]', frontConfigRoot).forEach((el) => {
      el.checked = el.value === (frontConfig.analysisUse === false ? 'off' : 'on');
    });
    // 上链企业清单
    $$('input[name="listData"]', frontConfigRoot).forEach((el) => { el.checked = el.value === frontConfig.listData; });
    $$('input[name="listScope"]', frontConfigRoot).forEach((el) => { el.checked = el.value === frontConfig.listScope; });
    const listInput = $('#listLimitInput');
    if (listInput) listInput.value = String(frontConfig.listLimit || FRONT_LIMIT_DEFAULT);
    // 所有 data-front-check 复选框
    $$('[data-front-check]', frontConfigRoot).forEach((el) => {
      const key = el.dataset.frontCheck;
      if (Object.prototype.hasOwnProperty.call(frontConfig, key)) el.checked = !!frontConfig[key];
    });
    refreshFrontConfigState();
  }

  /* 根据角色分类切换权限区域：运营角色用权限树，前台角色用页签式配置 */
  function syncRolePermissionMode(role) {
    const isFront = roleDialogScope === 'front';
    rolePermTree.hidden = isFront;
    $('.admin-role-perm-label')?.toggleAttribute('hidden', false);
    if (frontConfigRoot) frontConfigRoot.hidden = !isFront;
    if (!isFront) return;
    frontConfig = readFrontConfig(role);
    setFrontTab('graph');
    setGraphTab('display');
    paintFrontConfig();
  }

  /* 运营角色权限树：前台不用，仅在 roleDialogScope === 'admin' 时渲染 */
  const rolePermLabel = $('.admin-role-perm-label');
  if (rolePermLabel) rolePermLabel.hidden = false;

  frontConfigRoot?.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-front-tab]');
    if (tab) { setFrontTab(tab.dataset.frontTab); return; }
    const sub = event.target.closest('[data-role-graph-tab]');
    if (sub) { setGraphTab(sub.dataset.roleGraphTab); return; }
    // 前置条件未满足的「可下载」：点击时给出提示，并阻止默认勾选
    const locked = event.target.closest('.admin-choice.is-locked');
    if (locked) {
      event.preventDefault();
      const tip = locked.dataset.gateTip;
      if (tip) showGateTip(locked, tip);
    }
  });

  /* 悬浮 / 点击前置条件未满足的选项时，就地显示提示气泡 */
  let gateTipTimer = null;
  function showGateTip(anchor, text) {
    let tip = $('#adminGateTip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'adminGateTip';
      tip.className = 'admin-gate-tip';
      document.body.appendChild(tip);
    }
    tip.textContent = text;
    const box = anchor.getBoundingClientRect();
    tip.style.left = `${Math.round(box.left)}px`;
    tip.style.top = `${Math.round(box.bottom + 6)}px`;
    tip.classList.add('is-visible');
    clearTimeout(gateTipTimer);
    gateTipTimer = setTimeout(() => tip.classList.remove('is-visible'), 2200);
  }

  frontConfigRoot?.addEventListener('mouseover', (event) => {
    const locked = event.target.closest('.admin-choice.is-locked');
    if (locked && locked.dataset.gateTip) showGateTip(locked, locked.dataset.gateTip);
  });

  frontConfigRoot?.addEventListener('change', (event) => {
    const target = event.target;
    // 展示形态
    if (target.name === 'rgMode') {
      frontConfig.mode = target.value === 'collapsed' ? 'collapsed' : 'full';
      paintFrontConfig();
      return;
    }
    // 产业分析使用权限
    if (target.name === 'rgAnalysis') {
      frontConfig.analysisUse = target.value !== 'off';
      if (!frontConfig.analysisUse) frontConfig.analysisOp = false;
      paintFrontConfig();
      return;
    }
    // 环节企业清单：数据范围
    if (target.name === 'nodeData') {
      const previous = frontConfig.nodeData;
      frontConfig.nodeData = target.value === 'limited' ? 'limited' : 'unlimited';
      if (frontConfig.nodeData === 'unlimited') {
        // 无限制：把查看 / 操作都视为放开，切回有限制时再回到受限默认态
        frontConfig.nodeView = true;
        frontConfig.nodeScope = 'all';
        frontConfig.nodeOp = true;
        frontConfig.nodeExport = true;
        frontConfig.nodeFilter = true;
        frontConfig.nodeDetail = true;
      } else if (previous === 'unlimited') {
        // 由无限制切回有限制：重置为默认受限态——开启查看权限、仅可查看 3 条、未开操作权限
        frontConfig.nodeView = true;
        frontConfig.nodeScope = 'limit';
        frontConfig.nodeLimit = FRONT_LIMIT_DEFAULT;
        frontConfig.nodeOp = false;
        frontConfig.nodeExport = false;
        frontConfig.nodeFilter = false;
        frontConfig.nodeDetail = false;
      }
      paintFrontConfig();
      return;
    }
    // 环节企业清单：查看范围
    if (target.name === 'nodeScope') {
      frontConfig.nodeScope = target.value === 'limit' ? 'limit' : 'all';
      // 切到「仅可查看 N 条」时「可下载」不再可用，残留勾选一并清掉
      if (!exportAllowed('node')) frontConfig.nodeExport = false;
      paintFrontConfig();
      return;
    }
    // 上链企业清单：数据范围
    if (target.name === 'listData') {
      const previous = frontConfig.listData;
      frontConfig.listData = target.value === 'limited' ? 'limited' : 'unlimited';
      if (frontConfig.listData === 'unlimited') {
        frontConfig.listView = true;
        frontConfig.listScope = 'all';
        frontConfig.listOp = true;
        frontConfig.listExport = true;
        frontConfig.listFilter = true;
        frontConfig.listDetail = true;
      } else if (previous === 'unlimited') {
        frontConfig.listView = true;
        frontConfig.listScope = 'limit';
        frontConfig.listLimit = FRONT_LIMIT_DEFAULT;
        frontConfig.listOp = false;
        frontConfig.listExport = false;
        frontConfig.listFilter = false;
        frontConfig.listDetail = false;
      }
      paintFrontConfig();
      return;
    }
    // 上链企业清单：查看范围
    if (target.name === 'listScope') {
      frontConfig.listScope = target.value === 'limit' ? 'limit' : 'all';
      if (!exportAllowed('list')) frontConfig.listExport = false;
      paintFrontConfig();
      return;
    }
    // data-front-check 复选框
    const key = target.dataset.frontCheck;
    if (!key || !Object.prototype.hasOwnProperty.call(frontConfig, key)) return;
    frontConfig[key] = target.checked;
    const OP_OF = {
      nodeOp: ['nodeExport', 'nodeFilter', 'nodeDetail'],
      listOp: ['listExport', 'listFilter', 'listDetail']
    };
    const ITEM_OF = {
      nodeExport: 'nodeOp', nodeFilter: 'nodeOp', nodeDetail: 'nodeOp',
      listExport: 'listOp', listFilter: 'listOp', listDetail: 'listOp'
    };
    if (OP_OF[key]) {
      // 上下级关系：开启总开关时默认全选（至少保留一项），关闭时下级一并清空
      // 「可下载」有前置条件：仅当查看范围为「允许查看全部」时才随之勾选
      const prefix = key === 'listOp' ? 'list' : 'node';
      OP_OF[key].forEach((item) => {
        if (target.checked && item === `${prefix}Export` && !exportAllowed(prefix)) {
          frontConfig[item] = false;
          return;
        }
        frontConfig[item] = target.checked;
      });
    } else if (ITEM_OF[key] && !target.checked) {
      // 下级操作项被逐个取消：全部取消时把总开关一起关掉，保证「开启就必须至少选一项」
      const siblings = OP_OF[ITEM_OF[key]];
      if (!siblings.some((item) => frontConfig[item])) frontConfig[ITEM_OF[key]] = false;
    }
    if (key === 'nodeView' && target.checked && !frontConfig.nodeScope) frontConfig.nodeScope = 'limit';
    if (key === 'listView' && target.checked && !frontConfig.listScope) frontConfig.listScope = 'limit';
    // 取消「开启查看权限」后「可下载」失去前置条件，残留勾选清掉
    if (!exportAllowed('node')) frontConfig.nodeExport = false;
    if (!exportAllowed('list')) frontConfig.listExport = false;
    paintFrontConfig();
  });

  frontConfigRoot?.addEventListener('input', (event) => {
    const id = event.target.id;
    if (id === 'nodeLimitInput') {
      frontConfig.nodeLimit = Math.max(1, Math.min(999, Math.floor(Number(event.target.value) || FRONT_LIMIT_DEFAULT)));
      return;
    }
    if (id === 'listLimitInput') {
      frontConfig.listLimit = Math.max(1, Math.min(999, Math.floor(Number(event.target.value) || FRONT_LIMIT_DEFAULT)));
    }
  });

  $('#roleDialogSave').addEventListener('click', () => {
    const name = $('#roleNameInput').value.trim();
    const editing = roleEditName !== null;
    if (!name) return toast('请输入角色名称');
    if (!editing && roles.some((item) => item.role === name)) return toast('角色名称已存在');
    const isFront = roleDialogScope === 'front';
    const target = editing ? roles.find((item) => item.role === roleEditName) : null;
    const status = ($('input[name="roleStatus"]:checked') || {}).value || '正常';
    // 运营角色：走权限树勾选结果；前台角色：走结构化配置
    let selectedIds;
    let frontLimits = null;
    if (isFront) {
      // 上下级校验：开启操作权限则必须至少勾选一项具体操作
      const opChecks = [
        ['nodeOp', 'node', '环节企业清单'],
        ['listOp', 'list', '上链企业清单']
      ];
      for (const [flagKey, prefix, label] of opChecks) {
        if (!frontConfig[flagKey]) continue;
        if (!nodeOpAnySelected(prefix)) {
          // 跳到对应的子页签，让用户直接看到需要补选的位置
          setFrontTab('graph');
          setGraphTab(prefix === 'list' ? 'companies' : 'display');
          toast(`「${label}」已开启操作权限，请至少勾选一项具体操作`);
          return;
        }
      }
      const computed = writeFrontConfig(frontConfig);
      selectedIds = new Set(computed.perms);
      frontLimits = computed.limits;
    } else {
      selectedIds = normalizeRolePerms(new Set(rolePermSelected));
      // 超级管理员始终全权限
      if (target?.builtin) PERM_LEAVES.forEach((leaf) => selectedIds.add(leaf));
    }
    if (editing) {
      target.perms = [...selectedIds].filter((id) => (isFront ? FRONT_PERM_LEAVES.includes(id) : PERM_LEAVES.includes(id)));
      target.status = status;
      target.updatedAt = new Date().toISOString();
      if (isFront) target.limits = Object.assign({}, target.limits, frontLimits);
      toast(`角色「${name}」已更新`);
    } else {
      const now = new Date().toISOString();
      const role = { role: name, scope: roleDialogScope, perms: [...selectedIds], status, createdAt: now, updatedAt: now };
      if (isFront) role.limits = frontLimits;
      roles.push(role);
      toast(`角色「${name}」已创建`);
    }
    writeJson(ROLES_KEY, roles);
    syncRoleSelect();
    closeRoleDialog();
    setRoleScope(roleDialogScope);
    renderRoles();
  });

  const roleSelect = $('#accountRoleSelect');
  function syncRoleSelect() {
    const current = roleSelect.value;
    // 管理员账号只挂运营角色，前台角色不进入此下拉
    roleSelect.innerHTML = '<option value="">请选择角色</option>' + roles.filter((role) => roleScope(role) === 'admin' && roleStatus(role) === '正常').map((role) => `<option value="${escapeHtml(role.role)}">${escapeHtml(role.role)}</option>`).join('');
    if ([...roleSelect.options].some((option) => option.value === current)) roleSelect.value = current;
    syncAccountRoleFilter();
  }
  syncRoleSelect();

  /* 新增/编辑账号弹窗：editIndex 为 null 时新增，否则编辑对应账号 */
  const accountDialogLayer = $('#accountDialogLayer');
  let accountEditIndex = null;
  function openAccountDialog(index = null) {
    accountEditIndex = Number.isInteger(index) ? index : null;
    const editing = accountEditIndex !== null;
    const account = editing ? adminAccounts[accountEditIndex] : null;
    ['accountNameInput', 'accountPhoneInput', 'accountLoginInput', 'accountPwdInput'].forEach((id) => { $(`#${id}`).value = ''; });
    $('#accountNameInput').value = editing ? account.name : '';
    $('#accountPhoneInput').value = editing ? (account.phone || '') : '';
    $('#accountLoginInput').value = editing ? account.account : '';
    roleSelect.value = editing ? account.role : '';
    // 默认超级管理员账号为认领制：姓名/手机号/密码可改，但角色固定为「超级管理员」，不可改派其他角色；角色与状态字段直接隐藏
    const isBuiltinSuper = editing && !!account.builtin;
    roleSelect.disabled = isBuiltinSuper;
    roleSelect.title = isBuiltinSuper ? '默认超级管理员账号不可修改角色' : '';
    $('#accountRoleField').hidden = isBuiltinSuper;
    $('#accountStatusField').hidden = isBuiltinSuper;
    const status = editing ? (account.status || '启用') : '启用';
    $$('input[name="accountStatus"]').forEach((radio) => { radio.checked = radio.value === status; });
    $('#accountLoginInput').disabled = editing;
    // 编辑模式下不提供密码修改入口，改由列表「修改密码」操作单独处理
    $('#accountPwdField').hidden = editing;
    $('#accountDialogTitle').textContent = editing ? '编辑管理员账号' : '新增管理员账号';
    $('#accountDialogSave').textContent = editing ? '确认修改' : '确认新增';
    accountDialogLayer.classList.add('is-open');
    accountDialogLayer.setAttribute('aria-hidden', 'false');
  }
  function closeAccountDialog() {
    accountDialogLayer.classList.remove('is-open');
    accountDialogLayer.setAttribute('aria-hidden', 'true');
  }
  // 「+ 新增账号」按钮由视图切换时动态渲染并绑定（见 pageActionRenderers['account-manage']），此处只绑定弹窗内控件
  $('#accountDialogClose').addEventListener('click', closeAccountDialog);
  $('#accountDialogCancel').addEventListener('click', closeAccountDialog);
  accountDialogLayer.addEventListener('click', (event) => { if (event.target === accountDialogLayer) closeAccountDialog(); });
  $('#accountDialogSave').addEventListener('click', () => {
    const name = $('#accountNameInput').value.trim();
    const phone = $('#accountPhoneInput').value.trim();
    const inputAccount = $('#accountLoginInput').value.trim();
    const password = $('#accountPwdInput').value;
    const editing = accountEditIndex !== null;
    const status = ($('input[name="accountStatus"]:checked') || {}).value || '启用';
    // 账号可留空：未填写时默认以绑定手机号作为登录账号
    const account = inputAccount || phone;
    if (!name) return toast('请输入管理员姓名');
    if (!editing && !phone) return toast('请输入绑定手机号');
    if (phone && !/^1\d{10}$/.test(phone)) return toast('手机号需为 11 位数字');
    if (!account) return toast('请输入账号或绑定手机号');
    if (inputAccount && (inputAccount.length < 5 || inputAccount.length > 18)) return toast('账号需为 5-18 位');
    if (adminAccounts.some((item, i) => item.account === account && i !== accountEditIndex)) return toast('登录账号已存在');
    if (!editing && password && (password.length < 6 || password.length > 18)) return toast('密码需为 6-18 位');
    if (!roleSelect.value) return toast('请选择角色');
    if (editing) {
      const target = adminAccounts[accountEditIndex];
      target.name = name;
      target.phone = phone || target.phone || '';
      target.role = target.builtin ? '超级管理员' : roleSelect.value;
      target.status = status;
      writeJson(ACCOUNTS_KEY, adminAccounts);
      closeAccountDialog();
      renderAccounts();
      toast(`账号「${account}」已更新`);
      return;
    }
    if (!password) return toast('请输入初始密码');
    adminAccounts.push({ name, phone, account, role: roleSelect.value, status, createdAt: new Date().toISOString(), lastLoginAt: null });
    writeJson(ACCOUNTS_KEY, adminAccounts);
    closeAccountDialog();
    renderAccounts();
    toast(`账号「${account}」已创建`);
  });

  /* 修改密码弹窗：仅用于管理员重设新密码，不影响账号其他信息 */
  const accountPwdDialogLayer = $('#accountPwdDialogLayer');
  let accountPwdIndex = null;
  function openAccountPwdDialog(index) {
    accountPwdIndex = index;
    const target = adminAccounts[index];
    if (!target) return;
    $('#accountPwdName').value = target.name;
    $('#accountPwdAccount').value = target.account;
    $('#accountNewPwdInput').value = '';
    $('#accountConfirmPwdInput').value = '';
    accountPwdDialogLayer.classList.add('is-open');
    accountPwdDialogLayer.setAttribute('aria-hidden', 'false');
  }
  function closeAccountPwdDialog() {
    accountPwdDialogLayer.classList.remove('is-open');
    accountPwdDialogLayer.setAttribute('aria-hidden', 'true');
  }
  $('#accountPwdDialogClose').addEventListener('click', closeAccountPwdDialog);
  $('#accountPwdDialogCancel').addEventListener('click', closeAccountPwdDialog);
  accountPwdDialogLayer.addEventListener('click', (event) => { if (event.target === accountPwdDialogLayer) closeAccountPwdDialog(); });
  $('#accountPwdDialogSave').addEventListener('click', () => {
    const password = $('#accountNewPwdInput').value;
    const confirm = $('#accountConfirmPwdInput').value;
    if (password.length < 6 || password.length > 18) return toast('新密码需为 6-18 位');
    if (password !== confirm) return toast('两次输入的新密码不一致');
    const target = adminAccounts[accountPwdIndex];
    if (!target) return closeAccountPwdDialog();
    target.password = password;
    writeJson(ACCOUNTS_KEY, adminAccounts);
    closeAccountPwdDialog();
    toast(`账号「${target.account}」的密码已修改`);
  });

  /* 列表时间列：点击表头在默认 / 正序 / 倒序之间切换 */
  const tableSortRenderers = {
    'price-updated': () => renderPriceTable(),
    'user-reg': () => renderUsers(),
    'user-login': () => renderUsers(),
    'account-created': () => renderAccounts(),
    'account-login': () => renderAccounts(),
    'role-created': () => renderRoles(),
    'role-updated': () => renderRoles(),
    'order-time': () => renderOrders()
  };
  document.addEventListener('click', (event) => {
    const button = event.target.closest && event.target.closest('[data-table-sort]');
    if (!button) return;
    const key = button.dataset.tableSort;
    if (!(key in tableSortState)) return;
    tableSortState[key] = tableSortCycle[tableSortState[key]] || 'default';
    // 同表格内的时间列互斥，避免两列排序规则叠加导致结果不可预期
    const group = tableSortGroups[key];
    if (group && tableSortState[key] !== 'default') {
      Object.keys(tableSortGroups).forEach((other) => {
        if (other !== key && tableSortGroups[other] === group) tableSortState[other] = 'default';
      });
    }
    updateTableSortButtons();
    if (tableSortRenderers[key]) tableSortRenderers[key]();
  });
  updateTableSortButtons();

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    // 服务相关子弹窗优先级最高，逐层关闭
    if (trialEndLayer.classList.contains('is-open')) closeTrialEndDialog();
    else if (trialOpenLayer.classList.contains('is-open')) closeTrialOpenDialog();
    else if (trialDetailLayer.classList.contains('is-open')) closeTrialDetailDialog();
    else if (trialLayer.classList.contains('is-open')) closeTrialDialog();
    else if ($('#serviceCancelLayer').classList.contains('is-open')) closeServiceCancelDialog();
    else if ($('#serviceBatchOpenLayer').classList.contains('is-open')) closeServiceBatchOpen();
    else if ($('#serviceOpenDialogLayer').classList.contains('is-open')) closeServiceOpenDialog();
    else if (groupChainsLayer.classList.contains('is-open')) cancelGroupChainsDialog();
    else if (serviceDialogLayer.classList.contains('is-open')) closeServiceDialog();
    else if (orderDetailDialogLayer.classList.contains('is-open')) closeOrderDetail();
    else if (invoiceMergeLayer.classList.contains('is-open')) closeInvoiceMerge();
    else if (invoiceIssueLayer.classList.contains('is-open')) closeInvoiceIssue();
    else if (invoiceViewLayer.classList.contains('is-open')) closeInvoiceView();
    else if (userDetailDialogLayer.classList.contains('is-open')) closeUserDetailDialog();
    else if ($('#priceUsersLayer').classList.contains('is-open')) closePriceUsersDialog();
    else if ($('#priceDialogLayer').classList.contains('is-open')) closePriceDialog();
    else if (accountDialogLayer.classList.contains('is-open')) closeAccountDialog();
    else if (accountPwdDialogLayer.classList.contains('is-open')) closeAccountPwdDialog();
    else if (!adminUserPopover.hidden) closeAdminUserMenu();
  });
})();
