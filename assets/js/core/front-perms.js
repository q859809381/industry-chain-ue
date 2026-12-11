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

  // 生效中的试用服务列表（含 endAt，供「试用剩余 N 天」角标使用）
  let trialServiceCache = null;
  function activeTrialServices() {
    if (trialServiceCache) return trialServiceCache;
    const now = Date.now();
    const list = [];
    const phone = currentPhone();
    if (phone) {
      const users = readJson(USERS_KEY, {}) || {};
      const record = users[phone] || {};
      const services = Array.isArray(record.trialServices) ? record.trialServices : [];
      services.forEach((service) => {
        if (!service || !service.name) return;
        const start = new Date(service.startAt).getTime();
        const end = new Date(service.endAt).getTime();
        // 仅统计生效中的试用服务：未开始 / 已到期都不算，到期即自动失效
        if (Number.isFinite(start) && start > now) return;
        if (Number.isFinite(end) && end <= now) return;
        list.push(service);
      });
    }
    trialServiceCache = list;
    return list;
  }

  /* 生效中的试用链。这是「试用用户」身份的唯一判定依据——
   * 试用用户是注册用户之上的临时增强身份，只在其试用服务有效期内存在：
   * 到期后该链回到注册用户权限，用户若没有其它生效中的试用链，身份也随之回退为注册用户。 */
  let trialChainCache = null;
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

  /* 清空全部试用相关缓存。
   * 三级缓存对应三种口径：全部试用服务（身份判定）、生效中的试用服务（剩余天数）、
   * 以及由前两者派生的两个产业链名称集合。任何一个清空，派生集合也必须一起清。 */
  function resetTrialCache() {
    trialChainCache = null;
    trialServiceCache = null;
    identityCache = null;
  }

  // 后台改动角色 / 试用服务后（同标签广播或跨标签 storage 事件），清掉试用相关缓存
  document.addEventListener('wudu-perms-change', resetTrialCache);
  // 登录 / 退出 / 切换账号：同标签内 localStorage 变更不会触发 storage 事件，需显式清缓存
  document.addEventListener('wudu-auth-change', resetTrialCache);
  window.addEventListener('storage', (event) => {
    if (!event.key || event.key === USERS_KEY || event.key === ROLES_KEY || event.key === USER_KEY) {
      resetTrialCache();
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

  function isTrialChain(chainName) {
    const name = chainName || currentChainName();
    if (!name) return false;
    const normalized = normalizeChain(name);
    // 口径：仅认「生效中的试用服务」，到期即失效，该链回退为注册用户权限。
    const scoped = activeTrialChains();
    if (!scoped.size) return false;
    if (scoped.has(normalized)) return true;
    const aliases = TRIAL_ALIAS[name] || [];
    return aliases.some((alias) => scoped.has(normalizeChain(alias)));
  }

  // 兼容旧名：作用域判定与试用链判定同一口径
  const isRoleScopedChain = isTrialChain;

  /* 角色优先级：用户记录上的 role > 用户列表里的 role
   * 两者都没有时，按业务身份自动识别：
   *   - 付费开通过任意一条链（type=paid）→ 付费用户，为最高前台身份；
   *     付费身份覆盖试用身份，即使该用户试用的那条链仍在体验期，也按付费用户处理。
   *   - 存在生效中的试用服务 → 试用用户。试用用户是注册用户之上的临时增强身份，
   *     只随试用有效期存在，到期后自动回退为注册用户。 */
  const TRIAL_ROLE_NAME = '试用用户';
  const PAID_ROLE_NAME = '付费用户';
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
    // 付费身份覆盖试用身份：付费开通过产业链即按付费用户处理
    const isPaid = String(user.type || (record && record.type) || '') === 'paid';
    if (isPaid) return PAID_ROLE_NAME;
    // 存在生效中的试用服务即为试用用户（到期即失效，回退为注册用户）
    if (activeTrialChains().size) {
      roleAutoDetected = true;
      /* 运营在「用户管理 · 试用服务管理」里为该用户单独指定了试用权限角色时，
       * 用该角色替代默认的「试用用户」角色。仍然走 roleAutoDetected 分支，
       * 所以配置只作用于该用户的试用链，不扩散到限免链、正式开通链和 AI 助手。 */
      const custom = String((record && record.trialRole) || '');
      if (custom) return custom;
      return TRIAL_ROLE_NAME;
    }
    return '';
  }

  // 身份是否为「系统按试用服务自动识别」，而非后台显式分配的角色
  const isAutoTrialRole = () => {
    currentRoleName();
    return roleAutoDetected;
  };

  /* ===================== 身份层级标签（仅用于前台展示，不参与权限判定） =====================
   * 展示口径：注册用户 < 试用用户 < 付费用户。
   * 取用户「曾经拥有过的最高等级」展示——只要开通过付费服务就显示付费用户，
   * 只有试用记录（含已结束）就显示试用用户，两者都没有才是注册用户；
   * 该等级对应的服务若已全部过期，在标签后追加「已过期」标识。
   *
   * 与权限判定刻意不同：权限严格按「当前是否生效」算，试用到期即回退为注册用户权限；
   * 标签则保留最高等级并标注过期，避免用户明明开通过、却在到期当天突然变回「注册用户」。
   * 换句话说——权限看现在，标签看历史 + 过期标识。
   */
  const REGISTERED_ROLE_NAME = '注册用户';
  const GUEST_ROLE_NAME = '游客';
  const IDENTITY_LEVEL = { 游客: 0, 注册用户: 1, 试用用户: 2, 付费用户: 3 };
  let identityCache = null;

  /* 全部试用服务（含未开始 / 已到期），仅供身份标签使用。
   * 与 activeTrialServices() 的区别：后者过滤掉到期服务（权限判定用），
   * 这里不过滤——开通过就保留「试用用户」这一档标签，过期只加标识。 */
  function readTrialServices() {
    const phone = currentPhone();
    if (!phone) return [];
    const users = readJson(USERS_KEY, {}) || {};
    const record = users[phone] || {};
    const services = Array.isArray(record.trialServices) ? record.trialServices : [];
    return services.filter((service) => service && service.name);
  }

  /* 付费开通的产业链（含已到期），仅供身份标签使用。
   * 到期时间由 chainOpenedAt（开通时间）+ chainTerm（服务年限）推导，与后台
   * 「开通服务管理」里的「N 年（YYYY-MM-DD 到期）」同一口径。
   * 缺少开通时间或服务年限时无法判定到期，一律按「生效中」处理，避免误标已过期。 */
  function paidChainServices() {
    const phone = currentPhone();
    if (!phone) return [];
    const users = readJson(USERS_KEY, {}) || {};
    const record = users[phone] || {};
    const user = readJson(USER_KEY, null) || {};
    const recordChains = Array.isArray(record.chains) ? record.chains : [];
    // 前台演示支付只写登录态里的 chains，后台开通写用户记录，两处合并去重
    const loginChains = Array.isArray(user.chains) ? user.chains : [];
    const names = [...new Set([...recordChains, ...loginChains].filter(Boolean))];
    if (!names.length) return [];
    const openedAt = record.chainOpenedAt || {};
    const terms = record.chainTerm || {};
    return names.map((name) => {
      const start = new Date(openedAt[name]).getTime();
      const term = Number(terms[name]) || 0;
      if (!Number.isFinite(start) || term <= 0) return { name, end: Number.POSITIVE_INFINITY };
      const end = new Date(start);
      end.setFullYear(end.getFullYear() + term);
      return { name, end: end.getTime() };
    });
  }

  function buildIdentity(label, expired) {
    return {
      label,
      expired,
      // 界面直接可用的文案：「付费用户（已过期）」
      text: expired ? `${label}（已过期）` : label,
      // 嵌进另一个括号里时用这个（如「139****3446 付费用户·已过期」），避免括号套括号
      inline: expired ? `${label}·已过期` : label,
      // 个人中心标签配色：付费=绿、试用=橙、注册=蓝、已过期=红（与站内「已过期」同一色系，
      // 不用灰色——灰色会被误读成「权限被禁用」，而这里只是服务到期）
      kind: expired
        ? 'is-expired'
        : (label === PAID_ROLE_NAME ? 'is-paid' : (label === TRIAL_ROLE_NAME ? 'is-pending' : 'is-info')),
      level: IDENTITY_LEVEL[label] || 0
    };
  }

  function computeIdentity() {
    const phone = currentPhone();
    if (!phone) return buildIdentity(GUEST_ROLE_NAME, false);
    const now = Date.now();
    const user = readJson(USER_KEY, null) || {};
    const users = readJson(USERS_KEY, {}) || {};
    const record = users[phone] || {};
    // 1) 后台显式指定了前台角色：以该角色名为准，不套用层级与过期逻辑
    const explicit = String(user.role || record.role || '');
    if (explicit) return buildIdentity(explicit, false);
    // 2) 付费用户（最高档）：开通过任意一条付费链即保留该标签，全部到期才算过期
    const paid = paidChainServices();
    if (paid.length) {
      const expired = paid.every((item) => Number.isFinite(item.end) && item.end <= now);
      return buildIdentity(PAID_ROLE_NAME, expired);
    }
    // 3) 试用用户：开通过任意一条试用服务即保留该标签（含已结束的试用）
    const trialServices = readTrialServices();
    if (trialServices.length) {
      const expired = trialServices.every((service) => {
        const end = new Date(service.endAt).getTime();
        // 结束时间缺失视为未过期，避免误标
        return Number.isFinite(end) && end <= now;
      });
      return buildIdentity(TRIAL_ROLE_NAME, expired);
    }
    // 4) 注册用户
    return buildIdentity(REGISTERED_ROLE_NAME, false);
  }

  function identityLabel() {
    if (!identityCache) identityCache = computeIdentity();
    return identityCache;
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
    /* 该产业链是否处于试用服务有效期内：试用用户的判定依据，
     * 前台据此在该链上套用「试用用户」角色的权限配置；到期即失效 */
    isTrialChain,
    hasTrialAccess: (chainName) => Boolean(currentPhone() && isTrialChain(chainName)),
    /* 是否为试用用户：存在生效中的试用服务即为试用用户，到期后回退为注册用户 */
    isTrialUser: () => Boolean(currentPhone() && activeTrialChains().size),
    /* 试用剩余天数（向上取整，最少 1 天）；0 表示不在试用期内 */
    trialDaysLeft: (chainName) => (currentPhone() ? trialDaysLeft(chainName) : 0),
    // 生效中的试用链
    activeTrialChains: () => [...activeTrialChains()],
    nodeCompanyLimit,
    listCompanyLimit,
    companyLimit,
    roleName: currentRoleName,
    roleLabel,
    /* 身份层级标签（仅供展示）：注册用户 < 试用用户 < 付费用户，取最高档；
     * 该档服务已全部过期时 expired=true，text 为「付费用户（已过期）」这种可直接渲染的文案。
     * 与权限判定解耦：权限看当前是否生效，标签看历史最高档 + 过期标识。 */
    identityLabel,
    identityText: () => identityLabel().text,
    /* 嵌在括号内使用的短文案，如「137****3446 付费用户·已过期」 */
    identityInline: () => identityLabel().inline,
    identityExpired: () => identityLabel().expired,
    isRestricted: () => Boolean(currentPhone() && currentRole() && isRoleScopedChain()),
    /* 只清缓存、不派发事件：供登录/开通等「数据已变但事件稍后才发」的流程抢先刷新，
     * 避免 updateAuthUi() 读到上一次身份的旧缓存 */
    invalidate: resetTrialCache,
    // 供后台/调试：手动触发一次权限变更通知
    refresh: () => {
      resetTrialCache();
      document.dispatchEvent(new CustomEvent('wudu-perms-change'));
    }
  };
})();
