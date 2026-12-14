/* 智能上链：前台原型（研报生成 → 对话改稿 → 图谱双视图 → AI 优化 → 打标任务） */
(function () {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  const has = (text, words) => words.some((word) => String(text || '').includes(word));

  const state = {
    stage: 'entry',
    chain: '',
    requirement: '',
    reportVersion: 0,
    reportTime: '',
    sources: [],
    nodes: [],
    graphVersion: 0,
    chatBusy: false,
    graphTab: 'tree',
    collapsed: new Set(),
    dirty: false,
    optMode: 'auto',
    tasks: [],
    activeTaskId: '',
    selectedNodeId: '',
    mapCollapsed: new Set(),
    mapColCollapsed: new Set(),
    chatFiles: [],
    personalFiles: [],
    drawerNodeId: '',
    drawerBranchKey: '',
    drawerNodePath: '',
    drawerCompanies: [],
    drawerFilter: {},
    drawerPage: 1,
    // 任务完成页右侧页签：graph=产业图谱，company=整链上链企业清单
    doneTab: 'graph',
    chainCompanies: [],
    chainVisible: [],
    chainFilter: {},
    chainPage: 1,
    // 上链企业清单的「产业链环节」树形筛选：展开态与搜索关键词
    chainNodeExpanded: new Set(),
    chainNodeKeyword: '',
    ruleEditing: false,
    ruleNodeId: '',
    drawerVisibleCompanies: [],
    treeAction: null,
    // 已被用户取消「单独上链」的分组路径集合（元素为节点路径的 JSON 字符串）
    soloOff: new Set()
  };

  const STEP_LABELS = {
    report: ['解析生成要求', '检索信源库', '匹配相关报告', '分析并生成八段式研报'],
    graph: ['解析报告结构与引用信源', '梳理上下游层级', '校验节点与锚点关系', '生成层级树与节点表']
  };

  const SOURCE_BASE = [
    {
      title: '机器人产业深度研究报告（2025）', kind: '行业研报', date: '2025-06', match: 96, keywords: [],
      publisher: '五度产业研究院', pages: 186,
      summary: '系统梳理工业、协作、移动与人形机器人四大整机品类，按上游核心零部件、中游本体制造、下游系统集成与运营服务拆解产业链，测算各环节国产化率与市场规模。',
      points: ['2025 年国内工业机器人本体市场规模约 486 亿元，同比 +12.4%', '精密减速器、伺服系统、控制器三大核心零部件合计占本体成本 62% 左右', 'RV 减速器国产化率提升至 38%，谐波减速器约 46%', '系统集成环节毛利率普遍低于 20%，运营服务成为新的利润来源'],
      excerpt: '从价值分布看，上游核心零部件环节以约 30% 的产值占比贡献了全链 55% 以上的利润，其中精密减速器与伺服系统是最具定价权的两个环节。中游本体制造受价格竞争影响，毛利持续承压；下游系统集成商则依靠行业 know-how 与交付能力形成壁垒。'
    },
    {
      title: '工业机器人产业链图谱数据集', kind: '产业数据', date: '2025-03', match: 92, keywords: [],
      publisher: '五度数据中台', pages: 42,
      summary: '结构化产业链节点数据集，包含节点层级、定义、纳入与排除口径、主体锚点及节点间兄弟区分规则，可直接用于企业上链打标。',
      points: ['覆盖 4 个二级板块、15 个三级环节、36 个末级节点', '每个节点配主体锚点与识别依据，支持自动化打标', '节点口径经 3 轮专家评审，排除规则覆盖 200+ 易混场景'],
      excerpt: '节点定义采用「产品形态 + 应用场景 + 交付方式」三维界定法。同一企业可同时命多个节点，但单个节点内以主营业务收入占比最高的产品线归属，占比低于 15% 的业务不单独计入。'
    },
    {
      title: '智能制造装备产业年度观察', kind: '行业研报', date: '2024-12', match: 89, keywords: [],
      publisher: '五度产业研究院', pages: 124,
      summary: '复盘智能制造装备全年运行情况，跟踪机床、机器人、增材制造等细分赛道的产能、订单与出口变化。',
      points: ['智能制造装备产业全年营收同比增长 8.7%', '机器人品类出口额同比增长 21.3%，东南亚为主要增量市场', '下游汽车、锂电、3C 三大行业贡献 70% 以上的集成需求'],
      excerpt: '2024 年智能制造装备行业呈现「总量温和增长、结构加速分化」的特征。传统通用装备需求疲软，而与新能源、人工智能相关的高端装备保持两位数增长，产业链价值重心继续向上游核心部件与软件侧迁移。'
    },
    {
      title: '核心零部件国产化专题', kind: '专题分析', date: '2025-01', match: 87, keywords: [],
      publisher: '五度产业研究院', pages: 68,
      summary: '聚焦减速器、伺服、控制器、传感器四类卡脖子部件，梳理国产替代进度、技术差距与代表性厂商。',
      points: ['谐波减速器国产精度已达国际主流水平的 90% 以上', '六维力传感器仍处追赶阶段，进口占比约 65%', '伺服驱动器国产份额突破 40%，中低端基本实现替代'],
      excerpt: '国产化的下一个攻坚点不在单品性能，而在一致性与可靠性。整机厂在切换国产供应商时，最大的顾虑是批量交付下的寿命离散度，这要求零部件企业从「能做出来」转向「能稳定做出来」。'
    },
    {
      title: '上市公司年报与公告汇编', kind: '企业数据', date: '2025-04', match: 84, keywords: [],
      publisher: '五度数据中台', pages: 320,
      summary: '汇总机器人产业链相关 A 股上市公司年报、半年报与重大公告，提取主营业务构成、产能布局与研发投入数据。',
      points: ['覆盖链上上市公司 87 家，其中零部件环节 34 家', '行业平均研发费用率 7.2%，零部件企业高于整机企业', '在建产能集中于华东与华南两大区域'],
      excerpt: '从年报披露口径看，多数企业已按产品线拆分机器人相关业务收入，但仍有约三成企业将机器人业务并入「其他」科目，需结合调研纪要与招投标信息交叉验证。'
    }
  ];
  const SOURCE_EXTRA = [
    {
      title: '区域产业集群发展白皮书', kind: '区域数据', date: '2025-02', match: 93, keywords: ['区域', '集群', '省份', '地区'],
      publisher: '五度区域研究中心', pages: 96,
      summary: '梳理全国机器人产业集群的空间分布、产值规模与配套完整度，识别长三角、珠三角、京津冀三大核心承载区。',
      points: ['长三角聚集了全国 45% 的机器人本体与零部件企业', '珠三角以系统集成为主，服务 3C 与家电制造', '中西部依托成本优势承接零部件产能转移'],
      excerpt: '产业集群的竞争力不取决于企业数量，而取决于「半小时配套圈」的完整度。在配套完整的园区内，一台整机的零部件采购半径可控制在 50 公里以内，物流与协同成本显著低于分散布局。'
    },
    {
      title: '下游应用场景落地案例集', kind: '案例库', date: '2025-05', match: 91, keywords: ['下游', '场景', '应用'],
      publisher: '五度案例库', pages: 154,
      summary: '收录汽车、锂电、3C、金属加工等行业共 120 个机器人应用落地案例，含投资规模、节拍提升与回收周期。',
      points: ['汽车焊装线单线机器人用量普遍在 30 台以上', '锂电产线机器人密度高于汽车行业约 1.4 倍', '典型项目投资回收期 2.5—3.5 年'],
      excerpt: '案例数据显示，机器人应用的投资回报高度依赖产线稼动率。当稼动率低于 60% 时，多数项目的回收周期会拉长至 5 年以上，这也是中小制造企业推进自动化时的核心顾虑。'
    },
    {
      title: '链主企业画像与供应链关系', kind: '企业数据', date: '2025-04', match: 90, keywords: ['链主', '企业', '代表企业'],
      publisher: '五度数据中台', pages: 78,
      summary: '构建链主企业多维画像，包含供应关系、客户结构、产能布局与技术路线，并识别关键供应链依赖。',
      points: ['整机厂对减速器供应商的认证周期平均 12—18 个月', '头部整机企业普遍采用「双供应商 + 自研备份」策略', '核心零部件的单一供应商依赖风险仍是主要隐患'],
      excerpt: '链主企业的采购决策正在从「价格优先」转向「供应安全优先」。在近两年的供应链波动中，能够保证稳定交付的供应商获得了更高的份额倾斜，即使其报价高出 5%—8%。'
    },
    {
      title: '前沿技术路线图（2026—2030）', kind: '技术情报', date: '2025-07', match: 88, keywords: ['技术', '路线', '迭代'],
      publisher: '五度技术情报组', pages: 112,
      summary: '研判机器人技术演进方向，覆盖具身智能、力控协作、一体化关节与柔性执行器等前沿方向。',
      points: ['一体化关节模组渗透率预计 2028 年超过 50%', '具身智能将重构机器人控制软件栈', '力控精度成为协作机器人下一阶段的核心竞争指标'],
      excerpt: '技术路线的不确定性主要集中在「感知—决策」层。硬件层面的演进路径相对清晰，一体化、轻量化、低成本是确定方向；而具身智能的落地节奏，将直接决定人形机器人能否走出演示阶段。'
    }
  ];

  /* 节点种子：二级 / 三级 / 四级 / 节点类型 / 定义 / 纳入 / 排除 / 兄弟区分 / 识别依据 / 主体锚点
     结构对齐《机器人产业链-产业链图谱.xlsx》，共 36 个末级节点。 */
  const NODE_SEED = [
    ['上游·核心零部件', '精密减速器', 'RV减速器', 'hardware',
      '为工业机器人提供大扭矩高刚度回转减速的摆线针轮传动部件。',
      'RV减速器、摆线针轮减速器的设计制造企业', '通用轴承、齿轮坯件、纯软件与系统平台企业',
      '与谐波减速器按齿形原理（摆线针轮 vs 渐开线柔轮）区分', '专利标题含RV减速器/摆线针轮；产品目录RV减速器型号', 'RV减速器、摆线针轮减速器'],
    ['上游·核心零部件', '精密减速器', '谐波减速器', 'hardware',
      '利用柔轮受控弹性变形实现减速比传动的小型化精密减速器。',
      '谐波减速器、谐波传动机构的设计制造企业', '通用齿轮件、气动元件企业',
      '与RV减速器按传动原理区分；与编码器按功能区分', '专利标题含谐波减速器/谐波传动；产品名谐波减速器', '谐波减速器、谐波传动'],
    ['上游·核心零部件', '伺服系统', '交流伺服电机', 'hardware',
      '为机器人关节提供高响应精确位置控制的三相永磁同步电机。',
      '机器人用交流伺服电机制造企业', '普通异步电机、风机水泵电机、家电电机企业',
      '与伺服驱动器按交付对象（电机本体 vs 控制单元）区分', '专利标题含伺服电机；产品名交流伺服电机', '伺服电机、交流伺服'],
    ['上游·核心零部件', '伺服系统', '伺服驱动器', 'hardware',
      '把控制指令转换为电机电流闭环的功率放大与驱动控制单元。',
      '伺服驱动器/伺服放大器设计制造企业', '变频器通用市场企业（无伺服产品线）、纯软件企业',
      '与伺服电机按产品形态区分；与PLC按功能层级区分', '专利标题含伺服驱动/伺服放大器；产品名伺服驱动器', '伺服驱动、伺服放大器'],
    ['上游·核心零部件', '伺服系统', '编码器', 'hardware',
      '为伺服电机提供位置与速度反馈的高分辨率传感器件。',
      '光电/磁编码器设计制造企业', '通用传感器（温度、压力）企业',
      '与伺服电机按部件从属关系区分；与视觉传感器按测量对象区分', '专利标题含编码器；产品名编码器（17位/23位等分辨率）', '编码器'],
    ['上游·核心零部件', '控制器', '运动控制器', 'hardware',
      '协调多轴运动轨迹与动力学的机器人主控制硬件。',
      '机器人控制器、运动控制器设计制造企业', '通用工控机、数控机床专用CNC企业',
      '与示教器按人机交互形态区分；与伺服驱动按控制层级区分', '专利标题含机器人控制器/运动控制；产品名控制器', '运动控制器、机器人控制器'],
    ['上游·核心零部件', '控制器', '示教器', 'hardware',
      '供操作人员手动示教编程与监控机器人运行的手持交互终端。',
      '机器人示教器/示教编程器制造企业', '通用HMI触摸屏企业',
      '与运动控制器按交互形态（手持 vs 机柜）区分', '专利标题含示教器；产品名示教器/示教盒', '示教器、示教盒'],
    ['上游·核心零部件', '控制器', '机器人控制软件', 'software',
      '提供机器人运动学求解、轨迹规划与离线编程的控制软件产品。',
      '机器人控制软件、离线编程软件开发企业', '通用CAD/CAM企业、MES厂商',
      '与示教器（硬件）区分；与仿真软件按是否在线控制区分', '专利标题含机器人控制软件/轨迹规划；软件产品登记', '机器人控制软件、离线编程'],
    ['上游·核心零部件', '末端执行器', '电动夹爪', 'hardware',
      '以电机驱动指部开合的电动末端抓取执行部件。',
      '电动夹爪/电动抓手设计制造企业', '纯气动元件企业、机械手整机企业',
      '与气动夹爪按动力源区分；与焊枪类按功能区分', '专利标题含电动夹爪/电动抓手；产品名电动夹爪', '电动夹爪、电动抓手'],
    ['上游·核心零部件', '末端执行器', '气动夹爪', 'hardware',
      '以压缩空气驱动指部开合的气动末端抓取执行部件。',
      '气动夹爪/气动抓手设计制造企业', '通用气缸企业、电动夹爪企业',
      '与电动夹爪按动力源区分', '专利标题含气动夹爪；产品名气动夹爪', '气动夹爪、气动抓手'],
    ['上游·核心零部件', '末端执行器', '焊枪类执行器', 'hardware',
      '装配于机器人手臂执行焊接作业的专用末端工具。',
      '机器人焊枪、焊接执行机构制造企业', '手工焊机整机企业、切割设备企业',
      '与夹爪按作业功能（焊接 vs 抓取）区分', '专利标题含机器人焊枪/焊接执行器；产品名机器人焊枪', '焊枪、焊接执行器'],
    ['上游·核心零部件', '传感器', '力矩传感器', 'hardware',
      '测量机器人关节与末端六维力/力矩的感知部件，是力控与协作安全的基础。',
      '六维力传感器、关节力矩传感器制造企业', '普通应变片企业、视觉传感器企业',
      '与视觉传感器按测量对象（力 vs 图像）区分', '专利标题含力矩传感器/六维力；产品名六维力传感器', '力矩传感器、六维力传感器'],
    ['上游·核心零部件', '传感器', '视觉传感器', 'hardware',
      '为机器人提供定位、检测与引导的工业相机与视觉感知部件。',
      '工业相机、机器人视觉传感器制造企业', '消费级摄像头企业、力觉传感器企业',
      '与力矩传感器按测量对象区分；与视觉软件按软硬件形态区分', '专利标题含工业相机/视觉传感器；产品名工业相机', '工业相机、视觉传感器'],
    ['上游·核心零部件', '传感器', '接近传感器', 'hardware',
      '检测物体接近状态为机器人提供安全防护与限位信号的传感器件。',
      '电感/电容式接近开关、接近传感器制造企业', '光电开关之外的长距离检测类企业按产品归类',
      '与力矩/视觉传感器按测量原理区分', '专利标题含接近传感器/接近开关；产品名接近开关', '接近传感器、接近开关'],
    ['上游·其他配套', '结构件与线束', '机器人专用结构件', 'hardware',
      '机器人本体的铸件、钣金件、臂体等承载结构部件。',
      '机器人本体铸件、结构件制造企业', '通用机械加工企业（非机器人专用）、减速器企业',
      '与高柔性线缆按部件形态区分', '专利/产品含机器人铸件、机器人结构件', '机器人结构件、机器人铸件'],
    ['上游·其他配套', '结构件与线束', '高柔性线缆', 'hardware',
      '满足机器人关节反复扭转运动的高柔性专用电缆与线束。',
      '机器人用高柔性电缆、线束制造企业', '普通电力电缆、家电线束企业',
      '与结构件按部件形态区分', '专利标题含机器人电缆/高柔性电缆；产品名机器人专用线缆', '高柔性电缆、机器人线缆'],
    ['上游·其他配套', '机器人专用软件工具', '离线编程软件', 'software',
      '在虚拟环境中为机器人编制与优化作业程序的离线编程工具。',
      '机器人离线编程软件开发企业', '在线控制软件企业、通用CAD企业',
      '与仿真软件按是否产出可执行程序区分；与控制软件按在线/离线区分', '专利标题含离线编程；软件产品名离线编程软件', '离线编程'],
    ['上游·其他配套', '机器人专用软件工具', '仿真软件', 'software',
      '对机器人工作站进行运动学仿真、节拍与碰撞校验的软件工具。',
      '机器人仿真、数字孪生工作站软件开发企业', '通用CAE企业、游戏引擎企业',
      '与离线编程软件按输出物（仿真报告 vs 程序）区分', '专利标题含机器人仿真；软件产品名仿真软件', '机器人仿真'],
    ['中游·本体制造', '工业机器人整机', '六轴工业机器人', 'hardware',
      '六个自由度、可全空间姿态作业的串联多关节工业机器人整机。',
      '六轴/多关节工业机器人整机设计制造企业', '减速器等零部件企业、系统集成商',
      '与SCARA/DELTA按构型区分；与协作机器人按安全防护方式区分', '专利标题含六轴机器人/多关节机器人；产品名工业机器人整机', '六轴机器人、多关节机器人'],
    ['中游·本体制造', '工业机器人整机', 'SCARA机器人', 'hardware',
      '平面内高速高精度、适合装配搬运的选择顺应性装配机器人臂。',
      'SCARA机器人整机设计制造企业', '六轴整机企业（SCARA无产线）、DELTA整机企业',
      '与六轴按构型（平面四轴 vs 空间六轴）区分；与DELTA按运动机构区分', '专利标题含SCARA；产品名SCARA机器人', 'SCARA'],
    ['中游·本体制造', '工业机器人整机', 'DELTA机器人', 'hardware',
      '并联机构实现高速轻载分拣的DELTA（并联）机器人整机。',
      'DELTA/并联机器人整机设计制造企业', '串联多关节整机企业、分拣系统集成商',
      '与SCARA/六轴按并联 vs 串联构型区分', '专利标题含DELTA/并联机器人；产品名DELTA机器人', 'DELTA机器人、并联机器人'],
    ['中游·本体制造', '协作机器人整机', '单臂协作机器人', 'hardware',
      '具备力控安全、可与人员共享工作空间的单臂协作机器人整机。',
      '协作机器人（cobot）整机设计制造企业', '传统工业机器人（无力控安全）企业、AGV企业',
      '与双臂按臂数区分；与工业机器人按安全标准区分', '专利标题含协作机器人/cobot；产品名协作机器人', '协作机器人、cobot'],
    ['中游·本体制造', '协作机器人整机', '双臂协作机器人', 'hardware',
      '双臂协调作业、可完成复杂装配的协作机器人形态。',
      '双臂协作机器人整机设计制造企业', '单臂协作企业（无双臂产品）、人形机器人企业',
      '与单臂协作按臂数区分；与人形按本体构型区分', '专利标题含双臂协作机器人；产品名双臂协作机器人', '双臂协作机器人'],
    ['中游·本体制造', '移动机器人整机', 'AGV', 'hardware',
      '沿磁条/二维码等固定路径导航的自动导引搬运车。',
      'AGV（自动导引车）整机设计制造企业', 'AMR企业、叉车整机企业',
      '与AMR按导航方式（固定路径 vs 自主导航）区分', '专利标题含AGV/自动导引车；产品名AGV小车', 'AGV、自动导引车'],
    ['中游·本体制造', '移动机器人整机', 'AMR', 'hardware',
      '基于SLAM自主规划路径、无需固定设施的自主移动机器人。',
      'AMR（自主移动机器人）整机设计制造企业', 'AGV企业、服务机器人企业',
      '与AGV按导航自主性区分；与人形机器人按移动形态区分', '专利标题含AMR/自主移动机器人；产品名AMR', 'AMR、自主移动机器人'],
    ['中游·本体制造', '人形机器人整机', '全尺寸人形机器人', 'hardware',
      '具备仿人双足行走与双臂操作的全尺寸人形机器人整机。',
      '全尺寸仿人机器人整机设计制造企业', '机械臂企业、四足机器人企业',
      '与紧凑型按尺寸档位区分；与移动机器人按仿人形态区分', '专利标题含人形机器人/仿人机器人；产品名人形机器人整机', '人形机器人、仿人机器人'],
    ['中游·本体制造', '人形机器人整机', '紧凑型人形机器人', 'hardware',
      '面向教育科研与服务场景的小型化人形机器人整机。',
      '小型人形机器人整机设计制造企业', '全尺寸人形企业、教育编程机器人（无仿人双足）企业',
      '与全尺寸按尺寸与应用场景区分', '专利标题含小型人形机器人；产品名紧凑型人形机器人', '小型人形机器人'],
    ['下游·系统集成', '行业系统集成', '汽车产线集成', 'service',
      '面向汽车整车与零部件工厂的机器人焊接/装配产线集成服务。',
      '汽车焊装线、汽车机器人产线集成服务商', '整车制造企业（自建产线属自用）、锂电集成商',
      '与锂电/3C集成按下游行业区分；与运维服务按交付形态区分', '经营范围含汽车焊装线集成；案例合同为汽车产线项目', '汽车焊装线、汽车产线集成'],
    ['下游·系统集成', '行业系统集成', '锂电产线集成', 'service',
      '面向锂电池制造工厂的机器人化产线规划与集成服务。',
      '锂电产线机器人集成服务商', '汽车产线集成商（无锂电案例）、电芯制造企业',
      '与汽车/3C集成按下游行业区分', '经营范围含锂电设备集成；案例为锂电产线项目', '锂电产线集成、锂电设备集成'],
    ['下游·系统集成', '行业系统集成', '3C产线集成', 'service',
      '面向消费电子制造的机器人装配检测产线集成服务。',
      '3C电子自动化产线集成服务商', '汽车/锂电集成商、纯设备贸易商',
      '与汽车/锂电集成按下游行业区分', '经营范围含3C自动化；案例为3C产线项目', '3C自动化、3C产线集成'],
    ['下游·运营服务', '机器人运维服务', '机器人维保服务', 'service',
      '为机器人设备提供定期保养、故障维修的售后维保服务。',
      '机器人维保、售后维修服务提供商', '整机原厂质保内服务（不单列）、纯备件贸易商',
      '与远程运维平台按服务形态（线下 vs 平台）区分；与租赁按业务性质区分', '经营范围含机器人维修保养；维保服务合同案例', '机器人维保、机器人保养'],
    ['下游·运营服务', '机器人运维服务', '远程运维平台', 'software',
      '采集机器人运行数据、实现远程监控与预测性维护的平台产品。',
      '机器人/设备远程运维平台开发运营企业', 'MES厂商（无机器人运维模块）、维保服务商',
      '与维保服务按服务形态区分；与控制软件按运维职能区分', '专利标题含远程运维/预测性维护；产品名运维平台', '远程运维、设备运维平台'],
    ['下游·运营服务', '机器人租赁', '工业机器人租赁', 'service',
      '以租赁方式向工厂提供工业机器人使用权的业务。',
      '工业机器人经营性租赁服务商', '整机销售企业、融资租赁牌照方（纯资金方）',
      '与协作租赁按机型区分；与维保按业务性质区分', '经营范围含机器人租赁；租赁合同案例', '机器人租赁'],
    ['下游·运营服务', '机器人租赁', '协作机器人租赁', 'service',
      '面向中小企业柔性产线的协作机器人租赁服务。',
      '协作机器人（cobot）租赁服务商', '工业机器人租赁企业（cobot无产品线）',
      '与工业机器人租赁按机型区分', '经营范围含协作机器人租赁；租赁案例为cobot机型', '协作机器人租赁'],
    ['下游·运营服务', '机器人回收与再制造', '机器人回收拆解', 'service',
      '对退役机器人进行回收、拆解与无害化处理的服务。',
      '机器人回收、拆解处理服务商', '废金属回收企业（不涉机器人拆解）、再制造企业',
      '与再制造按处理深度（拆解处置 vs 修复再造）区分', '经营范围含机器人回收拆解；回收处理案例', '机器人回收'],
    ['下游·运营服务', '机器人回收与再制造', '机器人再制造', 'hardware',
      '对退役机器人进行修复升级、性能再造并重新投放市场。',
      '机器人再制造企业', '原厂翻新质保服务、纯回收拆解企业',
      '与回收拆解按处理深度区分；与维保按业务性质区分', '经营范围含机器人再制造；再制造产品案例', '机器人再制造']
  ];

  const NODE_TYPE_LABEL = { hardware: '硬件', software: '软件', service: '服务' };

  const COMPANY_POOL = [
    { name: '绿的谐波', region: '江苏苏州', business: '精密减速器研发制造' },
    { name: '汇川技术', region: '广东深圳', business: '伺服系统与运动控制' },
    { name: '埃斯顿', region: '江苏南京', business: '工业机器人整机' },
    { name: '埃夫特', region: '安徽芜湖', business: '工业机器人整机与集成' },
    { name: '拓斯达', region: '广东东莞', business: '智能制造产线集成' },
    { name: '双环传动', region: '浙江台州', business: '精密齿轮与传动件' },
    { name: '禾川科技', region: '浙江衢州', business: '伺服驱动与控制器' },
    { name: '奥比中光', region: '广东深圳', business: '视觉传感器与感知方案' }
  ];

  let toastTimer;
  function toast(message) {
    const el = $('#acToast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  /* 角色权限：AI 助手能力按角色配置开放，未开放时引导开通正式服务
   * fa-chain 智能上链（含生成图谱 / 导出 / 历史任务，作为一个模块整体授权） */
  function requireFrontPerm(perm, actionLabel) {
    const perms = window.WuduFrontPerms;
    if (!perms || perms.has(perm)) return true;
    if (window.WuduAuth?.openUpgrade) {
      window.WuduAuth.openUpgrade(`${actionLabel}需开通正式服务后使用。`);
    } else {
      toast(`${actionLabel}需开通正式服务后使用`);
    }
    return false;
  }

  function showStage(stage) {
    state.stage = stage;
    $$('[data-ac-stage]').forEach((panel) => panel.classList.toggle('active', panel.dataset.acStage === stage));
    const step = stage === 'entry' || stage === 'reportLoading' || stage === 'report' ? 'report' : (stage === 'task' ? 'task' : 'graph');
    $$('#acSteps li').forEach((li) => {
      const current = li.dataset.step;
      li.classList.toggle('active', current === step);
      li.classList.toggle('done', (step === 'graph' && current === 'report') || (step === 'task' && current !== 'task'));
    });
  }

  const PERSONAL_FILES_KEY = 'wudu-industry-ai-chain-personal-files';
  const sourceTitleFromFile = (file) => String(file?.name || '未命名文件').replace(/\.[^.]+$/, '');
  const today = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };
  const formatSize = (size) => { const bytes = Number(size) || 0; return bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1048576).toFixed(1)} MB`; };
  let previewObjectUrl = '';
  const revokePreviewUrl = () => { if (previewObjectUrl) { URL.revokeObjectURL(previewObjectUrl); previewObjectUrl = ''; } };

  function savePersonalFiles() {
    try {
      localStorage.setItem(PERSONAL_FILES_KEY, JSON.stringify(state.personalFiles.map((file) => ({ name: file.name, size: file.size, type: file.type, importedAt: file.importedAt }))));
    } catch (_) { /* 原型环境忽略存储失败 */ }
  }

  function loadPersonalFiles() {
    try {
      const saved = JSON.parse(localStorage.getItem(PERSONAL_FILES_KEY) || '[]');
      return Array.isArray(saved) ? saved.filter((file) => file && file.name) : [];
    } catch (_) { return []; }
  }

  function makeSources(chain, requirement, version, previousTitles = [], personalFiles = []) {
    const text = `${chain || ''} ${requirement || ''}`;
    const picked = SOURCE_BASE.concat(SOURCE_EXTRA.filter((source) => has(text, source.keywords)));
    const personal = (personalFiles || []).map((file) => ({
      title: sourceTitleFromFile(file),
      kind: '个人信源库',
      date: file.importedAt || today(),
      match: 96,
      personal: true,
      publisher: '个人上传',
      pages: 0,
      summary: '由你导入到个人信源库的文件，已参与本次报告生成与信源匹配。',
      points: [`文件名称：${file.name}`],
      excerpt: '该信源来自个人信源库，内容由用户自行上传，非平台信源库收录内容。'
    }));
    return picked.concat(personal).map((source) => ({
      title: source.title,
      kind: source.kind,
      date: source.date,
      match: Math.min(99, source.match + (version > 1 ? version - 1 : 0)),
      personal: !!source.personal,
      isNew: version > 1 && !previousTitles.includes(source.title),
      publisher: source.publisher || '五度信源库',
      pages: source.pages || 0,
      summary: source.summary || '',
      points: source.points || [],
      excerpt: source.excerpt || ''
    })).sort((a, b) => b.match - a.match).slice(0, 8);
  }

  // 末级节点展示名与《机器人产业链-产业链图谱.xlsx》「层级结构」表一致：节点ID + 节点名
  function leafName(id, name) {
    return `${id} ${name || ''}`.trim();
  }

  // 节点路径：从二级起逐层取名称，末尾空层级表示「到此为止」；最高支持到六级（比原来再增加一级）。
  // 末级节点可停在产业链名称之外的任意一层，不再自动补齐下一级占位环节。
  const PATH_KEYS = ['l2', 'l3', 'l4', 'l5', 'l6'];
  function nodePathParts(node) {
    const parts = PATH_KEYS.map((key) => String(node?.[key] || '').trim());
    let end = parts.length;
    while (end > 1 && !parts[end - 1]) end -= 1;
    return parts.slice(0, end);
  }

  function nodeDisplayName(node) {
    const parts = nodePathParts(node);
    return parts[parts.length - 1] || String(node?.name || '').trim();
  }

  // 种子表沿用 Excel 旧版写法：「上游·核心零部件」拆为二级=上游、三级=核心零部件
  function splitStage(value) {
    const parts = String(value || '').split('·');
    return {
      section: (parts[0] || '').trim() || '其他',
      stage: (parts.slice(1).join('·') || '').trim()
    };
  }

  function ensureLeafLevel(node) {
    if (!node) return node;
    const display = nodeDisplayName(node);
    node.name = display;
    node.leafLabel = leafName(node.id, display);
    return node;
  }

  // 兼容历史任务快照：把旧的四级快照升级为五级口径
  function normalizeNode(node) {
    if (!node || String(node.l2 || '').indexOf('·') === -1) return ensureLeafLevel(node);
    const { section, stage } = splitStage(node.l2);
    const oldL3 = node.l3;
    const oldL4 = node.l4;
    node.l2 = section;
    node.l3 = stage;
    node.l4 = oldL3 || '';
    node.l5 = oldL4 || node.name || '';
    return ensureLeafLevel(node);
  }

  function makeNodes(chain) {
    return NODE_SEED.map((row, index) => {
      const id = `N${String(index + 1).padStart(3, '0')}`;
      const { section, stage } = splitStage(row[0]);
      return ensureLeafLevel({
        id,
        l1: chain || '产业链',
        l2: section,
        l3: stage,
        l4: row[1],
        l5: row[2],
        name: row[2],
        type: row[3],
        definition: row[4],
        include: row[5],
        exclude: row[6],
        sibling: row[7],
        identify: row[8],
        anchor: row[9]
      });
    });
  }

  // 节点表的列定义：与 Excel 图谱节点 sheet 的字段顺序保持一致
  const NODE_FIELDS = [
    { key: 'l1', label: '一级' },
    { key: 'l2', label: '二级' },
    { key: 'l3', label: '三级' },
    { key: 'l4', label: '四级' },
    { key: 'l5', label: '五级' },
    { key: 'l6', label: '六级' },
    { key: 'anchor', label: '主体锚点' },
    { key: 'type', label: '节点类型' },
    { key: 'definition', label: '定义' },
    { key: 'include', label: '纳入' },
    { key: 'exclude', label: '排除' },
    { key: 'sibling', label: '兄弟区分' },
    { key: 'identify', label: '识别依据' }
  ];

  const nodeTypeText = (node) => NODE_TYPE_LABEL[node.type] || node.type || '';

  // 层级结构展开表：按节点实际路径先序展开，只有末级节点带节点编号
  function buildHierarchyRows(chain, nodes) {
    const root = chain || '产业链';
    const rows = [[1, root, root]];
    const tree = new Map();
    (nodes || []).forEach((node) => {
      const parts = nodePathParts(node).filter(Boolean);
      let cursor = tree;
      parts.forEach((part, index) => {
        if (!cursor.has(part)) cursor.set(part, { children: new Map(), leaves: [] });
        const entry = cursor.get(part);
        if (index === parts.length - 1) entry.leaves.push(node);
        cursor = entry.children;
      });
    });
    const walk = (map, level, parentPath) => {
      map.forEach((entry, name) => {
        const path = [...parentPath, name];
        const parentText = [root, ...parentPath].join(' / ');
        const pathText = [root, ...path].join(' / ');
        if (entry.children.size) rows.push([level, pathText, name]);
        entry.leaves.forEach((node) => {
          const label = leafName(node.id, nodeDisplayName(node) || name);
          rows.push([level, `${parentText} / ${label}`, label]);
        });
        walk(entry.children, level + 1, path);
      });
    };
    walk(tree, 2, []);
    return rows;
  }

  function buildReportHtml(chain, requirement, version, sources) {
    const name = escapeHtml(chain || '该产业链');
    const req = String(requirement || '').trim();
    const reqFocusDownstream = has(req, ['下游', '场景', '应用']);
    const reqFocusRegion = has(req, ['区域', '集群', '省份', '地区']);
    const regionRows = reqFocusRegion
      ? [['长三角', '精密减速器、伺服系统、本体制造', '埃斯顿、绿的谐波', '零部件与整机协同，供应链响应快'],
         ['珠三角', '控制器、末端执行器、系统集成', '汇川技术、拓斯达', '3C 与轻工场景带动集成能力'],
         ['京津冀', '传感器、机器人研发与示范应用', '博实股份、康创科技', '科研院所密集，前沿技术转化活跃']]
      : [['长三角', '精密减速器、伺服系统', '绿的谐波、汇川技术', '上游零部件基础较好'],
         ['珠三角', '控制器、系统集成', '拓斯达、埃斯顿', '下游应用场景丰富'],
         ['京津冀', '传感器与研发环节', '博实股份', '科研资源集中']];
    return `
      <section class="ac-report-section is-first"><h2>1. 产业概览</h2><p>${name}涵盖上游关键零部件与材料、中游整机制造与集成、下游场景应用与运营服务。信源库显示，近年来产业规模保持增长，国产化率在核心零部件环节持续提升，整机环节由规模扩张转向场景驱动。本报告基于信源库匹配材料生成，结论与引用信源逐条关联。</p></section>
      <section class="ac-report-section"><h2>2. 政策与发展环境</h2><p>国家层面围绕智能制造、未来产业与高端装备持续出台支持政策，地方配套重点落在中试验证、首台套应用与产业集群建设。政策导向从“补短板”逐步转向“强链条、促应用”，对上游精密零部件与下游示范场景形成双向拉动。</p></section>
      <section class="ac-report-section"><h2>3. 产业链结构总览</h2><p>产业链自上而下可分为核心零部件、本体制造、系统集成与运营服务四层。上游以精密减速器、伺服系统、控制器、传感器与末端执行器为主，技术壁垒与价值量较高；中游聚焦整机设计与批量制造；下游面向汽车、3C、锂电、光伏等场景进行产线集成与交付。</p></section>
      <section class="ac-report-section"><h2>4. 中游核心环节分析</h2><ul><li>技术壁垒：精密减速器与伺服系统仍是国产化攻坚重点，寿命、精度保持性与一致性是主要差异点。</li><li>竞争格局：整机厂商向上下游延伸，通过自研控制器与捆绑供应链提升交付能力。</li><li>盈利结构：本体制造毛利受上游采购成本与下游集成议价双向挤压，规模化与标准化是降本关键。</li></ul></section>
      <section class="ac-report-section"><h2>5. 下游核心环节分析</h2><ul><li>${reqFocusDownstream ? '应用场景：汽车焊装、3C 装配检测、锂电与光伏产线是当前主要需求来源，其中 3C 与新能源场景对柔性化要求提升明显。' : '需求结构：汽车与 3C 制造仍是主要需求来源，新能源相关场景贡献新增量。'}</li><li>交付模式：以系统集成商为主导，项目制交付占比高，标准化模块复用率决定交付周期。</li><li>服务延伸：远程运维、产线改造与工艺优化逐步成为整机厂商的增量收入来源。</li>${reqFocusDownstream ? '<li>场景机会：协作机器人在中小制造企业柔性工位、人形机器人在示范性产线的试点应用值得持续跟踪。</li>' : ''}</ul></section>
      <section class="ac-report-section"><h2>6. 产业区域特征总结</h2><p>${reqFocusRegion ? '从区域分布看，长三角在上游核心零部件与整机环节形成较完整配套，珠三角依托 3C 制造需求在系统集成环节优势突出，京津冀依托科研院所聚焦传感器与前沿技术转化。' : '产业集聚特征明显，长三角、珠三角与京津冀形成各具特色的产业组团。'}</p><table class="ac-report-table"><thead><tr><th>区域</th><th>重点环节</th><th>代表主体</th><th>配套特征</th></tr></thead><tbody>${regionRows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>
      <section class="ac-report-section"><h2>7. 下一代技术迭代主线</h2><ul><li>核心部件：谐波减速器与力矩传感器向高精度、长寿命演进，一体化关节模组成为整机降本路径。</li><li>智能能力：视觉—力控融合与大模型任务规划推动机器人从“示教执行”走向“自主作业”。</li><li>形态演进：协作机器人与移动机器人向柔性工位渗透，人形机器人处于示范验证与供应链培育阶段。</li></ul></section>
      <section class="ac-report-section"><h2>8. 上市公司梳理</h2><table class="ac-report-table"><thead><tr><th>环节</th><th>公司</th><th>证券代码</th><th>链上定位</th></tr></thead><tbody><tr><td>上游·减速器</td><td>绿的谐波</td><td>688017</td><td>谐波减速器供应商</td></tr><tr><td>上游·伺服</td><td>汇川技术</td><td>300124</td><td>伺服系统与运动控制</td></tr><tr><td>中游·整机</td><td>埃斯顿</td><td>002747</td><td>工业机器人整机与核心部件</td></tr><tr><td>中游·整机</td><td>埃夫特</td><td>688165</td><td>工业机器人整机与系统集成</td></tr><tr><td>下游·集成</td><td>拓斯达</td><td>300607</td><td>智能制造产线集成</td></tr></tbody></table></section>
      <div class="ac-report-foot">本报告由模型基于信源库及个人信源材料生成，仅供研究参考；报告内容只读，如需调整请通过右侧对话提出要求。</div>`;
  }

  function reportMetaLine(time, sources) {
    const parts = [];
    if (time) parts.push(`生成时间 ${time}`);
    parts.push(`关联信源 ${(sources || []).length} 份`);
    return parts.join(' · ');
  }

  function renderReport() {
    $('#acReportTitle').textContent = `${state.chain || '产业链'}研究报告`;
    $('#acReportMeta').textContent = reportMetaLine(state.reportTime, state.sources);
    $('#acReportVersion').textContent = `v${state.reportVersion}`;
    $('#acReportDoc').innerHTML = buildReportHtml(state.chain, state.requirement, state.reportVersion, state.sources);
    $('#acReportDoc').scrollTop = 0;
    renderSources();
  }

  function renderSources() {
    $('#acSourceCount').textContent = `${state.sources.length} 份`;
    $('#acSourceList').innerHTML = state.sources.map((source, index) => `<button class="ac-source-item" type="button" data-source-index="${index}" title="查看信源内容"><b>${escapeHtml(source.title)}${source.isNew ? '<em>本次新增</em>' : ''}</b>${sourceMetaHtml(source)}</button>`).join('');
    $$('#acSourceList [data-source-index]').forEach((button) => button.addEventListener('click', () => openSourcePreview(Number(button.dataset.sourceIndex))));
  }

  // 信源详情正文，供「引用信源」列表与单条预览复用
  function buildSourceBody(source) {
    const meta = [
      ['信源类型', source.kind || '—'],
      ['发布日期', source.date || '—'],
      ['发布机构', source.publisher || '—'],
      ['匹配度', `${source.match || 0}%`]
    ];
    const infoHtml = `<div class="ac-file-preview-info">${meta.map(([label, value]) => `<div><span>${escapeHtml(label)}</span><b>${escapeHtml(value)}</b></div>`).join('')}</div>`;
    const tagsHtml = source.personal ? '<span class="ac-source-detail-tag is-personal">个人信源</span>' : '<span class="ac-source-detail-tag">平台信源库</span>';
    const summaryHtml = source.summary ? `<section class="ac-source-detail-sec"><h4>内容摘要</h4><p>${escapeHtml(source.summary)}</p></section>` : '';
    const pointsHtml = (source.points || []).length ? `<section class="ac-source-detail-sec"><h4>关键结论</h4><ul>${source.points.map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ul></section>` : '';
    const excerptHtml = source.excerpt ? `<section class="ac-source-detail-sec"><h4>原文节选</h4><blockquote>${escapeHtml(source.excerpt)}</blockquote></section>` : '';
    return `${infoHtml}${tagsHtml}${summaryHtml}${pointsHtml}${excerptHtml}<p class="ac-source-detail-note">以上内容为该信源在本次研报中被引用的部分，仅供核对参考。</p>`;
  }

  function openSourcePreview(index, list) {
    const source = (list || state.sources)[index];
    if (!source) return;
    $('#acSourcePreviewTitle').textContent = source.title;
    $('#acSourcePreviewBody').innerHTML = buildSourceBody(source);
    openModal('#acSourcePreviewModal');
  }

  // 加载页里点「引用信源 N 份」：弹出本次图谱所依据的信源清单，可继续点开单条详情
  function openLoadSourceList(task) {
    const snapshot = (task && task.snapshot) || {};
    const sources = snapshot.sources || state.sources;
    if (!sources.length) { toast('本次尚未引用信源'); return; }
    const chain = snapshot.chain || state.chain || '';
    $('#acLoadSourceTitle').textContent = `${chain} · 引用信源`;
    $('#acLoadSourceSub').textContent = `共 ${sources.length} 份，均为本次图谱生成所依据的材料`;
    $('#acLoadSourceList').innerHTML = sources.map((source, index) => `<button class="ac-source-item" type="button" data-load-source="${index}" title="查看信源内容"><b>${escapeHtml(source.title)}</b>${sourceMetaHtml(source)}</button>`).join('');
    $$('#acLoadSourceList [data-load-source]').forEach((button) => button.addEventListener('click', () => openSourcePreview(Number(button.dataset.loadSource), sources)));
    openModal('#acLoadSourceModal');
  }

  // 只读节点树：结构与图谱页层级树一致，但不带任何增删改按钮
  // scope 用于区分不同宿主（弹窗 / 任务页内嵌），避免折叠状态互相串味
  function buildReadonlyTree(nodes, chain, scope) {
    const tree = new Map();
    nodes.forEach((node) => {
      const parts = nodePathParts(node);
      let cursor = tree;
      parts.forEach((part, index) => {
        const label = part || '未命名环节';
        if (!cursor.has(label)) cursor.set(label, { children: new Map(), leaves: [] });
        const entry = cursor.get(label);
        if (index === parts.length - 1) entry.leaves.push(node);
        cursor = entry.children;
      });
    });
    const walk = (map, level, parentPath) => {
      let html = '';
      map.forEach((entry, name) => {
        const path = [...parentPath, name];
        const key = `${scope}-${level}:${path.join(':')}`;
        const collapsed = readTreeCollapsed(key);
        if (entry.children.size) {
          // 与编辑态层级树保持一致：分组自身开了「单独上链」时，名称前要带上它自己的 N00x 编号
          const solo = soloChainRecordFor(path, nodes);
          const soloId = solo ? `<span class="ac-node-id">${escapeHtml(solo.id)}</span>` : '';
          const title = level === 2 ? `<b>${escapeHtml(name)}</b>` : `<span>${escapeHtml(name)}</span>`;
          html += `<div class="ac-task-tree-row">${roCaret(key, collapsed)}${soloId}${title}</div>`;
        } else {
          entry.leaves.forEach((node) => {
            html += `<div class="ac-task-tree-row leaf"><span class="ac-task-tree-caret placeholder"></span><span class="ac-node-id">${escapeHtml(node.id)}</span><span>${escapeHtml(nodeDisplayName(node) || '未命名节点')}</span></div>`;
          });
        }
        if (entry.children.size) {
          html += `<div class="ac-task-tree-children ${collapsed ? 'hidden' : ''}" data-ro-children="${escapeHtml(key)}"><div class="ac-task-tree-children-inner">${walk(entry.children, level + 1, path)}</div></div>`;
        }
      });
      return html;
    };
    return `<div class="ac-task-tree-row root"><span class="ac-task-tree-caret placeholder"></span>${escapeHtml(chain || '产业链')}<span class="ac-node-id">（${nodes.length} 个节点）</span></div><div class="ac-task-tree-children"><div class="ac-task-tree-children-inner">${walk(tree, 2, [])}</div></div>`;
  }

  function taskNodesOf(task) {
    const snapshot = (task && task.snapshot) || {};
    return snapshot.nodes && snapshot.nodes.length ? snapshot.nodes : state.nodes;
  }

  function taskChainOf(task) {
    const snapshot = (task && task.snapshot) || {};
    return snapshot.chain || state.chain || '';
  }

  // 展开为大弹窗查看（任务页内嵌树放不下时使用）
  function openTaskTree(task) {
    const nodes = taskNodesOf(task);
    if (!nodes.length) { toast('本次任务暂无可查看的图谱节点'); return; }
    const chain = taskChainOf(task);
    $('#acTaskTreeTitle').textContent = `${chain} · 图谱节点树`;
    $('#acTaskTreeSub').textContent = `共 ${nodes.length} 个节点，仅用于查看，不能在此修改`;
    $('#acTaskTree').innerHTML = buildReadonlyTree(nodes, chain, 'modal');
    bindReadonlyTree($('#acTaskTree'));
    openModal('#acTaskTreeModal');
  }

  // 只读树的折叠状态独立存放，不影响图谱页的可编辑树
  function readTreeCollapsed(key) {
    return (state.roCollapsed || (state.roCollapsed = new Set())).has(key);
  }

  function roCaret(key, collapsed) {
    return `<button class="ac-task-tree-caret ${collapsed ? 'collapsed' : ''}" type="button" data-ro-key="${escapeHtml(key)}" aria-expanded="${!collapsed}" aria-label="${collapsed ? '展开' : '收起'}"><svg class="ui-icon mini"><use href="#icon-chevron-down"></use></svg></button>`;
  }

  function bindReadonlyTree(root) {
    $$('[data-ro-key]', root).forEach((button) => button.addEventListener('click', () => {
      const key = button.dataset.roKey;
      const group = state.roCollapsed || (state.roCollapsed = new Set());
      if (group.has(key)) group.delete(key); else group.add(key);
      const collapsed = group.has(key);
      button.classList.toggle('collapsed', collapsed);
      button.setAttribute('aria-expanded', String(!collapsed));
      button.setAttribute('aria-label', collapsed ? '展开' : '收起');
      const children = $$('[data-ro-children]', root).find((el) => el.dataset.roChildren === key);
      if (children) children.classList.toggle('hidden', collapsed);
    }));
  }

  // 任务页三个页签：关联研报 / 引用信源 / 图谱节点
  function setTaskTab(tab) {
    $$('[data-task-tab]').forEach((button) => button.classList.toggle('active', button.dataset.taskTab === tab));
    ['report', 'source', 'node'].forEach((name) => {
      const panel = $(`#acTaskPanel${name.charAt(0).toUpperCase()}${name.slice(1)}`);
      if (!panel) return;
      panel.classList.toggle('active', name === tab);
      panel.hidden = name !== tab;
    });
  }

  // 任务页左栏内容：研报正文摘要、信源清单、只读节点树
  function renderTaskPanels(task) {
    const snapshot = (task && task.snapshot) || {};
    const chain = taskChainOf(task);
    const requirement = snapshot.requirement || state.requirement || '';
    const version = snapshot.reportVersion || state.reportVersion || 1;
    const sources = snapshot.sources || state.sources || [];
    const time = snapshot.reportTime || state.reportTime || (task && task.time) || '';
    const nodes = taskNodesOf(task);
    const titleEl = $('#acTaskReportTitle');
    const metaEl = $('#acTaskReportMeta');
    const docEl = $('#acTaskReportDoc');
    if (titleEl) titleEl.textContent = `${chain}研究报告`;
    if (metaEl) metaEl.textContent = `v${version} · ${reportMetaLine(time, sources)}`;
    if (docEl) docEl.innerHTML = buildReportHtml(chain, requirement, version, sources);
    const tabSourceCount = $('#acTaskTabSourceCount');
    const tabNodeCount = $('#acTaskTabNodeCount');
    if (tabSourceCount) tabSourceCount.textContent = `${sources.length} 份`;
    if (tabNodeCount) tabNodeCount.textContent = `${nodes.length} 个`;
    const srcList = $('#acTaskSourceList');
    if (srcList) {
      srcList.innerHTML = sources.length
        ? sources.map((source, index) => sourceHitHtml(source, index, 'task')).join('')
        : '<p class="ac-live-empty">本次任务暂无引用信源</p>';
      // 任务页是静态展示，不做逐条入场动画，直接置为可见
      $$('.ac-live-hit', srcList).forEach((item) => item.classList.add('in'));
      bindLiveHits(srcList, sources);
    }
    const nodeCountEl = $('#acTaskNodeCount');
    if (nodeCountEl) nodeCountEl.textContent = `共 ${nodes.length} 个节点，仅用于查看，不能在此修改`;
    const nodeTree = $('#acTaskNodeTree');
    if (nodeTree) {
      nodeTree.innerHTML = nodes.length ? buildReadonlyTree(nodes, chain, 'task') : '<p class="ac-live-empty">本次任务暂无图谱节点</p>';
      bindReadonlyTree(nodeTree);
    }
  }

  function renderChatFiles() {
    const list = $('#acChatFileList');
    list.innerHTML = state.chatFiles.map((file, index) => `<span class="ac-chat-file-chip" title="${escapeHtml(file.name)}"><span>${escapeHtml(file.name)}</span><button type="button" data-file-index="${index}" aria-label="移除参考文件">×</button></span>`).join('');
    list.hidden = state.chatFiles.length === 0;
    $$('#acChatFileList [data-file-index]').forEach((button) => button.addEventListener('click', () => {
      state.chatFiles.splice(Number(button.dataset.fileIndex), 1);
      renderChatFiles();
    }));
  }

  function renderPersonalFiles() {
    const upload = $('#acPersonalFileList').closest('.ac-personal-upload');
    upload.classList.toggle('has-files', state.personalFiles.length > 0);
    $('#acPersonalFileList').innerHTML = state.personalFiles.map((file, index) => `<div class="ac-personal-file-row"><span class="ac-personal-file-icon"><svg class="ui-icon mini"><use href="#icon-file"></use></svg></span><span class="ac-personal-file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</span><span class="ac-personal-file-meta">${escapeHtml(formatSize(file.size))} · ${escapeHtml(file.importedAt || today())}</span><span class="ac-personal-file-ops"><button type="button" data-preview-index="${index}">预览</button><button class="danger" type="button" data-delete-index="${index}">删除</button></span></div>`).join('');
    $$('#acPersonalFileList [data-delete-index]').forEach((button) => button.addEventListener('click', () => {
      state.personalFiles.splice(Number(button.dataset.deleteIndex), 1);
      savePersonalFiles();
      renderPersonalFiles();
      toast('已从个人信源库移除文件');
    }));
    $$('#acPersonalFileList [data-preview-index]').forEach((button) => button.addEventListener('click', () => openPersonalPreview(Number(button.dataset.previewIndex))));
  }

  async function openPersonalPreview(index) {
    const file = state.personalFiles[index];
    if (!file) return;
    $('#acPersonalPreviewTitle').textContent = file.name;
    const info = `<div class="ac-file-preview-info"><div><span>文件名称</span><b>${escapeHtml(file.name)}</b></div><div><span>文件类型</span><b>${escapeHtml(file.type || '本地文件')}</b></div><div><span>文件大小</span><b>${escapeHtml(formatSize(file.size))}</b></div><div><span>导入日期</span><b>${escapeHtml(file.importedAt || today())}</b></div></div>`;
    let content = '<div class="ac-file-preview-empty"><svg class="ui-icon"><use href="#icon-file"></use></svg><span>该文件已加入个人信源库，参与报告生成与信源匹配</span></div>';
    const ref = file.fileRef;
    if (ref) {
      const name = String(file.name || '').toLowerCase();
      if (/\.pdf$/.test(name) || ref.type === 'application/pdf') {
        revokePreviewUrl();
        previewObjectUrl = URL.createObjectURL(ref);
        content = `<iframe src="${previewObjectUrl}" title="文件预览"></iframe>`;
      } else if (/\.(png|jpe?g|gif|webp)$/.test(name) || /^image\//.test(ref.type)) {
        revokePreviewUrl();
        previewObjectUrl = URL.createObjectURL(ref);
        content = `<img src="${previewObjectUrl}" alt="文件预览" />`;
      } else if (/\.(txt|md|csv)$/.test(name) || /^text\//.test(ref.type)) {
        const text = await ref.text();
        content = `<pre>${escapeHtml(text.slice(0, 20000) || '（文件无内容）')}</pre>`;
      }
    }
    $('#acPersonalPreviewBody').innerHTML = info + `<div class="ac-file-preview-content">${content}</div>`;
    openModal('#acPersonalPreviewModal');
  }

  function appendMessage(role, text, className = '') {
    const msg = document.createElement('div');
    msg.className = `ac-msg ${role} ${className}`.trim();
    msg.textContent = text;
    $('#acChatMessages').appendChild(msg);
    $('#acChatMessages').scrollTop = $('#acChatMessages').scrollHeight;
    return msg;
  }

  // 加载过程中的动态文案：随当前步骤切换，让等待感更具体
  const STEP_HINTS = {
    report: [
      '正在解析产业链名称与生成要求，拆解需要覆盖的分析维度',
      '正在检索信源库，匹配产业链相关的行业研报与统计数据',
      '正在比对候选报告的时间、区域与口径，筛出最匹配的信源',
      '正在按八段式结构组织结论、数据与图表，生成研报正文'
    ],
    graph: [
      '正在解析研报结构与引用信源，提取可上链的产业环节',
      '正在梳理上下游层级关系，归并同一环节下的细分节点',
      '正在校验节点锚点与企业归属，剔除重复与越界节点',
      '正在生成层级树与节点表，准备可确认的图谱结构'
    ]
  };

  // 加载页左侧实时内容：研报生成阶段逐步吐出命中的信源，图谱生成阶段展示上一步的研报与信源
  // 信源来源：个人上传 / 信源库（不再展示匹配度等可能缺失的数值）
  function sourceOrigin(source) {
    return source.personal ? '个人上传' : '信源库';
  }

  // 信源条目的第二行：来源 + 报告日期
  function sourceMetaHtml(source) {
    return `<small><span class="ac-source-origin ${source.personal ? 'is-personal' : ''}">${escapeHtml(sourceOrigin(source))}</span><span class="ac-source-date">${escapeHtml(source.date || '')}</span></small>`;
  }

  function sourceHitHtml(source, index, listKey) {
    const desc = String(source.summary || '').trim();
    return `<button class="ac-live-hit" type="button" data-live-hit="${index}" data-live-list="${listKey}" title="查看该信源详情"><span class="ac-live-hit-icon"><svg class="ui-icon mini"><use href="#icon-file"></use></svg></span><span class="ac-live-hit-main"><b>${escapeHtml(source.title)}</b>${sourceMetaHtml(source)}${desc ? `<span class="ac-live-hit-desc">${escapeHtml(desc)}</span>` : ''}</span></button>`;
  }

  function bindLiveHits(root, list) {
    $$('[data-live-hit]', root).forEach((button) => button.addEventListener('click', () => openSourcePreview(Number(button.dataset.liveHit), list)));
  }

  // 研报生成中：左侧按进度陆续出现检索到的报告，可点击查看详情
  function initReportLive() {
    const list = state.sources;
    const listEl = $('#acLiveHitList');
    const countEl = $('#acLiveHitCount');
    if (!listEl) return { tick() {} };
    listEl.innerHTML = '';
    if (countEl) countEl.textContent = '0';
    let shown = 0;
    const push = () => {
      if (shown >= list.length) return;
      listEl.insertAdjacentHTML('beforeend', sourceHitHtml(list[shown], shown, 'report'));
      const btn = listEl.lastElementChild;
      requestAnimationFrame(() => btn.classList.add('in'));
      shown += 1;
      if (countEl) countEl.textContent = String(shown);
      bindLiveHits(listEl, list);
    };
    return {
      tick(progress) {
        // 进度 15% 起开始出结果，100% 时全部到齐
        const target = progress < 15 ? 0 : Math.min(list.length, Math.ceil(((progress - 15) / 85) * list.length));
        while (shown < target) push();
      }
    };
  }

  // 图谱生成中：左侧页签展示上一步生成的研报全文与引用信源
  function initGraphLive() {
    const chain = state.chain || '产业链';
    const titleEl = $('#acLiveReportTitle');
    const metaEl = $('#acLiveReportMeta');
    const docEl = $('#acLiveReportDoc');
    const srcCountEl = $('#acLiveGraphSourceCount');
    if (titleEl) titleEl.textContent = `${chain}研究报告`;
    if (metaEl) metaEl.textContent = `v${state.reportVersion || 1} · ${reportMetaLine(state.reportTime, state.sources)}`;
    if (docEl) docEl.innerHTML = buildReportHtml(chain, state.requirement, state.reportVersion, state.sources);
    if (srcCountEl) srcCountEl.textContent = `${state.sources.length} 份`;
    const srcList = $('#acLiveGraphSource');
    if (srcList) {
      srcList.innerHTML = state.sources.map((source, index) => sourceHitHtml(source, index, 'graph')).join('');
      // 页签内的信源是一次性渲染，跳过逐条入场动画
      $$('.ac-live-hit', srcList).forEach((item) => item.classList.add('in'));
      bindLiveHits(srcList, state.sources);
    }
    return { tick() {} };
  }

  function setGraphLiveTab(tab) {
    $$('[data-graph-live-tab]').forEach((button) => button.classList.toggle('active', button.dataset.graphLiveTab === tab));
    const reportPanel = $('#acLiveReportPanel');
    const sourcePanel = $('#acLiveSourcePanel');
    if (reportPanel) reportPanel.classList.toggle('active', tab === 'report');
    if (sourcePanel) sourcePanel.classList.toggle('active', tab === 'source');
    if (reportPanel) reportPanel.hidden = tab !== 'report';
    if (sourcePanel) sourcePanel.hidden = tab !== 'source';
  }

  function runLoading(kind, done) {
    const isReport = kind === 'report';
    const bar = $(isReport ? '#acReportBar' : '#acGraphBar');
    const stepsEl = $(isReport ? '#acReportSteps' : '#acGraphSteps');
    const pctEl = $(isReport ? '#acReportPct' : '#acGraphPct');
    const nowEl = $(isReport ? '#acReportNow' : '#acGraphNow');
    const labels = STEP_LABELS[kind];
    const hints = STEP_HINTS[kind];
    stepsEl.innerHTML = labels.map((label) => `<li>${label}</li>`).join('');
    // 头部元信息条同步本次生成的上下文
    const chainText = state.chain || '—';
    if (isReport) {
      const mc = $('#acMetaChain');
      const mr = $('#acMetaReq');
      if (mc) mc.textContent = chainText;
      if (mr) mr.textContent = state.requirement ? state.requirement : '未填写（按标准八段式生成）';
    } else {
      const gc = $('#acMetaGraphChain');
      const gr = $('#acMetaGraphReport');
      const gs = $('#acMetaGraphSource');
      if (gc) gc.textContent = chainText;
      if (gr) gr.textContent = `v${state.reportVersion || 1}`;
      if (gs) gs.textContent = `${state.sources.length} 份`;
    }
    const live = isReport ? initReportLive() : initGraphLive();
    showStage(isReport ? 'reportLoading' : 'graphLoading');
    bar.style.width = '0%';
    if (pctEl) pctEl.textContent = '0';
    if (nowEl) nowEl.textContent = hints[0];
    let progress = 0;
    let lastIndex = -1;
    const timer = setInterval(() => {
      progress = Math.min(100, progress + Math.floor(Math.random() * 5) + 3);
      bar.style.width = `${progress}%`;
      if (pctEl) pctEl.textContent = String(progress);
      const activeIndex = Math.min(labels.length - 1, Math.floor(progress / (100 / labels.length)));
      if (activeIndex !== lastIndex) {
        lastIndex = activeIndex;
        if (nowEl) nowEl.textContent = hints[activeIndex];
      }
      live.tick(progress);
      $$('li', stepsEl).forEach((li, index) => {
        li.classList.toggle('done', index < activeIndex || progress >= 100);
        li.classList.toggle('active', index === activeIndex && progress < 100);
      });
      if (progress >= 100) {
        live.tick(100);
        clearInterval(timer);
        setTimeout(done, 260);
      }
    }, 170);
  }

  function formatNow() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  const statusTone = (status) => (status === '已完成') ? 'done' : (status === '研报已生成' || status === '图谱待确认') ? 'ready' : (status === '口径变更中' ? 'changing' : 'running');

  function renderTaskList() {
    $('#acTaskList').innerHTML = state.tasks.map((task) => `<button class="ac-task-item ${task.id === state.activeTaskId ? 'active' : ''}" type="button" data-task-id="${escapeHtml(task.id)}"><span><b>${escapeHtml(task.name)}</b><small>${escapeHtml(task.time)}</small></span><em class="${statusTone(task.status)}">${escapeHtml(task.status)}</em></button>`).join('');
    $$('#acTaskList .ac-task-item').forEach((button) => button.addEventListener('click', () => openTask(button.dataset.taskId)));
  }

  function buildSnapshot() {
    return JSON.parse(JSON.stringify({
      chain: state.chain,
      requirement: state.requirement,
      reportVersion: state.reportVersion,
      reportTime: state.reportTime,
      sources: state.sources,
      nodes: state.nodes,
      // 「已取消单独上链」的分组路径随快照保存，否则重新打开任务时这些分组会被默认上链补回来
      soloOff: [...soloOffSet()],
      graphVersion: state.graphVersion,
      messages: $$('.ac-msg', $('#acChatMessages')).map((el) => ({ role: el.classList.contains('user') ? 'user' : 'model', text: el.textContent }))
    }));
  }

  // 当前流程占用的草稿任务（尚未提交打标规则）
  const draftTask = () => state.tasks.find((task) => task.id === state.activeTaskId && task.stage !== 'task') || null;

  function syncTask(patch) {
    const task = draftTask();
    if (!task) return;
    Object.assign(task, patch || {});
    task.snapshot = buildSnapshot();
    renderTaskList();
  }

  function seedSampleTask() {
    const now = new Date();
    const time = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} 09:30`;
    state.tasks.push({ id: 'sample', name: '机器人产业链（示例）', time, status: '已完成', stage: 'task', snapshot: null });
  }

  function openTask(id) {
    const task = state.tasks.find((item) => item.id === id);
    if (!task) return;
    if (!requireFrontPerm('fa-chain', '查看历史任务')) return;
    if (!task.snapshot) {
      if (task.status !== '已完成') { toast('该任务正在处理中，请稍候'); return; }
      task.snapshot = {
        chain: task.name,
        requirement: '',
        reportVersion: 1,
        sources: makeSources(task.name, '', 1, [], state.personalFiles),
        nodes: makeNodes(task.name),
        graphVersion: 1
      };
    }
    const snapshot = task.snapshot;
    // 打开任务时校正一次：变更已全部到点生效的，状态回落到完成，避免遗留「口径变更中」
    if (Array.isArray(task.ruleChanges) && task.ruleChanges.length && !pendingRuleChanges(task).length) {
      task.ruleChanges = [];
      task.status = task.statusBeforeRule || '已完成';
      delete task.statusBeforeRule;
    }
    state.activeTaskId = id;
    state.chain = snapshot.chain || task.name;
    state.requirement = snapshot.requirement || '';
    state.reportVersion = snapshot.reportVersion || 1;
    state.reportTime = snapshot.reportTime || task.time || '';
    state.sources = snapshot.sources || makeSources(state.chain, state.requirement, state.reportVersion);
    state.nodes = (snapshot.nodes || makeNodes(state.chain)).map((node) => normalizeNode({ ...node }));
    // 兼容上一版快照：那时「取消单独上链」是在节点上落 soloChain:false 空壳记录，这里转成路径集合
    state.soloOff = new Set(Array.isArray(snapshot.soloOff) ? snapshot.soloOff : []);
    state.nodes.filter((node) => node.soloChain === false).forEach((node) => state.soloOff.add(soloKey(nodePathParts(node))));
    renumberNodes();
    state.graphVersion = snapshot.graphVersion || 1;
    clearDirty();
    state.collapsed.clear();
    state.mapCollapsed.clear();
    state.mapColCollapsed.clear();
    $('#acChainInput').value = state.chain;
    $('#acRequirementInput').value = state.requirement;
    $('#acChatMessages').innerHTML = '';
    $('#acChatMessages').innerHTML = '';
    state.chatFiles = [];
    renderChatFiles();
    (snapshot.messages || [{ role: 'model', text: '研报已生成。你可以告诉我希望如何调整，我会重新匹配信源并更新报告。' }]).forEach((msg) => appendMessage(msg.role, msg.text));
    renderReport();
    renderGraph();
    renderTaskList();
    if (task.stage === 'report') { showStage('report'); return; }
    if (task.stage === 'graph') { setGraphTab('tree'); showStage('graph'); return; }
    showStage('task');
    $('#acTaskRunning').hidden = true;
    $('#acTaskComplete').hidden = false;
    renderTaskCompleted();
    // 任务下还有未生效的口径变更时，继续盯住到点刷新
    if (pendingRuleChanges(task).length) startRuleTicker();
  }

  function generateReport() {
    const chain = $('#acChainInput').value.trim();
    if (!chain) { toast('请先输入产业链名称'); $('#acChainInput').focus(); return; }
    state.chain = chain;
    state.requirement = $('#acRequirementInput').value.trim();
    state.reportVersion = 1;
    state.reportTime = formatNow();
    state.sources = makeSources(chain, state.requirement, 1, [], state.personalFiles);
    state.graphVersion = 0;
    state.nodes = makeNodes(chain);
    state.soloOff = new Set();
    renumberNodes();
    const task = {
      id: `RW-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(Math.random() * 9000 + 1000)}`,
      name: chain,
      time: formatNow(),
      status: '研报生成中',
      stage: 'report',
      snapshot: null
    };
    state.tasks.unshift(task);
    state.activeTaskId = task.id;
    renderTaskList();
    runLoading('report', () => {
      renderReport();
      $('#acChatMessages').innerHTML = '';
      state.chatFiles = [];
      renderChatFiles();
      appendMessage('model', `已生成《${chain}研究报告》v1，关联信源 ${state.sources.length} 份。报告内容只读，如需调整请在下方输入要求，我会重新检索信源并更新报告。`);
      task.status = '研报已生成';
      task.snapshot = buildSnapshot();
      renderTaskList();
      showStage('report');
    });
  }

  function sendChat(preset) {
    if (state.chatBusy) return;
    const input = $('#acChatInput');
    const text = String(preset || input.value || '').trim();
    if (!text) { toast('请输入希望调整的内容'); return; }
    const fileNames = state.chatFiles.map((file) => file.name);
    appendMessage('user', fileNames.length ? `${text}；参考文件：${fileNames.join('、')}` : text);
    input.value = '';
    state.chatFiles = [];
    renderChatFiles();
    state.chatBusy = true;
    $('#acChatSend').disabled = true;
    const thinking = appendMessage('model', '正在重新匹配信源并生成报告', 'thinking');
    setTimeout(() => {
      thinking.remove();
      const previousTitles = state.sources.map((source) => source.title);
      state.reportVersion += 1;
      state.reportTime = formatNow();
      state.requirement = `${state.requirement}；${text}`.replace(/^；/, '').slice(0, 180);
      state.sources = makeSources(state.chain, state.requirement, state.reportVersion, previousTitles, state.personalFiles);
      renderReport();
      const added = state.sources.filter((source) => source.isNew);
      appendMessage('model', `已按你的要求更新至 v${state.reportVersion}。本次引用信源 ${state.sources.length} 份${added.length ? `，新增「${added[0].title}」等 ${added.length} 份` : '，引用信源未发生变化'}。可继续提出修改要求。`);
      state.chatBusy = false;
      $('#acChatSend').disabled = false;
      syncTask();
    }, 2400);
  }

  /* 「单独上链」的口径：
   *   除产业链名称（根节点）外，所有环节默认都单独上链——分组节点自身也算一个环节、占一个编号、进节点表与导出。
   *   用户可以对「非末端」的分组取消勾选，取消后它只作层级容器，不占编号、不进节点表。
   *   末级环节永远上链，不可取消。
   * 落库方式：state.nodes 里只放真正上链的节点（末级 + 分组自身记录），节点表/导出/计数天然正确；
   * 被取消的分组路径单独记在 state.soloOff，否则每次重算都会被「默认上链」补回来。 */

  const soloKey = (parts) => JSON.stringify(parts || []);
  const soloOffSet = () => (state.soloOff || (state.soloOff = new Set()));

  // 该分组路径是否已被用户取消单独上链
  function isSoloChainOff(prefix) {
    return Boolean(prefix && prefix.length) && soloOffSet().has(soloKey(prefix));
  }

  // 路径是否仍有其他节点挂在其下（即是分组）
  function pathHasChildren(parts, allParts = state.nodes.map((node) => nodePathParts(node))) {
    return allParts.some((other) => other.length > parts.length && parts.every((value, index) => other[index] === value));
  }

  // 某分组路径的自身记录（分组没有稳定 ID，只能按完整路径找）
  // list 用于只读树这类「不在 state.nodes 里的节点快照」场景
  function soloChainRecordFor(prefix, list = state.nodes) {
    if (!prefix || !prefix.length) return null;
    const key = soloKey(prefix);
    return (list || []).find((node) => soloKey(nodePathParts(node)) === key) || null;
  }

  // 某分组当前是否开启了单独上链（默认开启，仅被用户显式取消时才算关闭）
  function isSoloChainOn(prefix) {
    return Boolean(prefix && prefix.length) && !isSoloChainOff(prefix);
  }

  function renumberNodes() {
    // 1. 先按当前层级结构重建「分组自身记录」：所有仍有子节点的路径，未取消的都要有一条自己的记录
    const paths = state.nodes.map((node) => nodePathParts(node));
    const groupPaths = new Set();
    paths.forEach((parts) => {
      for (let i = 1; i < parts.length; i += 1) groupPaths.add(soloKey(parts.slice(0, i)));
    });
    // 2. 清掉失效记录：既不是末级、也不是「仍存在的未取消分组」的，一律移除，避免留下已消失或已取消的残留
    state.nodes = state.nodes.filter((node) => {
      const parts = nodePathParts(node);
      if (!pathHasChildren(parts, paths)) return true;          // 末级节点：保留
      return groupPaths.has(soloKey(parts)) && !isSoloChainOff(parts); // 分组自身记录：仍存在且未取消才保留
    });
    // 3. 为未取消的分组补齐自身记录
    groupPaths.forEach((groupKey) => {
      const groupPath = JSON.parse(groupKey);
      if (isSoloChainOff(groupPath)) return;
      const existing = soloChainRecordFor(groupPath);
      if (existing) { existing.soloChain = true; return; }
      state.nodes.push(ensureLeafLevel({
        id: '',
        l1: state.chain || '产业链',
        l2: groupPath[0] || '',
        l3: groupPath[1] || '',
        l4: groupPath[2] || '',
        l5: groupPath[3] || '',
        l6: groupPath[4] || '',
        name: groupPath[groupPath.length - 1] || '',
        type: 'hardware',
        definition: '', include: '', exclude: '', sibling: '', identify: '', anchor: '',
        soloChain: true
      }));
    });
    // 4. 清理已不存在的取消项（分组被删/改名后不再保留）
    soloOffSet().forEach((key) => {
      const parts = JSON.parse(key);
      const stillGroup = groupPaths.has(key);
      if (!stillGroup) soloOffSet().delete(key);
    });
    // 5. 按层级树的先序顺序编号：分组自身记录排在其子节点之前，与树里的视觉顺序一致
    const tree = new Map();
    state.nodes.forEach((node) => {
      const parts = nodePathParts(node);
      let cursor = tree;
      parts.forEach((part) => {
        if (!cursor.has(part)) cursor.set(part, new Map());
        cursor = cursor.get(part);
      });
    });
    const order = new Map();
    const walkOrder = (map, parent) => map.forEach((children, name) => {
      const path = [...parent, name];
      order.set(soloKey(path), order.size);
      walkOrder(children, path);
    });
    walkOrder(tree, []);
    state.nodes.sort((a, b) => (order.get(soloKey(nodePathParts(a))) ?? 0) - (order.get(soloKey(nodePathParts(b))) ?? 0));
    state.nodes.forEach((node, index) => {
      node.id = `N${String(index + 1).padStart(3, '0')}`;
      ensureLeafLevel(node);
    });
  }

  // 树操作按钮统一携带「当前节点完整路径」（JSON）与末级节点 ID，层级可任意深。
  function treeSourceFromButton(button) {
    let path = [];
    try { path = JSON.parse(button.dataset.treePath || '[]'); } catch (_) { path = []; }
    return { path: Array.isArray(path) ? path : [], id: button.dataset.treeId || '' };
  }

  function treeFullPath(source) {
    return [state.chain || '产业链', ...(source.path || [])].filter(Boolean).join(' / ');
  }

  function treePathPrefix(node, prefix) {
    const parts = nodePathParts(node);
    return parts.length >= prefix.length && prefix.every((value, index) => parts[index] === value);
  }

  function treeActionName(source) {
    if (source.id) {
      const node = state.nodes.find((item) => item.id === source.id);
      return node ? nodeDisplayName(node) : '';
    }
    return source.path?.[source.path.length - 1] || '';
  }

  function treeCurrentKey(source) {
    return source.path?.[source.path.length - 1] || '';
  }

  function treeSiblingKeys(level, source) {
    const parent = (source.path || []).slice(0, -1);
    const keys = [];
    const seen = new Set();
    state.nodes.forEach((node) => {
      const parts = nodePathParts(node);
      if (parts.length < level - 1) return;
      if (!parent.every((value, index) => parts[index] === value)) return;
      const key = parts[level - 2] || '';
      if (seen.has(key)) return;
      seen.add(key);
      keys.push(key);
    });
    return keys;
  }

  function treeMoveAvailability(level, source) {
    const keys = treeSiblingKeys(level, source);
    const index = keys.indexOf(treeCurrentKey(source));
    return { up: index > 0, down: index >= 0 && index < keys.length - 1 };
  }

  function moveTreeNode(button) {
    const level = Number(button.dataset.treeLevel);
    const source = treeSourceFromButton(button);
    const direction = button.dataset.treeAction;
    if (direction !== 'up' && direction !== 'down') return;
    const parent = source.path.slice(0, -1);
    const parentMatch = (node) => {
      const parts = nodePathParts(node);
      return parts.length >= parent.length && parent.every((value, index) => parts[index] === value);
    };
    const keyOf = (node) => nodePathParts(node)[level - 2] || '';
    const currentKey = treeCurrentKey(source);
    const keys = treeSiblingKeys(level, source);
    const index = keys.indexOf(currentKey);
    const targetKey = keys[index + (direction === 'up' ? -1 : 1)];
    if (index < 0 || !targetKey) return;
    const currentNodes = state.nodes.filter((node) => parentMatch(node) && keyOf(node) === currentKey);
    const remaining = state.nodes.filter((node) => !(parentMatch(node) && keyOf(node) === currentKey));
    const targetPositions = [];
    remaining.forEach((node, position) => { if (parentMatch(node) && keyOf(node) === targetKey) targetPositions.push(position); });
    if (!targetPositions.length) return;
    const insertAt = direction === 'up' ? targetPositions[0] : targetPositions[targetPositions.length - 1] + 1;
    remaining.splice(insertAt, 0, ...currentNodes);
    state.nodes = remaining;
    renumberNodes();
    renderTree();
    renderTable();
    markDirty();
    toast(direction === 'up' ? '已上移节点' : '已下移节点');
  }

  // 五个操作按钮恒定展示；不可用的以 disabled 灰显，保证每一行按钮数量与对齐一致。
  function treeActionsHtml(level, source) {
    const attrs = `data-tree-level="${level}" data-tree-path="${escapeHtml(JSON.stringify(source.path || []))}" data-tree-id="${escapeHtml(source.id || '')}"`;
    const move = level === 1 ? { up: false, down: false } : treeMoveAvailability(level, source);
    const enabled = {
      add: level <= PATH_KEYS.length,
      edit: level > 1,
      delete: level > 1,
      up: move.up,
      down: move.down
    };
    const actions = [
      ['add', '添加子节点', 'icon-plus'],
      ['edit', '编辑节点', 'icon-edit'],
      ['up', '上移节点', 'icon-arrow-up'],
      ['down', '下移节点', 'icon-arrow-down'],
      ['delete', '删除节点', 'icon-trash']
    ];
    return `<span class="ac-tree-expand" aria-hidden="true"><svg class="ui-icon mini"><use href="#icon-chevron-left"></use></svg></span><span class="ac-tree-actions">${actions.map(([action, label, icon]) => {
      const ok = enabled[action];
      return `<button class="ac-tree-action${ok ? '' : ' is-disabled'}" type="button" data-tree-action="${action}" ${attrs} ${ok ? '' : 'disabled '}title="${label}" aria-label="${label}"><svg class="ui-icon mini"><use href="#${icon}"></use></svg></button>`;
    }).join('')}</span>`;
  }

  function openTreeActionModal(button) {
    const level = Number(button.dataset.treeLevel);
    const source = treeSourceFromButton(button);
    const mode = button.dataset.treeAction;
    state.treeAction = { mode, level, source };
    if (mode === 'delete') {
      $('#acTreeDeletePath').textContent = treeFullPath(source);
      $('#acTreeDeleteHint').textContent = source.id
        ? '删除后该节点移除；若父级因此已无其他子集，父级将作为末级节点保留并编号。'
        : '删除后仅清空该环节下的全部子集，本环节将作为末级节点保留并编号。';
      openModal('#acTreeDeleteModal');
      return;
    }
    const isAdd = mode === 'add';
    $('#acTreeActionTitle').textContent = isAdd ? '添加子节点' : '编辑节点';
    $('#acTreeActionHint').textContent = isAdd
      ? '将在当前节点下新增一个末级子节点，节点路径固定，仅需填写节点名称。'
      : '节点路径固定，仅可编辑节点名称。';
    // 路径展示到当前节点（即新子节点的父路径），比原来的父级路径再增加一级
    $('#acTreeActionPath').textContent = treeFullPath(source);
    $('#acTreeActionName').value = isAdd ? '' : treeActionName(source);
    syncSoloChainField(isAdd, level, source);
    $('#acTreeActionConfirm').textContent = isAdd ? '添加' : '保存';
    openModal('#acTreeActionModal');
    $('#acTreeActionName').focus();
  }

  // 新子节点插到当前节点子树末尾；根节点添加时排在所有节点之后
  function insertIndexFor(level, source) {
    const prefix = source.path || [];
    let index = state.nodes.length;
    state.nodes.forEach((node, position) => {
      if (treePathPrefix(node, prefix)) index = position + 1;
    });
    return index;
  }

  // 添加的是「当前选中节点的子节点」：新节点路径 = 当前节点完整路径 + 名称，并直接成为末级节点
  function addTreeChild(level, source, name) {
    const template = source.id ? state.nodes.find((node) => node.id === source.id) : null;
    const parts = [...(source.path || []), name];
    const node = ensureLeafLevel({
      id: '',
      l1: state.chain || '产业链',
      l2: parts[0] || '',
      l3: parts[1] || '',
      l4: parts[2] || '',
      l5: parts[3] || '',
      l6: parts[4] || '',
      name,
      type: template?.type || 'hardware',
      definition: '', include: '', exclude: '', sibling: '', identify: '', anchor: ''
    });
    state.nodes.splice(insertIndexFor(level, source), 0, node);
    renumberNodes();
  }

  function renameTreeNode(level, source, name) {
    const key = `l${level}`;
    const prefix = source.path || [];
    const isGroup = state.nodes.some((node) => {
      const parts = nodePathParts(node);
      return parts.length > prefix.length && prefix.every((value, index) => parts[index] === value);
    });
    state.nodes.forEach((node) => {
      const matched = source.id && !isGroup ? node.id === source.id : treePathPrefix(node, prefix);
      if (!matched) return;
      node[key] = name;
      ensureLeafLevel(node);
    });
  }

  // 改名/移动后，把「已取消单独上链」集合里以旧路径开头的键整体改到新路径
  function remapSoloOff(oldPath, newPath) {
    if (!oldPath || !oldPath.length) return;
    const set = soloOffSet();
    [...set].forEach((key) => {
      const parts = JSON.parse(key);
      if (parts.length < oldPath.length) return;
      if (!oldPath.every((value, index) => parts[index] === value)) return;
      set.delete(key);
      set.add(soloKey([...newPath, ...parts.slice(oldPath.length)]));
    });
  }

  /* 「单独上链」勾选项的显示规则：
   *   除产业链名称（根节点）外一律默认勾选。
   *   - 添加子节点 / 编辑末级节点：末级环节必然上链，勾选并禁用；
   *   - 编辑分组节点：默认勾选、可自由取消，取消后该分组只作层级容器、不占编号。 */
  function syncSoloChainField(isAdd, level, source) {
    const wrap = $('#acTreeSoloWrap');
    const box = $('#acTreeSoloChain');
    const hint = $('#acTreeSoloHint');
    if (!wrap || !box || !hint) return;
    const isGroup = !isAdd && state.nodes.some((node) => {
      const parts = nodePathParts(node);
      const prefix = source.path || [];
      return parts.length > prefix.length && prefix.every((value, index) => parts[index] === value);
    });
    if (isAdd || !isGroup) {
      wrap.hidden = false;
      wrap.classList.add('is-locked');
      box.checked = true;
      box.disabled = true;
      box.dataset.locked = '1';
      hint.textContent = '末端环节默认上链，不可取消';
      return;
    }
    wrap.hidden = false;
    wrap.classList.remove('is-locked');
    box.disabled = false;
    delete box.dataset.locked;
    box.checked = isSoloChainOn(source.path || []);
    hint.textContent = '该分组自身作为一个环节参与编号与导出，取消后仅作为层级分类';
  }

  // 分组节点的「单独上链」勾选变更：勾上移出取消集合，取消则把该分组路径记入取消集合
  function syncSoloChain(level, source, checked) {
    const prefix = source.path || [];
    if (!prefix.length) return;
    if (checked) {
      soloOffSet().delete(soloKey(prefix));
      return;
    }
    soloOffSet().add(soloKey(prefix));
  }

  function confirmTreeAction() {
    const action = state.treeAction;
    if (!action || !action.mode || action.mode === 'delete') return;
    const name = $('#acTreeActionName').value.trim();
    if (!name) { toast('请输入节点名称'); return; }
    const targetPath = action.mode === 'add'
      ? [...(action.source.path || []), name]
      : [...(action.source.path || []).slice(0, -1), name];
    if (action.mode === 'add') addTreeChild(action.level, action.source, name);
    else {
      // 改名会同时改掉分组自身记录与「已取消」集合里的路径，先把取消项整体迁到新路径，再改名、再写入本次勾选结果
      const box = $('#acTreeSoloChain');
      const oldPath = action.source.path || [];
      const nextPath = [...oldPath.slice(0, -1), name];
      remapSoloOff(oldPath, nextPath);
      renameTreeNode(action.level, action.source, name);
      if (box && !box.dataset.locked) syncSoloChain(action.level, { ...action.source, path: nextPath }, box.checked);
    }
    renumberNodes();
    closeModal('#acTreeActionModal');
    state.treeAction = null;
    renderTree();
    renderTable();
    // 节点增删/改名会改变图谱分组结构（含分组「单独上链」角标），一并重绘
    renderEmbeddedGraph();
    markDirty();
    requestAnimationFrame(() => highlightTreeNode(targetPath));
    toast(action.mode === 'add' ? '已添加子节点' : '节点名称已更新');
  }

  // 删除后的父级保底：除图谱名称（根节点）外，任何层级的环节都可以单独作为末级节点存在。
  // 因此某环节的全部子集被删除后，该环节不能随之消失，而要降级为末级节点并参与 N00x 编号。
  function hasNodesUnder(prefix) {
    if (!prefix.length) return state.nodes.length > 0;
    return state.nodes.some((node) => treePathPrefix(node, prefix));
  }

  function insertPathLeaf(path, index, template) {
    if (!path.length || path.length > PATH_KEYS.length) return false;
    const node = ensureLeafLevel({
      id: '',
      l1: state.chain || '产业链',
      l2: path[0] || '',
      l3: path[1] || '',
      l4: path[2] || '',
      l5: path[3] || '',
      l6: path[4] || '',
      name: path[path.length - 1] || '',
      type: template?.type || 'hardware',
      definition: '', include: '', exclude: '', sibling: '', identify: '', anchor: ''
    });
    state.nodes.splice(Math.min(index, state.nodes.length), 0, node);
    return true;
  }

  function confirmTreeDelete() {
    const action = state.treeAction;
    if (!action || action.mode !== 'delete') return;
    const { source } = action;
    const prefix = source.path || [];
    const kept = [];
    let insertAt = state.nodes.length;
    let template = null;
    let removed = false;
    state.nodes.forEach((node, position) => {
      const matched = source.id ? node.id === source.id : treePathPrefix(node, prefix);
      if (!matched) { kept.push(node); return; }
      if (!removed) {
        insertAt = position;
        template = node;
        removed = true;
      }
    });
    state.nodes = kept;
    /* 删除后的父级保底：除产业链名称（根节点）外，任何层级的环节都可以单独作为末级节点存在，
     * 因此某环节的全部子集被删除后，该环节不能随之消失，而要降级为末级节点并参与 N00x 编号。
     * 删除末级节点时保底它的父路径；删除分组行时保底该分组自身路径（只清空子集、分组降级为末级保留）。
     * !hasNodesUnder(parentPath)：删除后该路径若已无任何节点，才需要补一条，
     * 否则会与「分组自身记录」重复（默认全部分组都单独上链，父路径通常已有自己的记录）。 */
    const parentPath = source.id ? (template ? nodePathParts(template).slice(0, -1) : []) : prefix;
    const promoted = Boolean(removed && parentPath.length && !hasNodesUnder(parentPath) && insertPathLeaf(parentPath, insertAt, template));
    renumberNodes();
    closeModal('#acTreeDeleteModal');
    state.treeAction = null;
    renderTree();
    renderTable();
    renderEmbeddedGraph();
    markDirty();
    toast(promoted ? '已删除子集，该环节已作为末级节点保留' : '节点已删除');
  }

  function highlightTreeNode(path) {
    const target = $$('[data-tree-row-path]', $('#acTree')).find((row) => {
      try { return JSON.stringify(JSON.parse(row.dataset.treeRowPath)) === JSON.stringify(path); } catch (_) { return false; }
    });
    if (!target) return;
    target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    target.classList.remove('ac-tree-row-highlight');
    void target.offsetWidth;
    target.classList.add('ac-tree-row-highlight');
    window.setTimeout(() => target.classList.remove('ac-tree-row-highlight'), 1800);
  }

  // 层级树按节点实际路径递归展开：含子节点的是分组行（不编号），路径终止处是末级节点（带 N00x 编号）。
  // 末级节点可以停在产业链名称之外的任意层级。
  function renderTree() {
    const caret = (key, collapsed) => `<button class="ac-tree-caret ${collapsed ? 'collapsed' : ''}" type="button" data-tree-key="${escapeHtml(key)}" aria-label="${collapsed ? '展开' : '收起'}"><svg class="ui-icon mini"><use href="#icon-chevron-down"></use></svg></button>`;
    const tree = new Map();
    state.nodes.forEach((node) => {
      const parts = nodePathParts(node);
      let cursor = tree;
      parts.forEach((part, index) => {
        const label = part || '未命名环节';
        if (!cursor.has(label)) cursor.set(label, { children: new Map(), leaves: [] });
        const entry = cursor.get(label);
        if (index === parts.length - 1) entry.leaves.push(node);
        cursor = entry.children;
      });
    });
    const walk = (map, level, parentPath) => {
      let html = '';
      map.forEach((entry, name) => {
        const path = [...parentPath, name];
        const source = { path };
        const key = `l${level}:${path.join(':')}`;
        const collapsed = state.collapsed.has(key);
        if (entry.children.size) {
          // 分组自身开了「单独上链」时，在分组行名称前显示它自己的编号（不再另起一行，避免同名重复）
          const solo = soloChainRecordFor(path);
          const soloId = solo ? `<span class="ac-node-id">${escapeHtml(solo.id)}</span>` : '';
          const title = level === 2 ? `<b>${escapeHtml(name)}</b>` : `<span>${escapeHtml(name)}</span>`;
          html += `<div class="ac-tree-row" data-tree-row-path="${escapeHtml(JSON.stringify(path))}">${caret(key, collapsed)}${soloId}${title}${treeActionsHtml(level, source)}</div>`;
        } else {
          entry.leaves.forEach((node) => {
            const leafSource = { path, id: node.id };
            html += `<div class="ac-tree-row" data-tree-row-path="${escapeHtml(JSON.stringify(path))}"><span class="ac-tree-caret placeholder"></span><span class="ac-node-id">${escapeHtml(node.id)}</span><span>${escapeHtml(nodeDisplayName(node) || '未命名节点')}</span>${treeActionsHtml(level, leafSource)}</div>`;
          });
        }
        if (entry.children.size) {
          // inner 包裹层配合 grid-template-rows 过渡，让展开/折叠与箭头旋转同步
          html += `<div class="ac-tree-children ${collapsed ? 'hidden' : ''}" data-tree-children="${escapeHtml(key)}"><div class="ac-tree-children-inner">${walk(entry.children, level + 1, path)}</div></div>`;
        }
      });
      return html;
    };
    // 根节点也展示五个按钮，仅「添加子节点」可用，其余灰显
    const rootActions = treeActionsHtml(1, { path: [], id: '' });
    $('#acTree').innerHTML = `<div class="ac-tree-row root"><span class="ac-tree-caret placeholder"></span>${escapeHtml(state.chain || '产业链')}<span class="ac-node-id">（${state.nodes.length} 个节点）</span>${rootActions}</div><div class="ac-tree-children"><div class="ac-tree-children-inner">${walk(tree, 2, [])}</div></div>`;
  }

  function renderTable() {
    $('#acNodeRows').innerHTML = state.nodes.map((node) => `<tr data-node-id="${escapeHtml(node.id)}"><td class="ac-id">${escapeHtml(node.id)}</td>${NODE_FIELDS.map((field) => {
      if (field.key === 'type') {
        return `<td><select class="ac-type-select" data-field="type" data-node-id="${escapeHtml(node.id)}">${Object.entries(NODE_TYPE_LABEL).map(([value, label]) => `<option value="${value}" ${node.type === value ? 'selected' : ''}>${label}</option>`).join('')}</select></td>`;
      }
      return `<td contenteditable="true" spellcheck="false" data-field="${field.key}" title="${escapeHtml(node[field.key] || '')}">${escapeHtml(node[field.key] || '')}</td>`;
    }).join('')}<td><button class="ac-row-del" type="button" data-del-id="${escapeHtml(node.id)}" aria-label="删除该节点">删除</button></td></tr>`).join('');
    $('#acNodeCount').textContent = `${state.nodes.length} 个节点`;
  }

  function renderGraph() {
    $('#acGraphTitle').textContent = `${state.chain || '产业链'}图谱`;
    $('#acGraphMeta').textContent = `基于研报 v${state.reportVersion} 与 ${state.sources.length} 份引用信源生成 · 请人工确认`;
    $('#acGraphVersion').textContent = `v${state.graphVersion || 1}`;
    renderTree();
    renderTable();
    setGraphTab(state.graphTab);
  }

  function setGraphTab(tab) {
    state.graphTab = tab;
    $('#acTreeToolbar').hidden = tab !== 'tree';
    $('#acTableToolbar').hidden = tab !== 'table';
    $('#acTreePanel').classList.toggle('active', tab === 'tree');
    $('#acTreePanel').hidden = tab !== 'tree';
    $('#acTablePanel').classList.toggle('active', tab === 'table');
    $('#acTablePanel').hidden = tab !== 'table';
    if (tab === 'tree') $('#acAiPopover').hidden = true;
  }

  function syncSaveButton() {
    const button = $('#acSaveNodes');
    if (!button) return;
    button.disabled = !state.dirty;
    button.classList.toggle('is-active', state.dirty);
  }

  function markDirty() {
    state.dirty = true;
    syncSaveButton();
  }

  function clearDirty() {
    state.dirty = false;
    syncSaveButton();
  }

  // 新建任务：清空当前工作区（保留已保存任务列表），所有录入项与面板回到初始状态
  function resetTaskWorkspace() {
    state.activeTaskId = '';
    state.chain = '';
    state.requirement = '';
    state.reportVersion = 0;
    state.reportTime = '';
    state.sources = [];
    state.nodes = [];
    state.soloOff = new Set();
    state.graphVersion = 0;
    state.chatBusy = false;
    state.graphTab = 'tree';
    state.collapsed.clear();
    state.chatFiles = [];
    state.personalFiles = [];
    state.optMode = 'auto';
    state.mapCollapsed.clear();
    state.mapColCollapsed.clear();
    state.selectedNodeId = '';
    state.drawerNodeId = '';
    state.treeAction = null;
    clearDirty();

    if (mapView.fullscreen) setMapFullscreen(false);
    closeNodeDrawer();
    ['#acOptModal', '#acTreeActionModal', '#acTreeDeleteModal', '#acConfirmModal', '#acReportModal', '#acPersonalPreviewModal', '#acSourcePreviewModal'].forEach(closeModal);
    revokePreviewUrl();

    $('#acChainInput').value = '';
    $('#acRequirementInput').value = '';
    $('#acPersonalFile').value = '';
    $('#acChatMessages').innerHTML = '';
    renderChatFiles();
    renderPersonalFiles();
    savePersonalFiles();

    $('#acReportTitle').textContent = '产业链研究报告';
    $('#acReportVersion').textContent = 'v1';
    $('#acReportMeta').textContent = '基于信源库自动生成 · 只读';
    $('#acReportDoc').innerHTML = '';
    $('#acSourceCount').textContent = '0 份';
    $('#acSourceList').innerHTML = '';
    $('#acChatPanel').hidden = false;
    $('#acSourcePanel').hidden = true;
    $$('[data-aside-tab]').forEach((button, index) => button.classList.toggle('active', index === 0));

    $('#acGraphTitle').textContent = '产业链图谱';
    $('#acGraphVersion').textContent = 'v1';
    $('#acGraphMeta').textContent = '基于最新研报与引用信源生成 · 请人工确认';
    setGraphTab('tree');
    renderTree();
    renderTable();
    renderEmbeddedGraph();
    $('#acMapSearch').value = '';
    $('#acMapSearchStatus').textContent = '';
    mapView.minimapOpen = true;
    syncMapView();

    $('#acAiPromptInput').value = '';
    $('#acOptProblem').value = '';
    $('#acOptExpect').value = '';
    $('#acAiPopover').hidden = true;
    $$('[data-opt-mode]').forEach((button) => button.classList.remove('active'));

    $('#acTaskRunning').hidden = true;
    $('#acTaskComplete').hidden = true;
    renderTaskList();
  }

  function addNode(values) {
    const node = {
      id: `N${String(state.nodes.length + 1).padStart(3, '0')}`,
      l1: state.chain, l2: '', l3: '', l4: '', l5: '', leafLabel: '', name: '',
      anchor: '', type: 'hardware',
      definition: '', include: '', exclude: '', sibling: '', identify: ''
    };
    Object.assign(node, values || {});
    ensureLeafLevel(node);
    state.nodes.push(node);
    return node;
  }

  function applyOptimization(text) {
    const changes = [];
    if (has(text, ['精简', '删除', '去重', '重复'])) {
      const seen = new Set();
      const before = state.nodes.length;
      state.nodes = state.nodes.filter((node) => {
        const key = `${node.l2}|${node.l3}|${node.l4}|${node.l5}`;
        if (seen.has(key) || /其他节点|待补充/.test(node.l5 || node.l4)) return false;
        seen.add(key);
        return true;
      });
      renumberNodes();
      changes.push(`精简去重 ${before - state.nodes.length} 个节点`);
    }
    if (has(text, ['上游', '零部件', '核心部件'])) {
      addNode({ l2: '上游', l3: '核心零部件', l4: '精密传动', l5: '行星滚柱丝杠', name: '行星滚柱丝杠', anchor: '精密传动部件' });
      addNode({ l2: '上游', l3: '核心零部件', l4: '传感器', l5: '触觉传感器', name: '触觉传感器', anchor: '力觉/触觉感知' });
      changes.push('补充 2 个上游零部件节点');
    } else if (has(text, ['下游', '场景', '应用', '运营'])) {
      addNode({ l2: '下游', l3: '系统集成', l4: '汽车产线集成', l5: '总装产线集成', name: '总装产线集成', anchor: '汽车制造场景' });
      addNode({ l2: '下游', l3: '运营服务', l4: '培训服务', l5: '操作培训与认证', name: '操作培训与认证', anchor: '售后服务体系' });
      changes.push('补充 2 个下游场景节点');
    }
    if (has(text, ['锚点', '企业', '厂商', '区域'])) {
      state.nodes.forEach((node) => { if (!node.anchor) node.anchor = '待补充锚点'; });
      changes.push('补齐缺失锚点');
    }
    if (changes.length === 0) {
      state.nodes.forEach((node) => { node.l2 = String(node.l2).replace(/\s*·\s*/g, '·').trim(); });
      addNode({ l2: 'AI', l3: '优化建议', l4: '待人工确认', l5: '新增建议节点', name: '新增建议节点', anchor: '由 AI 优化提示词生成' });
      changes.push('标准化层级命名并新增 1 个建议节点');
    }
    renumberNodes();
    renderTable();
    renderTree();
    markDirty();
    return `AI 已完成优化：${changes.join('、')}。`;
  }

  function openModal(id) {
    $(id).hidden = false;
    if (id === '#acReportModal') document.body.classList.add('ac-drawer-open');
    syncOverlayLayer();
  }
  function closeModal(id) {
    $(id).hidden = true;
    if (id === '#acReportModal') document.body.classList.remove('ac-drawer-open');
    syncOverlayLayer();
  }

  // 智能上链的弹层打开时，把右下角咨询浮窗压到弹层下方，避免遮挡弹窗内容
  function syncOverlayLayer() {
    const opened = $$('.ac-modal-backdrop, .ac-node-drawer-backdrop, .ac-report-drawer-backdrop').some((layer) => !layer.hidden);
    document.body.classList.toggle('ac-overlay-open', opened);
  }

  function exportNodes() {
    if (!requireFrontPerm('fa-chain', 'AI 图谱导出')) return;
    if (!state.nodes.length) { toast('暂无可导出的节点'); return; }
    if (!window.WuduXlsx?.download) { toast('导出组件未加载'); return; }
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const chain = state.chain || '产业链';
    // 每个节点编号单独一行，一级至七级依次展示该编号节点的完整路径。
    const rows = [...state.nodes]
      .sort((a, b) => a.id.localeCompare(b.id, 'zh-CN', { numeric: true }))
      .map((node) => {
        const levels = [node.l1, node.l2, node.l3, node.l4, node.l5, node.l6, node.l7]
          .map((value) => String(value || '').trim());
        const nodeName = [...levels].reverse().find(Boolean) || nodeDisplayName(node);
        return [node.id, ...levels, nodeName];
      });
    window.WuduXlsx.download(`${chain}-产业链图谱-${stamp}.xlsx`, [
      {
        name: '图谱节点',
        header: ['节点ID', '一级', '二级', '三级', '四级', '五级', '六级', '七级', '节点名'],
        rows,
        widths: [10, 24, 20, 20, 20, 20, 20, 20, 24]
      }
    ]);
    toast('已导出节点路径 Excel');
  }

  function submitTask() {
    $('#acConfirmList').innerHTML = `<div><dt>关联研报</dt><dd>《${escapeHtml(state.chain)}研究报告》v${state.reportVersion}</dd></div><div><dt>引用信源</dt><dd>${state.sources.length} 份</dd></div><div><dt>图谱节点</dt><dd>${state.nodes.length} 个</dd></div><div><dt>提交时间</dt><dd>${formatNow()}</dd></div>`;
    openModal('#acConfirmModal');
  }

  // 任务处理中的阶段链：与加载页同款进度点样式
  const TASK_STEPS = ['校验图谱节点与口径', '生成各环节打标规则', '写入企业归属与锚点', '同步至产业链图谱'];
  const TASK_STEP_HINTS = [
    '正在校验图谱节点与环节口径，确认可下发的任务范围…',
    '正在按环节口径生成打标签规则，逐个环节写入判定条件…',
    '正在把企业主体与企业归属关系写入对应节点锚点…',
    '正在将生成结果同步至产业链图谱，请稍候…'
  ];

  function renderTaskSteps(progress) {
    const list = $('#acTaskSteps');
    if (!list) return;
    if (!list.children.length) list.innerHTML = TASK_STEPS.map((label) => `<li>${label}</li>`).join('');
    const activeIndex = Math.min(TASK_STEPS.length - 1, Math.floor(progress / (100 / TASK_STEPS.length)));
    [...list.children].forEach((li, index) => {
      li.classList.toggle('done', index < activeIndex || progress >= 100);
      li.classList.toggle('active', index === activeIndex && progress < 100);
    });
    const nowEl = $('#acTaskNowText');
    if (nowEl) nowEl.textContent = progress >= 100 ? '任务已完成，图谱已同步。' : TASK_STEP_HINTS[activeIndex];
  }

  function confirmTask() {
    closeModal('#acConfirmModal');
    const draft = draftTask();
    const id = draft ? draft.id : ($('#acConfirmModal').dataset.taskId || `RW-${Date.now()}`);
    const task = draft || { id };
    Object.assign(task, {
      name: state.chain,
      time: draft ? task.time : formatNow(),
      status: '生成中',
      stage: 'task',
      snapshot: buildSnapshot()
    });
    if (!draft) state.tasks.unshift(task);
    state.activeTaskId = id;
    renderTaskList();
    $('#acTaskId').textContent = id;
    $('#acTaskTitle').textContent = `${state.chain}打标规则生成任务`;
    $('#acTaskTime').textContent = task.time;
    const headReport = $('#acTaskHeadReport');
    if (headReport) headReport.textContent = `研报 v${state.reportVersion}`;
    $('#acTaskBar').style.width = '0%';
    $('#acTaskPercent').textContent = '0';
    $('#acTaskStatus').textContent = '任务处理中…';
    renderTaskSteps(0);
    setTaskTab('report');
    renderTaskPanels(task);
    $('#acTaskRunning').hidden = false;
    $('#acTaskComplete').hidden = true;
    showStage('task');
    let progress = 0;
    const timer = setInterval(() => {
      progress = Math.min(100, progress + 5);
      $('#acTaskBar').style.width = `${progress}%`;
      $('#acTaskPercent').textContent = String(progress);
      renderTaskSteps(progress);
      if (progress === 100) {
        clearInterval(timer);
        task.status = '已完成';
        renderTaskList();
        $('#acTaskStatus').textContent = '任务已完成，图谱已生成';
        setTimeout(() => {
          $('#acTaskRunning').hidden = true;
          $('#acTaskComplete').hidden = false;
          renderTaskCompleted();
        }, 420);
      }
    }, 180);
  }

  function renderTaskCompleted() {
    const task = state.tasks.find((item) => item.id === state.activeTaskId) || state.tasks[0];
    if (!task) return;
    $('#acDoneTitle').textContent = `${task.name}打标规则生成任务`;
    $('#acDoneId').textContent = task.id;
    $('#acDoneTime').textContent = task.time;
    renderDoneSummary();
    renderEmbeddedGraph();
    // 换了任务/图谱，整链企业清单需按最新节点重建，并回到默认的「产业图谱」页签
    state.chainCompanies = makeChainCompanies();
    state.chainPage = 1;
    state.chainFilter = {};
    state.chainNodeExpanded.clear();
    state.chainNodeKeyword = '';
    const search = $('#acChainSearch');
    if (search) search.value = '';
    setDoneTab('graph');
  }

  // 打开指定任务快照对应的研报（任务完成页与加载页均可复用）
  function openReportForTask(task) {
    if (!task) return;
    const snapshot = task.snapshot || {};
    const chain = snapshot.chain || state.chain || task.name;
    const requirement = snapshot.requirement || state.requirement || '';
    const version = snapshot.reportVersion || state.reportVersion || 1;
    const sources = snapshot.sources || state.sources || makeSources(chain, requirement, version);
    const time = snapshot.reportTime || state.reportTime || task.time || '';
    $('#acReportModalTitleText').textContent = `${chain}研究报告`;
    $('#acReportModalVersion').textContent = `v${version}`;
    $('#acReportModalMeta').textContent = reportMetaLine(time, sources);
    $('#acReportModalBody').innerHTML = buildReportHtml(chain, requirement, version, sources);
    $('#acReportModalBody').scrollTop = 0;
    openModal('#acReportModal');
  }

  function openTaskReport() {
    const task = state.tasks.find((item) => item.id === state.activeTaskId) || state.tasks[0];
    openReportForTask(task);
  }

  const MAP_ORDER = ['上游', '中游', '下游', '运营', '支撑'];
  const MAP_TONES = ['blue', 'teal', 'amber', 'coral', 'violet']; // 与产业图谱模块的 .stage-column 配色一致
  const MAP_MIN_COL = 132;   // 单列最小宽度，避免列被压得过窄；不设上限，列少时均分铺满

  // 末级节点下的「节点ID + 节点名」编号行；l6 已作为路径层级，不再重复展开
  function deepNodeNames(node) {
    return [node.leafLabel || leafName(node.id, nodeDisplayName(node))].filter(Boolean);
  }

  function renderDeepLeaves(names, nodeId, selected, index = 0) {
    if (index >= names.length) return '';
    const active = selected ? ' selected' : '';
    return `<div class="ac-map-deep"><button class="ac-map-leaf ac-map-leaf-deep${active}" type="button" data-node-id="${escapeHtml(nodeId)}" title="${escapeHtml(names[index])}"><span class="ac-map-leaf-dot"></span><span>${escapeHtml(names[index])}</span></button>${renderDeepLeaves(names, nodeId, selected, index + 1)}</div>`;
  }

  function renderEmbeddedGraph() {
    // 与层级树保持一致：一级为产业链，二级为上游/中游/下游列，其余路径逐级展开。
    // 分组由完整路径派生，只有真正的末级节点渲染为可点击环节，不再额外追加编号行。
    // 「单独上链」的分组自身也有一条节点记录，但它已经是分组行，不能再算作末级环节，
    // 否则列头「N 类」会把分组自身重复计进去（分组不是「类」，它下面挂的才是）。
    const allParts = state.nodes.map((node) => nodePathParts(node));
    const isGroupPath = (parts) => allParts.some((other) => other.length > parts.length && parts.every((value, index) => other[index] === value));
    const sections = new Map();
    state.nodes.forEach((node) => {
      const parts = nodePathParts(node);
      const section = parts[0] || '其他';
      if (!sections.has(section)) sections.set(section, new Map());
      let cursor = sections.get(section);
      parts.slice(1).forEach((part, index) => {
        if (!cursor.has(part)) cursor.set(part, { children: new Map(), leaves: [] });
        const entry = cursor.get(part);
        if (index === parts.length - 2 && !isGroupPath(parts)) entry.leaves.push(node);
        cursor = entry.children;
      });
    });
    const columns = MAP_ORDER.filter((key) => sections.has(key));
    [...sections.keys()].filter((key) => !MAP_ORDER.includes(key)).forEach((key) => columns.push(key));
    if (!state.nodes.some((node) => node.id === state.selectedNodeId)) state.selectedNodeId = '';

    const columnsHtml = columns.map((section, columnIndex) => {
      const subGroups = sections.get(section);
      const countLeaves = (map) => [...map.values()].reduce((sum, entry) => sum + countLeaves(entry.children) + entry.leaves.length, 0);
      const total = countLeaves(subGroups);
      const tone = MAP_TONES[columnIndex % MAP_TONES.length];
      const colCollapsed = state.mapColCollapsed.has(section);
      const renderGroup = (map, parentPath = []) => [...map.entries()].map(([name, entry]) => {
        const path = [...parentPath, name];
        const key = `${section}::${path.join('/')}`;
        const collapsed = colCollapsed || state.mapCollapsed.has(key);
        if (!entry.children.size) {
          return entry.leaves.map((node) => {
            const ruleState = nodeRuleState(node);
            const stateClass = ruleState === '处理中' ? ' is-rule-changing' : ruleState === '已生效' ? ' is-rule-done' : '';
            const badge = ruleState ? `<em class="ac-map-leaf-badge">${ruleState === '处理中' ? '变更中' : '已生效'}</em>` : '';
            return `<div class="ac-map-branch"><button class="ac-map-leaf ac-map-leaf-l3${stateClass}" type="button" data-node-id="${escapeHtml(node.id)}" title="${escapeHtml(node.anchor || nodeDisplayName(node) || '')}"><span class="ac-map-leaf-dot"></span><span>${escapeHtml(nodeDisplayName(node) || '未命名节点')}</span>${badge}</button></div>`;
          }).join('');
        }
        // 分组行也要带口径变更标识：分组自身「单独上链」时也是一条环节记录，改口径后与末级环节一样要有徽标。
        // 已被取消单独上链的分组没有自身记录（soloChainRecordFor 返回 null），只作层级容器，故不显示。
        const soloRecord = soloChainRecordFor([section, ...path]);
        const groupRuleState = soloRecord ? nodeRuleState(soloRecord) : '';
        const groupStateClass = groupRuleState === '处理中' ? ' is-rule-changing' : groupRuleState === '已生效' ? ' is-rule-done' : '';
        const groupBadge = groupRuleState ? `<em class="ac-map-leaf-badge">${groupRuleState === '处理中' ? '变更中' : '已生效'}</em>` : '';
        return `<article class="${parentPath.length ? 'ac-map-subgroup' : 'node-card ac-map-group'}"><div class="ac-map-group-head"><button class="ac-map-group-name${groupStateClass}" type="button" data-map-node="${escapeHtml(key)}" title="查看「${escapeHtml(name)}」上链企业清单"><span class="ac-map-group-dot"></span><b><span class="ac-map-group-text">${escapeHtml(name)}</span>${groupBadge}</b></button><button class="ac-map-caret-btn" type="button" data-map-group="${escapeHtml(key)}" aria-expanded="${!collapsed}" title="${collapsed ? '展开' : '收起'}" aria-label="${collapsed ? '展开' : '收起'}${escapeHtml(name)}"><span class="ac-map-caret ${collapsed ? 'collapsed' : ''}"><svg class="ui-icon mini"><use href="#icon-chevron-down"></use></svg></span></button></div><div class="ac-map-children ${collapsed ? 'hidden' : ''}" data-map-children="${escapeHtml(key)}">${renderGroup(entry.children, path)}</div></article>`;
      }).join('');
      const groupsHtml = renderGroup(subGroups);
      return `<div class="stage-column ${tone}${colCollapsed ? ' map-col-compact' : ''}" data-map-col-wrap="${escapeHtml(section)}"><div class="stage-heading"><div><span>${String(columnIndex + 1).padStart(2, '0')}</span><strong>${escapeHtml(section)}</strong></div><b class="stage-count">${total} 类<button class="stage-toggle" type="button" data-map-col="${escapeHtml(section)}" aria-expanded="${!colCollapsed}" aria-label="${colCollapsed ? '展开' : '折叠'}${escapeHtml(section)}全部环节" title="${colCollapsed ? '展开' : '折叠'}本阶段全部环节"><svg class="ui-icon mini"><use href="#icon-chevron-down"></use></svg></button></b></div><div class="node-list">${groupsHtml}</div></div>`;
    }).join('');

    $('#acMapScroll').innerHTML = `<div class="ac-map-canvas" id="acMapCanvas"><div class="ac-map-columns" style="--map-cols:${columns.length}">${columnsHtml}</div></div>`;
    const foot = $('#acMapFoot');
    if (foot) foot.innerHTML = `<span><svg class="ui-icon tiny"><use href="#icon-link"></use></svg><b>${state.nodes.length}</b> 个细分环节</span><span><svg class="ui-icon tiny"><use href="#icon-building"></use></svg>上链企业 <b>2,041</b> 家</span><span>数据更新日期：2026-12-03</span>`;
    $$('#acMapScroll .ac-map-leaf').forEach((button) => button.addEventListener('click', () => openNodeDrawer(button.dataset.nodeId)));
    $$('#acMapScroll [data-map-group]').forEach((button) => button.addEventListener('click', () => {
      const key = button.dataset.mapGroup;
      const columnKey = button.closest('.stage-column')?.dataset.mapColWrap;
      // 整列收起时点击某个环节的箭头：展开该列并单独展开这个环节
      if (columnKey && state.mapColCollapsed.has(columnKey)) {
        state.mapColCollapsed.delete(columnKey);
        state.mapCollapsed.delete(key);
        renderEmbeddedGraph();
        return;
      }
      const collapsed = !state.mapCollapsed.has(key);
      if (collapsed) state.mapCollapsed.add(key); else state.mapCollapsed.delete(key);
      const head = button.closest('.ac-map-group-head');
      const panel = head?.parentElement?.querySelector('.ac-map-children');
      const caret = button.querySelector('.ac-map-caret');
      if (panel) panel.classList.toggle('hidden', collapsed);
      if (caret) caret.classList.toggle('collapsed', collapsed);
      button.setAttribute('aria-expanded', String(!collapsed));
      button.title = collapsed ? '展开' : '收起';
      syncMapView();
    }));
    // 非末级环节：点名称看该分支下的上链企业清单（只读，不含口径变更入口）
    $$('#acMapScroll [data-map-node]').forEach((button) => button.addEventListener('click', () => openBranchDrawer(button.dataset.mapNode)));
    function openBranchDrawer(groupKey) {
      const columnKey = groupKey.split('::')[0];
      const column = [...document.querySelectorAll('#acMapScroll .stage-column')].find((col) => col.dataset.mapColWrap === columnKey);
      const prefix = groupKey.slice(columnKey.length + 2);
      if (!column || !prefix) return;
      const leaves = [...column.querySelectorAll('.ac-map-leaf')].filter((leaf) => leaf.dataset.nodeId);
      const hitIds = leaves.filter((leaf) => {
        const node = state.nodes.find((item) => item.id === leaf.dataset.nodeId);
        return node && nodePathParts(node).slice(1).join('/').startsWith(prefix);
      }).map((leaf) => leaf.dataset.nodeId);
      if (!hitIds.length) return;
      const branchPath = prefix.split('/');
      // 标题只放当前环节名，完整层级放在副标题
      openNodeDrawer(hitIds[0], { groupKey, groupLabel: branchPath[branchPath.length - 1], groupPath: branchPath });
    }
    $$('#acMapScroll [data-map-col]').forEach((button) => button.addEventListener('click', () => {
      const key = button.dataset.mapCol;
      const collapsed = !state.mapColCollapsed.has(key);
      if (collapsed) state.mapColCollapsed.add(key); else state.mapColCollapsed.delete(key);
      // 整列折叠不是隐藏节点，而是把该列所有环节卡收成紧凑列表
      renderEmbeddedGraph();
    }));
    applyMapSearch();
    syncMapView();
  }

  // 搜索高亮：命中的节点标记 highlighted，并在搜索条右侧显示命中数
  function applyMapSearch() {
    const input = $('#acMapSearch');
    const keyword = (input?.value || '').trim().toLowerCase();
    let hits = 0;
    $$('#acMapScroll .ac-map-leaf').forEach((leaf) => {
      const text = (leaf.textContent || '').toLowerCase();
      const hit = Boolean(keyword) && text.includes(keyword);
      leaf.classList.toggle('highlighted', hit);
      if (hit) hits += 1;
    });
    const status = $('#acMapSearchStatus');
    if (status) status.textContent = keyword ? (hits ? `命中 ${hits} 个环节` : '未命中相关环节') : '';
  }

  /* ============ 节点详情抽屉：点击图谱节点后展示「细分环节介绍 + 上链企业清单」 ============ */
  const DRAWER_REGIONS = ['江苏苏州', '广东深圳', '浙江台州', '上海浦东', '安徽芜湖', '北京海淀', '广东东莞', '浙江杭州', '江苏无锡', '山东潍坊'];
  const DRAWER_DISTRICTS = ['工业园区', '高新区', '经开区', '滨江区', '浦东新区'];
  const DRAWER_HONORS = ['高新技术企业', '专精特新', '专精特新小巨人', '制造业单项冠军', '科技型中小企业'];
  const DRAWER_SURNAMES = ['陈', '王', '李', '张', '刘', '周', '吴', '徐'];

  // 上链企业池：60 家，支撑「每页 20 条 × 3 页」的列表
  const DRAWER_COMPANY_NAMES = [
    '绿的谐波', '双环传动', '中大力德', '秦川机床', '精锻科技', '大族精密', '华中数控', '埃斯顿', '埃夫特', '新时达',
    '拓斯达', '汇川技术', '禾川科技', '雷赛智能', '步科电气', '信捷电气', '英威腾', '蓝海华腾', '鸣志电器', '微光股份',
    '奥比中光', '华捷艾米', '舜宇智能', '汉威科技', '柯力传感', '八方股份', '汉宇集团', '江苏雷利', '兆威机电', '兆龙互联',
    '均胜电子', '三花智控', '拓普集团', '银轮股份', '中航光电', '航天电器', '立讯精密', '长盈精密', '领益智造', '胜利精密',
    '巨轮智能', '智慧松德', '博实股份', '楚天科技', '新松机器人', '科大智能', '三丰智能', '华昌达', '天奇股份', '五洋停车',
    '上海机电', '广日股份', '康力电梯', '汇顶科技', '韦尔股份', '兆易创新', '中颖电子', '全志科技', '睿创微纳', '睿能科技'
  ];
  const DRAWER_BIZ_TEMPLATES = [
    '精密零部件研发制造', '运动控制系统与驱动', '整机装配与产线集成', '传感与视觉方案', '专用装备与工艺开发',
    '电控模块与嵌入式软件', '结构件精密加工', '传动部件与模组'
  ];

  function makeDrawerCompanies(node) {
    const nodeName = nodeDisplayName(node) || '该环节';
    // 口径变更生效后，按新的 ruleAt 重新生成企业池，体现「重新上链后企业清单更新」
    const hash = [...String(node.id)].reduce((sum, char) => sum + char.charCodeAt(0), 0) + (Number(node.ruleAt) || 0) % 997;
    return DRAWER_COMPANY_NAMES.map((name, index) => companyRecord(name, hash + index, nodeName));
  }

  // 单条企业记录：环节清单与整链清单共用同一套字段生成规则，保证两处展示内容一致
  function companyRecord(name, seed, nodeName) {
    const region = DRAWER_REGIONS[seed % DRAWER_REGIONS.length];
    const suffix = 1000 + ((seed * (seed + 3)) % 8999);
    const year = 2008 + (seed % 16);
    const month = 1 + (seed * 3) % 12;
    const day = 1 + (seed * 7) % 28;
    // 少量企业缺失联系方式，便于「联系电话 / 联系邮箱」筛选产生差异
    const hasPhone = seed % 11 !== 0;
    const hasEmail = seed % 7 !== 0;
    return {
      name,
      province: region.slice(0, 2),
      city: region.slice(2),
      district: DRAWER_DISTRICTS[seed % DRAWER_DISTRICTS.length],
      honors: [DRAWER_HONORS[seed % DRAWER_HONORS.length], DRAWER_HONORS[(seed + 2) % DRAWER_HONORS.length]],
      phone: hasPhone ? `0${10 + seed % 89}-${6000 + suffix}` : '',
      email: hasEmail ? `contact${suffix}@example.com` : '',
      date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      legal: `${DRAWER_SURNAMES[seed % DRAWER_SURNAMES.length]}某`,
      capitalValue: (2 + seed % 60) * 500,
      capital: `${(2 + seed % 60) * 500} 万元`,
      listed: seed % 3 === 0,
      business: `${nodeName}·${DRAWER_BIZ_TEMPLATES[seed % DRAWER_BIZ_TEMPLATES.length]}`
    };
  }

  // 节点完整路径（一级链 / 阶段 / 各层分组 / 末级环节），与抽屉副标题、导出内容口径一致
  function nodePathLabel(node) {
    return [node?.l1, ...nodePathParts(node)].filter(Boolean).join(' / ');
  }

  // 整链上链企业清单：把企业池分配到各末级环节，列表中只展示该企业所在节点名称，导出时才展开为节点路径
  function makeChainCompanies() {
    const nodes = state.nodes.filter((node) => nodeDisplayName(node));
    if (!nodes.length) return [];
    const total = DRAWER_COMPANY_NAMES.length;
    return DRAWER_COMPANY_NAMES.map((name, index) => {
      const node = nodes[Math.min(nodes.length - 1, Math.floor((index * nodes.length) / total))];
      const nodeName = nodeDisplayName(node) || '该环节';
      const hash = [...String(node.id)].reduce((sum, char) => sum + char.charCodeAt(0), 0) + (Number(node.ruleAt) || 0) % 997;
      // nodeKey 与「产业链环节」树的分组路径同构（上游/核心零部件/精密减速器），供环节筛选比对
      const nodeKey = nodePathParts(node).filter(Boolean).join('/');
      return { ...companyRecord(name, hash + index, nodeName), nodeId: node.id, nodeName, nodeKey, nodePath: nodePathLabel(node) };
    });
  }

  // 列表编号跨页连续：传入当前页起始序号
  // 环节抽屉的清单只表示「与该环节相关」，不展示关联节点列；
  // 完成页「上链企业清单」页签需要展示关联节点，故用 options.showNode 控制，内容只放节点名称
  function drawerTableHtml(companies, offset = 0, options = {}) {
    const showNode = Boolean(options.showNode);
    const nodeHead = showNode ? '<th class="col-node">关联节点</th>' : '';
    const head = `<thead><tr><th class="col-index">序号</th><th class="col-company">企业名称</th>${nodeHead}<th class="col-honor">企业荣誉</th><th class="col-phone">联系电话</th><th class="col-email">联系邮箱</th><th class="col-date">成立日期</th><th class="col-legal">法定代表人</th><th class="col-capital">注册资本</th><th class="col-region">省份</th><th class="col-region">城市</th><th class="col-region">区县</th></tr></thead>`;
    const body = companies.map((company, index) => {
      const phone = company.phone ? escapeHtml(company.phone) : '<span class="ac-cell-empty">—</span>';
      const email = company.email ? escapeHtml(company.email) : '<span class="ac-cell-empty">—</span>';
      const nodeCell = showNode ? `<td class="cell-node" title="${escapeHtml(company.nodePath || company.nodeName || '')}">${escapeHtml(company.nodeName || '—')}</td>` : '';
      return `<tr><td class="cell-index">${String(offset + index + 1).padStart(2, '0')}</td><td class="cell-company"><button class="company-name-link" type="button" data-drawer-company="${escapeHtml(company.name)}" title="查看企业详情">${escapeHtml(company.name)}</button><div class="company-name-tags"><span class="table-tag status">在营</span>${company.listed ? '<span class="table-tag listed">已上市</span>' : ''}</div></td>${nodeCell}<td><div class="table-honor"><span class="honor-chip" title="${escapeHtml(company.honors.join('、'))}">${escapeHtml(company.honors[0])}</span><span class="honor-chip">+${company.honors.length - 1}</span></div></td><td>${phone}</td><td>${email}</td><td class="cell-date">${escapeHtml(company.date)}</td><td class="cell-legal">${escapeHtml(company.legal)}</td><td class="cell-capital">${escapeHtml(company.capital)}</td><td class="cell-region">${escapeHtml(company.province)}</td><td class="cell-region">${escapeHtml(company.city)}</td><td class="cell-region">${escapeHtml(company.district)}</td></tr>`;
    }).join('');
    return `<div class="company-table-scroll"><table class="company-table">${head}<tbody>${body}</tbody></table></div>`;
  }

  function nodeRuleFallback(node, key) {
    const name = nodeDisplayName(node) || '该环节';
    return {
      definition: `${name}是产业链中的关键细分环节，承担上下游之间的核心配套与技术衔接。`,
      include: `${name}相关产品、技术或服务的设计、制造与运营企业`,
      exclude: `仅从事通用贸易、代理销售或与${name}无直接业务关联的企业`,
      sibling: `与相邻环节按产品形态、核心功能及交付方式区分`,
      identify: `专利标题、产品目录或经营范围包含${name}及相关别名；结合合同与主营业务交叉验证`
    }[key] || '';
  }

  /* ============ 环节口径：只读查看 → 编辑 → 提交变更任务 ============ */
  // 口径变更任务的处理时长（原型内模拟几分钟）
  const RULE_CHANGE_MS = 3 * 60 * 1000;
  // 环节口径只保留定义 / 纳入 / 排除三项，兄弟区分与识别依据不再对外展示
  const RULE_KEYS = ['definition', 'include', 'exclude'];
  let ruleTimer = 0;

  // 三项口径：节点已有值优先，缺失时用兜底文案补齐，保证查看态不为空
  function nodeRuleValues(node) {
    const values = {};
    RULE_KEYS.forEach((key) => {
      values[key] = String(node[key] || '').trim() || nodeRuleFallback(node, key);
    });
    return values;
  }

  // 变更状态由提交时间推算：未提交为空，处理中，到点后即为已生效
  function nodeRuleState(node) {
    if (!node || !node.ruleAt) return '';
    return Date.now() - Number(node.ruleAt) < RULE_CHANGE_MS ? '处理中' : '已生效';
  }

  function formatStamp(ms) {
    const date = new Date(Number(ms) || 0);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  function openNodeRuleModal() {
    // 用 ruleNodeId 定位：分支抽屉里指向的是该分组「单独上链」的自身记录
    const node = state.nodes.find((item) => item.id === state.ruleNodeId);
    if (!node) return;
    state.ruleNodeId = node.id;
    const values = nodeRuleValues(node);
    $$('#acNodeRuleModal [data-rule-view]').forEach((el) => {
      el.textContent = values[el.dataset.ruleView] || '—';
    });
    $$('#acNodeRuleModal [data-node-rule]').forEach((field) => {
      field.value = values[field.dataset.nodeRule] || '';
    });
    const path = [node.l1, ...nodePathParts(node)].filter(Boolean);
    $('#acNodeRuleModalSub').textContent = path.join(' / ');
    setRuleEditing(false);
    openModal('#acNodeRuleModal');
  }

  // 查看态与编辑态互斥切换：编辑后才出现「提交变更任务」
  function setRuleEditing(editing) {
    state.ruleEditing = Boolean(editing);
    $('#acNodeRuleViewList').hidden = state.ruleEditing;
    $('#acNodeRuleEditGrid').hidden = !state.ruleEditing;
    $('#acNodeRuleEdit').hidden = state.ruleEditing;
    $('#acNodeRuleSubmit').hidden = !state.ruleEditing;
    const tip = $('#acNodeRuleTip');
    if (tip) {
      tip.textContent = state.ruleEditing
        ? '提交后本次任务转为「口径变更中」，处理约需 3 分钟，完成后图谱自动更新。'
        : '当前为只读查看，如需调整请点击「编辑」';
      tip.classList.toggle('is-warn', state.ruleEditing);
    }
  }

  function submitNodeRuleChange() {
    const node = state.nodes.find((item) => item.id === state.ruleNodeId);
    if (!node) return;
    const values = {};
    $$('#acNodeRuleModal [data-node-rule]').forEach((field) => { values[field.dataset.nodeRule] = field.value.trim(); });
    if (RULE_KEYS.some((key) => !values[key])) { toast('请完整填写三项环节口径'); return; }
    const ruleAt = Date.now();
    // 主体锚点沿用节点原值，不再由识别依据派生
    Object.assign(node, values, { ruleAt });
    const nodeName = nodeDisplayName(node) || node.id;
    // 口径变更不发新任务：直接挂在当前任务下，任务状态改为「口径变更中」
    const task = activeTask();
    if (task) {
      if (!Array.isArray(task.ruleChanges)) task.ruleChanges = [];
      // 同一环节重复提交只保留最新一次
      task.ruleChanges = task.ruleChanges.filter((item) => item.nodeId !== node.id);
      task.ruleChanges.push({ nodeId: node.id, name: nodeName, ruleAt });
      if (!task.statusBeforeRule) task.statusBeforeRule = task.status;
      task.status = '口径变更中';
      task.snapshot = buildSnapshot();
    }
    closeModal('#acNodeRuleModal');
    renderTaskList();
    renderDoneSummary();
    startRuleTicker();
    renderEmbeddedGraph();
    renderNodeRuleStatus();
    toast(`已提交「${nodeName}」口径变更，预计 3 分钟内生效`);
  }

  // 当前正在处理的任务：优先取选中的任务，没有则取列表第一条
  function activeTask() {
    return state.tasks.find((item) => item.id === state.activeTaskId) || state.tasks[0] || null;
  }

  // 任务下仍在处理中的口径变更条目（到点即视为已生效）
  function pendingRuleChanges(task) {
    const list = Array.isArray(task && task.ruleChanges) ? task.ruleChanges : [];
    return list.filter((item) => Date.now() - Number(item.ruleAt || 0) < RULE_CHANGE_MS);
  }

  // 任务完成页头部状态：口径变更中时同步显示，避免与图谱里的「变更中」不一致
  function renderDoneSummary() {
    const task = activeTask();
    const changing = Boolean(task && pendingRuleChanges(task).length);
    const badge = $('#acDoneState');
    const text = $('#acDoneStateText');
    if (text) text.textContent = changing ? '口径变更中' : '任务已完成';
    if (badge) badge.classList.toggle('is-changing', changing);
  }

  // 标题旁的口径变更徽标：处理中 / 已生效，悬停显示提交或生效时间
  function renderNodeRuleStatus() {
    const badge = $('#acNodeRuleBadge');
    if (!badge) return;
    // 口径徽标跟随 ruleNodeId：末级环节是其自身，单独上链的分组是其分组记录；未上链的分组无口径
    const node = state.ruleNodeId ? state.nodes.find((item) => item.id === state.ruleNodeId) : null;
    const current = node ? nodeRuleState(node) : '';
    badge.className = 'ac-rule-badge';
    badge.innerHTML = '';
    badge.removeAttribute('title');
    badge.hidden = !current;
    if (!current) return;
    const running = current === '处理中';
    badge.classList.add(running ? 'is-running' : 'is-done');
    badge.innerHTML = `<span class="ac-rule-status-dot"></span>${running ? '口径变更中' : '口径已生效'}`;
    const stamp = running ? formatStamp(node.ruleAt) : formatStamp(Number(node.ruleAt) + RULE_CHANGE_MS);
    badge.title = running ? `环节口径变更处理中，预计 3 分钟内生效\n提交时间 ${stamp}` : `环节口径变更已生效\n生效时间 ${stamp}`;
  }

  // 变更到点后自动结算：任务状态回落到变更前，图谱按新口径直接刷新
  function startRuleTicker() {
    if (ruleTimer) return;
    ruleTimer = setInterval(() => {
      // 只要任务上还挂着变更条目就继续跑，是否到点由下面对比处理（不能用「仍未到点」判断，否则到点那一刻就提前退出了）
      const hasEntries = state.tasks.some((task) => Array.isArray(task.ruleChanges) && task.ruleChanges.length);
      if (!hasEntries) { clearInterval(ruleTimer); ruleTimer = 0; return; }
      let changed = false;
      state.tasks.forEach((task) => {
        const list = Array.isArray(task.ruleChanges) ? task.ruleChanges : [];
        if (!list.length) return;
        // 只保留仍在处理中的条目；已到点的从待处理列表里移除
        const stillPending = list.filter((item) => Date.now() - Number(item.ruleAt || 0) < RULE_CHANGE_MS);
        if (stillPending.length === list.length) return;
        task.ruleChanges = stillPending;
        if (!stillPending.length) {
          // 全部变更已生效，任务状态恢复
          task.status = task.statusBeforeRule || '已完成';
          delete task.statusBeforeRule;
        }
        changed = true;
      });
      if (changed) {
        renderTaskList();
        renderDoneSummary();
        renderEmbeddedGraph();
        renderNodeRuleStatus();
        // 变更生效即按新口径重新上链：若当前打开的是同一环节，企业清单同步刷新
        // 分支抽屉打开的是分组自身的上链记录，ruleNodeId 才是它；drawerNodeId 只是该分支下的首个末级节点
        const activeNode = state.ruleNodeId ? state.nodes.find((item) => item.id === state.ruleNodeId) : null;
        if (activeNode && $('#acNodeDrawerBackdrop') && !$('#acNodeDrawerBackdrop').hidden) {
          state.drawerCompanies = makeDrawerCompanies(state.drawerBranchKey
            ? { id: state.drawerBranchKey, name: $('#acNodeDrawerTitle')?.textContent || nodeDisplayName(activeNode), l5: nodeDisplayName(activeNode), ruleAt: activeNode.ruleAt }
            : activeNode);
          state.drawerPage = 1;
          renderDrawerCompanies();
        }
        // 整链企业清单同样按新口径重建，保持一致
        state.chainCompanies = makeChainCompanies();
        if (state.doneTab === 'company') renderChainCompanies();
        toast('环节口径变更已生效，图谱与企业清单已按新规则更新');
      } else {
        renderNodeRuleStatus();
      }
    }, 5000);
  }

  /* ============ 抽屉筛选：7 个维度，均为下拉多选/单选，样式与产业图谱企业清单一致 ============ */
  // 每页条数与页数上限：60 家 = 20 条 × 3 页
  const DRAWER_PAGE_SIZE = 20;
  const CAPITAL_RANGES = [
    ['lt100', '100 万以内', 0, 100],
    ['b100_200', '100-200 万', 100, 200],
    ['b200_500', '200-500 万', 200, 500],
    ['b500_1000', '500-1000 万', 500, 1000],
    ['b1000_5000', '1000-5000 万', 1000, 5000],
    ['gt5000', '5000 万以上', 5000, Infinity]
  ];
  const FOUND_RANGES = [
    ['lt3y', '3 年内', 0, 3],
    ['y3_5', '3-5 年', 3, 5],
    ['y5_10', '5-10 年', 5, 10],
    ['gt10', '10 年以上', 10, Infinity]
  ];

  function drawerFilterDefs(companies = state.drawerCompanies, host = 'drawer') {
    const regions = [...new Set(companies.map((item) => `${item.province}${item.city}`))].sort();
    const honors = [...new Set(companies.flatMap((item) => item.honors))].sort();
    const defs = [
      { key: 'region', label: '所属地区', empty: '全部地区', mode: 'multi', options: regions.map((value) => [value, value]) },
      { key: 'listed', label: '是否上市', empty: '不限', mode: 'single', options: [['all', '不限'], ['yes', '已上市'], ['no', '未上市']] },
      { key: 'honor', label: '企业荣誉', empty: '全部', mode: 'multi', options: honors.map((value) => [value, value]) },
      { key: 'phone', label: '联系电话', empty: '不限', mode: 'single', options: [['all', '不限'], ['yes', '有联系电话'], ['no', '无联系电话']] },
      { key: 'email', label: '联系邮箱', empty: '不限', mode: 'single', options: [['all', '不限'], ['yes', '有联系邮箱'], ['no', '无联系邮箱']] },
      { key: 'found', label: '成立日期', empty: '不限', mode: 'multi', options: FOUND_RANGES.map(([value, label]) => [value, label]) },
      { key: 'capital', label: '注册资本', empty: '不限', mode: 'multi', options: CAPITAL_RANGES.map(([value, label]) => [value, label]) }
    ];
    // 整链清单额外提供「产业链环节」树形筛选（阶段 / 分组 / 末级环节，可搜索）
    if (host === 'chain') defs.unshift({ key: 'node', label: '产业链环节', empty: '全部环节', mode: 'multi', tree: true, options: [] });
    return defs;
  }

  /* ---------- 产业链环节树：阶段 → 各层分组 → 末级环节 ---------- */
  // 展开态与搜索词放在 state 上，切页签或重渲染不丢
  function chainNodeTreeRows() {
    const leafCount = new Map();
    state.chainCompanies.forEach((company) => leafCount.set(company.nodeId, (leafCount.get(company.nodeId) || 0) + 1));
    const stages = new Map();
    state.nodes.forEach((node) => {
      const parts = nodePathParts(node).filter(Boolean);
      if (parts.length < 2) return;
      const stage = parts[0];
      if (!stages.has(stage)) stages.set(stage, { children: new Map(), leaves: [] });
      let cursor = stages.get(stage);
      const rest = parts.slice(1);
      rest.forEach((part, index) => {
        if (index === rest.length - 1) { cursor.leaves.push({ node, label: part }); return; }
        if (!cursor.children.has(part)) cursor.children.set(part, { children: new Map(), leaves: [] });
        cursor = cursor.children.get(part);
      });
    });
    const rows = [];
    const walk = (entry, parentPath, level, ancestors) => {
      entry.children.forEach((child, name) => {
        const path = [...parentPath, name];
        const key = `G:${path.join('/')}`;
        const row = { key, label: name, level, path, pathText: path.join(' / '), ancestors: [...ancestors], isGroup: true, count: 0 };
        rows.push(row);
        const start = rows.length;
        walk(child, path, level + 1, [...ancestors, key]);
        // 分组计数 = 子树末级环节的企业数之和（跳过嵌套分组，避免重复累加）
        row.count = rows.slice(start).reduce((sum, item) => sum + (item.isGroup ? 0 : item.count), 0);
      });
      entry.leaves.forEach(({ node, label }) => {
        const path = [...parentPath, label];
        rows.push({ key: `L:${node.id}`, label, level, path, pathText: path.join(' / '), ancestors: [...ancestors], isGroup: false, count: leafCount.get(node.id) || 0, nodeId: node.id });
      });
    };
    // 阶段（上游 / 中游 / 下游…）本身也是一级分组，层级与产业图谱模块的区域树一致
    stages.forEach((entry, stage) => {
      const key = `G:${stage}`;
      const row = { key, label: stage, level: 0, path: [stage], pathText: stage, ancestors: [], isGroup: true, count: 0 };
      rows.push(row);
      const start = rows.length;
      walk(entry, [stage], 1, [key]);
      row.count = rows.slice(start).reduce((sum, item) => sum + (item.isGroup ? 0 : item.count), 0);
    });
    return rows;
  }

  // 企业是否落在所选环节范围内：命中末级环节本身，或位于所选分组之下
  function chainNodeMatch(company, selected) {
    if (!selected || !selected.size) return true;
    const path = company.nodeKey || '';
    return [...selected].some((key) => {
      if (key.startsWith('L:')) return key.slice(2) === company.nodeId;
      const groupPath = key.slice(2);
      return path === groupPath || path.startsWith(`${groupPath}/`);
    });
  }

  function chainNodePanelHtml() {
    const keyword = state.chainNodeKeyword;
    return `<div class="filter-panel-search"><svg class="ui-icon mini"><use href="#icon-search"></use></svg><input type="search" data-tree-search="node" placeholder="搜索环节/节点" autocomplete="off" value="${escapeHtml(keyword)}" /></div><div class="filter-option-list" data-tree-list="node">${chainNodeListHtml()}</div><div class="filter-panel-foot"><button type="button" class="filter-panel-reset" data-tree-reset="node">重置</button><button type="button" class="filter-panel-done" data-tree-done="node">完成</button></div>`;
  }

  function chainNodeListHtml() {
    const selected = state.chainFilter.node instanceof Set ? state.chainFilter.node : new Set();
    const rows = chainNodeTreeRows();
    const keyword = String(state.chainNodeKeyword || '').trim().toLowerCase();
    if (keyword) {
      // 搜索时平铺命中项，命中分组时用完整路径做提示
      const matched = rows.filter((row) => row.label.toLowerCase().includes(keyword) || row.pathText.toLowerCase().includes(keyword));
      if (!matched.length) return '<div class="filter-option-empty">没有匹配的环节</div>';
      return matched.map((row) => renderChainNodeRow(row, selected, true)).join('');
    }
    const visible = rows.filter((row) => row.ancestors.every((key) => state.chainNodeExpanded.has(key)));
    if (!visible.length) return '<div class="filter-option-empty">暂无可选环节</div>';
    return visible.map((row) => renderChainNodeRow(row, selected, false)).join('');
  }

  function renderChainNodeRow(row, selected, searching) {
    const checked = selected.has(row.key);
    // 子级有选中而自身未选时显示半选态，避免误以为该分组完全没筛
    const partial = !checked && row.isGroup && chainNodeDescendantChecked(row.key, selected);
    const toggle = row.isGroup
      ? `<button type="button" class="filter-tree-toggle${state.chainNodeExpanded.has(row.key) ? ' is-open' : ''}" data-tree-toggle="${escapeHtml(row.key)}" aria-label="${state.chainNodeExpanded.has(row.key) ? '收起下级' : '展开下级'}" aria-expanded="${state.chainNodeExpanded.has(row.key)}"></button>`
      : '<span class="filter-tree-toggle is-empty" aria-hidden="true"></span>';
    const level = searching ? 0 : Math.min(row.level, 2);
    return `<div class="filter-tree-row" data-level="${level}">${toggle}<button type="button" class="filter-option${checked ? ' is-checked' : ''}${partial ? ' is-partial' : ''}" data-tree-option="${escapeHtml(row.key)}" title="${escapeHtml(row.pathText)}"><span class="filter-option-box" aria-hidden="true"></span><span class="filter-option-label">${escapeHtml(row.label)}</span><em class="filter-option-count">${row.count}</em></button></div>`;
  }

  function chainNodeDescendantChecked(key, selected) {
    const prefixGroup = key.startsWith('G:') ? `${key.slice(2)}/` : '';
    if (!prefixGroup) return false;
    return [...selected].some((item) => item.startsWith('L:') ? false : item.slice(2).startsWith(prefixGroup));
  }


  // 各筛选项的默认值：多选为空集，单选为 all
  function drawerFilterInitial(def) {
    return def.mode === 'multi' ? new Set() : 'all';
  }

  function drawerFilterActive(def, value) {
    return def.mode === 'multi' ? value.size > 0 : value !== 'all';
  }

  function drawerFilterLabel(def, value) {
    if (!drawerFilterActive(def, value)) return def.empty;
    if (def.mode === 'single') return (def.options.find(([key]) => key === value) || [, def.empty])[1];
    const labels = [...value].map((key) => (def.options.find(([optionKey]) => optionKey === key) || [, key])[1]);
    return labels.length > 1 ? `${labels[0]} 等 ${labels.length} 项` : labels[0];
  }

  /* 筛选下拉：同一套控件服务「环节抽屉企业清单」与「整链上链企业清单」，仅数据源与容器不同 */
  const FILTER_HOSTS = {
    drawer: { box: '#acDrawerFilters', render: () => renderDrawerCompanies(), companies: () => state.drawerCompanies, filter: () => state.drawerFilter },
    chain: { box: '#acChainFilters', render: () => renderChainCompanies(), companies: () => state.chainCompanies, filter: () => state.chainFilter }
  };

  function renderFilterBar(host) {
    const ctx = FILTER_HOSTS[host];
    const box = $(ctx.box);
    if (!box) return;
    const filter = ctx.filter();
    const defs = drawerFilterDefs(ctx.companies(), host);
    // 清理已不存在的选项（换节点 / 换链路后地区、荣誉可能变化）
    defs.forEach((def) => {
      // 首次渲染或筛选状态被重置时补上默认值（多选空集 / 单选 all）
      if (filter[def.key] === undefined) filter[def.key] = drawerFilterInitial(def);
      // 树形筛选的选项由节点树动态生成，不做「选项已不存在」的清理
      if (def.tree) return;
      const current = filter[def.key];
      if (def.mode === 'multi') {
        const valid = new Set(def.options.map(([key]) => key));
        [...current].forEach((key) => { if (!valid.has(key)) current.delete(key); });
      } else if (!def.options.some(([key]) => key === current)) {
        filter[def.key] = 'all';
      }
    });
    box.innerHTML = defs.map((def) => {
      const value = filter[def.key];
      const active = drawerFilterActive(def, value);
      if (def.tree) {
        // 树形筛选（产业链环节）：面板内自带搜索与「重置 / 完成」，选项由 tree 渲染函数提供
        const label = active ? `${[...value].length} 个环节` : def.empty;
        return `<div class="filter-dropdown" data-ac-filter="${def.key}"><button class="filter-drop-trigger${active ? ' is-active' : ''}" type="button" data-ac-filter-trigger="${def.key}" aria-haspopup="listbox" aria-expanded="false"><span class="filter-drop-name">${escapeHtml(def.label)}</span><b class="filter-drop-value">${escapeHtml(label)}</b><i class="filter-drop-caret" aria-hidden="true"></i></button><div class="filter-drop-panel is-tree" hidden>${chainNodePanelHtml()}</div></div>`;
      }
      const options = def.options.map(([key, label]) => {
        const checked = def.mode === 'multi' ? value.has(key) : value === key;
        return `<button class="filter-option${checked ? ' is-checked' : ''}" type="button" data-ac-filter-option="${def.key}" data-value="${escapeHtml(key)}"><span class="filter-option-box"></span><span class="filter-option-label">${escapeHtml(label)}</span></button>`;
      }).join('');
      return `<div class="filter-dropdown" data-ac-filter="${def.key}"><button class="filter-drop-trigger${active ? ' is-active' : ''}" type="button" data-ac-filter-trigger="${def.key}" aria-haspopup="listbox" aria-expanded="false"><span class="filter-drop-name">${escapeHtml(def.label)}</span><b class="filter-drop-value">${escapeHtml(drawerFilterLabel(def, value))}</b><i class="filter-drop-caret" aria-hidden="true"></i></button><div class="filter-drop-panel" hidden><div class="filter-option-list">${options}</div></div></div>`;
    }).join('');
    bindFilterEvents(host);
    syncFilterTriggers(host);
  }

  function syncFilterTriggers(host) {
    const ctx = FILTER_HOSTS[host];
    const filter = ctx.filter();
    drawerFilterDefs(ctx.companies(), host).forEach((def) => {
      const value = filter[def.key];
      const trigger = $(`${ctx.box} [data-ac-filter-trigger="${def.key}"]`);
      if (!trigger) return;
      trigger.classList.toggle('is-active', drawerFilterActive(def, value));
      const label = trigger.querySelector('.filter-drop-value');
      if (label) label.textContent = def.tree ? (drawerFilterActive(def, value) ? `${value.size} 个环节` : def.empty) : drawerFilterLabel(def, value);
    });
  }

  // 重渲染筛选条后重新展开环节树面板（勾选 / 重置后保持展开，便于继续操作）
  function openNodePanel(host, keyword) {
    const box = FILTER_HOSTS[host].box;
    const wrap = $(`${box} [data-ac-filter="node"]`);
    if (!wrap) return;
    const panel = wrap.querySelector('.filter-drop-panel');
    if (!panel) return;
    panel.hidden = false;
    wrap.querySelector('[data-ac-filter-trigger]')?.setAttribute('aria-expanded', 'true');
    positionFilterPanel(wrap);
    const search = panel.querySelector('[data-tree-search="node"]');
    if (search && keyword !== undefined && search.value !== keyword) search.value = keyword;
  }

  function closeFilterPanels(except, host = '') {    const boxes = host ? [FILTER_HOSTS[host].box] : Object.values(FILTER_HOSTS).map((item) => item.box);
    boxes.forEach((selector) => {
      $$(`${selector} .filter-drop-panel`).forEach((panel) => {
        if (except && panel.parentElement === except) return;
        panel.hidden = true;
      });
      $$(`${selector} .filter-drop-trigger`).forEach((trigger) => {
        if (except && trigger.closest('.filter-dropdown') === except) return;
        trigger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 靠右的下拉展开后可能超出容器边界，改为右对齐（is-flipped）
  function positionFilterPanel(wrap) {
    const panel = wrap.querySelector('.filter-drop-panel');
    if (!panel) return;
    panel.classList.remove('is-flipped');
    const rect = panel.getBoundingClientRect();
    const boundary = wrap.closest('.node-drawer, .ac-node-drawer, .ac-graph-pane, .ac-embedded-graph');
    const right = boundary ? boundary.getBoundingClientRect().right : window.innerWidth;
    if (rect.right > right - 14) panel.classList.add('is-flipped');
  }

  const filterBound = new Set();
  function bindFilterEvents(host) {
    if (filterBound.has(host)) return;
    filterBound.add(host);
    const ctx = FILTER_HOSTS[host];
    const box = $(ctx.box);
    if (!box) return;
    const filter = ctx.filter();
    box.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-ac-filter-trigger]');
      if (trigger) {
        const wrap = trigger.closest('.filter-dropdown');
        const panel = wrap.querySelector('.filter-drop-panel');
        const willOpen = panel.hidden;
        closeFilterPanels(wrap, host);
        panel.hidden = !willOpen;
        trigger.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) positionFilterPanel(wrap);
        return;
      }
      // 产业链环节树：展开 / 收起分组
      const toggle = event.target.closest('[data-tree-toggle]');
      if (toggle) {
        const key = toggle.dataset.treeToggle;
        if (state.chainNodeExpanded.has(key)) state.chainNodeExpanded.delete(key); else state.chainNodeExpanded.add(key);
        const list = box.querySelector('[data-tree-list="node"]');
        if (list) list.innerHTML = chainNodeListHtml();
        return;
      }
      // 勾选环节 / 分组
      const treeOption = event.target.closest('[data-tree-option]');
      if (treeOption) {
        const key = treeOption.dataset.treeOption;
        const current = filter.node instanceof Set ? filter.node : (filter.node = new Set());
        if (current.has(key)) current.delete(key); else current.add(key);
        state.chainPage = 1;
        const searchKeyword = state.chainNodeKeyword;
        syncFilterTriggers(host);
        ctx.render();
        // 勾选后保持面板展开、搜索词与滚动位置不变，便于连续多选
        renderFilterBar(host);
        openNodePanel(host, searchKeyword);
        return;
      }
      // 树面板底部：重置 / 完成
      if (event.target.closest('[data-tree-reset]')) {
        filter.node = new Set();
        state.chainNodeKeyword = '';
        state.chainPage = 1;
        syncFilterTriggers(host);
        ctx.render();
        renderFilterBar(host);
        openNodePanel(host, '');
        return;
      }
      if (event.target.closest('[data-tree-done]')) {
        closeFilterPanels(null, host);
        return;
      }
      const option = event.target.closest('[data-ac-filter-option]');
      if (option) {
        const key = option.dataset.acFilterOption;
        const def = drawerFilterDefs(ctx.companies(), host).find((item) => item.key === key);
        if (!def) return;
        const value = option.dataset.value;
        if (def.mode === 'multi') {
          const current = filter[key];
          if (current.has(value)) current.delete(value); else current.add(value);
        } else {
          filter[key] = value;
          closeFilterPanels(null, host);
        }
        syncFilterTriggers(host);
        renderFilterBar(host);
        ctx.render();
      }
    });
    // 树面板内搜索：输入时只重绘列表，不重建整个面板，避免输入框失焦
    box.addEventListener('input', (event) => {
      const search = event.target.closest('[data-tree-search]');
      if (!search) return;
      state.chainNodeKeyword = search.value;
      const list = box.querySelector('[data-tree-list="node"]');
      if (list) list.innerHTML = chainNodeListHtml();
    });
    document.addEventListener('click', (event) => {
      // 面板内点击可能触发整块重渲染，此时 target 已脱离文档，不能再按「点了外面」处理
      if (!event.target.isConnected) return;
      if (!event.target.closest(ctx.box)) closeFilterPanels(null, host);
    });
  }

  // 抽屉侧沿用原名，内部转调通用实现
  const renderDrawerFilters = () => renderFilterBar('drawer');

  function companyFilterMatch(company, keyword, filter) {
    const text = [company.name, company.business].join(' ').toLowerCase();
    if (!filter) return !keyword || text.includes(keyword);
    // 缺字段时按「不限」处理，避免筛选状态尚未初始化就参与匹配
    if (keyword && !text.includes(keyword)) return false;
    if (filter.node?.size && !chainNodeMatch(company, filter.node)) return false;
    if (filter.region?.size && !filter.region.has(`${company.province}${company.city}`)) return false;
    if (filter.listed && filter.listed !== 'all' && (filter.listed === 'yes') !== company.listed) return false;
    if (filter.honor?.size && !company.honors.some((honor) => filter.honor.has(honor))) return false;
    if (filter.phone === 'yes' && !company.phone) return false;
    if (filter.phone === 'no' && company.phone) return false;
    if (filter.email === 'yes' && !company.email) return false;
    if (filter.email === 'no' && company.email) return false;
    if (filter.found?.size) {
      const age = (Date.now() - new Date(`${company.date}T00:00:00`).getTime()) / (365 * 86400000);
      const hit = FOUND_RANGES.some(([key, , min, max]) => filter.found.has(key) && age >= min && age < max);
      if (!hit) return false;
    }
    if (filter.capital?.size) {
      const hit = CAPITAL_RANGES.some(([key, , min, max]) => filter.capital.has(key) && company.capitalValue >= min && company.capitalValue < max);
      if (!hit) return false;
    }
    return true;
  }

  const drawerCompanyMatch = (company, keyword) => companyFilterMatch(company, keyword, state.drawerFilter);

  // 分页控件：首页 / 上一页 / 页码 / 下一页 / 末页，仅在有多页时显示
  function pagerHtml(total, currentPage) {
    const pages = Math.ceil(total / DRAWER_PAGE_SIZE);
    if (pages <= 1) return '';
    const current = Math.min(currentPage, pages);
    const buttons = [];
    for (let page = 1; page <= pages; page += 1) {
      buttons.push(`<button class="ac-pager-num${page === current ? ' is-active' : ''}" type="button" data-ac-page="${page}" aria-current="${page === current ? 'page' : 'false'}">${page}</button>`);
    }
    return `<button class="ac-pager-step" type="button" data-ac-page="${current - 1}"${current === 1 ? ' disabled' : ''} aria-label="上一页"><svg class="ui-icon mini ac-pager-flip"><use href="#icon-chevron-down"></use></svg></button>${buttons.join('')}<button class="ac-pager-step" type="button" data-ac-page="${current + 1}"${current === pages ? ' disabled' : ''} aria-label="下一页"><svg class="ui-icon mini"><use href="#icon-chevron-down"></use></svg></button>`;
  }

  const drawerPagerHtml = (total) => pagerHtml(total, state.drawerPage);

  function renderDrawerCompanies() {
    const keyword = ($('#acDrawerSearch')?.value || '').trim().toLowerCase();
    const visible = state.drawerCompanies.filter((company) => drawerCompanyMatch(company, keyword));
    state.drawerVisibleCompanies = visible;
    $('#acDrawerSummary').textContent = `显示 ${visible.length} / ${state.drawerCompanies.length} 家`;
    const pages = Math.max(1, Math.ceil(visible.length / DRAWER_PAGE_SIZE));
    state.drawerPage = Math.min(Math.max(1, state.drawerPage), pages);
    const offset = (state.drawerPage - 1) * DRAWER_PAGE_SIZE;
    const slice = visible.slice(offset, offset + DRAWER_PAGE_SIZE);
    const list = $('#acNodeDrawerList');
    list.innerHTML = slice.length
      ? drawerTableHtml(slice, offset)
      : '<div class="ac-list-empty">没有符合筛选条件的企业<small>可放宽筛选条件或清空关键词后重试</small></div>';
    $$('#acNodeDrawerList [data-drawer-company]').forEach((button) => button.addEventListener('click', () => toast(`正在查看「${button.dataset.drawerCompany}」的企业详情`)));
    const pager = $('#acDrawerPager');
    if (pager) {
      // 分页条：左侧高亮的导出按钮、右侧页码（单页时页码留空）
      const nav = $('#acDrawerPagerNav');
      if (nav) {
        nav.innerHTML = drawerPagerHtml(visible.length);
        $$('#acDrawerPagerNav [data-ac-page]').forEach((button) => button.addEventListener('click', () => {
          const page = Number(button.dataset.acPage);
          if (!page || page < 1 || page > pages) return;
          state.drawerPage = page;
          renderDrawerCompanies();
          list.scrollTop = 0;
        }));
      }
    }
  }

  function resetDrawerFilters() {
    drawerFilterDefs().forEach((def) => { state.drawerFilter[def.key] = drawerFilterInitial(def); });
    state.drawerPage = 1;
    renderDrawerFilters();
    renderDrawerCompanies();
  }

  function openNodeDrawer(nodeId, options = {}) {
    const node = state.nodes.find((item) => item.id === nodeId);
    if (!node) return;
    state.selectedNodeId = nodeId;
    state.drawerNodeId = nodeId;
    // 非末级环节：抽屉默认只出企业清单。
    // 但分组自身若「单独上链」，它本身也是一个环节、一条独立的节点记录，同样要有自己的上链规则，
    // 此时按该分组的自身记录打开口径查看；用户取消勾选的分组只作层级容器，没有口径，按钮隐藏。
    const isBranch = Boolean(options.groupKey && options.groupLabel);
    state.drawerBranchKey = isBranch ? options.groupKey : '';
    // 分组自身记录：路径 = 阶段（l2）+ 该分组相对阶段的路径；被取消上链的分组不会有这条记录
    const groupRecord = isBranch ? soloChainRecordFor([node.l2, ...(options.groupPath || [])].filter(Boolean)) : null;
    const ruleNode = isBranch ? groupRecord : node;
    state.ruleNodeId = ruleNode ? ruleNode.id : '';
    const path = [node.l1, ...nodePathParts(node)].filter(Boolean);
    const branchPath = isBranch ? options.groupPath || [] : [];
    $('#acNodeDrawerTitle').textContent = isBranch ? options.groupLabel : (nodeDisplayName(node) || '未命名节点');
    // 分支抽屉的副标题只放该环节的完整层级路径（一级链 / 阶段 / 各层分组），不缀环节编号与细分环节数量
    const subtitle = isBranch
      ? [node.l1, node.l2, ...branchPath].filter(Boolean).join(' / ')
      : path.join(' / ');
    $('#acNodeDrawerSubtitle').textContent = subtitle;
    // 关联节点导出用同一条完整路径，保证表格内容与副标题一致
    state.drawerNodePath = subtitle;
    const rulePill = $('#acNodeRuleView');
    if (rulePill) rulePill.hidden = !ruleNode;
    state.drawerCompanies = makeDrawerCompanies(isBranch ? { id: options.groupKey, name: options.groupLabel, l5: options.groupLabel, ruleAt: ruleNode ? ruleNode.ruleAt : 0 } : node);
    // 换节点后重置筛选与分页，避免沿用上一个环节的条件
    resetDrawerFilters();
    $('#acDrawerSearch').value = '';
    renderDrawerCompanies();
    renderNodeRuleStatus();
    $('#acNodeDrawerBackdrop').hidden = false;
    document.body.classList.add('ac-drawer-open');
    syncOverlayLayer();
  }

  function closeNodeDrawer() {
    const backdrop = $('#acNodeDrawerBackdrop');
    if (backdrop) backdrop.hidden = true;
    document.body.classList.remove('ac-drawer-open');
    syncOverlayLayer();
  }

  function exportDrawerCompanies() {
    // 非末级环节（分支合集）导出时用分支路径作为关联节点与文件名
    const isBranch = Boolean(state.drawerBranchKey);
    const branchLabel = isBranch ? ($('#acNodeDrawerTitle')?.textContent || '').trim() : '';
    const node = state.nodes.find((item) => item.id === state.drawerNodeId);
    if (!node && !branchLabel) return;
    const belongName = branchLabel || nodeDisplayName(node);
    // 关联节点导出为完整节点路径（与抽屉副标题一致），而不是单个环节名
    const belongPath = state.drawerNodePath || belongName;
    const rows = [['序号', '企业名称', '关联节点', '企业荣誉', '联系电话', '联系邮箱', '成立日期', '法定代表人', '注册资本', '省份', '城市', '区县']];
    state.drawerVisibleCompanies.forEach((company, index) => rows.push([String(index + 1), company.name, belongPath, company.honors.join('、'), company.phone, company.email, company.date, company.legal, company.capital, company.province, company.city, company.district]));
    const csv = '\ufeff' + rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `上链企业清单-${belongName || node.id}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('已导出企业清单');
  }

  /* ============ 完成页页签：产业图谱 / 整链上链企业清单 ============ */
  function setDoneTab(tab) {
    const next = tab === 'company' ? 'company' : 'graph';
    state.doneTab = next;
    $$('[data-task-graph-tab]').forEach((button) => {
      const active = button.dataset.taskGraphTab === next;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    $$('[data-task-graph-pane]').forEach((pane) => { pane.hidden = pane.dataset.taskGraphPane !== next; });
    // 顶栏右侧的工具按页签统一显隐：图谱（搜索 + 导出图谱）/ 企业清单（搜索 + 清空筛选 + 导出清单）
    $$('[data-done-tool]').forEach((el) => { el.hidden = el.dataset.doneTool !== next; });
    const minimap = $('#acMapDock');
    if (minimap) minimap.hidden = next !== 'graph';
    if (next === 'company') renderChainCompanies();
    else window.requestAnimationFrame(() => syncMapView());
  }

  function renderChainCompanies() {
    const list = $('#acChainList');
    if (!list) return;
    if (!state.chainCompanies.length) state.chainCompanies = makeChainCompanies();
    const keyword = ($('#acChainSearch')?.value || '').trim().toLowerCase();
    const visible = state.chainCompanies.filter((company) => companyFilterMatch(company, keyword, state.chainFilter));
    state.chainVisible = visible;
    const pages = Math.max(1, Math.ceil(visible.length / DRAWER_PAGE_SIZE));
    state.chainPage = Math.min(Math.max(1, state.chainPage), pages);
    const offset = (state.chainPage - 1) * DRAWER_PAGE_SIZE;
    const slice = visible.slice(offset, offset + DRAWER_PAGE_SIZE);
    // 列表中关联节点只显示企业所在的节点名称；导出时才展开为完整节点路径
    list.innerHTML = slice.length
      ? drawerTableHtml(slice, offset, { showNode: true })
      : '<div class="ac-list-empty">没有符合筛选条件的企业<small>可放宽筛选条件或清空关键词后重试</small></div>';
    $$('#acChainList [data-drawer-company]').forEach((button) => button.addEventListener('click', () => toast(`正在查看「${button.dataset.drawerCompany}」的企业详情`)));
    // 分页改为居中样式，与产业图谱模块的企业清单列表保持一致
    const pager = $('#acChainPager');
    if (pager) {
      pager.innerHTML = pages > 1
        ? `<button class="pager-button" type="button" data-chain-page="${state.chainPage - 1}" aria-label="上一页" ${state.chainPage === 1 ? 'disabled' : ''}><svg class="ui-icon mini"><use href="#icon-arrow-right"></use></svg></button><span class="pager-info">第 <b class="pager-current">${state.chainPage}</b> / ${pages} 页 · 共 ${visible.length} 家</span><button class="pager-button next" type="button" data-chain-page="${state.chainPage + 1}" aria-label="下一页" ${state.chainPage === pages ? 'disabled' : ''}><svg class="ui-icon mini"><use href="#icon-arrow-right"></use></svg></button>`
        : '';
      $$('#acChainPager [data-chain-page]').forEach((button) => button.addEventListener('click', () => {
        const page = Number(button.dataset.chainPage);
        if (!page || page < 1 || page > pages || page === state.chainPage) return;
        state.chainPage = page;
        renderChainCompanies();
        list.scrollTop = 0;
      }));
    }
    renderFilterBar('chain');
  }

  function resetChainFilters() {
    drawerFilterDefs(state.chainCompanies, 'chain').forEach((def) => { state.chainFilter[def.key] = drawerFilterInitial(def); });
    state.chainNodeKeyword = '';
    state.chainNodeExpanded.clear();
    state.chainPage = 1;
    renderChainCompanies();
  }

  function exportChainCompanies() {
    if (!requireFrontPerm('fa-chain', 'AI 清单导出')) return;
    const visible = state.chainVisible.length ? state.chainVisible : state.chainCompanies;
    if (!visible.length) return;
    const chain = state.chain || (state.nodes[0] && state.nodes[0].l1) || '产业链';
    // 导出时关联节点列展开为完整节点路径，便于在表格里直接定位环节
    const rows = [['序号', '企业名称', '关联节点', '企业荣誉', '联系电话', '联系邮箱', '成立日期', '法定代表人', '注册资本', '省份', '城市', '区县']];
    visible.forEach((company, index) => rows.push([String(index + 1), company.name, company.nodePath || company.nodeName || '', company.honors.join('、'), company.phone, company.email, company.date, company.legal, company.capital, company.province, company.city, company.district]));
    const csv = '\ufeff' + rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${chain}上链企业清单.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('已导出上链企业清单');
  }

  /* ============ 嵌入式图谱视图控制：列宽适配、鸟瞰图、全屏、还原 ============ */
  const mapView = { fullscreen: false, minimapOpen: true, raf: 0, scale: 0, offsetX: 0, offsetY: 0 };

  // 横向铺满可用宽度：列数固定后按容器宽度均分；仅限制最小宽度，列少时拉宽铺满一屏，列多时保持最小宽度并横向滚动
  function fitMapColumns() {
    const scroller = $('#acMapScroll');
    const canvas = $('#acMapCanvas');
    const columns = canvas?.querySelector('.ac-map-columns');
    if (!scroller || !canvas || !columns) return;
    const count = Number(getComputedStyle(columns).getPropertyValue('--map-cols')) || columns.children.length || 1;
    const style = getComputedStyle(scroller);
    const inner = scroller.clientWidth - parseFloat(style.paddingLeft || 0) - parseFloat(style.paddingRight || 0);
    const colStyle = getComputedStyle(columns);
    const gap = parseFloat(colStyle.columnGap || colStyle.gap || '0') || 0;
    const avail = Math.max(0, inner - gap * (count - 1));
    let colWidth = count ? Math.floor(avail / count) : avail;
    colWidth = Math.max(MAP_MIN_COL, colWidth);
    columns.style.gridTemplateColumns = `repeat(${count}, ${colWidth}px)`;
    // 总宽未超出内容区时整体居中，超出时左对齐并可横向滚动
    const totalWidth = colWidth * count + gap * (count - 1);
    columns.style.justifyContent = totalWidth <= inner ? 'center' : 'start';
    canvas.style.width = totalWidth > inner ? `${totalWidth}px` : '';
  }

  // 鸟瞰图：把整张图谱按等比缩放绘制到画布上，并用视口框标出当前可见区域
  function drawMinimap() {
    const box = $('#acMapMinimapBox');
    const scroller = $('#acMapScroll');
    const canvas = $('#acMapMinimapCanvas');
    const viewport = $('#acMapMinimapViewport');
    const stage = $('#acMapMinimapStage');
    if (!box || !scroller || !canvas || !viewport || !stage) return;

    // 图谱一屏放得下时不需要拖动：隐藏鸟瞰视图区，并禁用鸟瞰按钮
    const overflowX = scroller.scrollWidth > scroller.clientWidth + 1;
    const overflowY = scroller.scrollHeight > scroller.clientHeight + 1;
    const canNavigate = overflowX || overflowY;
    const button = $('#acMapMinimap');
    if (button) {
      button.disabled = !canNavigate;
      button.classList.toggle('is-active', canNavigate && mapView.minimapOpen);
      const label = !canNavigate ? '当前图谱无需鸟瞰图' : (mapView.minimapOpen ? '收起鸟瞰图' : '展开鸟瞰图');
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
    }
    box.hidden = !canNavigate || !mapView.minimapOpen;
    if (box.hidden) return;

    const stageW = stage.clientWidth || 92;
    const stageH = stage.clientHeight || 120;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(stageW * dpr);
    canvas.height = Math.round(stageH * dpr);
    canvas.style.width = `${stageW}px`;
    canvas.style.height = `${stageH}px`;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, stageW, stageH);

    const contentW = Math.max(1, scroller.scrollWidth);
    const contentH = Math.max(1, scroller.scrollHeight);
    // 等比缩放并居中，保持图谱真实长宽比，避免压缩失真
    const scale = Math.min(stageW / contentW, stageH / contentH);
    const offsetX = (stageW - contentW * scale) / 2;
    const offsetY = (stageH - contentH * scale) / 2;
    mapView.scale = scale;
    mapView.offsetX = offsetX;
    mapView.offsetY = offsetY;

    const base = scroller.getBoundingClientRect();
    const toX = (left) => offsetX + (left - base.left + scroller.scrollLeft) * scale;
    const toY = (top) => offsetY + (top - base.top + scroller.scrollTop) * scale;

    // 缩略绘制各列与分组卡（与产业图谱模块鸟瞰图同样的画法）
    $$('#acMapScroll .stage-column').forEach((col) => {
      const rect = col.getBoundingClientRect();
      const x = toX(rect.left);
      const y = toY(rect.top);
      const w = Math.max(1, rect.width * scale);
      const h = Math.max(1, rect.height * scale);
      const head = col.querySelector('.stage-heading');
      const tone = head ? getComputedStyle(head).color : '#4a8fe7';
      ctx.fillStyle = 'rgba(230, 240, 250, .92)';
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 0.65;
      ctx.strokeStyle = tone;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + .5, y + .5, Math.max(1, w - 1), Math.max(1, h - 1));
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = tone;
      $$('.node-card', col).forEach((group) => {
        const gr = group.getBoundingClientRect();
        ctx.fillRect(toX(gr.left), toY(gr.top), Math.max(1, gr.width * scale), Math.max(1, gr.height * scale));
      });
      ctx.globalAlpha = 1;
    });

    // 视口框：只有存在横向或纵向滚动时才展示
    viewport.hidden = !overflowX && !overflowY;
    if (!viewport.hidden) {
      viewport.style.left = `${offsetX + scroller.scrollLeft * scale}px`;
      viewport.style.top = `${offsetY + scroller.scrollTop * scale}px`;
      viewport.style.width = `${Math.max(6, Math.min(contentW, scroller.clientWidth) * scale)}px`;
      viewport.style.height = `${Math.max(6, Math.min(contentH, scroller.clientHeight) * scale)}px`;
    }
  }

  function syncMapView() {
    cancelAnimationFrame(mapView.raf);
    mapView.raf = requestAnimationFrame(() => {
      fitMapColumns();
      drawMinimap();
    });
  }

  // 全屏 / 退出全屏：仅切换承载容器，鸟瞰图与还原始终作用于当前视图
  function setMapFullscreen(next) {
    const wrap = $('#acEmbeddedGraph');
    const task = $('#acTaskComplete');
    if (!wrap || !task) return;
    mapView.fullscreen = next;
    task.classList.toggle('ac-map-fullscreen', next);
    document.body.classList.toggle('ac-map-fullscreen-open', next);
    const button = $('#acMapFullscreen');
    if (button) {
      const use = button.querySelector('use');
      if (use) use.setAttribute('href', next ? '#icon-minimize' : '#icon-maximize');
      button.setAttribute('aria-label', next ? '退出全屏' : '全屏查看');
      button.setAttribute('title', next ? '退出全屏' : '全屏查看');
    }
    window.requestAnimationFrame(() => syncMapView());
  }

  // 还原：在当前视图（默认卡片或全屏）内回到初始状态——折叠全展开、滚动归位、清除选中
  function resetMapView() {
    state.mapCollapsed.clear();
    state.mapColCollapsed.clear();
    const search = $('#acMapSearch');
    if (search) search.value = '';
    state.selectedNodeId = '';
    renderEmbeddedGraph();
    const scroller = $('#acMapScroll');
    if (scroller) { scroller.scrollTop = 0; scroller.scrollLeft = 0; }
    window.requestAnimationFrame(() => syncMapView());
  }

  function bindMapViewTools() {
    $('#acMapMinimap')?.addEventListener('click', () => {
      mapView.minimapOpen = !mapView.minimapOpen;
      const button = $('#acMapMinimap');
      button.classList.toggle('is-active', mapView.minimapOpen);
      button.setAttribute('aria-label', mapView.minimapOpen ? '收起鸟瞰图' : '展开鸟瞰图');
      button.setAttribute('title', mapView.minimapOpen ? '鸟瞰图' : '展开鸟瞰图');
      drawMinimap();
    });
    $('#acMapFullscreen')?.addEventListener('click', () => setMapFullscreen(!mapView.fullscreen));
    $('#acMapReset')?.addEventListener('click', () => { resetMapView(); toast('已恢复默认视图'); });
    $('#acMapSearch')?.addEventListener('input', applyMapSearch);

    // 完成页页签：产业图谱 / 整链上链企业清单
    $$('[data-task-graph-tab]').forEach((button) => button.addEventListener('click', () => setDoneTab(button.dataset.taskGraphTab)));
    $('#acChainSearch')?.addEventListener('input', () => { state.chainPage = 1; renderChainCompanies(); });
    $('#acChainClear')?.addEventListener('click', () => {
      $('#acChainSearch').value = '';
      resetChainFilters();
      renderFilterBar('chain');
    });
    $('#acChainExport')?.addEventListener('click', exportChainCompanies);

    // 节点详情抽屉：关闭 / 点击遮罩 / 清空筛选 / 导出清单
    $('#acNodeDrawerClose')?.addEventListener('click', closeNodeDrawer);
    $('#acNodeDrawerBackdrop')?.addEventListener('click', (event) => { if (event.target.id === 'acNodeDrawerBackdrop') closeNodeDrawer(); });
    $('#acReportModal')?.addEventListener('click', (event) => { if (event.target.id === 'acReportModal') closeModal('#acReportModal'); });
    $('#acDrawerSearch')?.addEventListener('input', () => { state.drawerPage = 1; renderDrawerCompanies(); });
    $('#acDrawerClear')?.addEventListener('click', () => {
      $('#acDrawerSearch').value = '';
      resetDrawerFilters();
    });
    $('#acNodeDrawerExport')?.addEventListener('click', exportDrawerCompanies);
    // 环节口径：查看 → 编辑 → 提交变更任务
    $('#acNodeRuleView')?.addEventListener('click', openNodeRuleModal);
    $('#acNodeRuleEdit')?.addEventListener('click', () => setRuleEditing(true));
    $('#acNodeRuleSubmit')?.addEventListener('click', submitNodeRuleChange);
    $('#acNodeRuleModalClose')?.addEventListener('click', () => closeModal('#acNodeRuleModal'));
    $('#acNodeRuleModal')?.addEventListener('click', (event) => { if (event.target.id === 'acNodeRuleModal') closeModal('#acNodeRuleModal'); });

    const wrap = $('#acMapScroll');
    wrap?.addEventListener('scroll', () => {
      cancelAnimationFrame(mapView.raf);
      mapView.raf = requestAnimationFrame(drawMinimap);
    }, { passive: true });

    // 鸟瞰图点击定位 / 拖动视口框（等比缩放，需用最近一次绘制的 scale 与偏移反算）
    const stage = $('#acMapMinimapStage');
    let dragging = false;
    const jumpTo = (clientX, clientY) => {
      if (!stage) return;
      const scroller = $('#acMapScroll');
      if (!scroller) return;
      const rect = stage.getBoundingClientRect();
      const scale = mapView.scale || 0;
      if (!scale) return;
      const contentX = (clientX - rect.left - (mapView.offsetX || 0)) / scale;
      const contentY = (clientY - rect.top - (mapView.offsetY || 0)) / scale;
      scroller.scrollLeft = contentX - scroller.clientWidth / 2;
      scroller.scrollTop = contentY - scroller.clientHeight / 2;
      drawMinimap();
    };
    stage?.addEventListener('pointerdown', (event) => {
      dragging = true;
      jumpTo(event.clientX, event.clientY);
      try { stage.setPointerCapture?.(event.pointerId); } catch (error) { /* 部分环境不支持指针捕获 */ }
    });
    stage?.addEventListener('pointermove', (event) => { if (dragging) jumpTo(event.clientX, event.clientY); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => stage?.addEventListener(type, () => { dragging = false; }));

    window.addEventListener('resize', () => { if (mapView.fullscreen || $('#acTaskComplete')?.classList.contains('active')) syncMapView(); });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!$('#acTreeActionModal')?.hidden) { closeModal('#acTreeActionModal'); state.treeAction = null; return; }
      if (!$('#acTreeDeleteModal')?.hidden) { closeModal('#acTreeDeleteModal'); state.treeAction = null; return; }
      if (!$('#acNodeDrawerBackdrop')?.hidden) { closeNodeDrawer(); return; }
      if (!$('#acReportModal')?.hidden) { closeModal('#acReportModal'); return; }
      if (mapView.fullscreen) setMapFullscreen(false);
    });
  }

  function bindEvents() {
    const toggle = $('#aiNavToggle');
    if (toggle) {
      toggle.addEventListener('click', (event) => {
        event.stopPropagation();
        const dropdown = toggle.closest('.nav-dropdown-ai');
        dropdown.classList.remove('suppressed');
        const expanded = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', String(!expanded));
        dropdown.classList.toggle('open', !expanded);
      });
    }
    const aiDropdown = toggle?.closest('.nav-dropdown-ai');
    $$('[data-ai-subview]').forEach((button) => button.addEventListener('click', (event) => {
      event.stopPropagation();
      aiDropdown?.classList.remove('open');
      aiDropdown?.classList.add('suppressed');
      toggle?.setAttribute('aria-expanded', 'false');
      window.WuduSetView?.(button.dataset.aiSubview);
    }));
    // 收起状态保持到用户再次把鼠标移回主入口，避免移开瞬间又因 hover 展开
    toggle?.addEventListener('mouseenter', () => aiDropdown.classList.remove('suppressed'));
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.nav-dropdown-ai')) $('#aiNavToggle')?.closest('.nav-dropdown-ai')?.classList.remove('open');
      if (!event.target.closest('.ac-ai-pop-wrap')) $('#acAiPopover').hidden = true;
    });

    $$('[data-aside-tab]').forEach((button) => button.addEventListener('click', () => {
      const tab = button.dataset.asideTab;
      $$('[data-aside-tab]').forEach((item) => item.classList.toggle('active', item === button));
      $('#acChatPanel').hidden = tab !== 'chat';
      $('#acSourcePanel').hidden = tab !== 'source';
    }));
    $$('.ac-hot-chip').forEach((button) => button.addEventListener('click', () => { $('#acChainInput').value = button.dataset.chain; }));
    $$('.ac-req-chip').forEach((button) => button.addEventListener('click', () => {
      const input = $('#acRequirementInput');
      input.value = input.value ? `${input.value.replace(/[；;]\s*$/, '')}；${button.dataset.req}` : button.dataset.req;
      input.focus();
    }));
    const resetEntry = () => {
      resetTaskWorkspace();
      showStage('entry');
      $('#acChainInput').focus();
    };
    $('#acPersonalFile').addEventListener('change', (event) => {
      const maxSize = 30 * 1024 * 1024;
      const files = [...(event.target.files || [])];
      const oversized = files.filter((file) => file.size > maxSize);
      let added = 0;
      files.filter((file) => file.size <= maxSize).forEach((file) => {
        if (!state.personalFiles.some((item) => item.name === file.name && item.size === file.size)) {
          state.personalFiles.push({ name: file.name, size: file.size, type: file.type, importedAt: today(), fileRef: file });
          added += 1;
        }
      });
      event.target.value = '';
      savePersonalFiles();
      renderPersonalFiles();
      if (oversized.length) toast(`单个文件不得超过 30MB，已跳过 ${oversized.length} 个文件`);
      else if (added) toast(`已导入 ${added} 个文件到个人信源库`);
    });
    $('#acGenerateBtn').addEventListener('click', generateReport);
    $('#acNewProject').addEventListener('click', resetEntry);
    $('#acBackEntry').addEventListener('click', () => showStage('entry'));
    $('#acBackReport').addEventListener('click', () => showStage('report'));
    $('#acDoneReport').addEventListener('click', openTaskReport);
    // 图谱生成中：左侧页签在「上一步研报」与「引用信源」之间切换
    $$('[data-graph-live-tab]').forEach((button) => button.addEventListener('click', () => setGraphLiveTab(button.dataset.graphLiveTab)));
    $('#acLiveReportOpen')?.addEventListener('click', () => openReportForTask(draftTask() || state.tasks.find((item) => item.id === state.activeTaskId)));
    // 任务页三个页签
    $$('[data-task-tab]').forEach((button) => button.addEventListener('click', () => setTaskTab(button.dataset.taskTab)));
    $('#acTaskReportOpen')?.addEventListener('click', openTaskReport);
    $('#acTaskNodeExpand')?.addEventListener('click', () => openTaskTree(state.tasks.find((item) => item.id === state.activeTaskId)));
    $('#acMapExport')?.addEventListener('click', exportNodes);
    $('#acGenerateGraph').addEventListener('click', () => {
      if (!requireFrontPerm('fa-chain', 'AI 生成产业图谱')) return;
      runLoading('graph', () => {
        state.graphVersion += 1;
        state.nodes = makeNodes(state.chain);
        state.soloOff = new Set();
        // 首次生成也要过一遍编号：分组自身默认「单独上链」，需要补出各自的分组记录与 N00x 编号
        renumberNodes();
        clearDirty();
        state.collapsed.clear();
        renderGraph();
        syncTask({ status: '图谱待确认', stage: 'graph' });
        showStage('graph');
        toast('图谱已生成，可在层级树中调整节点');
      });
    });
    $('#acChatSend').addEventListener('click', () => sendChat());
    $('#acChatFile').addEventListener('change', (event) => {
      const files = [...(event.target.files || [])];
      files.forEach((file) => {
        if (!state.chatFiles.some((item) => item.name === file.name && item.size === file.size)) state.chatFiles.push(file);
      });
      event.target.value = '';
      renderChatFiles();
      if (files.length) toast(`已添加 ${files.length} 个参考文件`);
    });
    $('#acChatInput').addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendChat(); }
    });
    $$('#acChatQuick button').forEach((button) => button.addEventListener('click', () => sendChat(button.dataset.chatPrompt)));

    $('#acBackTree').addEventListener('click', () => setGraphTab('tree'));
    $('#acSaveNodes').addEventListener('click', () => {
      if (!state.dirty) return;
      clearDirty();
      renderTree();
      setGraphTab('tree');
      toast('节点修改已保存');
    });
    $('#acTree').addEventListener('click', (event) => {
      const action = event.target.closest('[data-tree-action]');
      if (action) {
        if (action.disabled) return;
        if (action.dataset.treeAction === 'up' || action.dataset.treeAction === 'down') moveTreeNode(action);
        else openTreeActionModal(action);
        return;
      }
      const caret = event.target.closest('[data-tree-key]');
      if (!caret) return;
      const key = caret.dataset.treeKey;
      if (state.collapsed.has(key)) state.collapsed.delete(key); else state.collapsed.add(key);
      caret.classList.toggle('collapsed', state.collapsed.has(key));
      const children = $$('[data-tree-children]', $('#acTree')).find((item) => item.dataset.treeChildren === key);
      if (children) children.classList.toggle('hidden', state.collapsed.has(key));
    });
    $('#acTreeActionConfirm').addEventListener('click', confirmTreeAction);
    $('#acTreeActionName').addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      confirmTreeAction();
    });
    $('#acTreeDeleteConfirm').addEventListener('click', confirmTreeDelete);

    const rows = $('#acNodeRows');
    rows.addEventListener('input', (event) => {
      const cell = event.target.closest('td[contenteditable]');
      if (!cell) return;
      const node = state.nodes.find((item) => item.id === cell.closest('tr').dataset.nodeId);
      if (node) { node[cell.dataset.field] = cell.textContent.trim(); ensureLeafLevel(node); markDirty(); }
    });
    rows.addEventListener('change', (event) => {
      const select = event.target.closest('.ac-type-select');
      if (!select) return;
      const node = state.nodes.find((item) => item.id === select.closest('tr').dataset.nodeId);
      if (node) { node.type = select.value; markDirty(); renderTree(); }
    });
    rows.addEventListener('click', (event) => {
      const button = event.target.closest('[data-del-id]');
      if (!button) return;
      state.nodes = state.nodes.filter((node) => node.id !== button.dataset.delId);
      renumberNodes();
      renderTable(); renderTree(); markDirty();
    });
    rows.addEventListener('keydown', (event) => {
      const cell = event.target.closest('td[contenteditable]');
      if (!cell || event.key !== 'Enter') return;
      event.preventDefault();
      const cells = $$('td[contenteditable]', rows);
      cells[cells.indexOf(cell) + 1]?.focus();
    });
    rows.addEventListener('paste', (event) => {
      const cell = event.target.closest('td[contenteditable]');
      const text = event.clipboardData?.getData('text/plain') || '';
      if (!cell || !/[\t\n]/.test(text)) return;
      event.preventDefault();
      const pasted = text.trim().split(/\r?\n/).map((line) => line.split('\t'));
      const fields = NODE_FIELDS.map((field) => field.key);
      const rowIndex = state.nodes.findIndex((node) => node.id === cell.closest('tr').dataset.nodeId);
      const colIndex = fields.indexOf(cell.dataset.field);
      pasted.forEach((line, offset) => {
        while (state.nodes.length <= rowIndex + offset) addNode();
        line.forEach((value, column) => {
          if (colIndex + column < fields.length) state.nodes[rowIndex + offset][fields[colIndex + column]] = value.trim();
        });
      });
      renderTable(); renderTree(); markDirty();
      toast(`已粘贴 ${pasted.length} 行数据`);
    });
    $('#acExportXlsx')?.addEventListener('click', exportNodes);

    $('#acAiOptBtn').addEventListener('click', (event) => {
      event.stopPropagation();
      const popover = $('#acAiPopover');
      popover.hidden = !popover.hidden;
    });
    $('#acAiPopClose').addEventListener('click', () => { $('#acAiPopover').hidden = true; });
    $$('[data-opt-mode]').forEach((button) => button.addEventListener('click', () => {
      state.optMode = button.dataset.optMode;
      $$('[data-opt-mode]').forEach((item) => item.classList.toggle('active', item === button));
      if (state.optMode === 'debug') {
        $('#acAiPopover').hidden = true;
        $('#acOptProblem').value = '';
        $('#acOptExpect').value = '';
        openModal('#acOptModal');
        $('#acOptProblem').focus();
      } else {
        $('#acAiPromptInput').focus();
      }
    }));
    function runOptimization() {
      const prompt = $('#acAiPromptInput').value.trim();
      if (!prompt) { toast('请输入优化要求'); return; }
      $('#acAiPopover').hidden = true;
      $('#acAiPromptInput').value = '';
      setGraphTab('table');
      toast('AI 正在按你的要求优化节点表…');
      setTimeout(() => toast(applyOptimization(prompt)), 1100);
    }
    $('#acAiPromptSend').addEventListener('click', runOptimization);
    $('#acAiPromptInput').addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); runOptimization(); } });
    $$('[data-ac-modal-close]').forEach((button) => button.addEventListener('click', () => {
      const backdrop = button.closest('.ac-modal-backdrop, .drawer-backdrop');
      if (backdrop) {
        if (backdrop.id === 'acPersonalPreviewModal') revokePreviewUrl();
        closeModal(`#${backdrop.id}`);
      }
    }));

    $('#acSubmitTask').addEventListener('click', submitTask);
    $('#acConfirmSubmit').addEventListener('click', confirmTask);
    $('#acOptSubmit').addEventListener('click', () => {
      const problem = $('#acOptProblem').value.trim();
      const expect = $('#acOptExpect').value.trim();
      if (!problem || !expect) { toast('请填写两个必填项'); return; }
      closeModal('#acOptModal');
      $('#acAiPromptInput').value = `${problem}；${expect}`;
      setGraphTab('table');
      toast('AI 正在按调试结果优化节点表…');
      setTimeout(() => toast(applyOptimization(`${problem} ${expect}`)), 1100);
    });
  }

  function boot() {
    bindEvents();
    bindMapViewTools();
    seedSampleTask();
    renderTaskList();
    state.personalFiles = loadPersonalFiles();
    renderPersonalFiles();
    renderTree();
    renderTable();
    showStage('entry');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
