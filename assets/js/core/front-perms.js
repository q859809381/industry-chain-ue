/**
 * 前台角色权限（由运营管理后台「角色管理 · 前台角色」配置）
 *
 * 后台把角色写入 localStorage 的 wudu-admin-roles，前台用户记录上带 role 字段。
 * 本模块负责：读取当前登录用户的角色 → 解析出可用的功能权限 → 供产业图谱 / AI 助手调用。
 * 未登录、未配置角色或角色已停用时，按「全权限」处理，保持原有前台体验不变。
 *
 * 权限模型（后台「产业图谱 / AI 助手」两页签 · 产业图谱下三个子页签）：
 *   图谱展示
 *     fg-collapse       完整图谱时可收起 / 展开环节（折叠图谱无此项）
 *     fg-node-companies 环节企业清单可用
 *     fg-node-export / fg-node-filter / fg-node-detail  环节清单的操作项
 *     limits.nodeCompanyLimit  环节清单可见条数（0 = 不限制）
 *   产业分析
 *     fg-analysis       可进入产业分析页签
 *     fg-analysis-op    可操作产业环节 / 地区 / 地图穿透等筛选
 *   上链企业清单
 *     fg-company-list   上链企业清单页签可用
 *     fg-list-export / fg-list-filter / fg-list-detail  上链清单的操作项
 *     limits.listCompanyLimit  上链清单可见条数（0 = 不限制）
 */
