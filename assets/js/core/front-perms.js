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
  // 生效中的试用服务列表（含 endAt，供「试用剩余 N 天」角标使用）
  let trialServiceCache = null;
  function activeTrialServices() {
    if (trialServiceCache) return trialServiceCache;
    const phone = currentPhone();
    const list = [];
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
        list.push(service);
      });
    }
    trialServiceCache = list;
    return list;
  }

  function activeTrialChains() {
    if (trialChainCache) return trialChainCache;
    const names = new Set();
    activeTrialServices().forEach((service) => names.add(normalizeChain(service.name)));
    trialChainCache = names;
    return names;
  }

  /* 该产业链的试用剩余天数：向上取整，最少显示 1 天。
   * 返回 0 表示当前产业链不在试用有效期内。 */
  function trialDaysLeft(chainName) {
    const name = chainName || currentChainName();
    if (!name) return 0;
    if (!isTrialChain(name)) return 0;
    const normalized = normalizeChain(name);
    const aliases = (TRIAL_ALIAS[name] || []).map(normalizeChain);
    const service = activeTrialServices().find((item) => {
      const itemName = normalizeChain(item.name);
      return itemName === normalized || aliases.includes(itemName);
    });
    if (!service) return 0;
    const remain = new Date(service.endAt).getTime() - Date.now();
    if (!Number.isFinite(remain) || remain <= 0) return 0;
    return Math.max(1, Math.ceil(remain / 86400000));
  }

  // 后台改动角色 / 试用服务后（同标签广播或跨标签 storage 事件），清掉试用链缓存
  document.addEventListener('wudu-perms-change', () => { trialChainCache = null; trialServiceCache = null; });
  window.addEventListener('storage', (event) => {
    if (!event.key || event.key === USERS_KEY || event.key === ROLES_KEY || event.key === USER_KEY) {
      trialChainCache = null;
      trialServiceCache = null;
    }
  });

  function currentChainName() {
    const getter = window.WuduCurrentChain;
    if (typeof getter === 'function') {
      const name = getter();
      if (name) return String(name);
    }
    return '';
  }

  // 当前产业链是否有「生效中的试用服务」；这是试用用户身份的判定依据
  function isTrialChain(chainName) {
    const name = chainName || currentChainName();
    if (!name) return false;
    const normalized = normalizeChain(name);
    const scoped = activeTrialChains();
    if (!scoped.size) return false;
    if (scoped.has(normalized)) return true;
    const aliases = TRIAL_ALIAS[name] || [];
    return aliases.some((alias) => scoped.has(normalizeChain(alias)));
  }

  // 兼容旧名：作用域判定与试用链判定同一口径
  const isRoleScopedChain = isTrialChain;

  // 角色优先级：用户记录上的 role > 用户列表里的 role
  // 两者都没有时，若该用户存在生效中的试用服务，则自动视为「试用用户」。
  // 试用用户是在「注册用户」基础上叠加的更高权限，因此仅对非收费用户自动识别。
  const TRIAL_ROLE_NAME = '试用用户';
  let roleAutoDetected = false;
  function currentRoleName() {
    roleAutoDetected = false;
    const phone = currentPhone();
    if (!phone) return '';
    const user = readJson(USER_KEY, null) || {};
    if (user.role) return String(user.role);
    const users = readJson(USERS_KEY, {}) || {};
    const record = users[phone];
    if (record && record.role) return String(record.role);
    // 显式角色缺省：有生效中的试用服务 → 试用用户
    const isPaid = String(user.type || (record && record.type) || '') === 'paid';
    if (!isPaid && activeTrialChains().size) {
      roleAutoDetected = true;
      return TRIAL_ROLE_NAME;
    }
    return '';
  }

  // 身份是否为「系统按试用服务自动识别」，而非后台显式分配的角色
  const isAutoTrialRole = () => {
    currentRoleName();
    return roleAutoDetected;
  };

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
    const isGraphPerm = perm.indexOf('fg-') === 0;
    /* 自动识别的试用身份只用于「试用链上的图谱权限」。
     * 该用户原本是注册用户，AI 助手等非图谱能力不应因此被降权，
     * 非试用链上的图谱也仍按全权限处理。 */
    if (isAutoTrialRole()) {
      if (!isGraphPerm) return true;
      if (!isTrialChain()) return true;
    }
    // 产业图谱相关权限仅在「已开通试用服务」的产业链上生效
    if (isGraphPerm && !isTrialChain()) return true;
    if (perm === 'fg-view') return perms.includes('fg-view');
    // 未开放图谱查看时，图谱相关的细化能力一律不可用
    if (isGraphPerm && !perms.includes('fg-view')) return false;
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
    // 自动识别的试用身份只约束试用链上的图谱能力
    if (isAutoTrialRole() && perm.indexOf('fg-') !== 0) return true;
    // 非试用服务覆盖的产业链不受角色配置约束
    if (!isTrialChain()) return true;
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
    if (!isTrialChain()) return 0;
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
    /* 该产业链当前是否处于试用服务有效期内：前台据此把用户当作试用用户，放开完整查看 */
    isTrialChain,
    hasTrialAccess: (chainName) => Boolean(currentPhone() && isTrialChain(chainName)),
    isTrialUser: () => Boolean(currentPhone() && activeTrialChains().size),
    /* 试用剩余天数（向上取整，最少 1 天）；0 表示不在试用期内 */
    trialDaysLeft: (chainName) => (currentPhone() ? trialDaysLeft(chainName) : 0),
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