(function () {
  'use strict';

  const ROLES_KEY = 'wudu-admin-roles';
  const USER_KEY = 'wudu-industry-user';
  const USERS_KEY = 'wudu-industry-users';
  const NODE_LIMIT_KEY = 'nodeCompanyLimit';
  const LIST_LIMIT_KEY = 'listCompanyLimit';
  const LEGACY_LIMIT_KEY = 'companyLimit';

  // 全部前台权限项；缺省（无角色）时全部放开
  const ALL_PERMS = [
    'fg-view', 'fg-collapse',
    'fg-node-companies', 'fg-node-export', 'fg-node-filter', 'fg-node-detail',
    'fg-analysis', 'fg-analysis-op',
    'fg-company-list', 'fg-list-export', 'fg-list-filter', 'fg-list-detail',
    // 旧叶子：保留以兼容历史数据与旧调用点
    'fg-filter', 'fg-export', 'fg-company-detail', 'fg-company-action',
    // AI 助手：两个模块独立授权
    'fa-chat', 'fa-chain',
    // 旧叶子：保留以兼容历史数据与旧调用点
    'fa-use', 'fa-graph', 'fa-export', 'fa-history'
  ];

  const readJson = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  };

  function currentPhone() {
    const user = readJson(USER_KEY, null);
    return user && user.phone ? String(user.phone) : '';
  }

  // ---------- 试用服务作用域 ----------
  // 产业图谱相关的角色配置只对「用户已开通的试用服务」对应的产业链生效，
  // 其余产业链（含限免链、正式开通链）一律按全权限处理。
  const normalizeChain = (value) => String(value || '')
    .replace(/[\s\u00a0]+/g, '')
    .replace(/[（）]/g, (char) => (char === '（' ? '(' : ')'))
    .toLowerCase();

  const TRIAL_ALIAS = {
    '半导体与集成电路': ['集成电路', '半导体与集成电路'],
    '集成电路': ['集成电路', '半导体与集成电路']
  };

  let trialChainCache = null;
  function activeTrialChains() {
    if (trialChainCache) return trialChainCache;
    const phone = currentPhone();
    const names = new Set();
    if (phone) {
      const users = readJson(USERS_KEY, {}) || {};
      const record = users[phone] || {};
      const services = Array.isArray(record.trialServices) ? record.trialServices : [];
      const now = Date.now();
      services.forEach((service) => {
        if (!service || !service.name) return;
        const start = new Date(service.startAt).getTime();
        const end = new Date(service.endAt).getTime();
        // 仅统计生效中的试用服务（未开始 / 已结束都不算）
        if (Number.isFinite(start) && start > now) return;
        if (Number.isFinite(end) && end <= now) return;
        names.add(normalizeChain(service.name));
      });
    }
    trialChainCache = names;
    return names;
  }

  // 后台改动角色 / 试用服务后（同标签广播或跨标签 storage 事件），清掉试用链缓存
  document.addEventListener('wudu-perms-change', () => { trialChainCache = null; });
  window.addEventListener('storage', (event) => {
    if (!event.key || event.key === USERS_KEY || event.key === ROLES_KEY || event.key === USER_KEY) trialChainCache = null;
  });

  function currentChainName() {
    const getter = window.WuduCurrentChain;
    if (typeof getter === 'function') {
      const name = getter();
      if (name) return String(name);
    }
    return '';
  }

  // 当前产业链是否在「试用服务」作用域内；返回 false 表示该链不受角色配置约束
  function isRoleScopedChain(chainName) {
    const name = chainName || currentChainName();
    if (!name) return false;
    const normalized = normalizeChain(name);
    const scoped = activeTrialChains();
    if (!scoped.size) return false;
    if (scoped.has(normalized)) return true;
    const aliases = TRIAL_ALIAS[name] || [];
    return aliases.some((alias) => scoped.has(normalizeChain(alias)));
  }

  // 角色优先级：用户记录上的 role > 用户列表里的 role
  function currentRoleName() {
    const phone = currentPhone();
    if (!phone) return '';
    const user = readJson(USER_KEY, null) || {};
    if (user.role) return String(user.role);
    const users = readJson(USERS_KEY, {}) || {};
    const record = users[phone];
    return record && record.role ? String(record.role) : '';
  }

  function currentRole() {
    const name = currentRoleName();
    if (!name) return null;
    const roles = readJson(ROLES_KEY, []);
    if (!Array.isArray(roles)) return null;
    const role = roles.find((item) => item && item.role === name && (item.scope || 'admin') === 'front');
    if (!role || role.status === '停用') return null;
    return role;
  }

  // 未登录 / 未分配前台角色 / 角色停用 → 全权限（不改变原有体验）
  function has(perm) {
    if (!currentPhone()) return true;
    const role = currentRole();
    if (!role) return true;
    const perms = Array.isArray(role.perms) ? role.perms : [];
    // 产业图谱相关权限仅在「已开通试用服务」的产业链上生效（见 isRoleScopedChain）
    if (perm.indexOf('fg-') === 0 && !isRoleScopedChain()) return true;
    if (perm === 'fg-view') return perms.includes('fg-view');
    // 未开放图谱查看时，图谱相关的细化能力一律不可用
    if (perm.indexOf('fg-') === 0 && !perms.includes('fg-view')) return false;
    return perms.includes(perm);
  }

  // 拆分后新增的六个操作权限叶子（两个清单各自一套）
  const SCOPED_LEAVES = [
    'fg-node-export', 'fg-node-filter', 'fg-node-detail',
    'fg-list-export', 'fg-list-filter', 'fg-list-detail'
  ];

  /* 带历史兼容的权限判定：
   * 角色若已带任一「拆分后」的操作叶子，说明由新版后台保存，只看新叶子；
   * 否则回退到拆分前的旧叶子，保证历史角色配置继续生效。 */
  function hasScoped(perm, legacyPerm) {
    if (!currentPhone()) return true;
    const role = currentRole();
    if (!role) return true;
    // 非试用服务覆盖的产业链不受角色配置约束
    if (!isRoleScopedChain()) return true;
    const perms = Array.isArray(role.perms) ? role.perms : [];
    if (!perms.includes('fg-view')) return false;
    const modern = perms.some((item) => SCOPED_LEAVES.includes(item));
    if (modern) return perms.includes(perm);
    return legacyPerm ? perms.includes(legacyPerm) : perms.includes(perm);
  }

  // 通用条数读取：返回 0 表示不限制
  function readLimit(key) {
    const role = currentRole();
    if (!role) return 0;
    // 非试用服务覆盖的产业链不受条数限制
    if (!isRoleScopedChain()) return 0;
    const limits = role.limits || {};
    let raw = limits[key];
    // 历史数据兼容：只有旧的 companyLimit 时，两个清单共用该值
    if (raw === undefined || raw === null) raw = limits[LEGACY_LIMIT_KEY];
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) return 0;
    return Math.floor(value);
  }

  // 环节企业清单可见条数：0 表示不限制
  function nodeCompanyLimit() {
    if (!currentPhone()) return 0;
    return readLimit(NODE_LIMIT_KEY);
  }

  // 上链企业清单可见条数：0 表示不限制
  function listCompanyLimit() {
    if (!currentPhone()) return 0;
    return readLimit(LIST_LIMIT_KEY);
  }

  // 兼容旧调用：默认返回上链清单条数
  function companyLimit() {
    return listCompanyLimit();
  }

  function roleLabel() {
    const role = currentRole();
    return role ? role.role : '';
  }

  // 对外暴露：window.WuduFrontPerms.has('fg-node-export')
  window.WuduFrontPerms = {
    all: () => ALL_PERMS.slice(),
    has,
    hasScoped,
    isRoleScopedChain,
    activeTrialChains: () => [...activeTrialChains()],
    nodeCompanyLimit,
    listCompanyLimit,
    companyLimit,
    roleName: currentRoleName,
    roleLabel,
    isRestricted: () => Boolean(currentPhone() && currentRole() && isRoleScopedChain()),
    // 供后台/调试：手动触发一次权限变更通知
    refresh: () => {
      trialChainCache = null;
      document.dispatchEvent(new CustomEvent('wudu-perms-change'));
    }
  };
})();
