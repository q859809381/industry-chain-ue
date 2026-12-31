const industryTypeOrder = ['六大未来产业', '六大新兴支柱产业', '六张网'];

const nationalIndustryEntries = (Array.isArray(nationalIndustryCatalog) ? nationalIndustryCatalog : [])
  .map((entry, order) => ({ ...entry, order }));
const nationalIndustryTypeMap = nationalIndustryEntries.reduce((map, entry) => {
  const types = map.get(entry.name) || [];
  if (!types.includes(entry.type)) types.push(entry.type);
  map.set(entry.name, types);
  return map;
}, new Map());

// The national catalog and provincial systems use different but overlapping names.
// Keep the catalog labels visible while using these source-backed aliases for joins.
const industryNameAliases = {
  '半导体与集成电路': ['半导体与集成电路', '集成电路', '半导体', '集成电路与电子元器件'],
  '钢材产业': ['钢材产业', '钢铁', '精品钢铁', '绿色钢铁', '特钢', '冶金', '新型冶金', '高品质钢铁材料'],
  '石化产业': ['石化产业', '石化', '石油化工', '石化化工', '绿色石化', '精细石化', '精细化工', '现代石化', '现代化工', '煤化工', '现代煤化工', '能源化工'],
  '船舶产业': ['船舶产业', '船舶', '船舶海工', '船舶与海工装备', '海工装备', '海洋经济'],
  '电子信息': ['电子信息', '新一代电子信息', '光电子信息', '新一代光电信息', '电子元器件', '数字信息', '信息服务', '信息技术服务'],
  '机械装备': ['机械装备', '机械', '工程机械', '装备制造', '先进装备制造', '高端装备制造', '高端装备', '重大技术装备', '农机装备', '轨道交通装备'],
  '高端新材料': ['高端新材料', '新材料', '先进新材料', '先进材料', '新型材料', '前沿新材料', '新型功能材料', '特种金属材料', '稀土新材料', '轻量化材料', '高端铝材', '煤基新材料'],
  '基础零部件和元器件': ['基础零部件和元器件', '零部件', '元器件', '汽车及零部件', '汽车整车及零部件'],
  '基础软件和工业软件': ['基础软件和工业软件', '基础软件', '工业软件', '高端软件', '软件', '软件与信息服务', '信息服务'],
  '工业母机': ['工业母机', '数控机床', '机床', '工业母机产业集群'],
  '高端仪器仪表': ['高端仪器仪表', '仪器仪表', '仪器仪表产业集群', '精密仪器设备'],
  '重大技术装备': ['重大技术装备', '高端装备制造', '高端装备', '装备制造', '先进装备制造', '工程机械', '煤机装备'],
  '新一代信息技术': ['新一代信息技术', '新一代电子信息', '新一代光电信息', '信息技术', '电子信息', '光电子', '光电子信息', '数字信息', '数字产业', '数字经济', '数字服务', '算力大数据', '信创', '软件'],
  '新能源': ['新能源', '绿色能源', '风光新能源', '清洁能源', '新能源锂电', '新能源新材料', '新能源及储能', '新能源及绿色低碳', '新能源与智能网联汽车', '光伏', '硅光伏', '光伏储能', '储能', '氢能'],
  '新材料': ['新材料', '先进新材料', '先进材料', '新型材料', '前沿新材料', '新型功能材料', '特种金属材料', '稀土新材料', '轻量化材料', '高端新材料', '煤基新材料', '材料'],
  '智能网联新能源汽车': ['智能网联新能源汽车', '智能网联汽车', '新能源汽车', '新能源与智能网联汽车', '汽车及零部件', '汽车整车及零部件'],
  '机器人': ['机器人', '智能机器人', '人形机器人', '人工智能与机器人'],
  '生物医药': ['生物医药', '高端生物医药', '现代医药', '医药健康', '生物医药与健康', '生物医药和先进医疗装备', '健康医药产业', '食品医药', '中医药', '中藏药', '大健康'],
  '高端装备': ['高端装备', '高端装备制造', '先进装备制造', '装备制造', '重大技术装备', '工程机械', '轨道交通装备', '农机装备'],
  '航空航天': ['航空航天', '航空制造', '航天', '空天信息', '空天海洋', '深海空天', '航天装备', '商业航天'],
  '低空经济': ['低空经济', '低空装备'],
  '海洋经济': ['海洋经济', '海洋', '海工装备', '船舶海工', '深海', '空天海洋'],
  '新型电池': ['新型电池', '新能源锂电', '锂电储能', '储能', '新能源及储能'],
  '商业航天': ['商业航天', '航天', '航空航天', '航天装备'],
  '低空装备': ['低空装备', '低空经济'],
  '量子科技': ['量子科技', '量子信息', '区块链与量子信息'],
  '生物制造': ['生物制造', '合成生物', '生命生物技术', '生物经济', '生命科学', '生命工程', '未来生命健康'],
  '绿色氢能': ['绿色氢能', '氢能', '氢能与新型储能', '绿色能源'],
  '核聚变能': ['核聚变能', '核聚变能源'],
  '脑机接口': ['脑机接口', '脑科学与脑机接口'],
  '具身智能': ['具身智能', '人形机器人', '类脑智能', '人工智能', '智能机器人'],
  '第六代移动通信': ['第六代移动通信', '6G'],
  '新型储能': ['新型储能', '储能', '新型电池', '新能源及储能', '锂电储能', '氢能与新型储能'],
  '智能机器人': ['智能机器人', '机器人', '人形机器人', '人工智能与机器人'],
  '绿色氢能和核聚变能': ['绿色氢能和核聚变能', '绿色氢能', '氢能', '核聚变能', '核聚变能源', '核聚变'],
  '6G': ['6G', '第六代移动通信'],
  '算力网': ['算力网', '算力网络', '算力', '算力大数据'],
  '物联网': ['物联网', '工业互联网'],
  '新型电网': ['新型电网', '智能电网', '电网'],
  '水网': ['水网', '国家水网'],
  '新一代通信网': ['新一代通信网', '新一代信息网络', '通信网络'],
  '城市地下管网': ['城市地下管网', '地下管网', '管网']
};

function normalizeIndustryName(value) {
  return String(value || '')
    .replace(/[\s\u00a0]+/g, '')
    .replace(/[（）]/g, (char) => char === '（' ? '(' : ')')
    .toLowerCase();
}

function industryNameMatches(entryName, selectedName) {
  if (!selectedName || selectedName === '不限') return true;
  const normalizedEntry = normalizeIndustryName(entryName);
  const normalizedSelected = normalizeIndustryName(selectedName);
  if (!normalizedEntry || !normalizedSelected) return false;
  if (normalizedEntry === normalizedSelected) return true;
  const aliases = industryNameAliases[selectedName] || [selectedName];
  return aliases.some((alias) => {
    const normalizedAlias = normalizeIndustryName(alias);
    return normalizedAlias === normalizedEntry || normalizedEntry.includes(normalizedAlias);
  });
}

function cleanChainName(value) {
  return String(value || '')
    .replace(/^\s*[：:、,，;；]+/, '')
    .replace(/^\s*(?:[一二三四五六七八九十]+[、.．:：]|\d+[、.．:：]|[（(][一二三四五六七八九十]+[）)])\s*/, '')
    .replace(/^\s*[:：]\s*/, '')
    .replace(/^\s*\d+[.)）]\s*/, '')
    .replace(/^\s+|\s+$/g, '')
    .trim();
}

function extractChainNames(rawChains) {
  const names = String(rawChains || '')
    .replace(/低空经\s*[\r\n]+\s*济/g, '低空经济')
    .replace(/新装\s*[\r\n]+\s*备/g, '新装备')
    .replace(/人工智能及新一代信息技术产\s*[\r\n]+\s*业集群/g, '人工智能及新一代信息技术产业集群')
    .replace(/高端苦涩家居/g, '高端家居')
    .replace(/[\r\n]+/g, '、')
    .split(/[、,，;；]/)
    .map(cleanChainName)
    .map((name) => name.replace(/^[^：:]{1,24}[：:]\s*/, '').trim())
    .map((name) => name.replace(/[。．]+$/g, '').trim())
    .filter((name) => name.length > 1)
    .filter((name) => !/^(?:世界级|国家级|区域级|\d+|[一二三四五六七八九十]+大[^\s]*产业(?:集群)?|[^\s]*产业集群)$/.test(name))
    .filter((name) => !/(?:万亿级|千亿级|百亿级|五千亿级|个产业|产业体系|核心产业链名称)/.test(name))
    .filter((name) => !/^(?:新装|业集群|旅游业\d+|冶金建材\d+)$/.test(name));
  return [...new Set(names)];
}

const futureIndustryPattern = /未来|量子|脑机|脑科学|6G|元宇宙|氢能|生物制造|合成生物|原子级|超导|超宽禁带|聚变|深海空天|前沿/;
const strategicIndustryPattern = /半导体|集成电路|电子信息|信息技术|人工智能|新能源|储能|新材料|新型材料|功能材料|先进材料|高端装备|重大技术装备|智能|生物医药|生物技术|光电|光伏|数字|软件|精密仪器|航空航天|空天|机器人|低空|区块链|算力|信创|碳中和|绿色能源|医药健康|科技服务|智慧城市|生命生物/;
const traditionalIndustryPattern = /钢铁|冶金|石化|石油|化工|煤炭|煤电|煤化工|船舶|海工|纺织|轻工|食品|农产品|建材|机械|汽车|家电|铝|有色|矿产|农业|旅游|物流|金融|文旅/;

function inferIndustryTypes(name) {
  const officialTypes = nationalIndustryTypeMap.get(name);
  if (officialTypes?.length) return [...officialTypes];
  const types = [];
  if (traditionalIndustryPattern.test(name)) types.push('传统产业');
  if (strategicIndustryPattern.test(name)) types.push('战略性新兴产业');
  if (futureIndustryPattern.test(name)) types.push('未来产业');
  if (/电子信息|机械装备|高端新材料|重大技术装备/.test(name)) {
    if (!types.includes('传统产业')) types.push('传统产业');
    if (!types.includes('战略性新兴产业')) types.push('战略性新兴产业');
  }
  return types.length ? types : ['传统产业'];
}

const regionCatalog = officialRegionCatalog.map((item) => {
  const chainNames = extractChainNames(item.coreChains);
  return {
    ...item,
    chainNames,
    industryEntries: chainNames.map((name) => ({ name, types: inferIndustryTypes(name) }))
  };
});

// The workbook is province-level. Keep the finer administrative scope available
// for filtering without implying that the attached company sample has city data.
const provinceAreaCatalog = {
  北京市: { cities: ['北京市'], districts: ['东城区', '西城区', '朝阳区', '海淀区', '丰台区', '通州区', '顺义区'] },
  天津市: { cities: ['天津市'], districts: ['和平区', '河东区', '河西区', '南开区', '滨海新区', '武清区'] },
  河北省: { cities: ['石家庄市', '唐山市', '秦皇岛市', '保定市', '廊坊市'], districts: ['长安区', '路北区', '海港区', '莲池区', '安次区'] },
  山西省: { cities: ['太原市', '大同市', '晋城市', '运城市'], districts: ['小店区', '迎泽区', '平城区', '城区'] },
  内蒙古自治区: { cities: ['呼和浩特市', '包头市', '鄂尔多斯市', '赤峰市'], districts: ['玉泉区', '昆都仑区', '东胜区'] },
  辽宁省: { cities: ['沈阳市', '大连市', '鞍山市', '丹东市'], districts: ['和平区', '甘井子区', '铁东区', '振兴区'] },
  吉林省: { cities: ['长春市', '吉林市', '四平市', '延边州'], districts: ['朝阳区', '南关区', '昌邑区'] },
  黑龙江省: { cities: ['哈尔滨市', '齐齐哈尔市', '大庆市', '牡丹江市'], districts: ['道里区', '南岗区', '龙凤区', '东安区'] },
  上海市: { cities: ['上海市'], districts: ['黄浦区', '徐汇区', '浦东新区', '闵行区', '嘉定区', '松江区'] },
  江苏省: { cities: ['南京市', '无锡市', '苏州市', '南通市', '常州市'], districts: ['鼓楼区', '滨湖区', '吴中区', '崇川区', '武进区'] },
  浙江省: { cities: ['杭州市', '宁波市', '温州市', '嘉兴市', '金华市'], districts: ['余杭区', '鄞州区', '鹿城区', '秀洲区', '金东区'] },
  安徽省: { cities: ['合肥市', '芜湖市', '蚌埠市', '马鞍山市'], districts: ['蜀山区', '包河区', '镜湖区', '龙子湖区'] },
  福建省: { cities: ['福州市', '厦门市', '泉州市', '漳州市'], districts: ['鼓楼区', '思明区', '丰泽区', '龙文区'] },
  江西省: { cities: ['南昌市', '九江市', '赣州市', '宜春市'], districts: ['红谷滩区', '浔阳区', '章贡区', '袁州区'] },
  山东省: { cities: ['济南市', '青岛市', '烟台市', '潍坊市', '济宁市'], districts: ['历下区', '市南区', '芝罘区', '奎文区', '任城区'] },
  河南省: { cities: ['郑州市', '洛阳市', '开封市', '南阳市', '许昌市'], districts: ['金水区', '洛龙区', '龙亭区', '宛城区', '魏都区'] },
  湖北省: { cities: ['武汉市', '宜昌市', '襄阳市', '荆州市'], districts: ['武昌区', '洪山区', '西陵区', '樊城区'] },
  湖南省: { cities: ['长沙市', '株洲市', '湘潭市', '岳阳市'], districts: ['芙蓉区', '岳麓区', '天元区', '岳阳楼区'] },
  广东省: { cities: ['广州市', '深圳市', '佛山市', '东莞市', '珠海市', '惠州市'], districts: ['天河区', '南山区', '禅城区', '顺德区', '香洲区', '惠城区'] },
  广西壮族自治区: { cities: ['南宁市', '柳州市', '桂林市', '北海市'], districts: ['青秀区', '柳南区', '象山区', '海城区'] },
  海南省: { cities: ['海口市', '三亚市', '儋州市'], districts: ['龙华区', '吉阳区', '那大镇'] },
  重庆市: { cities: ['重庆市'], districts: ['渝中区', '江北区', '沙坪坝区', '九龙坡区', '两江新区'] },
  四川省: { cities: ['成都市', '绵阳市', '德阳市', '宜宾市', '泸州市'], districts: ['武侯区', '涪城区', '旌阳区', '翠屏区', '江阳区'] },
  贵州省: { cities: ['贵阳市', '遵义市', '安顺市', '毕节市'], districts: ['观山湖区', '云岩区', '红花岗区', '西秀区'] },
  云南省: { cities: ['昆明市', '曲靖市', '玉溪市', '大理州'], districts: ['五华区', '盘龙区', '麒麟区', '红塔区'] },
  西藏自治区: { cities: ['拉萨市', '日喀则市', '林芝市'], districts: ['城关区', '桑珠孜区', '巴宜区'] },
  陕西省: { cities: ['西安市', '宝鸡市', '咸阳市', '渭南市'], districts: ['雁塔区', '未央区', '金台区', '秦都区'] },
  甘肃省: { cities: ['兰州市', '天水市', '酒泉市', '白银市'], districts: ['城关区', '秦州区', '肃州区', '白银区'] },
  青海省: { cities: ['西宁市', '海东市', '格尔木市'], districts: ['城东区', '乐都区', '格尔木市区'] },
  宁夏回族自治区: { cities: ['银川市', '石嘴山市', '吴忠市', '固原市'], districts: ['兴庆区', '金凤区', '大武口区', '利通区'] },
  新疆维吾尔自治区: { cities: ['乌鲁木齐市', '喀什地区', '库尔勒市', '克拉玛依市'], districts: ['天山区', '沙依巴克区', '喀什市区', '库尔勒市区'] }
};

const regionSystems = regionCatalog.map(({ province, system }) => ({ province, system }));

function getRegionCities(province) {
  return provinceAreaCatalog[province]?.cities || [];
}

function getRegionDistricts(province, city) {
  if (!province || province === '不限' || !city || city === '不限') return [];
  const catalog = provinceAreaCatalog[province] || { cities: [], districts: [] };
  if (catalog.districtsByCity?.[city]) return catalog.districtsByCity[city];
  if (catalog.cities.length <= 1) return catalog.districts || [];
  const cityIndex = catalog.cities.indexOf(city);
  const district = catalog.districts?.[cityIndex];
  return district ? [district] : (catalog.districts || []);
}

function resolveSimulatedAdministrativeArea(province, address) {
  const cities = getRegionCities(province);
  const city = cities.find((item) => address.includes(item)) || cities[0] || '不限';
  const districts = getRegionDistricts(province, city);
  const district = districts.find((item) => address.includes(item)) || districts[0] || '不限';
  return { city, district };
}

const industryProfiles = {};

const semiconductorStageMeta = {
  设计: { key: 'design', subtitle: '芯片架构、IP 与产品定义', color: 'blue' },
  制造: { key: 'manufacturing', subtitle: '晶圆制造与工艺平台', color: 'teal' },
  封测: { key: 'packaging', subtitle: '封装、测试与先进封装', color: 'amber' },
  EDA: { key: 'eda', subtitle: '电子设计自动化软件', color: 'coral' },
  IP: { key: 'ip', subtitle: '接口、基础与处理器 IP', color: 'violet' },
  设备: { key: 'equipment', subtitle: '晶圆、封装及工艺设备', color: 'blue' },
  材料: { key: 'materials', subtitle: '晶圆、化学品与衬底材料', color: 'teal' },
  零部件: { key: 'components', subtitle: '设备零部件与仪器仪表', color: 'amber' }
};

function createSemiconductorProfile() {
  const stageOrder = Object.keys(semiconductorStageMeta);
  const totalRows = semiconductorNodes.reduce((sum, node) => sum + node.rowCount, 0);
  const companyTotal = new Set(semiconductorNodes.flatMap((node) => expandNodeCompanies(node))).size;
  return {
    title: '半导体与集成电路',
    type: '战略性新兴产业',
    industryTypes: ['战略性新兴产业', '传统产业'],
    nodeCount: totalRows,
    total: companyTotal.toLocaleString('zh-CN'),
    tip: '附件将产业链拆分为 8 个一级环节、53 个二级环节和最长六级细分路径；核心环节按原表标注保留。',
    intro: '半导体与集成电路产业链覆盖芯片设计、晶圆制造、封装测试、EDA 与 IP、设备、材料和零部件等关键环节，贯穿从架构设计到制造交付的完整产业协作链条。',
    stages: stageOrder.map((stageName) => {
      const meta = semiconductorStageMeta[stageName];
      const sourceNodes = semiconductorNodes.filter((node) => node.l1 === stageName);
      return {
        ...meta,
        title: stageName,
        count: sourceNodes.length,
        nodes: sourceNodes.map((sourceNode) => ({
          isCore: sourceNode.isCore === true,
          corePaths: Array.isArray(sourceNode.corePaths) ? sourceNode.corePaths : [],
          name: sourceNode.l2,
          meta: `${sourceNode.rowCount} 条层级记录 · ${sourceNode.paths.length} 个细分环节`,
          companyTotal: Number(sourceNode.companyTotal || 0),
          companies: sourceNode.companyTotal.toLocaleString('zh-CN'),
          evidence: sourceNode.isCore ? '核心环节' : '产业配套',
          role: sourceNode.isCore ? '核心环节' : '产业配套',
          featured: sourceNode.isCore === true,
          coreCount: sourceNode.coreCount,
          rowCount: sourceNode.rowCount,
          paths: sourceNode.paths,
          terms: sourceNode.terms,
          companyNames: expandNodeCompanies(sourceNode),
          nodeSearchable: [sourceNode.l1, sourceNode.l2, ...sourceNode.paths, ...sourceNode.terms].join(' '),
          searchable: [sourceNode.l1, sourceNode.l2, ...sourceNode.paths, ...sourceNode.terms, ...expandNodeCompanies(sourceNode)].join(' ')
        }))
      };
    })
  };
}

const simulatedEnterpriseRegions = [
  ['上海市', '上海市浦东新区张江科学城'],
  ['北京市', '北京市海淀区中关村科技园'],
  ['江苏省', '江苏省苏州市工业园区'],
  ['广东省', '广东省深圳市南山区'],
  ['浙江省', '浙江省杭州市滨江区'],
  ['安徽省', '安徽省合肥市高新区'],
  ['湖北省', '湖北省武汉市东湖高新区'],
  ['四川省', '四川省成都市高新区'],
  ['陕西省', '陕西省西安市高新区'],
  ['山东省', '山东省济南市高新区'],
  ['天津市', '天津市滨海新区'],
  ['河北省', '河北省石家庄市高新区'],
  ['山西省', '山西省太原市小店区'],
  ['内蒙古自治区', '内蒙古自治区呼和浩特市科技城'],
  ['辽宁省', '辽宁省沈阳市浑南区'],
  ['吉林省', '吉林省长春市高新区'],
  ['黑龙江省', '黑龙江省哈尔滨市松北区'],
  ['福建省', '福建省厦门市思明区'],
  ['江西省', '江西省南昌市红谷滩区'],
  ['河南省', '河南省郑州市金水区'],
  ['湖南省', '湖南省长沙市岳麓区'],
  ['广西壮族自治区', '广西壮族自治区南宁市高新区'],
  ['海南省', '海南省海口市江东新区'],
  ['重庆市', '重庆市两江新区'],
  ['贵州省', '贵州省贵阳市观山湖区'],
  ['云南省', '云南省昆明市五华区'],
  ['西藏自治区', '西藏自治区拉萨市城关区'],
  ['甘肃省', '甘肃省兰州市城关区'],
  ['青海省', '青海省西宁市城东区'],
  ['宁夏回族自治区', '宁夏回族自治区银川市金凤区'],
  ['新疆维吾尔自治区', '新疆维吾尔自治区乌鲁木齐市高新区']
];

const simulatedEnterpriseRegionPattern = [
  0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5,
  6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
  22, 23, 24, 25, 26, 27, 28, 29, 30
];

const simulatedEnterpriseHonors = [
  ['高新技术企业', '专精特新企业', '科技型中小企业'],
  ['制造业单项冠军企业', '高新技术企业'],
  ['百强企业'],
  ['高新技术企业', '科技型中小企业'],
  ['专精特新企业', '小巨人企业'],
  ['科技型中小企业'],
  ['高新技术企业', '专精特新企业'],
  [],
  ['科技型中小企业'],
  ['专精特新企业', '科技型中小企业']
];

const simulatedEnterpriseCapitalPattern = [
  '50 万元', '120 万元', '200 万元', '300 万元', '500 万元',
  '800 万元', '1000 万元', '1500 万元', '3000 万元', '5000 万元',
  '1.2 亿元', '2.5 亿元', '5 亿元', '80 万元'
];

const simulatedFinancingRounds = ['天使轮', 'A轮', 'B轮', 'C轮及以上', '战略融资'];

// 完整注册地址：在省市区基础上按企业名称确定性生成街道、门牌号、楼栋楼层室，保证同一企业每次一致
const simulatedStreetNames = ['科技园路', '创新大道', '高新路', '信息大道', '软件园路', '创业路', '发展大道', '智造路', '学府路', '滨河路', '未来一路', '振兴路'];
const simulatedBuildingNames = ['1号楼', '2号楼', '3号楼', '5号楼', 'A座', 'B座', 'C座'];
function simulatedAddressHash(text) {
  // FNV-1a 32 位哈希：对中文短名称差异敏感，避免相近企业名生成相同地址
  let hash = 2166136261;
  const value = String(text || '');
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function buildFullRegisteredAddress(province, city, district, seed) {
  const hash = simulatedAddressHash(seed || `${province}${city}${district}`);
  const area = tidyCompanyAddress(`${province || ''}${city || ''}${district || ''}`);
  const road = simulatedStreetNames[hash % simulatedStreetNames.length];
  const number = 1 + ((hash >>> 4) % 998);
  const building = simulatedBuildingNames[(hash >>> 14) % simulatedBuildingNames.length];
  const floor = 1 + ((hash >>> 19) % 26);
  const room = String(101 + ((hash >>> 9) % 899));
  return `${area}${road}${number}号${building}${floor}层${room}室`;
}

const simulatedEnterpriseIntellectualPropertyPattern = [
  ['专利信息', '发明授权'],
  ['软件著作权'],
  ['作品著作权'],
  ['商标信息'],
  ['标准信息'],
  ['其他'],
  ['专利信息', '发明申请', '软件著作权'],
  ['专利信息', '实用新型', '商标信息'],
  ['专利信息', '外观专利', '标准信息'],
  ['软件著作权', '作品著作权']
];

function simulateDigits(seedText, count) {
  let hash = 2166136261;
  const text = String(seedText || 'company');
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  let output = '';
  for (let index = 0; index < count; index += 1) {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    output += (state >>> 16) % 10;
  }
  return output;
}

// 演示样本扩充：每个环节的企业清单补足到统一家数，让抽屉与清单页有更完整的展示量
const COMPANY_SAMPLE_TARGET = 40;

function expandNodeCompanies(node) {
  const names = [...node.companies];
  let extra = 0;
  while (names.length < COMPANY_SAMPLE_TARGET) {
    extra += 1;
    names.push(`${node.l2}样本企业${String(extra).padStart(2, '0')}`);
  }
  return names;
}

function buildChainCompanyRecords(nodes, displayNamePrefix = '芯链示范企业') {
  let recordIndex = 0;
  return nodes.flatMap((node) => expandNodeCompanies(node).map((name) => {
    const index = recordIndex++;
    const regionIndex = simulatedEnterpriseRegionPattern[(index * 7 + 3) % simulatedEnterpriseRegionPattern.length];
    const [province, baseAddress] = simulatedEnterpriseRegions[regionIndex];
    // 按索引在城市目录中轮换，保证省市下钻排名有分布差异
    const cityOptions = getRegionCities(province);
    const city = cityOptions.length ? cityOptions[index % cityOptions.length] : resolveSimulatedAdministrativeArea(province, baseAddress).city;
    const districtOptions = getRegionDistricts(province, city);
    const district = districtOptions.length ? districtOptions[index % districtOptions.length] : city;
    const address = `${province}${city}${district}`;
    const honors = simulatedEnterpriseHonors[index % simulatedEnterpriseHonors.length];
    const intellectualProperty = simulatedEnterpriseIntellectualPropertyPattern[index % simulatedEnterpriseIntellectualPropertyPattern.length];
    const listed = index % 5 === 0 ? '是' : '否';
    const capital = simulatedEnterpriseCapitalPattern[index % simulatedEnterpriseCapitalPattern.length];
    const foundingYears = [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2017, 2015, 2013, 2010, 2008];
    const year = foundingYears[(index * 5 + 2) % foundingYears.length];
    const month = String((year === 2026 ? index % 9 : index % 12) + 1).padStart(2, '0');
    const day = String((index % 26) + 1).padStart(2, '0');
    const financingEvents = index % 3 === 0 ? 0 : 1 + (index % 4);
    const legalSurnames = ['陈', '李', '王', '张', '刘', '周', '吴', '徐', '孙', '马'];
    const legalGivenNames = ['建华', '志强', '海涛', '晓东', '明辉', '文俊', '立群', '宏伟'];
    const legalPerson = `${legalSurnames[index % legalSurnames.length]}${legalGivenNames[(index * 3) % legalGivenNames.length]}`;
    const phoneCount = index % 7 === 3 ? 0 : 1 + (index % 3);
    const phones = Array.from({ length: phoneCount }, (_, phoneIndex) => (phoneIndex % 2 === 0
      ? `1${3 + (index % 6)}${simulateDigits(`${name}-m${phoneIndex}`, 9)}`
      : `${['010', '021', '022', '023', '025', '028', '029', '0571', '0755', '0512', '027', '0532', '0371', '0851', '0931'][index % 15]}-${simulateDigits(`${name}-t${phoneIndex}`, 8)}`));
    const emailDomain = `wudu${(index % 900) + 100}.com`;
    const emailBoxes = ['contact', 'ir', 'market', 'hr'];
    const emailCount = index % 6 === 5 ? 0 : 1 + (index % 2);
    const emails = Array.from({ length: emailCount }, (_, emailIndex) => `${emailBoxes[emailIndex]}@${emailDomain}`);
    const stockCode = listed === '是' ? `${index % 2 ? '688' : '002'}${String(100 + (index % 899))}.${index % 2 ? 'SH' : 'SZ'}` : '';
    // 经营状态：绝大部分在营，少量样本设为注销 / 吊销，让企业检索的「是否在营」排序有可验证的差异
    const operatingStatus = index % 13 === 5 ? '注销' : index % 17 === 11 ? '吊销' : '在营';
    return {
      name,
      displayName: `${displayNamePrefix}${String(index + 1).padStart(2, '0')}`,
      legalPerson,
      phones,
      emails,
      stockCode,
      province,
      city,
      district,
      registeredAddress: address,
      registeredCapital: capital,
      registeredDate: `${year}-${month}-${day}`,
      financingEvents,
      financingRound: financingEvents ? simulatedFinancingRounds[index % simulatedFinancingRounds.length] : '未融资',
      financingAmountWan: financingEvents ? 500 + (index % 9) * 900 : 0,
      operatingStatus,
      stage: node.l1,
      node: node.l2,
      industryPath: node.paths[0] || '产业链节点',
      type: node.coreCount ? '核心产品企业' : '技术潜力企业',
      evidence: node.coreCount ? '强证据' : '待补证',
      scale: '代表企业',
      honors,
      intellectualProperty,
      listed,
      score: node.coreCount ? 'A1' : 'B',
      detail: `${node.l1} · ${node.l2}${node.paths[0] ? ` · ${node.paths[0]}` : ''}。代表企业来自附件，需结合主体和产品证据进一步核验。`
    };
  }));
}

industryProfiles['半导体与集成电路'] = createSemiconductorProfile();

// 航空航天产业链（数据源：桌面/航空航天.xlsx，"低空经济与空天"三级体系）
const aviationStageMeta = {
  航天产业: { key: 'space', subtitle: '运载火箭、卫星与深空探测', color: 'blue' },
  航空产业: { key: 'aviation', subtitle: '航空器制造与配套服务', color: 'teal' },
  低空经济产业: { key: 'lowaltitude', subtitle: '无人机、eVTOL 与低空运营保障', color: 'amber' }
};

function createAviationProfile() {
  const stageOrder = Object.keys(aviationStageMeta);
  const totalRows = aviationNodes.reduce((sum, node) => sum + node.rowCount, 0);
  const companyTotal = new Set(aviationNodes.flatMap((node) => expandNodeCompanies(node))).size;
  return {
    title: '航空航天',
    type: '战略性新兴产业',
    industryTypes: ['战略性新兴产业'],
    nodeCount: totalRows,
    total: companyTotal.toLocaleString('zh-CN'),
    tip: '图谱将航空航天产业拆分为航天、航空、低空经济三大一级环节、11 个二级环节和 149 条最长五级细分路径。',
    intro: '航空航天产业链覆盖航天运输、空间基础设施与深空探测，航空器原材料、零部件与整机及配套服务，以及低空制造、基础设施保障、飞行活动与综合服务等完整产业协作链条。',
    stages: stageOrder.map((stageName) => {
      const meta = aviationStageMeta[stageName];
      const sourceNodes = aviationNodes.filter((node) => node.l1 === stageName);
      return {
        ...meta,
        title: stageName,
        count: sourceNodes.length,
        nodes: sourceNodes.map((sourceNode) => ({
          isCore: sourceNode.isCore === true,
          corePaths: Array.isArray(sourceNode.corePaths) ? sourceNode.corePaths : [],
          name: sourceNode.l2,
          meta: `${sourceNode.rowCount} 条层级记录 · ${sourceNode.paths.length} 个细分环节`,
          companyTotal: Number(sourceNode.companyTotal || 0),
          companies: sourceNode.companyTotal.toLocaleString('zh-CN'),
          evidence: sourceNode.isCore ? '核心环节' : '产业配套',
          role: sourceNode.isCore ? '核心环节' : '产业配套',
          featured: sourceNode.isCore === true,
          coreCount: sourceNode.coreCount,
          rowCount: sourceNode.rowCount,
          paths: sourceNode.paths,
          terms: sourceNode.terms,
          companyNames: expandNodeCompanies(sourceNode),
          nodeSearchable: [sourceNode.l1, sourceNode.l2, ...sourceNode.paths, ...sourceNode.terms].join(' '),
          searchable: [sourceNode.l1, sourceNode.l2, ...sourceNode.paths, ...sourceNode.terms, ...expandNodeCompanies(sourceNode)].join(' ')
        }))
      };
    })
  };
}

industryProfiles['航空航天'] = createAviationProfile();

// 生物医药产业链（数据源：桌面/生物医药.xlsx，上游/中游/下游/专业服务 四级体系）
const biomedStageMeta = {
  上游: { key: 'upstream', subtitle: '原料药、中药材、设备与耗材', color: 'blue' },
  中游: { key: 'midstream', subtitle: '化学药、生物制品与中药研发生产', color: 'teal' },
  下游: { key: 'downstream', subtitle: '医疗机构、流通与零售终端', color: 'amber' },
  专业服务: { key: 'service', subtitle: '类器官、实验动物等研发配套', color: 'violet' }
};

function createBiomedProfile() {
  const stageOrder = Object.keys(biomedStageMeta);
  const totalRows = biomedNodes.reduce((sum, node) => sum + node.rowCount, 0);
  const companyTotal = new Set(biomedNodes.flatMap((node) => expandNodeCompanies(node))).size;
  return {
    title: '生物医药',
    type: '战略性新兴产业',
    industryTypes: ['战略性新兴产业'],
    nodeCount: totalRows,
    total: companyTotal.toLocaleString('zh-CN'),
    tip: '图谱将生物医药产业拆分为上游、中游、下游、专业服务 4 个一级环节、21 个三级环节和 87 条层级记录；核心环节按原表标注保留。',
    intro: '生物医药产业链上游覆盖原料药、中药材、制药与研发设备及耗材，中游覆盖化学药、生物制品与中药的研发生产，包含创新药、改良型新药、仿制药、核酸与抗体药物、细胞与基因疗法、疫苗与血液制品及中药饮片、中成药，下游延伸至医疗机构、流通企业与零售药店，并有类器官、实验动物等专业服务配套。',
    stages: stageOrder.map((stageName) => {
      const meta = biomedStageMeta[stageName];
      const sourceNodes = biomedNodes.filter((node) => node.l1 === stageName);
      return {
        ...meta,
        title: stageName,
        count: sourceNodes.length,
        nodes: sourceNodes.map((sourceNode) => ({
          isCore: sourceNode.isCore === true,
          corePaths: Array.isArray(sourceNode.corePaths) ? sourceNode.corePaths : [],
          name: sourceNode.l2,
          meta: `${sourceNode.rowCount} 条层级记录${sourceNode.paths.length ? ` · ${sourceNode.paths.length} 个细分环节` : ''}`,
          companyTotal: Number(sourceNode.companyTotal || 0),
          companies: sourceNode.companyTotal.toLocaleString('zh-CN'),
          evidence: sourceNode.isCore ? '核心环节' : '产业配套',
          role: sourceNode.isCore ? '核心环节' : '产业配套',
          featured: sourceNode.isCore === true,
          coreCount: sourceNode.coreCount,
          rowCount: sourceNode.rowCount,
          paths: sourceNode.paths,
          terms: sourceNode.terms,
          companyNames: expandNodeCompanies(sourceNode),
          nodeSearchable: [sourceNode.l1, sourceNode.l2, ...(sourceNode.parents || []), ...sourceNode.paths, ...sourceNode.terms].join(' '),
          searchable: [sourceNode.l1, sourceNode.l2, ...(sourceNode.parents || []), ...sourceNode.paths, ...sourceNode.terms, ...expandNodeCompanies(sourceNode)].join(' ')
        }))
      };
    })
  };
}

industryProfiles['生物医药'] = createBiomedProfile();

const nodeCompanies = [
  ...buildChainCompanyRecords(semiconductorNodes),
  ...buildChainCompanyRecords(aviationNodes, '航空航天示范企业'),
  ...buildChainCompanyRecords(biomedNodes, '生物医药示范企业')
];

// 「集成」关键词的演示案例企业：一条记录代表企业在某一环节的上链关系，
// 用于覆盖企业清单多环节聚合展示的几种场景——
// 2~3 个环节全列出 / 超过 3 个收敛为"等 N 个环节" / 跨产业链（环节名带链名前缀）
const demoMultiNodeCompanySpecs = [
  { name: '苏州集成微电子有限公司', nodes: ['逻辑集成电路制造', '模拟集成电路制造'] },
  { name: '深圳集成芯半导体有限公司', nodes: ['逻辑集成电路制造', '存储集成电路制造', '芯片设计服务'] },
  { name: '华东集成电路制造集团有限公司', nodes: ['逻辑集成电路制造', '模拟集成电路制造', '存储集成电路制造', '功率器件制造', '传感器制造'] },
  // 跨链多环节场景：同一企业在半导体与集成电路、航空航天两条产业链均有多个上链环节，
  // 用于演示「图谱」悬浮浮窗中的产业链标签切换与环节列表滚动
  { name: '中航集成电子系统股份有限公司', nodes: ['逻辑集成电路制造', '模拟集成电路制造', '存储集成电路制造', '功率器件制造', '传感器制造', '芯片设计服务', '航空装备零部件', '整机制造', '低空制造'] },
  // 上链环节很多的演示企业：跨 3 条产业链覆盖全部 85 个环节，
  // 用于演示浮窗中产业链标签切换与长环节列表滚动（实际业务中单企业上链可达 300+ 个环节）
  {
    name: '华辰集成科技集团有限公司',
    nodes: [
      '微处理器', '逻辑芯片', '存储器', '模拟芯片', '功率器件', '光电器件', '传感器', '领域专用芯片', '前沿技术芯片', '芯片设计服务',
      '逻辑集成电路制造', '模拟集成电路制造', '存储集成电路制造', '传感器制造', '功率器件制造', '化合物半导体制造', '光电器件制造', 'IDM', 'Foundry', '中小试平台',
      '制造工厂配套系统', '封装', '测试', '数字EDA', '模拟EDA', '制造EDA', '封装EDA', '其他EDA', '接口IP', '基础IP',
      '模拟IP', '处理器IP', '存储器IP', '安全IP', '其他半导体IP', '硅片设备', '掩模制造设备', '晶圆制造设备', '封装测试设备', '化合物半导体设备',
      '晶圆制造材料', '封装测试材料', '第二代半导体材料', '第三代半导体材料', '第四代半导体材料', '其它材料', '机械类', '电气类', '机电一体类', '光学类',
      '气/液/真空类', '仪器仪表类', '其他半导体设备零部件',
      '航天运输系统', '空间基础设施', '深空探测', '原材料', '航空装备零部件', '整机制造',
      '航空服务及配套', '低空制造', '低空基础设施保障', '低空飞行活动', '低空综合服务',
      '化药原料药', '耗材', '中药材', '制药设备', '研发设备', '创新药', '改良型新药', '仿制药', '核酸药物', '蛋白及多肽药物',
      '细胞与基因疗法', '血液制品', '疫苗类', '中药配方颗粒', '中药饮片', '中成药', '医疗机构', '流通企业', '零售药店', '类器官',
      '实验动物'
    ]
  }
];
const demoMultiNodeCompanyRecords = demoMultiNodeCompanySpecs.flatMap((spec) => spec.nodes.map((node) => {
  const template = nodeCompanies.find((company) => company.node === node);
  if (!template) return null;
  return { ...template, name: spec.name, displayName: spec.name, node };
})).filter(Boolean);
nodeCompanies.push(...demoMultiNodeCompanyRecords);

// 未上链企业样本：名称与工商信息齐全，但尚未标注到任何产业环节（不在 nodeCompanies 中，
// 因此不影响图谱 / 环节 / 企业的上链统计），用于检索结果中区分「上链企业 / 未上链企业」
const offChainCompanyCores = [
  ['集成设计', '集成电路'], ['系统集成', '智能装备'], ['微电子', '半导体'], ['精密制造', '高端装备'],
  ['检测技术', '检验检测'], ['新材料', '新材料'], ['生物科技', '生物医药'], ['航空科技', '航空航天'],
  ['无人机', '低空经济'], ['自动化', '智能装备'], ['数字科技', '数字经济'], ['芯片设计', '半导体'],
  ['工业软件', '工业软件'], ['智能装备', '智能装备'], ['绿色能源', '新能源']
];
const offChainCompanyPrefixes = ['远航', '博创', '启明', '华研', '鑫源', '锐智', '联科', '汇通', '天成', '嘉禾'];
const offChainCompanySuffixes = ['有限公司', '科技有限公司', '技术有限公司'];

function buildOffChainCompanyRecords() {
  const records = [];
  offChainCompanyCores.forEach(([core, sector], coreIndex) => {
    offChainCompanySuffixes.forEach((suffix, slot) => {
      const index = coreIndex * offChainCompanySuffixes.length + slot;
      const rawName = `${offChainCompanyPrefixes[(coreIndex + slot * 3) % offChainCompanyPrefixes.length]}${core}${suffix}`;
      // 「检测技术」+「技术有限公司」这类拼接会重复，压缩成一次
      const name = rawName.replace(/技术技术有限公司$/, '技术有限公司').replace(/科技技术有限公司$/, '科技有限公司');
      const regionIndex = simulatedEnterpriseRegionPattern[(index * 5 + 4) % simulatedEnterpriseRegionPattern.length];
      const [province, baseAddress] = simulatedEnterpriseRegions[regionIndex];
      const cityOptions = getRegionCities(province);
      const city = cityOptions.length ? cityOptions[index % cityOptions.length] : resolveSimulatedAdministrativeArea(province, baseAddress).city;
      const districtOptions = getRegionDistricts(province, city);
      const district = districtOptions.length ? districtOptions[index % districtOptions.length] : city;
      const capital = simulatedEnterpriseCapitalPattern[index % simulatedEnterpriseCapitalPattern.length];
      const foundingYears = [2025, 2024, 2023, 2022, 2021, 2020, 2018, 2016, 2014, 2011];
      const year = foundingYears[(index * 3 + 1) % foundingYears.length];
      const month = String((index % 12) + 1).padStart(2, '0');
      const day = String((index % 26) + 1).padStart(2, '0');
      const operatingStatus = index % 5 === 1 ? '注销' : index % 9 === 4 ? '吊销' : '在营';
      records.push({
        name,
        displayName: name,
        legalPerson: `${['陈', '李', '王', '张', '刘', '周', '吴', '徐'][index % 8]}${['建华', '志强', '海涛', '晓东', '明辉', '文俊'][(index * 5) % 6]}`,
        phones: [],
        emails: [],
        stockCode: '',
        province,
        city,
        district,
        registeredAddress: `${province}${city}${district}`,
        registeredCapital: capital,
        registeredDate: `${year}-${month}-${day}`,
        financingEvents: 0,
        financingRound: '未融资',
        financingAmountWan: 0,
        operatingStatus,
        stage: sector,
        node: '暂未上链',
        industryPath: '暂未上链',
        type: '未上链企业',
        evidence: '待补证',
        scale: '待评估',
        honors: [],
        intellectualProperty: [],
        listed: '否',
        score: '待评估',
        detail: `尚未标注到具体产业环节，工商行业方向为${sector}，可结合产品与主体证据补充上链。`
      });
    });
  });
  return records;
}
const offChainCompanies = buildOffChainCompanyRecords();

// 企业名称 → 记录索引（含未上链企业），供检索结果点击进入企业详情
function findCompanyRecord(name) {
  return nodeCompanies.find((company) => company.name === name) || offChainCompanies.find((company) => company.name === name);
}

const distribution = [...officialRegionCatalog.reduce((counts, item) => {
  if (/半导体|集成电路/.test(item.coreChains)) counts.set(item.province, (counts.get(item.province) || 0) + 1);
  return counts;
}, new Map())].sort(([, first], [, second]) => second - first);

const mapLocations = {
  北京市: [303, 102], 天津市: [322, 118], 河北省: [276, 139], 山西省: [241, 165], 内蒙古自治区: [234, 88], 辽宁省: [379, 111], 吉林省: [424, 91], 黑龙江省: [480, 62],
  上海市: [435, 227], 江苏省: [404, 204], 浙江省: [418, 256], 安徽省: [365, 230], 福建省: [416, 318], 江西省: [345, 306], 山东省: [354, 170], 河南省: [312, 229],
  湖北省: [310, 278], 湖南省: [322, 321], 广东省: [372, 365], 广西壮族自治区: [298, 368], 海南省: [306, 394], 四川省: [201, 287], 重庆市: [252, 300], 贵州省: [269, 349],
 云南省: [188, 365], 西藏自治区: [74, 354], 陕西省: [238, 245], 甘肃省: [172, 228], 宁夏回族自治区: [200, 187], 青海省: [117, 286], 新疆维吾尔自治区: [45, 197]
};

let chinaMapProjection = null;
let chinaProvinceCenters = new Map();

function collectGeoCoordinates(coordinates, points = []) {
  if (!Array.isArray(coordinates)) return points;
  if (typeof coordinates[0] === 'number' && typeof coordinates[1] === 'number') {
    points.push(coordinates);
    return points;
  }
  coordinates.forEach((item) => collectGeoCoordinates(item, points));
  return points;
}

// 主图只统计陆地部分，南海诸岛（纬度低于 17°）交由左下角内嵌框展示，避免地图被拉扁
const MAINLAND_MIN_LAT = 17;

function createChinaMapProjection(geoJson) {
  const coordinates = geoJson.features.flatMap((feature) => collectGeoCoordinates(feature.geometry?.coordinates))
    .filter(([, latitude]) => latitude >= MAINLAND_MIN_LAT);
  const bounds = {
    minLongitude: Infinity,
    maxLongitude: -Infinity,
    minLatitude: Infinity,
    maxLatitude: -Infinity
  };
  coordinates.forEach(([longitude, latitude]) => {
    bounds.minLongitude = Math.min(bounds.minLongitude, longitude);
    bounds.maxLongitude = Math.max(bounds.maxLongitude, longitude);
    bounds.minLatitude = Math.min(bounds.minLatitude, latitude);
    bounds.maxLatitude = Math.max(bounds.maxLatitude, latitude);
  });
  const width = 880;
  const height = 640;
  const padding = 30;
  // 按中纬度余弦压缩经度，接近常见标准地图的观感
  const midLatitudeRad = ((bounds.minLatitude + bounds.maxLatitude) / 2) * Math.PI / 180;
  const longitudeScale = Math.cos(midLatitudeRad);
  const spanX = (bounds.maxLongitude - bounds.minLongitude) * longitudeScale;
  const spanY = bounds.maxLatitude - bounds.minLatitude;
  const scale = Math.min(
    (width - padding * 2) / spanX,
    (height - padding * 2) / spanY
  );
  const contentWidth = spanX * scale;
  const contentHeight = spanY * scale;
  const offsetX = (width - contentWidth) / 2;
  const offsetY = (height - contentHeight) / 2;
  return ([longitude, latitude]) => ({
    x: offsetX + (longitude - bounds.minLongitude) * longitudeScale * scale,
    y: offsetY + (bounds.maxLatitude - latitude) * scale
  });
}

// 南海诸岛内嵌框：以南海区域为界重新投影，主图省份图形超出部分由 SVG 裁剪
function createSouthSeaProjection() {
  const bounds = { minLongitude: 105.5, maxLongitude: 122.5, minLatitude: 3, maxLatitude: 22.5 };
  const width = 168;
  const height = 200;
  const padding = 8;
  const midLatitudeRad = 12 * Math.PI / 180;
  const longitudeScale = Math.cos(midLatitudeRad);
  const spanX = (bounds.maxLongitude - bounds.minLongitude) * longitudeScale;
  const spanY = bounds.maxLatitude - bounds.minLatitude;
  const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY);
  const contentWidth = spanX * scale;
  const contentHeight = spanY * scale;
  const offsetX = (width - contentWidth) / 2;
  const offsetY = (height - contentHeight) / 2;
  return ([longitude, latitude]) => ({
    x: offsetX + (longitude - bounds.minLongitude) * longitudeScale * scale,
    y: offsetY + (bounds.maxLatitude - latitude) * scale
  });
}

function geoRingToPath(ring, project) {
  return ring.map((coordinate, index) => {
    const point = project(coordinate);
    return `${index ? 'L' : 'M'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
  }).join(' ') + 'Z';
}

function geoGeometryToPath(geometry, project) {
  if (!geometry) return '';
  if (geometry.type === 'Polygon') return geometry.coordinates.map((ring) => geoRingToPath(ring, project)).join(' ');
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flatMap((polygon) => polygon.map((ring) => geoRingToPath(ring, project))).join(' ');
  return '';
}

function renderSouthSeaInset() {
  const target = $('#southSeaPaths');
  const geoJson = window.chinaProvinceGeoJSON;
  if (!target || !geoJson?.features?.length) return;
  const project = createSouthSeaProjection();
  // 内嵌框只画南海周边省份与九段线，其余省份投影后落在框外被裁剪
  const insetFeatureNames = ['海南省', '广东省', '广西壮族自治区', '云南省', '贵州省', '湖南省', '江西省', '福建省', '台湾省', '香港特别行政区', '澳门特别行政区'];
  target.innerHTML = geoJson.features
    .filter((feature) => insetFeatureNames.includes(feature.properties?.name) || feature.properties?.adcode === '100000_JD')
    .map((feature) => {
      const province = feature.properties?.name || '';
      const path = geoGeometryToPath(feature.geometry, project);
      return path ? `<path class="southsea-shape${feature.properties?.adcode === '100000_JD' ? ' southsea-dashline' : ''}" d="${path}"></path>` : '';
    })
    .join('');
}

function renderChinaMapBase() {
  const target = $('#chinaMapPaths');
  const geoJson = window.chinaProvinceGeoJSON;
  if (!target || !geoJson?.features?.length) return;
  chinaMapProjection = createChinaMapProjection(geoJson);
  chinaProvinceCenters = new Map(geoJson.features.map((feature) => [feature.properties?.name, feature.properties?.center || feature.properties?.centroid]).filter(([, center]) => Array.isArray(center)));
  // 九段线只保留在南海诸岛内嵌框中，主图不再绘制
  target.innerHTML = geoJson.features.map((feature) => {
    const province = feature.properties?.name || '';
    if (feature.properties?.adcode === '100000_JD') return '';
    const path = geoGeometryToPath(feature.geometry, chinaMapProjection);
    return path ? `<path class="china-province-shape" data-province="${escapeHtml(province)}" d="${path}"><title>${escapeHtml(province)}</title></path>` : '';
  }).join('');
  $$('.china-province-shape').forEach((path) => path.addEventListener('click', () => selectAnalysisRegion(path.dataset.province)));
  renderSouthSeaInset();
}

const viewMeta = {
  home: ['PRODUCT HOME', '首页', '了解五度易链的数据底座、核心能力与企业上链服务流程。'],
  graph: ['INDUSTRY GRAPH', '产业图谱', '从产业节点到代表企业，查看半导体与集成电路的多级产业链关系。'],
  ai: ['AI RESEARCH AGENT', 'AI智能', '用自然语言查询企业、节点、证据和区域机会，回答会基于当前产业上下文生成。'],
  'ai-chain': ['SMART CHAINING', '智能上链', '输入产业链与生成要求，模型匹配信源生成研报，确认后生成图谱并提交打标任务。'],
  solution: ['INDUSTRY CHAIN SOLUTIONS', '解决方案', '一站式产业链数字化解决方案：数据底座、能力体系与多元业务场景应用。'],
  'company-detail': ['COMPANY PROFILE', '企业详情', '查看企业在链上的位置、工商信息、知识产权、法律诉讼与经营表现。'],
  'user-center': ['USER CENTER', '个人中心', '查看已开通的产业链服务订单、发票状态与平台通知，维护账号安全信息。'],
  'trial-apply': ['FREE TRIAL', '申请试用', '填写企业信息提交免费试用申请，我们将尽快与您联系。']
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
// 章节标题已并入页签，写入时容忍元素不存在
const setText = (selector, value) => {
  const el = typeof selector === 'string' ? $(selector) : selector;
  if (el) el.textContent = value;
};
let currentIndustry = '半导体与集成电路';
// 从个人中心服务跳转时，用服务原名作为详情标题（如「氢能产业」），
// 内部数据仍按规范名「氢能」匹配；从图谱内部再次选择产业链时清空
let currentChainDisplayName = '';
let chainSelectionActive = false;
let currentNode = null;
let currentNodePath = '';
let regionScopeState = { province: '不限', city: '不限', district: '不限' };
let regionScopePickerEventsReady = false;
let toastTimer;

/* ===================== 用户权限（游客 / 注册用户 / 收费用户·按链开通） =====================
 * 限免产业链：集成电路（半导体与集成电路）对所有用户完整开放
 * 游客：仅限免产业链，且不可查看企业详情、不可导出企业清单
 * 注册用户：拥有游客全部权限 + 所有产业链详情页查看权限（仅折叠预览态，深层信息一律弹开通服务）
 * 收费用户：按链开通产业链（开通方式与价格由运营后台配置，默认仅联系客服），已开通的链可完整查看；企业清单导出、AI 智能为收费用户专属
 */
const USER_ACCESS_RULES = {
  visitor: { label: '游客', chain: '半导体与集成电路', chainLabel: '集成电路产业链' },
  registered: { label: '注册用户', chain: null, chainLabel: '全部产业链（折叠预览）' },
  paid: { label: '付费用户', chain: null, chainLabel: '已开通的产业链' }
};

// 限免产业链（精确归一化名）：集成电路对所有人完整开放
const FREE_CHAIN_NAMES = ['集成电路', '半导体与集成电路'];

function getUserPurchasedChains() {
  const user = window.WuduAuth && typeof window.WuduAuth.getUser === 'function' ? window.WuduAuth.getUser() : null;
  return Array.isArray(user?.chains) ? user.chains : [];
}

// 个人中心「服务中」的项目代表该产业链已开通。
// 从服务列表进入图谱时把链名登记进来，权限判定与已购清单同等看待，
// 避免用户点自己已开通的服务还被要求「开通服务」。刷新后由个人中心重新登记。
const grantedServiceChains = new Set();

window.WuduGrantServiceChain = function (name) {
  if (!name) return;
  const normalized = normalizeIndustryName(name);
  if (normalized) grantedServiceChains.add(normalized);
};

function isServiceChainGranted(name) {
  const normalized = normalizeIndustryName(name);
  return Boolean(normalized) && grantedServiceChains.has(normalized);
}

function getUserType() {
  if (window.WuduAuth && typeof window.WuduAuth.getUserType === 'function') return window.WuduAuth.getUserType();
  return 'visitor';
}

function getChainScope() {
  return USER_ACCESS_RULES[getUserType()] || USER_ACCESS_RULES.visitor;
}

function chainAllowed(name) {
  // 能否进入产业链详情页：限免链全员可进；所有登录用户（注册 / 收费）均可进入全部链的折叠预览态。
  // 收费用户继承注册用户的基础权限，只是对已开通链额外拥有完整查看权（见 hasFullChainAccess），
  // 不能出现「收费用户反而比注册用户能进的链更少」的情况。
  const normalized = normalizeIndustryName(name);
  if (FREE_CHAIN_NAMES.includes(normalized)) return true;
  const type = getUserType();
  if (type === 'visitor') return false;
  return type === 'registered' || type === 'paid';
}

// 完整查看权限（可展开细分环节、看企业清单/详情、产业分析）：
// 限免链全员完整；付费用户看已开通的链；试用用户看「试用服务仍在有效期内的链」。
// 试用用户是在注册用户基础上叠加的临时身份，判定不依赖 getUserType() 是否为 paid；
// 试用到期后该链自动回到注册用户权限（折叠预览态）。
function hasFullChainAccess(name) {
  const normalized = normalizeIndustryName(name);
  if (FREE_CHAIN_NAMES.includes(normalized)) return true;
  const type = getUserType();
  if (type === 'visitor') return false;
  // 该链处于试用有效期内：按试用用户权限放开完整查看（清单条数与联系方式仍受限）
  if (window.WuduFrontPerms?.hasTrialAccess?.(name)) return true;
  if (type !== 'paid') return false;
  return isServiceChainGranted(name) || getUserPurchasedChains().some((chain) => normalizeIndustryName(chain) === normalized);
}

// 详情页折叠预览态：已进入详情页（登录用户）但无完整查看权限
function isChainPreviewMode() {
  return chainSelectionActive && Boolean(getProfile()) && !hasFullChainAccess(currentIndustry);
}

// 深层信息拦截：预览态 / 超出试用权限时弹开通服务窗
// chainName 用于进入详情时 currentIndustry 尚未更新的场景
function promptChainUpgrade(actionLabel = '查看细分环节、企业清单与产业分析等完整内容', chainName, displayName) {
  // displayName 用于弹窗展示，优先于内部目录名（如个人中心服务名「氢能产业」，图谱目录名为「氢能」）
  const name = displayName || chainName || currentIndustry || '该产业链';
  // 弹窗已打开时不重复弹出/刷新（如进入详情自动提示后又立刻触发其他深层操作）
  if (document.getElementById('upgradeDialogLayer')?.classList.contains('is-open')) return;
  // 已开通试用、但该操作超出试用权限：明确提示是试用范围限制，避免用户误以为完全没开通
  const trialActive = window.WuduFrontPerms?.hasTrialAccess?.(chainName || currentIndustry);
  const message = trialActive
    ? `「${name}」正处于试用期，${actionLabel}超出试用范围，开通正式服务后即可使用。`
    : `当前可折叠预览「${name}」产业链图谱，${actionLabel}需开通该产业链后查看。`;
  window.WuduAuth?.openUpgrade(message, chainName || currentIndustry || name);
}

// 点击未授权的产业链：游客弹登录窗，注册/收费用户弹开通服务窗（按链开通）
// displayName 用于弹窗展示，让个人中心的服务名与提示文案保持一致
function gateChainEntry(name, displayName) {
  if (chainAllowed(name)) return true;
  const type = getUserType();
  const visibleName = displayName || name;
  if (type === 'visitor') {
    window.WuduAuth?.openLogin();
  } else {
    window.WuduAuth?.openUpgrade(`查看「${visibleName}」需先开通该产业链，开通后可查看图谱与上链企业。`, name);
  }
  return false;
}

// 进入产业链详情：游客/未购用户被 gate 拦截；登录用户进入未购链时自动弹一次开通服务窗（可关闭/取消）
function enterChainDetail(name, displayName) {
  if (!gateChainEntry(name, displayName)) return false;
  if (!hasFullChainAccess(name)) promptChainUpgrade(undefined, name, displayName);
  return true;
}

// 企业清单导出权限：需对该链拥有完整服务权益。
// 注意：这里不能直接复用 canViewFullContact —— 联系方式只对正式开通放开（试用也脱敏），
// 但试用期内企业清单本身是可导出、可查看的，两者口径不同。
function canExportCompanyList(chainName) {
  const name = chainName || currentIndustry;
  // 试用有效期内的链：可导出企业清单
  if (window.WuduFrontPerms?.hasTrialAccess?.(name)) return true;
  return getUserType() === 'paid' && hasFullChainAccess(name);
}

// 角色权限：新叶子优先，拆分前的旧叶子作为历史数据兼容回退
function roleCan(perm, legacy) {
  const P = window.WuduFrontPerms;
  if (!P) return true;
  if (typeof P.hasScoped === 'function') return P.hasScoped(perm, legacy);
  return P.has(perm);
}

// 企业清单导出：需已购买当前产业链的服务，且角色开放导出权限
// scope='list' 走上链企业清单的导出权限，scope='drawer' 走环节企业清单的导出权限
function requireExportPermission(chainName, scope = 'list') {
  const name = chainName || currentIndustry;
  const perm = scope === 'drawer' ? 'fg-node-export' : 'fg-list-export';
  if (!roleCan(perm, 'fg-export')) {
    window.WuduAuth?.openUpgrade(`「${name || '当前产业链'}」企业清单导出需开通正式服务后使用。`, name);
    return false;
  }
  if (canExportCompanyList(name)) return true;
  const label = `「${name || '当前产业链'}」企业清单导出`;
  if (getUserType() === 'visitor') {
    window.WuduAuth?.openLogin(`${label}为开通用户专属功能，请先登录。`);
  } else {
    window.WuduAuth?.openUpgrade(`${label}为开通该产业链后可用，开通后同时可查看完整联系方式。`, name);
  }
  return false;
}

// AI 功能（AI智能模块、AI尽调报告）：仅收费用户
function requireAiPermission(featureName) {
  // 角色权限：未开放「智能对话」时引导开通
  if (!window.WuduFrontPerms?.has('fa-chat')) {
    window.WuduAuth?.openUpgrade(`${featureName}需开通正式服务后使用。`);
    return false;
  }
  const type = getUserType();
  if (type === 'paid') return true;
  if (type === 'visitor') {
    window.WuduAuth?.openLogin(`${featureName}为收费用户专属功能，请先登录。`);
  } else {
    window.WuduAuth?.openUpgrade(`${featureName}为收费用户专属功能，开通服务或联系客服后使用。`);
  }
  return false;
}

// 智能上链（调试阶段）：注册用户与会员用户均可用，游客需先登录
function requireAiChainPermission() {
  // 角色权限：未开放「智能上链」时引导开通
  if (!window.WuduFrontPerms?.has('fa-chain')) {
    window.WuduAuth?.openUpgrade('AI 智能助手需开通正式服务后使用。', currentIndustry || '');
    return false;
  }
  if (getUserType() !== 'visitor') return true;
  window.WuduAuth?.openLogin('智能上链为注册用户与会员用户专属功能，请先登录。');
  return false;
}

const aiWelcomeMessage = '你好，我可以帮你查询企业信息，比如企业基础信息、法定代表人、经营状态、注册资本等。你可以直接问我“查一下名称包含笃威尔的企业”或“深圳笃威尔数字技术有限公司的法定代表人是谁”。';
const aiConversations = [
  {
    id: 'conversation-1',
    title: '半导体产业链总览',
    industry: '半导体与集成电路',
    context: '半导体与集成电路 / 全国 31 省市 / 全部企业',
    updated: '刚刚',
    messages: [{ role: 'assistant', text: aiWelcomeMessage }]
  }
];
let activeConversationId = 'conversation-1';

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2300);
}

function icon(name, className = 'ui-icon') {
  return `<svg class="${className}" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

let customSelectEventsReady = false;

function closeCustomSelect(custom) {
  if (!custom) return;
  custom.menu.classList.remove('open');
  custom.trigger.setAttribute('aria-expanded', 'false');
}

function closeRegionScopePicker() {
  const menu = $('#regionScopeMenu');
  const trigger = $('#regionScopeTrigger');
  menu?.classList.remove('open');
  trigger?.setAttribute('aria-expanded', 'false');
}

function closeAllCustomSelects() {
  $$('.custom-select-host').forEach((host) => closeCustomSelect(host._customSelect));
  closeRegionScopePicker();
}

function positionCustomSelectMenu(custom) {
  if (!custom?.host || !custom.trigger || !custom.menu) return;
  const hostRect = custom.host.getBoundingClientRect();
  const triggerRect = custom.trigger.getBoundingClientRect();
  custom.menu.style.left = `${Math.round(triggerRect.left - hostRect.left)}px`;
  custom.menu.style.width = `${Math.round(triggerRect.width)}px`;
  custom.menu.style.minWidth = `${Math.round(triggerRect.width)}px`;
}

function getMultiSelectValues(select) {
  return [...(select?.options || [])]
    .filter((option) => option.selected)
    .map((option) => option.value);
}

function setMultiSelectValues(select, values = ['不限']) {
  if (!select?.multiple) return;
  const available = new Set([...select.options].map((option) => option.value));
  const nextValues = [...new Set(values)].filter((value) => value !== '不限' && available.has(value));
  const selectedValues = nextValues.length ? new Set(nextValues) : new Set(['不限']);
  [...select.options].forEach((option) => { option.selected = selectedValues.has(option.value); });
}

function getMultiSelectDisplayValues(select) {
  const selectedValues = new Set(getMultiSelectValues(select));
  return getMultiSelectValues(select).filter((value) => {
    const option = [...select.options].find((item) => item.value === value);
    return !option?.dataset.parent || !selectedValues.has(option.dataset.parent);
  });
}

function getMultiSelectLabel(select) {
  const values = getMultiSelectDisplayValues(select).filter((value) => value !== '不限');
  if (!values.length) return '不限';
  const labels = values.map((value) => [...select.options].find((option) => option.value === value)?.textContent || value);
  return labels.length > 2 ? `${labels[0]} 等 ${labels.length} 项` : labels.join('、');
}

function toggleMultiSelectOption(select, value, checked) {
  const selectedValues = new Set(getMultiSelectValues(select).filter((selectedValue) => selectedValue !== '不限'));
  const option = [...select.options].find((item) => item.value === value);
  const childOptions = [...select.options].filter((item) => item.dataset.parent === value);
  if (value === '不限') {
    selectedValues.clear();
  } else if (childOptions.length) {
    if (checked) {
      selectedValues.add(value);
      childOptions.forEach((child) => selectedValues.add(child.value));
    } else {
      selectedValues.delete(value);
      childOptions.forEach((child) => selectedValues.delete(child.value));
    }
  } else if (option?.dataset.parent) {
    if (checked) selectedValues.add(value);
    else selectedValues.delete(value);
    const parent = option.dataset.parent;
    const siblings = [...select.options].filter((item) => item.dataset.parent === parent);
    if (siblings.every((sibling) => selectedValues.has(sibling.value))) selectedValues.add(parent);
    else selectedValues.delete(parent);
  } else if (checked) {
    selectedValues.add(value);
  } else {
    selectedValues.delete(value);
  }
  setMultiSelectValues(select, [...selectedValues]);
  select.dispatchEvent(new Event('input', { bubbles: true }));
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

function syncMultiCustomSelect(select) {
  const custom = select?._customSelect;
  if (!custom) return;
  custom.label.textContent = getMultiSelectLabel(select);
  custom.menu.classList.add('multi-select-menu');
  const selectedValues = new Set(getMultiSelectValues(select));
  custom.menu.replaceChildren(...[...select.options].map((option) => {
    const item = document.createElement('label');
    item.className = 'custom-select-option custom-select-check-option';
    item.dataset.value = option.value;
    item.dataset.level = option.dataset.level || '1';
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', String(option.selected));
    if (option.dataset.level === '2') item.classList.add('is-suboption');
    if (option.selected) item.classList.add('selected');
    const childOptions = [...select.options].filter((child) => child.dataset.parent === option.value);
    const selectedChildCount = childOptions.filter((child) => selectedValues.has(child.value)).length;
    const isIndeterminate = childOptions.length > 0 && !option.selected && selectedChildCount > 0;
    if (isIndeterminate) {
      item.classList.add('indeterminate');
      item.setAttribute('aria-checked', 'mixed');
    } else {
      item.setAttribute('aria-checked', String(option.selected));
    }

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = option.selected;
    checkbox.indeterminate = isIndeterminate;
    checkbox.setAttribute('aria-label', option.textContent);
    checkbox.addEventListener('change', (event) => {
      event.stopPropagation();
      toggleMultiSelectOption(select, option.value, checkbox.checked);
    });

    const label = document.createElement('span');
    label.className = 'custom-select-option-label';
    label.textContent = option.textContent;
    item.append(checkbox, label);
    return item;
  }));
}

function syncCustomSelect(select) {
  const custom = select?._customSelect;
  if (!custom) return;
  if (select.multiple || select.dataset.multiSelect === 'true') {
    syncMultiCustomSelect(select);
    return;
  }
  const selected = [...select.options].find((option) => option.value === select.value) || select.options[0];
  custom.label.textContent = selected ? selected.textContent : '';
  custom.menu.replaceChildren(...[...select.options].map((option) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'custom-select-option';
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', String(option.value === select.value));
    const optionCopy = document.createElement('span');
    optionCopy.className = 'custom-select-option-label';
    optionCopy.textContent = option.textContent;
    item.append(optionCopy);
    if (option.dataset.meta) {
      const optionMeta = document.createElement('small');
      optionMeta.className = 'custom-select-option-meta';
      optionMeta.textContent = option.dataset.meta;
      item.append(optionMeta);
    }
    if (option.value === select.value) item.classList.add('selected');
    item.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      select.value = option.value;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
      closeCustomSelect(custom);
    });
    return item;
  }));
}

function syncAdvancedOptionGroup(select) {
  if (!select) return;
  const group = document.querySelector(`[data-filter-options-for="${select.id}"]`);
  if (!group) return;
  group.replaceChildren(...[...select.options].map((option) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'advanced-option';
    button.dataset.advancedFilterOption = select.id;
    button.dataset.value = option.value;
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', String(option.value === select.value));
    if (option.value === select.value) button.classList.add('selected');
    const label = document.createElement('span');
    label.textContent = option.textContent;
    button.append(label);
    if (option.dataset.meta) {
      const meta = document.createElement('small');
      meta.textContent = option.dataset.meta;
      button.append(meta);
    }
    return button;
  }));
}

function syncFilterControl(select) {
  syncCustomSelect(select);
  syncAdvancedOptionGroup(select);
}

function enhanceCustomSelects() {
  $$('select').forEach((select) => {
    if (select.classList.contains('advanced-state-select')) {
      syncAdvancedOptionGroup(select);
      return;
    }
    const host = select.parentElement;
    if (!host || host.dataset.customSelectReady === 'true') {
      syncCustomSelect(select);
      return;
    }
    host.dataset.customSelectReady = 'true';
    host.classList.add('custom-select-host');
    select.hidden = true;
    const oldArrow = host.classList.contains('select-box') ? [...host.children].find((child) => child.classList.contains('ui-icon')) : null;
    if (oldArrow) oldArrow.style.display = 'none';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'custom-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    const label = document.createElement('span');
    label.className = 'custom-select-label';
    const arrow = document.createElement('span');
    arrow.className = 'custom-select-arrow';
    arrow.innerHTML = icon('chevron-down', 'ui-icon mini');
    trigger.append(label, arrow);

    const menu = document.createElement('div');
    menu.className = 'custom-select-menu';
    menu.setAttribute('role', 'listbox');
    const custom = { trigger, label, menu, host };
    host._customSelect = custom;
    select._customSelect = custom;
    if (oldArrow) host.insertBefore(trigger, oldArrow);
    else host.append(trigger);
    host.append(menu);

    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const isOpen = menu.classList.contains('open');
      closeAllCustomSelects();
      if (!isOpen) {
        syncCustomSelect(select);
        positionCustomSelectMenu(custom);
        menu.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
    select.addEventListener('input', () => syncCustomSelect(select));
    select.addEventListener('change', () => syncCustomSelect(select));
    syncCustomSelect(select);
  });

  if (customSelectEventsReady) return;
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.custom-select-host') && !event.target.closest('#regionScopePicker')) closeAllCustomSelects();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAllCustomSelects();
  });
  window.addEventListener('resize', () => {
    $$('.custom-select-menu.open').forEach((menu) => positionCustomSelectMenu(menu.parentElement?._customSelect));
  });
  customSelectEventsReady = true;
}

function setSelectOptions(select, options, placeholder = false) {
  if (!select) return;
  const previous = select.value;
  select.replaceChildren(...options.map(([value, label, meta]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    if (meta) option.dataset.meta = meta;
    return option;
  }));
  if (placeholder) select.insertAdjacentHTML('afterbegin', '<option value="不限">不限</option>');
  if (![...select.options].some((option) => option.value === previous)) select.value = select.options[0]?.value || '';
  syncFilterControl(select);
}

function getSelectedFilterValues() {
  return {
    type: $('#industryType')?.value || '不限',
    name: $('#industryName')?.value || '不限',
    province: $('#provinceSelect')?.value || '不限',
    area: $('#regionScope')?.value || '不限'
  };
}

function getRegionScopeLabel(state = regionScopeState) {
  return [state.province, state.city, state.district]
    .filter((value) => value && value !== '不限')
    .join(' · ') || '不限';
}

function setRegionScopeState(next, { close = false, apply = true } = {}) {
  const province = next.province || '不限';
  const city = province === '不限' ? '不限' : (next.city || '不限');
  const district = city === '不限' ? '不限' : (next.district || '不限');
  regionScopeState = { province, city, district };
  const label = getRegionScopeLabel();
  const select = $('#regionScope');
  if (select) {
    const option = document.createElement('option');
    option.value = label;
    option.textContent = label;
    option.selected = true;
    select.replaceChildren(option);
  }
  const triggerLabel = $('#regionScopeLabel');
  if (triggerLabel) triggerLabel.textContent = label;
  renderRegionScopeOptions();
  if (apply) select?.dispatchEvent(new Event('change', { bubbles: true }));
  if (close) closeRegionScopePicker();
}

function renderRegionScopeOption(container, level, value, label, selected = false, disabled = false) {
  const option = document.createElement('button');
  option.type = 'button';
  option.className = 'region-cascade-option';
  option.dataset.level = level;
  option.dataset.value = value;
  option.setAttribute('role', 'option');
  option.setAttribute('aria-selected', String(selected));
  option.textContent = label;
  option.disabled = disabled;
  if (selected) option.classList.add('selected');
  if (disabled) option.classList.add('disabled');
  option.addEventListener('click', (event) => {
    event.stopPropagation();
    if (disabled) return;
    if (level === 'province') {
      setRegionScopeState({ province: value, city: '不限', district: '不限' }, { close: value === '不限' });
    } else if (level === 'city') {
      setRegionScopeState({ ...regionScopeState, city: value, district: '不限' });
    } else {
      setRegionScopeState({ ...regionScopeState, district: value }, { close: true });
    }
  });
  container.append(option);
}

function renderRegionScopeOptions() {
  const provinceOptions = $('#regionProvinceOptions');
  const cityOptions = $('#regionCityOptions');
  const districtOptions = $('#regionDistrictOptions');
  if (!provinceOptions || !cityOptions || !districtOptions) return;
  const { province, city, district } = regionScopeState;
  provinceOptions.replaceChildren();
  renderRegionScopeOption(provinceOptions, 'province', '不限', '不限', province === '不限');
  Object.keys(provinceAreaCatalog).forEach((item) => {
    renderRegionScopeOption(provinceOptions, 'province', item, item, province === item);
  });

  cityOptions.replaceChildren();
  if (province === '不限') {
    renderRegionScopeOption(cityOptions, 'city', '', '请先选择省', false, true);
  } else {
    renderRegionScopeOption(cityOptions, 'city', '不限', '全部市', city === '不限');
    getRegionCities(province).forEach((item) => {
      renderRegionScopeOption(cityOptions, 'city', item, item, city === item);
    });
  }

  districtOptions.replaceChildren();
  if (province === '不限') {
    renderRegionScopeOption(districtOptions, 'district', '', '请先选择省', false, true);
  } else if (city === '不限') {
    renderRegionScopeOption(districtOptions, 'district', '', '请先选择市', false, true);
  } else {
    renderRegionScopeOption(districtOptions, 'district', '不限', '全部区', district === '不限');
    getRegionDistricts(province, city).forEach((item) => {
      renderRegionScopeOption(districtOptions, 'district', item, item, district === item);
    });
  }
}

function initializeRegionScopePicker() {
  const picker = $('#regionScopePicker');
  const trigger = $('#regionScopeTrigger');
  const menu = $('#regionScopeMenu');
  if (!picker || !trigger || !menu) return;
  renderRegionScopeOptions();
  if (regionScopePickerEventsReady) return;
  trigger.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const isOpen = menu.classList.contains('open');
    closeAllCustomSelects();
    if (isOpen) return;
    renderRegionScopeOptions();
    menu.classList.add('open');
    trigger.setAttribute('aria-expanded', 'true');
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('#regionScopePicker')) closeRegionScopePicker();
  });
  regionScopePickerEventsReady = true;
}

function resetRegionScopePicker() {
  setRegionScopeState({ province: '不限', city: '不限', district: '不限' }, { close: true, apply: false });
}

function populateRegionScopeOptions() {
  renderRegionScopeOptions();
}

function getCatalogMatches({ includeName = true, includeProvince = true } = {}) {
  const { type, name, province } = getSelectedFilterValues();
  return regionCatalog.filter((region) => {
    if (includeProvince && province !== '不限' && region.province !== province) return false;
    return region.industryEntries.some((entry) => (
      (type === '不限' || entry.types.includes(type)) &&
      (!includeName || industryNameMatches(entry.name, name))
    ));
  });
}

function getAvailableIndustryEntries() {
  const { type, name, province } = getSelectedFilterValues();
  const entries = regionCatalog
    .filter((region) => province === '不限' || region.province === province)
    .flatMap((region) => region.industryEntries)
    .filter((entry) => (type === '不限' || entry.types.includes(type)) && industryNameMatches(entry.name, name));
  const byName = new Map();
  entries.forEach((entry) => {
    const existing = byName.get(entry.name);
    if (existing) existing.types = [...new Set([...existing.types, ...entry.types])];
    else byName.set(entry.name, { ...entry, types: [...entry.types] });
  });
  const orderedEntries = [...byName.values()];
  const integratedCircuitEntry = orderedEntries.find((entry) => entry.name === '集成电路');
  return integratedCircuitEntry
    ? [integratedCircuitEntry, ...orderedEntries.filter((entry) => entry.name !== integratedCircuitEntry.name)]
    : orderedEntries;
}

function getAvailableIndustryNameEntries() {
  const { type } = getSelectedFilterValues();
  return nationalIndustryEntries
    .filter((entry) => type === '不限' || entry.type === type)
    .sort((first, second) => {
      const typeOrder = industryTypeOrder.indexOf(first.type) - industryTypeOrder.indexOf(second.type);
      return typeOrder || first.order - second.order;
    });
}

function populateIndustryNameOptions(preserve = true) {
  const select = $('#industryName');
  if (!select) return;
  const previous = preserve ? select.value : '不限';
  const options = getAvailableIndustryNameEntries().map((entry) => [entry.name, entry.name, entry.type]);
  setSelectOptions(select, [['不限', '不限'], ...options]);
  select.value = options.some(([value]) => value === previous) ? previous : '不限';
  syncFilterControl(select);
}

function getAvailableProvinces() {
  const { type, name } = getSelectedFilterValues();
  return regionCatalog.filter((region) => region.industryEntries.some((entry) => (
    (type === '不限' || entry.types.includes(type)) && industryNameMatches(entry.name, name)
  )));
}

function populateProvinceOptions(preserve = true) {
  const select = $('#provinceSelect');
  if (!select) return;
  const previous = preserve ? select.value : '不限';
  const regions = getAvailableProvinces();
  setSelectOptions(select, [['不限', '不限', '全部省市']].concat(regions.map((region) => [region.province, region.province, region.system])));
  select.value = regions.some((region) => region.province === previous) ? previous : '不限';
  syncFilterControl(select);
}

function getProfile() {
  if (industryProfiles[currentIndustry]) return industryProfiles[currentIndustry];
  const matchedProfile = Object.entries(industryProfiles).find(([name]) => industryNameMatches(name, currentIndustry));
  return matchedProfile?.[1] || null;
}

function ensureCurrentIndustry(entries) {
  const names = entries.map((entry) => entry.name);
  const selectedName = $('#industryName')?.value || '不限';
  if (selectedName !== '不限') {
    const selectedByFilter = names.find((name) => name === selectedName) || names.find((name) => industryNameMatches(name, selectedName));
    if (selectedByFilter) {
      currentIndustry = selectedByFilter;
      return selectedByFilter;
    }
  }
  // 产业类型目录中的 18 条产业链与产业大类下的 135 条细分链始终允许选中（部分尚未接入图谱明细）
  if (currentIndustry && nationalIndustryEntries.some((entry) => entry.name === currentIndustry)) return currentIndustry;
  if (currentIndustry && industryCategoryGroups.some((group) => group.chains.includes(currentIndustry))) return currentIndustry;
  if (currentIndustry && names.includes(currentIndustry)) return currentIndustry;
  const matched = names.find((name) => name === currentIndustry || industryNameMatches(name, currentIndustry));
  if (matched) {
    currentIndustry = matched;
    return currentIndustry;
  }
  const fallback = names.find((name) => industryNameMatches(name, '半导体与集成电路')) || names[0] || '';
  currentIndustry = fallback;
  return fallback;
}

function getAllNodes(profile = getProfile()) {
  return profile?.stages?.flatMap((stage) => stage.nodes.map((node) => ({ ...node, stage: stage.title, stageKey: stage.key, color: stage.color }))) || [];
}

function getSearchText() {
  return ($('#graphSearch')?.value || '').trim().toLowerCase();
}

// 搜索框清空按钮：仅在有输入内容时显示
function syncGraphSearchClear() {
  const input = $('#graphSearch');
  const button = $('#clearGraphSearch');
  if (input && button) button.hidden = !input.value.trim();
}

// 检索产业链图谱、产业环节与企业名称（均支持完整关键词与分词匹配），同页展示三类结果
function runGraphSearch() {
  const query = getSearchText();
  const keywordRaw = ($('#graphSearch')?.value || '').trim();
  if (keywordRaw) {
    recordSearchKeyword(keywordRaw);
    closeSearchSuggestPanel();
  }
  renderGraph();
  if (!query) { showToast('已展示全部产业链'); return; }
  const chainCount = $$('#chainPickerGroups .search-chain-item').length;
  const nodeCount = $$('#chainPickerGroups .search-node-item').length;
  const companyCount = $$('#chainPickerGroups .search-company-item').length;
  if (!chainCount && !nodeCount && !companyCount) {
    showToast(`未找到与“${keywordRaw}”关键词及分词相匹配的数据`);
    return;
  }
  const parts = [];
  if (chainCount) parts.push(`图谱 ${chainCount} 条`);
  if (nodeCount) parts.push(`环节 ${nodeCount} 个`);
  if (companyCount) parts.push(`企业 ${companyCount} 家`);
  showToast(`已找到 ${parts.join(' · ')}`);
}

function getFilterContext() {
  const province = '不限';
  const region = regionCatalog.find((item) => item.province === province);
  const type = '不限';
  const area = $('#regionScope')?.value || '不限';
  const parts = [];
  if (province === '不限') parts.push('全国 31 省市');
  else parts.push(`${province} · ${region?.system || '官方产业体系'}`);
  if (area !== '不限') parts.push(area);
  if (type !== '不限') parts.push(type);
  return parts.join(' · ');
}

function companyMatchesRegionScope(company) {
  const { province, city, district } = regionScopeState;
  return (province === '不限' || company.province === province) &&
    (city === '不限' || company.city === city) &&
    (district === '不限' || company.district === district);
}

function companyMatchesAdvancedFilters(company) {
  return companyMatchesRegionScope(company);
}

function renderSelectedChain(profile) {
  const title = currentChainDisplayName || currentIndustry || '当前产业链';
  $('#selectedChainTitle').textContent = title;
  $('#selectedChainContext').textContent = profile
    ? profile.intro || profile.tip || getFilterContext()
    : `${getFilterContext()} · 仅有官方体系命名`;
  if (!profile) {
    $('#selectedChainStats').innerHTML = '<span><strong>—</strong><small>图谱数据</small></span><span><strong>—</strong><small>企业样本</small></span>';
    return;
  }
  const companyCount = new Set(getVisibleCompanyRecords(profile).map((company) => company.name)).size;
  $('#selectedChainStats').innerHTML = `<span><strong>${profile.stages.length}</strong><small>一级环节</small></span><span><strong>${profile.nodeCount.toLocaleString('zh-CN')}</strong><small>细分环节</small></span><span><strong>${companyCount.toLocaleString('zh-CN')}</strong><small>链上企业</small></span>`;
}

function setChainSelectionMode(selected) {
  chainSelectionActive = selected;
  const pickerPanel = $('#chainSelectorPanel');
  const pickerView = $('#chainPickerView');
  const selectedView = $('#selectedChainView');
  const tabs = $('#workbenchTabs');
  const queryModule = $('.graph-query');
  if (!pickerPanel || !pickerView || !selectedView || !tabs) return;
  pickerPanel.classList.toggle('is-selected', selected);
  document.body.classList.toggle('picker-mode', !selected);
  // The 产业链查询 module only belongs to the chain card list page.
  if (queryModule) queryModule.hidden = selected;
  pickerView.hidden = selected;
  selectedView.hidden = !selected;
  pickerView.setAttribute('aria-hidden', String(selected));
  selectedView.setAttribute('aria-hidden', String(!selected));
  tabs.classList.toggle('is-hidden', !selected);
  if (!selected) {
    $$('.workbench-tab').forEach((tab) => {
      tab.classList.remove('active');
      tab.setAttribute('aria-selected', 'false');
    });
    $$('.workbench-section').forEach((section) => section.classList.remove('active'));
  }
}

function showChainPicker() {
  setChainSelectionMode(false);
  currentIndustry = '';
  currentChainDisplayName = '';
  renderGraph();
  $('#chainFilterList')?.focus?.();
}

// Chain selector: the left sidebar always lists the three industry-type
// systems (no tab switching). Selecting a left option scrolls that group
// into view.
const chainFilterState = { tab: 'type', value: '' };

/* 产业链检索索引：链名 / 产业环节（含细分路径、关键词）/ 上链企业名称
 * 只在有图谱明细的产业链上建立，未接入明细的链仅按链名匹配。结果缓存，避免每次渲染重算。 */
const chainSearchIndexCache = new Map();

function getChainProfileByName(name) {
  return industryProfiles[name] || (name === '集成电路' ? industryProfiles['半导体与集成电路'] : null);
}

function getChainSearchIndex(name) {
  if (chainSearchIndexCache.has(name)) return chainSearchIndexCache.get(name);
  const profile = getChainProfileByName(name);
  let nodeText = '';
  let companies = [];
  if (profile) {
    // 环节索引只取环节自身的名称 / 路径 / 关键词，不含企业名，避免把企业命中误记为环节命中
    nodeText = profile.stages
      .flatMap((stage) => stage.nodes)
      .map((node) => String(node.nodeSearchable || node.searchable || ''))
      .join(' ')
      .toLowerCase();
    companies = getProfileCompanyRecords(profile);
  }
  const index = {
    profile,
    nodeText,
    nodeList: profile ? profile.stages.flatMap((stage) => stage.nodes) : [],
    companies,
    companyText: companies.map((company) => `${company.name}${company.displayName || ''}`).join(' ').toLowerCase()
  };
  chainSearchIndexCache.set(name, index);
  return index;
}

// 关键词命中情况：按链名 / 环节 / 企业三类分别统计，用于卡片提示
function matchChainKeyword(name, query) {
  if (!query) return { hit: true, byName: true, nodeHits: 0, companyHits: 0 };
  const byName = String(name).toLowerCase().includes(query);
  const index = getChainSearchIndex(name);
  let nodeHits = 0;
  if (index.nodeText.includes(query)) {
    nodeHits = index.nodeList.filter((node) => String(node.nodeSearchable || node.searchable || '').toLowerCase().includes(query)).length;
    // 关键词只命中链名时不要重复计为环节命中
    if (!nodeHits) nodeHits = 1;
  }
  const companyHits = index.companies.filter((company) => `${company.name}${company.displayName || ''}`.toLowerCase().includes(query)).length;
  return { hit: byName || nodeHits > 0 || companyHits > 0, byName, nodeHits, companyHits };
}

/* —— 后台管理平台配置（产业图谱管理 / 首页管理）：localStorage 演示数据 —— */
function getAdminGraphConfig() {
  let config = {};
  try { config = JSON.parse(localStorage.getItem('wudu-admin-graph-config') || 'null') || {}; } catch (error) { config = {}; }
  // 默认热门：「六大未来产业」（最具前景·热门赛道）整组默认热门；后台未保存过配置（或热门功能上线前的旧配置，无 hotSeeded 标记）时播种，与后台默认一致
  if (!config.hotSeeded && Array.isArray(nationalIndustryEntries)) {
    const chainHot = { ...(config.chainHot || {}) };
    nationalIndustryEntries.forEach((entry) => {
      if (entry.type === '六大未来产业') chainHot[entry.name] = ['热门'];
    });
    config = { ...config, chainHot };
  }
  return config;
}
function readAdminHotSearchConfig() {
  try {
    const config = JSON.parse(localStorage.getItem('wudu-admin-hot-searches') || 'null');
    return config && Array.isArray(config.words) ? config.words.filter((word) => String(word).trim()) : [];
  } catch (error) { return []; }
}
// 后台图谱配置：按链/按分类隐藏 + 分类/链排序（隐藏的分类整组不渲染）
function applyGraphAdminOverrides(groups) {
  const config = getAdminGraphConfig();
  const hiddenChains = Array.isArray(config.hiddenChains) ? config.hiddenChains : [];
  const hiddenGroups = Array.isArray(config.hiddenGroups) ? config.hiddenGroups : [];
  const groupOrder = Array.isArray(config.groupOrder) ? config.groupOrder : null;
  const chainOrder = config.chainOrder || {};
  const rank = (list, value) => { const index = list.indexOf(value); return index === -1 ? list.length : index; };
  let result = groups.filter((group) => !hiddenGroups.includes(group.value)).map((group) => {
    let entries = group.entries.filter((entry) => !hiddenChains.includes(entry.name));
    const order = Array.isArray(chainOrder[group.value]) ? chainOrder[group.value] : null;
    if (order) entries = entries.slice().sort((a, b) => rank(order, a.name) - rank(order, b.name));
    return { ...group, entries };
  });
  if (groupOrder) {
    // 三大产业体系固定在前 3 位（内部顺序尊重配置），其余分类排在其后
    const normalized = [
      ...groupOrder.filter((value) => industryTypeOrder.includes(value)),
      ...industryTypeOrder.filter((value) => !groupOrder.includes(value)),
      ...groupOrder.filter((value) => !industryTypeOrder.includes(value)),
    ];
    result = result.slice().sort((a, b) => rank(normalized, a.value) - rank(normalized, b.value));
  }
  return result;
}

function getChainGroups(queryOverride) {
  const query = queryOverride === undefined ? getSearchText() : String(queryOverride || '').trim().toLowerCase();
  // 搜索时图谱组只收链名直接命中；环节 / 企业命中分别进「产业环节」「企业清单」组
  const matchesQuery = (name) => !query || String(name).toLowerCase().includes(query);
  const systemGroups = industryTypeOrder.map((type) => ({
    kind: 'system',
    value: type,
    label: type,
    sublabel: '',
    entries: nationalIndustryEntries
      .filter((entry) => entry.type === type && matchesQuery(entry.name))
      .map((entry) => ({ name: entry.name, types: [entry.type], match: null }))
  }));
  // 21 个产业大类（产业链清单1022 归并口径），与三大产业体系并列展示
  const categoryGroups = industryCategoryGroups.map((category) => ({
    kind: 'category',
    value: category.name,
    label: category.name,
    sublabel: '',
    entries: [...new Set(category.chains)]
      .filter((name) => matchesQuery(name))
      .map((name) => ({ name, types: [category.name], match: null }))
  }));
  return applyGraphAdminOverrides([...systemGroups, ...categoryGroups]);
}

// 卡片名称中的搜索关键词高亮：完整关键词优先；分词命中时高亮全部命中的分词
// 企业名称需保留「公司 / 企业」等内容词参与分词与高亮，传 keepContentStopwords = true
function highlightChainKeyword(name, query, keepContentStopwords = false) {
  const text = String(name || '');
  if (!query) return escapeHtml(text);
  const lower = text.toLowerCase();
  const fullIndex = lower.indexOf(String(query).toLowerCase());
  const ranges = [];
  if (fullIndex !== -1) {
    ranges.push([fullIndex, fullIndex + String(query).length]);
  } else {
    splitKeywordSegments(query, keepContentStopwords).forEach((segment) => {
      let start = 0;
      while (start < text.length) {
        const found = lower.indexOf(segment, start);
        if (found === -1) break;
        ranges.push([found, found + segment.length]);
        start = found + segment.length;
      }
    });
  }
  if (!ranges.length) return escapeHtml(text);
  ranges.sort((first, second) => first[0] - second[0]);
  const merged = [];
  ranges.forEach(([start, end]) => {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  });
  let result = '';
  let cursor = 0;
  merged.forEach(([start, end]) => {
    result += `${escapeHtml(text.slice(cursor, start))}<mark>${escapeHtml(text.slice(start, end))}</mark>`;
    cursor = end;
  });
  return result + escapeHtml(text.slice(cursor));
}

// 未接入图谱明细的产业链卡片：按链名确定性生成模拟统计（同链名结果稳定）
function getChainCardMockStats(name) {
  const seed = [...String(name)].reduce((sum, ch) => sum + ch.charCodeAt(0) * 7, 0);
  const nodeCount = 38 + seed % 265;
  const companyCount = 620 + (seed * 13) % 4360;
  return { nodeCount, companyCount };
}

function renderChainCard(entry, selectedIndustry) {
  // 后台「热门开关」：配置过的链在卡片上追加热门角标（与后台图谱管理共用同一份配置与默认值）
  const adminConfig = getAdminGraphConfig();
  const isHotCard = Boolean(adminConfig.chainHot && adminConfig.chainHot[entry.name] && adminConfig.chainHot[entry.name].length);
  const entryProfile = industryProfiles[entry.name] || (entry.name === '集成电路' ? industryProfiles['半导体与集成电路'] : null);
  const isSelected = chainSelectionActive && entry.name === selectedIndustry;
  // 限免标识：集成电路（含半导体与集成电路）对所有用户完整开放，其余链登录后可折叠预览
  const normalizedName = normalizeIndustryName(entry.name);
  const isFreeSample = FREE_CHAIN_NAMES.includes(normalizedName);
  // 试用标识：该链处于试用服务有效期内时显示「试用 N 天」，与限免标识同占右上角标位
  const trialDays = window.WuduFrontPerms?.trialDaysLeft?.(entry.name) || 0;
  const trialTag = trialDays > 0
    ? `<em class="trial-tag" title="该产业链试用中，剩余 ${trialDays} 天">试用 ${trialDays} 天</em>`
    : '';
  // 卡片开通状态：仅「可完整查看」的链（限免链 / 收费用户已开通的链）高亮，其余折叠预览或需开通的卡保持普通白卡
  const isAllowed = hasFullChainAccess(entry.name);
  const fmt = (value) => (value === null ? '—' : value.toLocaleString('zh-CN'));
  let nodeCount = null;
  let companyCount = null;
  if (entryProfile) {
    nodeCount = entryProfile.nodeCount;
    companyCount = new Set(getProfileCompanyRecords(entryProfile).map((company) => company.name)).size;
  } else {
    const mock = getChainCardMockStats(entry.name);
    nodeCount = mock.nodeCount;
    companyCount = mock.companyCount;
  }
  // 右上角标位：多个标签放进同一个容器用 flex 自动排布，标签宽度变化也不会互相挤压
  const tagHTML = `${isHotCard ? '<em class="hot-tag">热门</em>' : ''}${trialTag}${isFreeSample ? '<em class="free-tag" title="当前账号可免费查看该产业链图谱">限免</em>' : ''}`;
  const tags = tagHTML ? `<span class="chain-tags">${tagHTML}</span>` : '';
  return `<button class="chain-picker-item ${isSelected ? 'selected' : ''} ${isHotCard ? 'hot' : ''} ${isAllowed ? 'allowed' : 'locked'}" type="button" data-industry="${escapeHtml(entry.name)}" aria-pressed="${isSelected}">${tags}<strong class="picker-item-name" title="${escapeHtml(entry.name)}">${highlightChainKeyword(entry.name, getSearchText())}</strong><span class="picker-item-stats"><span>细分环节 <b>${fmt(nodeCount)}</b></span><i aria-hidden="true"></i><span>上链企业 <b>${fmt(companyCount)}</b></span></span></button>`;
}

function renderChainFilterSidebar() {
  const list = $('#chainFilterList');
  if (!list) return;
  const query = getSearchText();
  const groups = getChainGroups();
  // 搜索时：只保留有匹配产业链的分类选项
  const visibleGroups = query ? groups.filter((group) => group.entries.length > 0) : groups;
  const sections = [
    { key: 'system', label: '三大产业体系', options: visibleGroups.filter((group) => group.kind === 'system') },
    { key: 'category', label: '产业大类', options: visibleGroups.filter((group) => group.kind === 'category') },
  ];
  const allOptions = sections.flatMap((section) => section.options);
  if (!allOptions.some((option) => option.value === chainFilterState.value)) {
    chainFilterState.value = allOptions[0]?.value || '';
  }
  if (!allOptions.length) {
    list.innerHTML = '<div class="chain-filter-empty">无匹配的分类</div>';
    return;
  }
  list.innerHTML = sections.map((section) => {
    if (!section.options.length) return '';
    const items = section.options.map((option) => {
      const isActive = option.value === chainFilterState.value;
      return `<button class="chain-filter-option ${section.key} ${isActive ? 'active' : ''}" type="button" data-filter-value="${escapeHtml(option.value)}" aria-pressed="${isActive}"><span class="chain-filter-option-copy"><strong>${escapeHtml(option.label)}</strong>${option.sublabel ? `<small>${escapeHtml(option.sublabel)}</small>` : ''}</span></button>`;
    }).join('');
    return `<div class="chain-filter-section ${section.key}"><div class="chain-filter-section-label"><b>${section.label}</b></div>${items}</div>`;
  }).join('');
  $$('.chain-filter-option', list).forEach((button) => button.addEventListener('click', () => {
    selectChainFilterOption(button.dataset.filterValue);
  }));
}

$('.main-content')?.addEventListener('scroll', handleChainGroupsScroll, { passive: true });

function markActiveChainGroup() {
  $$('#chainPickerGroups .chain-picker-group').forEach((group) => {
    group.classList.toggle('active', group.dataset.groupValue === chainFilterState.value);
  });
}

function scrollToChainGroup(value) {
  const group = $$('#chainPickerGroups .chain-picker-group').find((item) => item.dataset.groupValue === value);
  group?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updateChainFilterHighlight() {
  $$('#chainFilterList .chain-filter-option').forEach((option) => {
    const isActive = option.dataset.filterValue === chainFilterState.value;
    option.classList.toggle('active', isActive);
    option.setAttribute('aria-pressed', String(isActive));
  });
  // 长页面模式下左栏不再内部滚动，避免 scrollIntoView 反向拉动整个页面
  const list = $('#chainFilterList');
  if (list && !document.body.classList.contains('picker-mode')) {
    $('#chainFilterList .chain-filter-option.active')?.scrollIntoView({ block: 'nearest' });
  }
}

function selectChainFilterOption(value) {
  chainFilterState.value = value;
  updateChainFilterHighlight();
  markActiveChainGroup();
  suppressChainSpy();
  scrollToChainGroup(value);
}

// Scroll spy: while the right card list is scrolled manually, keep the left
// selection synced to the group whose heading is currently in view.
let chainSpyTicking = false;
// Programmatic scrolls (clicking a left option) must not let the spy flip the
// selection through every passing group; freeze it until the scroll settles.
let chainSpySuppressed = false;
let chainSpyResumeTimer = null;

function resumeChainSpy() {
  chainSpySuppressed = false;
  clearTimeout(chainSpyResumeTimer);
}

function suppressChainSpy() {
  chainSpySuppressed = true;
  clearTimeout(chainSpyResumeTimer);
  chainSpyResumeTimer = setTimeout(resumeChainSpy, 2500);
  const scroller = $('.main-content');
  if (scroller) {
    scroller.removeEventListener('scrollend', resumeChainSpy);
    scroller.addEventListener('scrollend', resumeChainSpy, { once: true });
  }
}

function handleChainGroupsScroll() {
  if (chainSpyTicking) return;
  chainSpyTicking = true;
  requestAnimationFrame(() => {
    chainSpyTicking = false;
    if (chainSpySuppressed) return;
    const scroller = $('.main-content');
    const container = $('#chainPickerGroups');
    if (!container || !scroller || !document.body.classList.contains('picker-mode') || $('.chain-picker-layout')?.classList.contains('searching')) return;
    const groups = $$('#chainPickerGroups .chain-picker-group');
    if (!groups.length) return;
    const containerTop = scroller.getBoundingClientRect().top;
    let current = groups[0].dataset.groupValue;
    groups.forEach((group) => {
      if (group.getBoundingClientRect().top - containerTop <= 72) current = group.dataset.groupValue;
    });
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) {
      current = groups[groups.length - 1].dataset.groupValue;
    }
    if (current && current !== chainFilterState.value) {
      chainFilterState.value = current;
      updateChainFilterHighlight();
      markActiveChainGroup();
    }
  });
}

/* 搜索结果同页分三组展示：① 产业图谱 ② 产业环节 ③ 企业列表；三类均支持完整关键词与分词匹配，完整命中排在前面
 * 主页面每组默认只显示前 SEARCH_PREVIEW_LIMIT 条，点「查看全部」进入二级页看该类型完整结果（每页 20 条分页） */
const SEARCH_COMPANY_PAGE_SIZE = 20;
const SEARCH_PREVIEW_LIMIT = 5;
let searchDrilldown = null;

function renderSearchPagerMarkup(count, unitLabel) {
  const pageCount = Math.ceil(count / SEARCH_COMPANY_PAGE_SIZE);
  return `<div class="search-result-pager"><button class="pager-button" type="button" data-pager="prev" aria-label="上一页"><svg class="ui-icon mini"><use href="#icon-arrow-right"></use></svg></button><span class="pager-info">第 <b class="pager-current">1</b> / ${pageCount} 页 · 共 ${count.toLocaleString('zh-CN')} ${unitLabel}</span><button class="pager-button next" type="button" data-pager="next" aria-label="下一页"><svg class="ui-icon mini"><use href="#icon-arrow-right"></use></svg></button></div>`;
}

function bindSearchResultPager(container, rowSelector, unitLabel) {
  const rows = $$(rowSelector, container);
  const pageCount = Math.ceil(rows.length / SEARCH_COMPANY_PAGE_SIZE);
  const pager = $('.search-result-pager', container);
  if (!pager || pageCount <= 1) return;
  let page = 0;
  const applyPage = () => {
    page = Math.min(Math.max(page, 0), pageCount - 1);
    rows.forEach((row, index) => {
      row.style.display = index >= page * SEARCH_COMPANY_PAGE_SIZE && index < (page + 1) * SEARCH_COMPANY_PAGE_SIZE ? '' : 'none';
    });
    $('.pager-current', pager).textContent = String(page + 1);
    $('[data-pager=prev]', pager).disabled = page === 0;
    $('[data-pager=next]', pager).disabled = page === pageCount - 1;
  };
  $('[data-pager=prev]', pager).addEventListener('click', () => { page -= 1; applyPage(); });
  $('[data-pager=next]', pager).addEventListener('click', () => { page += 1; applyPage(); });
  applyPage();
}

// 关键词匹配等级：2 = 完整关键词命中，1 = 分词命中，0 = 未命中；保证完整命中的结果排在分词命中之前
// matchAllSegments=false（图谱 / 环节）：任意一个分词命中即可（OR）
// matchAllSegments=true（企业）：所有分词均需命中（AND）
function getKeywordMatchLevel(text, query, segments, matchAllSegments = false) {
  const lower = String(text || '').toLowerCase();
  if (!query || !lower) return 0;
  if (lower.includes(query)) return 2;
  if (!segments.length) return 0;
  const matched = matchAllSegments
    ? segments.every((segment) => lower.includes(segment))
    : segments.some((segment) => lower.includes(segment));
  return matched ? 1 : 0;
}

// 检索结果空态：某一分类完整关键词与分词均未命中时，在该分类标题下展示提示
function renderSearchEmptyHint(label) {
  return `<div class="search-result-empty">未找到与关键词及分词匹配的${label}数据</div>`;
}

// 产业链图谱命中：按链名匹配完整关键词或分词，完整命中优先；同名链去重并保持原展示顺序
function collectKeywordChainHits(query) {
  if (!query) return [];
  const segments = splitKeywordSegments(query);
  const seen = new Set();
  const hits = [];
  getChainGroups('').flatMap((group) => group.entries).forEach((entry) => {
    const name = entry?.name;
    if (!name || seen.has(name)) return;
    const matchLevel = getKeywordMatchLevel(name, query, segments);
    if (!matchLevel) return;
    seen.add(name);
    hits.push({ name, matchLevel, originalOrder: hits.length });
  });
  hits.sort((first, second) => (second.matchLevel - first.matchLevel) || (first.originalOrder - second.originalOrder));
  return hits;
}

// 环节命中仅判断最终环节名称：二级环节名称（node.name）或细分路径末段（path 最后一段），
// 一级环节名称、路径前缀与关键词索引均不参与命中，避免链条路径上的文字带出无关环节
function collectKeywordNodeHits(query) {
  if (!query) return [];
  const segments = splitKeywordSegments(query);
  const hits = [];
  Object.keys(industryProfiles).forEach((chainName) => {
    const profile = industryProfiles[chainName];
    const index = getChainSearchIndex(chainName);
    profile.stages.forEach((stage) => {
      stage.nodes.forEach((node) => {
        const paths = Array.isArray(node.paths) ? node.paths : [];
        const nodeLevel = getKeywordMatchLevel(node.name, query, segments);
        const companyCount = new Set(index.companies.filter((company) => company.node === node.name).map((company) => company.name)).size;
        const base = { chainName, stageTitle: stage.title, nodeName: node.name, companyCount };
        // 二级环节名称命中 → 一条环节记录；细分路径末段（最终环节名称）命中 → 每条命中路径一条记录
        if (nodeLevel) {
          hits.push({ ...base, displayName: node.name, subpath: '', pathCount: paths.length, matchLevel: nodeLevel, originalOrder: hits.length });
        }
        paths.forEach((path) => {
          const leafName = String(path).split(' > ').slice(-1)[0];
          const pathLevel = getKeywordMatchLevel(leafName, query, segments);
          if (!pathLevel) return;
          hits.push({ ...base, displayName: leafName, subpath: path, pathCount: paths.length, matchLevel: pathLevel, originalOrder: hits.length });
        });
      });
    });
  });
  hits.sort((first, second) => (second.matchLevel - first.matchLevel) || (first.originalOrder - second.originalOrder));
  return hits;
}

function buildNodeHitBreadcrumb(hit, query) {
  const parts = [hit.chainName, hit.stageTitle, hit.nodeName];
  if (hit.subpath) parts.push(...hit.subpath.split(' > '));
  // 仅高亮链路末段（最终环节名称），与命中判定范围保持一致
  return parts.map((part, index) => index === parts.length - 1 ? highlightChainKeyword(part, query) : escapeHtml(part)).join('<i class="crumb-sep">›</i>');
}

function renderSearchNodeRow(hit, query) {
  return `<button class="search-node-item" type="button" data-chain="${escapeHtml(hit.chainName)}" data-node="${escapeHtml(hit.nodeName)}" data-subpath="${escapeHtml(hit.subpath)}"><span class="search-node-main"><strong class="search-node-name">${highlightChainKeyword(hit.displayName, query)}</strong><span class="search-node-path">${buildNodeHitBreadcrumb(hit, query)}</span></span><span class="search-node-side">${hit.pathCount > 1 && !hit.subpath ? `<small>${hit.pathCount} 条细分路径</small>` : ''}<small>上链企业 ${hit.companyCount.toLocaleString('zh-CN')}</small><svg class="ui-icon mini"><use href="#icon-arrow-right"></use></svg></span></button>`;
}

function renderSearchMoreLink(type, count, unitLabel) {
  return `<button class="search-more-link" type="button" data-more-type="${type}">查看全部 ${count.toLocaleString('zh-CN')} ${unitLabel}<svg class="ui-icon mini"><use href="#icon-arrow-right"></use></svg></button>`;
}

function renderSearchNodeBlock(hits, query) {
  const rows = hits.slice(0, SEARCH_PREVIEW_LIMIT).map((hit) => renderSearchNodeRow(hit, query)).join('');
  const body = rows ? `<div class="search-node-list">${rows}</div>` : renderSearchEmptyHint('产业环节');
  return `<div class="search-result-block node-block"><div class="search-result-block-head"><strong>产业环节</strong><small>按产业环节名称命中的产业环节，点击进入所属产业链图谱并查看该环节企业</small><span>${hits.length.toLocaleString('zh-CN')} 个</span>${hits.length > SEARCH_PREVIEW_LIMIT ? renderSearchMoreLink('node', hits.length, '个') : ''}</div>${body}</div>`;
}

function bindSearchNodeBlock(container) {
  $$('.search-node-item', container).forEach((button) => {
    button.addEventListener('click', () => {
      const keyword = ($('#graphSearch')?.value || '').trim();
      if (keyword) recordSearchKeyword(keyword);
      jumpToChainNode(button.dataset.chain, button.dataset.node, button.dataset.subpath, { fromSearch: true });
    });
  });
}

// 记录「通过检索结果 / 联想结果」打开的产业图谱、产业环节与企业，供搜索框历史查看记录使用。
// 图谱与环节从检索结果进入时记录；企业则在真正打开企业详情时记录（检索企业行、企业推荐卡片、联想结果、清单与抽屉等）。
const SEARCH_HISTORY_STORAGE = 'wudu-graph-search-history';
const SEARCH_HISTORY_VIEW_LIMIT = 10;
const SEARCH_HISTORY_KEYWORD_LIMIT = 12;

function readSearchHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SEARCH_HISTORY_STORAGE) || 'null');
    const keywords = Array.isArray(parsed?.keywords) ? parsed.keywords.filter((item) => typeof item === 'string' && item.trim()) : [];
    const views = Array.isArray(parsed?.views)
      ? parsed.views.filter((item) => item && item.type && item.name).map((item) => ({ type: item.type, name: String(item.name), chain: String(item.chain || ''), node: String(item.node || ''), subpath: String(item.subpath || ''), path: String(item.path || '') }))
      : [];
    return { keywords, views };
  } catch (error) {
    return { keywords: [], views: [] };
  }
}

function writeSearchHistory(history) {
  try { localStorage.setItem(SEARCH_HISTORY_STORAGE, JSON.stringify(history)); } catch (error) { /* 忽略存储异常 */ }
}

function recordSearchKeyword(keyword) {
  const text = String(keyword || '').trim();
  if (!text) return;
  const history = readSearchHistory();
  history.keywords = [text, ...history.keywords.filter((item) => item !== text)].slice(0, SEARCH_HISTORY_KEYWORD_LIMIT);
  writeSearchHistory(history);
}

function recordSearchView(type, payload) {
  const name = String(payload?.name || '').trim();
  if (!name) return;
  const history = readSearchHistory();
  const record = {
    type,
    name,
    chain: String(payload.chain || ''),
    node: String(payload.node || ''),
    subpath: String(payload.subpath || ''),
    // 产业环节记录展示用的链路面包屑（链名 › 一级环节 › 二级环节 › 细分路径…）
    path: String(payload.path || '')
  };
  const same = (item) => item.type === record.type && item.name === record.name && item.node === record.node && (item.subpath || '') === record.subpath;
  history.views = [record, ...history.views.filter((item) => !same(item))].slice(0, SEARCH_HISTORY_VIEW_LIMIT);
  writeSearchHistory(history);
}

// 环节查看记录的链路面包屑：优先用记录下来的 path；旧记录用 链名 › 环节名 兜底
function searchViewPath(item) {
  if (item.path) return item.path;
  const parts = [item.chain, item.node || item.name].filter(Boolean);
  return [...new Set(parts)].join(' › ');
}
// 企业查看记录的小字说明：按企业名称重算归属，保证与企业名称联想结果的小字一致（含旧历史记录）
function companyHistorySubtext(item) {
  const hit = collectKeywordCompanyHits(String(item.name || '').toLowerCase()).find((entry) => entry.company.name === item.name);
  return hit ? companyHitSubtext(hit) : (item.path || '查看企业详情');
}
// 查看记录排序：产业环节在前（类型分组由 renderSearchAssistHistory 统一保证），同类按最近查看置顶

// 从联想浮窗 / 历史记录点击进入产业图谱、产业环节或企业，都会在跳转前关闭浮窗
function openSearchHistoryOrSuggest(item, options = {}) {
  closeSearchSuggestPanel();
  if (item.type === 'chain') return openChainFromSearch(item.name, item.chain || item.name);
  if (item.type === 'company') return openCompanyDetailRecord(findCompanyRecord(item.company || item.name));
  const breadcrumb = item.breadcrumb || (item.path ? item.path.split('›').map((part) => part.trim()).filter(Boolean).join(' › ') : '');
  return jumpToChainNode(item.chain || item.name, item.node || item.name, item.subpath || '', {
    fromSearch: true,
    fromHistory: options.fromHistory === true,
    historyName: item.name,
    historyPath: breadcrumb
  });
}

function openChainFromSearch(name, historyName) {
  if (!enterChainDetail(name)) return false;
  recordSearchView('chain', { name: historyName || name, chain: name });
  searchDrilldown = null;
  currentIndustry = name;
  currentChainDisplayName = '';
  chainSelectionActive = true;
  setChainSelectionMode(true);
  setView('graph');
  renderGraph();
  setWorkbenchSection('graphSection');
  return true;
}

// 环节的链路面包屑：链名 › 一级环节 › 二级环节 › 细分路径…（历史查看记录展示用）
function buildNodeHistoryPath(chainName, nodeName, subpath) {
  const profile = getChainProfileByName(chainName);
  let stageTitle = '';
  if (profile) {
    for (const stage of profile.stages) {
      if ((stage.nodes || []).some((node) => node.name === nodeName)) { stageTitle = stage.title || ''; break; }
    }
  }
  const parts = [chainName, stageTitle, nodeName, ...(subpath ? String(subpath).split('>').map((part) => part.trim()).filter(Boolean) : [])].filter(Boolean);
  // 去重相邻重复（链名与环节同名时不重复展示）
  return parts.filter((part, index) => index === 0 || part !== parts[index - 1]).join(' › ');
}

// 从搜索结果跳转：进入环节所属产业链图谱，并自动展开该环节的企业清单抽屉；
// 同时把检索词带入图谱详情的环节搜索框，关闭抽屉后命中环节仍保持高亮
function jumpToChainNode(chainName, nodeName, subpath, options = {}) {
  if (!enterChainDetail(chainName)) return;
  const fromSearch = options.fromSearch === true;
  if (fromSearch) {
    recordSearchView('node', {
      name: options.historyName || (subpath ? subpath.split(' > ').slice(-1)[0] : nodeName),
      chain: chainName,
      node: nodeName,
      subpath: subpath || '',
      path: options.historyPath || buildNodeHistoryPath(chainName, nodeName, subpath)
    });
  }
  searchDrilldown = null;
  currentIndustry = chainName;
  currentChainDisplayName = '';
  chainSelectionActive = true;
  setChainSelectionMode(true);
  setView('graph');
  const nodeSearchInput = $('#nodeSearchInput');
  if (nodeSearchInput) nodeSearchInput.value = options.fromHistory ? '' : ($('#graphSearch')?.value || '').trim();
  nodeSearchScrollPending = true;
  renderGraph();
  setWorkbenchSection('graphSection');
  openDrawer(nodeName, subpath || '');
}

/* ===== 搜索框联想浮窗（首页 / 产业图谱共用） =====
 * 第一层：输入框获得焦点（且无输入）时，展示历史搜索关键词 + 历史查看记录（最近 10 条，含产业图谱 / 产业环节）；
 * 第二层：输入关键词时不再分步，同时按「产业图谱 → 产业环节 → 企业列表」分组联想，
 *         三类与查询结果的匹配、排序口径完全一致，每类最多展示 3 条，无结果则该分类下提示「联想结果为0」。
 * 浮窗挂在 body 下、position: fixed 跟随输入框定位，避免被首页 hero 的 overflow: hidden 裁切。 */
const SEARCH_ASSIST_LIMIT = 3;
const SEARCH_ASSIST_KEYWORD_VISIBLE = 8;
const SEARCH_ASSIST_KIND_LABEL = { chain: '图谱', node: '环节', company: '企业' };
let searchAssistPanel = null;
let searchAssistAnchor = null;
let searchAssistExecute = null;
let searchAssistItems = [];
let searchAssistActive = -1;
let searchAssistWired = false;

function ensureSearchAssistPanel() {
  if (searchAssistPanel) return searchAssistPanel;
  const panel = document.createElement('div');
  panel.className = 'search-assist-panel';
  panel.id = 'searchAssistPanel';
  panel.hidden = true;
  panel.setAttribute('role', 'listbox');
  // 点击浮窗内条目时不夺走输入框焦点，避免 blur 先把浮窗关掉
  panel.addEventListener('mousedown', (event) => event.preventDefault());
  // 点击浮窗内的关键词 / 查看记录 / 联想结果：按 data-assist-index 执行对应动作；清空按钮清空对应历史区域
  panel.addEventListener('click', (event) => {
    const clearTarget = event.target instanceof Element ? event.target.closest('[data-clear-history]') : null;
    if (clearTarget) {
      event.preventDefault();
      event.stopPropagation();
      const field = clearTarget.dataset.clearHistory === 'views' ? 'views' : 'keywords';
      const history = readSearchHistory();
      history[field] = [];
      writeSearchHistory(history);
      if (searchAssistAnchor) openSearchAssistPanel(searchAssistAnchor, searchAssistExecute);
      return;
    }
    const target = event.target instanceof Element ? event.target.closest('[data-assist-index]') : null;
    if (!target) return;
    event.preventDefault();
    runSearchAssistItem(Number(target.dataset.assistIndex));
  });
  document.body.appendChild(panel);
  searchAssistPanel = panel;
  return panel;
}

// 企业名称联想与历史查看记录共用的小字说明：所属产业链 · 经营状态 · 注册地址
function companyHitSubtext(hit) {
  const { company, assignments, onChain } = hit;
  const chainNames = [...new Set((assignments || []).map((item) => item.chain))];
  const chainSummary = chainNames.length > 1 ? `${chainNames[0]} 等 ${chainNames.length} 条链` : (chainNames[0] || '');
  return [onChain ? (chainSummary || '上链企业') : '未上链企业', companyOperatingLabel(company), tidyCompanyAddress(company.registeredAddress)]
    .filter(Boolean).join(' · ');
}

function collectSearchSuggestions(query, limit = SEARCH_ASSIST_LIMIT) {
  const text = String(query || '').trim().toLowerCase();
  if (!text) return [];
  // 三类联想与检索结果共用同一套匹配与排序，不再分步回退；每类最多 limit 条
  const chainItems = collectKeywordChainHits(text).slice(0, limit).map((hit) => ({
    type: 'chain', kind: SEARCH_ASSIST_KIND_LABEL.chain, name: hit.name, chain: hit.name
  }));
  const nodeSeen = new Set();
  const nodeItems = [];
  for (const hit of collectKeywordNodeHits(text)) {
    const key = `${hit.chainName}|${hit.nodeName}|${hit.displayName}`;
    if (nodeSeen.has(key)) continue;
    nodeSeen.add(key);
    nodeItems.push({
      type: 'node',
      kind: SEARCH_ASSIST_KIND_LABEL.node,
      name: hit.displayName,
      chain: hit.chainName,
      node: hit.nodeName,
      subpath: hit.subpath || '',
      breadcrumb: [hit.chainName, hit.stageTitle, hit.nodeName, ...(hit.subpath ? hit.subpath.split(' > ') : [])].filter(Boolean).join(' › ')
    });
    if (nodeItems.length >= limit) break;
  }
  const companyItems = collectKeywordCompanyHits(text).slice(0, limit).map((hit) => ({
    type: 'company',
    kind: SEARCH_ASSIST_KIND_LABEL.company,
    name: hit.company.name,
    company: hit.company.name,
    breadcrumb: companyHitSubtext(hit)
  }));
  return [...chainItems, ...nodeItems, ...companyItems];
}

function renderSearchAssistHistory() {
  const history = readSearchHistory();
  const keywords = history.keywords.slice(0, SEARCH_HISTORY_KEYWORD_LIMIT);
  const views = history.views.slice(0, SEARCH_HISTORY_VIEW_LIMIT);
  searchAssistItems = [];
  const keywordHtml = keywords.length
    ? keywords.map((word) => {
        // 每个关键词最多展示 8 个字符，超出部分用省略号表示（悬停 title 查看完整关键词）
        const chars = [...word];
        const label = chars.length > SEARCH_ASSIST_KEYWORD_VISIBLE
          ? `${chars.slice(0, SEARCH_ASSIST_KEYWORD_VISIBLE).join('')}…`
          : word;
        searchAssistItems.push({ action: 'keyword', value: word });
        return `<button class="search-assist-keyword" type="button" data-assist-index="${searchAssistItems.length - 1}" title="${escapeHtml(word)}">${escapeHtml(label)}</button>`;
      }).join('')
    : '<div class="search-assist-empty">暂无历史搜索关键词</div>';
  const viewHtml = views.length
    ? `<div class="search-assist-views">${views.map((item) => {
        searchAssistItems.push({ action: 'view', item });
        // 与联想结果同一形态：类型标签 + 名称 + 链路面包屑（产业图谱显示「查看产业图谱」）
        const kindClass = item.type === 'company' ? 'company' : (item.type === 'chain' ? 'chain' : 'node');
        const kindLabel = SEARCH_ASSIST_KIND_LABEL[item.type] || '环节';
        const sub = item.type === 'chain' ? '查看产业图谱' : (item.type === 'company' ? companyHistorySubtext(item) : searchViewPath(item));
        return `<button class="search-assist-view" type="button" data-assist-index="${searchAssistItems.length - 1}" title="${escapeHtml(item.type === 'chain' ? item.name : `${item.name} · ${sub}`)}"><em class="search-assist-kind is-${kindClass}">${kindLabel}</em><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(sub)}</small></button>`;
      }).join('')}</div>`
    : '<div class="search-assist-empty">暂无查看记录，通过查询结果查看的产业图谱、产业环节与企业会记录在这里</div>';
  // 历史搜索关键词不再带标题：清空按钮以图标形式跟在第一排关键词后面（位置由 layoutSearchAssistKeywordClear 计算）
  const keywordSectionHtml = keywords.length
    ? `<div class="search-assist-keywords">${keywordHtml}<button class="search-assist-clear search-assist-keyword-clear" type="button" data-clear-history="keywords" title="清空历史搜索关键词" aria-label="清空历史搜索关键词"><svg class="ui-icon mini"><use href="#icon-trash"></use></svg></button></div>`
    : '<div class="search-assist-empty">暂无历史搜索关键词</div>';
  const clearIcon = '<svg class="ui-icon mini"><use href="#icon-trash"></use></svg>';
  return `<div class="search-assist-scroll"><div class="search-assist-section">${keywordSectionHtml}</div><div class="search-assist-section"><div class="search-assist-title"><svg class="ui-icon mini"><use href="#icon-layers"></use></svg>历史查看记录${views.length ? `<button class="search-assist-clear" type="button" data-clear-history="views" title="清空历史查看记录" aria-label="清空历史查看记录">${clearIcon}</button>` : ''}</div>${viewHtml}</div></div>`;
}

// 关键词清空图标定位：固定放在第一行最右侧（关键词区右侧预留 30px，第一排不会延伸到图标下面）
function layoutSearchAssistKeywordClear() {
  const panel = searchAssistPanel;
  if (!panel || panel.hidden) return;
  const wrap = panel.querySelector('.search-assist-keywords');
  const clearButton = wrap?.querySelector('.search-assist-keyword-clear');
  if (!wrap || !clearButton) return;
  const chips = [...wrap.querySelectorAll('.search-assist-keyword')];
  if (!chips.length) return;
  const firstTop = chips[0].offsetTop;
  const firstRow = chips.filter((chip) => Math.abs(chip.offsetTop - firstTop) < 2);
  const last = firstRow[firstRow.length - 1];
  // 图标右边缘与「历史查看记录」标题右侧的清空图标对齐（同一右边界），贴第一行最右
  clearButton.style.left = `${wrap.clientWidth - clearButton.offsetWidth}px`;
  clearButton.style.top = `${last.offsetTop + (last.offsetHeight - clearButton.offsetHeight) / 2}px`;
}

const SEARCH_ASSIST_SECTIONS = [
  { type: 'chain', title: '产业图谱' },
  { type: 'node', title: '产业环节' },
  { type: 'company', title: '企业列表' }
];

function renderSearchAssistSuggestions(query) {
  const text = String(query || '').trim();
  const suggestions = collectSearchSuggestions(text);
  const lower = text.toLowerCase();
  searchAssistItems = [];
  const sectionsHtml = SEARCH_ASSIST_SECTIONS.map(({ type, title }) => {
    const items = suggestions.filter((item) => item.type === type);
    const bodyHtml = items.length
      ? `<div class="search-assist-suggests">${items.map((item) => {
          searchAssistItems.push({ action: 'suggest', item });
          const sub = item.type === 'chain' ? '查看产业图谱' : item.breadcrumb;
          const kindLabel = SEARCH_ASSIST_KIND_LABEL[item.type] || item.kind;
          return `<button class="search-assist-suggest" type="button" role="option" data-assist-index="${searchAssistItems.length - 1}" title="${escapeHtml(item.type === 'company' ? item.name : `${item.name} · ${sub}`)}"><em class="search-assist-kind is-${item.type}">${kindLabel}</em><strong>${highlightChainKeyword(item.name, lower, item.type === 'company')}</strong><small>${escapeHtml(sub)}</small></button>`;
        }).join('')}</div>`
      : '<div class="search-assist-empty">联想结果为0</div>';
    return `<div class="search-assist-section"><div class="search-assist-title">${title}</div>${bodyHtml}</div>`;
  }).join('');
  const hintHtml = `<p class="search-assist-hint"><svg class="ui-icon mini"><use href="#icon-info"></use></svg><span>每类联想最多展示 ${SEARCH_ASSIST_LIMIT} 条结果，并非全部结果；如需查看更精准的结果，请填写更完整的关键词，或执行查询查看完整内容。</span></p>`;
  return `<div class="search-assist-scroll">${sectionsHtml}</div>${hintHtml}`;
}

function positionSearchAssistPanel() {
  const panel = searchAssistPanel;
  if (!panel || panel.hidden || !searchAssistAnchor) return;
  const input = searchAssistAnchor;
  const anchorEl = input.id === 'homeQueryInput' ? input.closest('.home-query-box') : input.closest('.search-box');
  const rect = (anchorEl || input).getBoundingClientRect();
  const viewportW = window.innerWidth;
  const viewportH = window.innerHeight;
  if (rect.bottom < 0 || rect.top > viewportH) { closeSearchSuggestPanel(); return; }
  const width = Math.max(Math.min(rect.width, viewportW - 16), 300);
  const left = Math.max(8, Math.min(rect.left, viewportW - width - 8));
  panel.style.width = `${Math.round(width)}px`;
  panel.style.left = `${Math.round(left)}px`;
  panel.style.top = `${Math.round(rect.bottom + 6)}px`;
  panel.style.maxHeight = `${Math.max(180, Math.round(viewportH - rect.bottom - 20))}px`;
  layoutSearchAssistKeywordClear();
}

function openSearchAssistPanel(input, execute) {
  if (!input) return;
  const panel = ensureSearchAssistPanel();
  searchAssistAnchor = input;
  searchAssistExecute = execute || null;
  const value = String(input.value || '').trim();
  searchAssistActive = -1;
  panel.dataset.mode = value ? 'suggest' : 'history';
  panel.innerHTML = value ? renderSearchAssistSuggestions(value) : renderSearchAssistHistory();
  panel.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  positionSearchAssistPanel();
  layoutSearchAssistKeywordClear();
}

function closeSearchSuggestPanel() {
  if (!searchAssistPanel) return;
  if (searchAssistAnchor) searchAssistAnchor.setAttribute('aria-expanded', 'false');
  searchAssistPanel.hidden = true;
  searchAssistAnchor = null;
  searchAssistItems = [];
  searchAssistActive = -1;
}

function runSearchAssistItem(index) {
  const entry = searchAssistItems[index];
  const input = searchAssistAnchor;
  if (!entry || !input) return;
  if (entry.action === 'keyword') {
    input.value = entry.value;
    if (input.id === 'graphSearch') syncGraphSearchClear();
    const execute = searchAssistExecute;
    closeSearchSuggestPanel();
    if (execute) execute();
    return;
  }
  if (entry.action === 'suggest') {
    const typed = String(input.value || '').trim();
    if (typed) recordSearchKeyword(typed);
    closeSearchSuggestPanel();
    // 企业联想：点击效果与查询结果中的企业一致，打开企业详情
    if (entry.item.type === 'company') {
      openSearchHistoryOrSuggest(entry.item);
      if (input.id !== 'graphSearch') input.value = '';
      return;
    }
    // 产业图谱查询框保留所选名称；首页检索框在跳转后清空，避免返回首页时残留
    if (input.id === 'graphSearch') { input.value = entry.item.name; syncGraphSearchClear(); }
    openSearchHistoryOrSuggest(entry.item);
    if (input.id !== 'graphSearch') input.value = '';
    return;
  }
  if (entry.action === 'view') {
    closeSearchSuggestPanel();
    input.value = '';
    if (input.id === 'graphSearch') { syncGraphSearchClear(); renderGraph(); }
    openSearchHistoryOrSuggest(entry.item, { fromHistory: true });
  }
}

function bindSearchAssist(input, execute) {
  if (!input) return;
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  const refresh = () => {
    if (document.activeElement !== input) return;
    if (input.id === 'graphSearch') syncGraphSearchClear();
    openSearchAssistPanel(input, execute);
  };
  input.addEventListener('focus', refresh);
  input.addEventListener('input', refresh);
  input.addEventListener('click', refresh);
  // 输入过程中失焦（如点击页面其它区域）关闭浮窗
  input.addEventListener('blur', () => { setTimeout(() => { if (document.activeElement !== input) closeSearchSuggestPanel(); }, 100); });
}

// 键盘上下选择 / 回车确认 / Esc 关闭：capture 阶段监听，抢在输入框自身的回车查询之前执行
function initSearchAssist() {
  if (searchAssistWired) return;
  searchAssistWired = true;
  window.addEventListener('keydown', (event) => {
    const input = event.target;
    if (!input || (input.id !== 'graphSearch' && input.id !== 'homeQueryInput')) return;
    if (!searchAssistPanel || searchAssistPanel.hidden || searchAssistAnchor !== input) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSearchSuggestPanel();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!searchAssistItems.length) return;
      event.preventDefault();
      event.stopPropagation();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      searchAssistActive = (searchAssistActive + delta + searchAssistItems.length) % searchAssistItems.length;
      $$('[data-assist-index]', searchAssistPanel).forEach((el) => el.classList.toggle('is-active', Number(el.dataset.assistIndex) === searchAssistActive));
      searchAssistPanel.querySelector(`[data-assist-index="${searchAssistActive}"]`)?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (event.key === 'Enter' && searchAssistActive >= 0 && searchAssistItems[searchAssistActive]) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      runSearchAssistItem(searchAssistActive);
    }
  }, true);
  document.addEventListener('mousedown', (event) => {
    if (!searchAssistPanel || searchAssistPanel.hidden) return;
    if (searchAssistPanel.contains(event.target) || event.target === searchAssistAnchor) return;
    closeSearchSuggestPanel();
  });
  window.addEventListener('resize', positionSearchAssistPanel);
  window.addEventListener('scroll', (event) => {
    if (!searchAssistPanel || searchAssistPanel.hidden) return;
    if (event.target instanceof Node && searchAssistPanel.contains(event.target)) return;
    positionSearchAssistPanel();
  }, true);
}

// 企业是否在营：经营状态为在营 / 存续 / 开业视为在营，其余（注销、吊销、迁出等）视为非在营
function isCompanyActive(company) {
  const status = String(company?.operatingStatus || '在营');
  return status === '在营' || status === '存续' || status === '开业';
}
// 经营状态展示文案：在营统一显示「在营」，其余直接显示工商状态（注销 / 吊销等）
function companyOperatingLabel(company) {
  return isCompanyActive(company) ? '在营' : (String(company?.operatingStatus || '').trim() || '未在营');
}

// 企业命中按企业聚合：同一企业可能上链多个产业环节、甚至多条产业链，
// 只出一行并展示全部归属（chainName 仅保留作兼容字段），避免一个企业重复出现多行。
// 同时并入未上链企业样本（onChain: false），使检索结果能区分上链 / 未上链企业。
// 分词匹配口径：企业名称需命中全部分词（AND），与图谱 / 环节的任意分词命中（OR）不同。
// 排序：① 完整关键词命中优先于分词命中 → ② 是否上链（上链优先）→ ③ 是否在营（在营优先）→ ④ 演示案例企业置顶 → ⑤ 原顺序。
function collectKeywordCompanyHits(query) {
  if (!query) return [];
  // 企业名称分词保留「公司 / 企业」等内容词，所有分词均需命中（AND）
  const segments = splitKeywordSegments(query, true);
  const grouped = new Map();
  Object.keys(industryProfiles).forEach((chainName) => {
    const index = getChainSearchIndex(chainName);
    index.companies.forEach((company) => {
      const matchLevel = getKeywordMatchLevel(`${company.name}${company.displayName || ''}`, query, segments, true);
      if (!matchLevel) return;
      if (!grouped.has(company.name)) grouped.set(company.name, { company, assignments: [], onChain: true, matchLevel });
      const entry = grouped.get(company.name);
      entry.matchLevel = Math.max(entry.matchLevel, matchLevel);
      if (!entry.assignments.some((item) => item.chain === chainName && item.node === company.node)) {
        entry.assignments.push({ chain: chainName, node: company.node });
      }
    });
  });
  offChainCompanies.forEach((company) => {
    const matchLevel = getKeywordMatchLevel(`${company.name}${company.displayName || ''}`, query, segments, true);
    if (!matchLevel || grouped.has(company.name)) return;
    grouped.set(company.name, { company, assignments: [], onChain: false, matchLevel });
  });
  const hits = Array.from(grouped.values());
  const demoOrder = new Map(demoMultiNodeCompanySpecs.map((spec, index) => [spec.name, index]));
  hits.forEach((hit, index) => { hit.originalOrder = index; });
  hits.sort((first, second) => {
    if (first.matchLevel !== second.matchLevel) return second.matchLevel - first.matchLevel;
    if (first.onChain !== second.onChain) return first.onChain ? -1 : 1;
    const firstActive = isCompanyActive(first.company);
    const secondActive = isCompanyActive(second.company);
    if (firstActive !== secondActive) return firstActive ? -1 : 1;
    const firstOrder = demoOrder.has(first.company.name) ? demoOrder.get(first.company.name) : Number.MAX_SAFE_INTEGER;
    const secondOrder = demoOrder.has(second.company.name) ? demoOrder.get(second.company.name) : Number.MAX_SAFE_INTEGER;
    if (firstOrder !== secondOrder) return firstOrder - secondOrder;
    return first.originalOrder - second.originalOrder;
  });
  return hits;
}

function renderSearchCompanyRow(hit, query) {
  const { company, assignments, onChain } = hit;
  const active = isCompanyActive(company);
  const statusLabel = companyOperatingLabel(company);
  const statusClass = active ? ' is-active' : ' is-inactive';
  const statusTitle = `经营状态：${statusLabel}`;
  const chainLabel = onChain ? '上链企业' : '非上链企业';
  const chainClass = onChain ? ' is-onchain' : ' is-offchain';
  const chainNames = [...new Set(assignments.map((item) => item.chain))];
  // 所在图谱：单链直接展示；多链列前两条并收敛为「等 N 条链」
  const graphSummary = chainNames.length === 1
    ? chainNames[0]
    : (chainNames.length > 1 ? `${chainNames.slice(0, 2).join('、')}等 ${chainNames.length} 条链` : '');
  const graphGroups = onChain ? companyChainPopoverGroups(hit) : [];
  // 图谱字段悬浮弹出分层浮窗：图谱为组头，组内列出该图谱下企业所在环节路径
  const graphHtml = graphGroups.length
    ? renderPopoverTrigger(escapeHtml(`图谱：${graphSummary}`), '企业所在图谱与环节', [], { wide: true, className: 'search-company-graph', groups: graphGroups })
    : `<span class="search-company-graph">图谱：${escapeHtml(graphSummary || '暂未上链')}</span>`;
  const address = companyFullAddress(company) || tidyCompanyAddress(company.registeredAddress);
  return `<button class="search-company-item" type="button" data-company="${escapeHtml(company.name)}"><span class="search-company-main"><strong class="search-company-name">${highlightChainKeyword(company.name, query, true)}</strong><span class="search-company-meta"><span class="search-company-tags"><em class="company-recommend-status${statusClass}" title="${escapeHtml(statusTitle)}">${escapeHtml(statusLabel)}</em><em class="company-recommend-chain${chainClass}">${chainLabel}</em></span><i aria-hidden="true"></i>${graphHtml}${address ? `<i aria-hidden="true"></i><span class="search-company-address">${escapeHtml(address)}</span>` : ''}</span></span><span class="search-company-side"><svg class="ui-icon mini"><use href="#icon-arrow-right"></use></svg></span></button>`;
}

function renderSearchCompanyBlock(hits, query) {
  const rows = hits.slice(0, SEARCH_PREVIEW_LIMIT).map((hit) => renderSearchCompanyRow(hit, query)).join('');
  const body = rows ? `<div class="search-company-list">${rows}</div>` : renderSearchEmptyHint('企业');
  return `<div class="search-result-block company-block"><div class="search-result-block-head"><strong>企业列表</strong><small>按企业名称命中的企业，仅代表名称匹配，点击查看企业详情</small><span>${hits.length.toLocaleString('zh-CN')} 家</span>${hits.length > SEARCH_PREVIEW_LIMIT ? renderSearchMoreLink('company', hits.length, '家') : ''}</div>${body}</div>`;
}

function bindSearchCompanyBlock(container) {
  $$('.search-company-item', container).forEach((button) => {
    button.addEventListener('click', () => {
      openCompanyDetailRecord(findCompanyRecord(button.dataset.company));
    });
  });
}

// 分词推荐热词：整体关键词无命中时，把用户输入拆成若干词，分别匹配产业图谱名与产业环节名，
// 用命中的图谱名 / 环节名作为可点击的推荐检索词，帮助用户一步步缩小查询范围
const KEYWORD_SPLIT_STOPWORDS = ['产业', '行业', '领域', '企业', '公司', '相关', '项目', '发展', '的', '和', '与', '及', '、', '，', ',', ' '];
const KEYWORD_SPLIT_SEPARATORS = ['的', '和', '与', '及', '、', '，', ',', ' '];
function splitKeywordSegments(query, keepContentStopwords = false) {
  let text = String(query || '').trim().toLowerCase();
  if (!text) return [];
  (keepContentStopwords ? KEYWORD_SPLIT_SEPARATORS : KEYWORD_SPLIT_STOPWORDS).forEach((word) => { text = text.split(word).join('|'); });
  // 先按分隔符切，再对仍超过 4 个字的连续串做二分切分，保证「量子科技」能拆出「量子」「科技」
  const rough = text.split('|').map((part) => part.trim()).filter(Boolean);
  const segments = [];
  const pushChunk = (chunk) => {
    if (!chunk) return;
    if (chunk.length <= 2) { segments.push(chunk); return; }
    // 3~4 字：前后各取 2 字，覆盖「量子」「科技」这类常见双字词组合
    if (chunk.length <= 4) {
      segments.push(chunk.slice(0, 2), chunk.slice(2));
      return;
    }
    for (let i = 0; i < chunk.length; i += 2) segments.push(chunk.slice(i, i + 2));
  };
  rough.forEach(pushChunk);
  // 仅保留含中文的双字及以上分词，避免英文/字母随机切片造成误命中
  return [...new Set(segments.filter((segment) => segment.length >= 2 && /[\u4e00-\u9fa5]/.test(segment)))];
}

// 用分词结果匹配产业图谱名与产业环节名，返回建议的检索词（去重、按命中次数排序）
function collectKeywordSuggestions(query, limit = 8) {
  const segments = splitKeywordSegments(query);
  if (!segments.length) return [];
  const chainNames = nationalIndustryEntries.map((entry) => entry.name);
  const categoryChains = industryCategoryGroups.flatMap((category) => category.chains);
  const allChainNames = [...new Set([...chainNames, ...categoryChains])];
  const nodeNames = [];
  Object.values(industryProfiles).forEach((profile) => {
    profile.stages.forEach((stage) => {
      stage.nodes.forEach((node) => {
        nodeNames.push(node.name);
        (Array.isArray(node.paths) ? node.paths : []).forEach((path) => nodeNames.push(path.split(' > ').slice(-1)[0]));
      });
    });
  });
  const counter = new Map();
  segments.forEach((segment) => {
    allChainNames.forEach((name) => {
      if (String(name).toLowerCase().includes(segment)) {
        const key = `chain|${name}`;
        const item = counter.get(key) || { value: name, kind: '产业图谱', weight: 0 };
        item.weight += 2;
        counter.set(key, item);
      }
    });
    nodeNames.forEach((name) => {
      if (String(name).toLowerCase().includes(segment)) {
        const key = `node|${name}`;
        const item = counter.get(key) || { value: name, kind: '产业环节', weight: 0 };
        item.weight += 1;
        counter.set(key, item);
      }
    });
  });
  return [...counter.values()]
    .filter((item) => String(item.value).toLowerCase() !== String(query).toLowerCase())
    // 先产业图谱、后产业环节；同类型内按匹配权重与名称长度排序
    .sort((a, b) => (a.kind === b.kind ? (b.weight - a.weight || a.value.length - b.value.length) : (a.kind === '产业图谱' ? -1 : 1)))
    .slice(0, limit);
}

const SUGGEST_KIND_SHORT = { '产业图谱': '图谱', '产业环节': '环节' };
function renderKeywordSuggestions(query) {
  const suggestions = collectKeywordSuggestions(query);
  if (!suggestions.length) return '';
  const chips = suggestions.map((item) => `<button class="search-suggest-chip" type="button" data-suggest="${escapeHtml(item.value)}" title="${escapeHtml(item.kind)}"><em class="search-suggest-kind">${SUGGEST_KIND_SHORT[item.kind] || item.kind}</em><span>${escapeHtml(item.value)}</span><svg class="ui-icon mini search-suggest-arrow"><use href="#icon-arrow-right"></use></svg></button>`).join('');
  return `<div class="search-suggest"><div class="search-suggest-head"><svg class="ui-icon mini"><use href="#icon-spark"></use></svg><span>关键词匹配结果</span></div><div class="search-suggest-list">${chips}</div></div>`;
}

function bindKeywordSuggestions(container) {
  $$('.search-suggest-chip', container).forEach((chip) => {
    chip.addEventListener('click', () => {
      const value = chip.dataset.suggest || '';
      const input = $('#graphSearch');
      if (!input || !value) return;
      input.value = value;
      syncGraphSearchClear();
      renderChainPicker();
      runGraphSearch();
    });
  });
}

// 检索结果企业行共用的地址与归属整理
// 注册地址由「省+市+区」直接拼接，直辖市会出现「上海市上海市黄浦区」这类重复，展示前压成一次
function tidyCompanyAddress(address) {
  return String(address || '').replace(/(.{2,8}?[省市])\1/g, '$1').replace(/特别行政区/g, '');
}
// 企业归属环节文案：上链企业最多列两个环节，更多时收敛为「等 N 个环节」；
// 未上链企业明确标注「暂未上链」。完整环节与细分路径在悬浮浮窗中查看。
function companyNodeLabel(hit) {
  const { assignments, onChain } = hit;
  if (!onChain) return '暂未上链';
  const nodeNames = [...new Set(assignments.map((item) => item.node).filter(Boolean))];
  if (!nodeNames.length) return '—';
  if (nodeNames.length <= 2) return nodeNames.join('、');
  return `${nodeNames.slice(0, 2).join('、')} 等 ${nodeNames.length} 个环节`;
}
// 悬浮浮窗明细：逐行展示企业所在环节的完整路径「产业图谱--一级环节--二级环节--细分路径」，
// 如「汽车制造--整车产品--乘用车」，多层级统一用 -- 串联；
// 同时保留每条路径对应的产业链、环节与细分路径，供点击跳转至对应图谱并展开环节窗口
function companyNodePathItems(hit) {
  const items = [];
  const seen = new Set();
  (hit.assignments || []).forEach(({ chain, node }) => {
    const profile = getChainProfileByName(chain);
    const stage = profile?.stages?.find((item) => item.nodes?.some((child) => child.name === node));
    const nodeRecord = stage?.nodes?.find((child) => child.name === node);
    const paths = Array.isArray(nodeRecord?.paths) ? nodeRecord.paths.filter(Boolean) : [];
    const prefix = [chain, stage?.title, node].filter(Boolean).join('--');
    const lines = paths.length
      ? paths.map((path) => `${prefix}--${String(path).split(' > ').join('--')}`)
      : [prefix];
    lines.forEach((line, index) => {
      if (seen.has(line)) return;
      seen.add(line);
      items.push({ label: line, chain, node, subpath: paths.length ? paths[index] : '' });
    });
  });
  return items;
}
// 企业完整注册地址：省市区 + 街道门牌楼栋楼层室（按企业名称确定性生成，演示数据无真实门牌）
function companyFullAddress(company) {
  if (!company) return '';
  return buildFullRegisteredAddress(company.province, company.city, company.district, company.name);
}
// 图谱悬浮浮窗的分层数据：按图谱分组，组内列出该图谱下企业所在的环节（一级环节--二级环节），
// 每条环节可点击跳转到对应图谱并展开该环节企业清单
function companyChainPopoverGroups(hit) {
  const groups = [];
  const seen = new Set();
  (hit.assignments || []).forEach(({ chain, node }) => {
    const key = `${chain}|${node}`;
    if (seen.has(key)) return;
    seen.add(key);
    const profile = getChainProfileByName(chain);
    const stage = profile?.stages?.find((item) => item.nodes?.some((child) => child.name === node));
    let group = groups.find((entry) => entry.chain === chain);
    if (!group) {
      group = { chain, items: [] };
      groups.push(group);
    }
    group.items.push({ label: [stage?.title, node].filter(Boolean).join('--'), chain, node, subpath: '' });
  });
  return groups;
}
// 企业详情「所属产业」复用企业列表的图谱文案与左右分栏浮窗：按企业名称汇总全部上链归属
function companyGraphOverview(companyOrName) {
  const name = typeof companyOrName === 'string' ? companyOrName : companyOrName?.name;
  const assignments = [];
  if (name) {
    Object.keys(industryProfiles).forEach((chainName) => {
      (getChainSearchIndex(chainName).companies || []).forEach((company) => {
        if (company.name !== name) return;
        if (!assignments.some((item) => item.chain === chainName && item.node === company.node)) {
          assignments.push({ chain: chainName, node: company.node });
        }
      });
    });
  }
  const chainNames = [...new Set(assignments.map((item) => item.chain))];
  const summary = chainNames.length === 1
    ? chainNames[0]
    : (chainNames.length > 1 ? `${chainNames.slice(0, 2).join('、')}等 ${chainNames.length} 条链` : '');
  return { summary, groups: companyChainPopoverGroups({ assignments }) };
}
window.WuduCompanyGraph = {
  overview: companyGraphOverview,
  trigger: (label, title, groups) => renderPopoverTrigger(escapeHtml(label), title, [], { wide: true, className: 'company-detail-graph', groups })
};
// 企业列表：沿用「企业推荐」的标题栏与列表行样式，默认展示前 5 条，超出时显示「查看全部」进入二级页
function renderCompanyListBlock(hits, query) {
  const onChainTotal = hits.filter((hit) => hit.onChain).length;
  const offChainTotal = hits.length - onChainTotal;
  const rows = hits.slice(0, SEARCH_PREVIEW_LIMIT).map((hit) => renderSearchCompanyRow(hit, query)).join('');
  // 计数统一口径：始终给出总数与上链 / 未上链分布
  const countText = `共 ${hits.length.toLocaleString('zh-CN')} 家 · 上链 ${onChainTotal} 家 / 未上链 ${offChainTotal} 家`;
  const body = rows ? `<div class="search-company-list">${rows}</div>` : renderSearchEmptyHint('企业');
  return `<div class="search-result-block company-block"><div class="company-recommend-head"><strong>企业列表</strong><small>按企业名称匹配</small><div class="company-recommend-actions"><span class="company-recommend-count">${countText}</span>${hits.length > SEARCH_PREVIEW_LIMIT ? renderSearchMoreLink('company', hits.length, '家') : ''}</div></div>${body}</div>`;
}

function bindCompanyListBlock(container) {
  bindSearchCompanyBlock(container);
}

/* 检索结果二级页：查看某一类型的完整结果列表 */
const SEARCH_DRILLDOWN_META = {
  chain: { label: '产业图谱', desc: '按产业链名称命中的产业链，点击查看产业图谱', unit: '条' },
  node: { label: '产业环节', desc: '按产业环节名称命中的产业环节，点击进入所属产业链图谱并查看该环节企业', unit: '个' },
  company: { label: '企业列表', desc: '按企业名称命中的企业，仅代表名称匹配，点击查看企业详情', unit: '家' }
};

function renderSearchDrilldownPage(groupsContainer, query) {
  const type = searchDrilldown.type;
  const meta = SEARCH_DRILLDOWN_META[type];
  const keyword = ($('#graphSearch')?.value || '').trim();
  let total = 0;
  let listHtml = '';
  let rowSelector = '';
  let copyDetail = '';
  if (type === 'chain') {
    const hits = collectKeywordChainHits(query);
    total = hits.length;
    listHtml = `<div class="search-chain-list">${hits.map((entry) => renderSearchChainRow(entry.name, query)).join('')}</div>`;
    rowSelector = '.search-chain-item';
  } else if (type === 'node') {
    const hits = collectKeywordNodeHits(query);
    total = hits.length;
    listHtml = `<div class="search-node-list">${hits.map((hit) => renderSearchNodeRow(hit, query)).join('')}</div>`;
    rowSelector = '.search-node-item';
  } else {
    const hits = collectKeywordCompanyHits(query);
    total = hits.length;
    // 企业清单二级页的统计说明与推荐区一致：给出总数与上链 / 未上链分布
    const onChainTotal = hits.filter((hit) => hit.onChain).length;
    copyDetail = `共 ${total.toLocaleString('zh-CN')} 家 · 上链 ${onChainTotal} 家 / 未上链 ${total - onChainTotal} 家`;
    listHtml = `<div class="search-company-list">${hits.map((hit) => renderSearchCompanyRow(hit, query)).join('')}</div>`;
    rowSelector = '.search-company-item';
  }
  // 企业清单二级页头部：与「企业推荐」头部同样的说明与计数（按企业名称匹配 + 上链 / 未上链分布）
  const copyHtml = type === 'company'
    ? `<strong>${meta.label}</strong><em class="search-drilldown-badge">按企业名称匹配</em><span>${copyDetail}</span>`
    : `<strong>${meta.label}检索结果</strong><span>关键词“${escapeHtml(keyword)}” · 共 ${total.toLocaleString('zh-CN')} ${meta.unit}</span>`;
  groupsContainer.innerHTML = `<div class="search-drilldown"><div class="search-drilldown-head"><button class="search-drilldown-back" type="button"><svg class="ui-icon mini"><use href="#icon-arrow-left"></use></svg>返回检索结果</button><div class="search-drilldown-copy">${copyHtml}</div></div>${listHtml}${total > SEARCH_COMPANY_PAGE_SIZE ? renderSearchPagerMarkup(total, meta.unit) : ''}</div>`;
  $('.search-drilldown-back', groupsContainer).addEventListener('click', () => {
    searchDrilldown = null;
    renderGraph();
  });
  if (type === 'chain') bindSearchChainBlock(groupsContainer);
  if (type === 'node') bindSearchNodeBlock(groupsContainer);
  if (type === 'company') bindSearchCompanyBlock(groupsContainer);
  bindSearchResultPager(groupsContainer, rowSelector, meta.unit);
}

function bindSearchMoreLinks(container) {
  $$('.search-more-link', container).forEach((button) => button.addEventListener('click', () => {
    searchDrilldown = { type: button.dataset.moreType, query: getSearchText() };
    renderGraph();
    $('.main-content')?.scrollTo({ top: 0 });
  }));
}

// 搜索结果的产业链命中：列表行形式（替代卡片），点击进入图谱
function renderSearchChainRow(name, query) {
  const entryProfile = industryProfiles[name] || (name === '集成电路' ? industryProfiles['半导体与集成电路'] : null);
  const fmt = (value) => value.toLocaleString('zh-CN');
  let nodeCount;
  let companyCount;
  if (entryProfile) {
    nodeCount = entryProfile.nodeCount;
    companyCount = new Set(getProfileCompanyRecords(entryProfile).map((company) => company.name)).size;
  } else {
    const mock = getChainCardMockStats(name);
    nodeCount = mock.nodeCount;
    companyCount = mock.companyCount;
  }
  return `<button class="search-chain-item" type="button" data-industry="${escapeHtml(name)}"><span class="search-chain-main"><strong class="search-chain-name">${highlightChainKeyword(name, query)}</strong><span class="search-chain-meta"><span>细分环节 <b>${fmt(nodeCount)}</b></span><i aria-hidden="true"></i><span>上链企业 <b>${fmt(companyCount)}</b></span></span></span><span class="search-chain-side"><svg class="ui-icon mini"><use href="#icon-arrow-right"></use></svg></span></button>`;
}

function renderSearchChainBlock(hits, query) {
  const rows = hits.slice(0, SEARCH_PREVIEW_LIMIT).map((entry) => renderSearchChainRow(entry.name, query)).join('');
  const body = rows ? `<div class="search-chain-list">${rows}</div>` : renderSearchEmptyHint('产业图谱');
  return `<div class="search-result-block graph-block"><div class="search-result-block-head"><strong>产业图谱</strong><small>按产业链名称命中的产业链，点击查看产业图谱</small><span>${hits.length.toLocaleString('zh-CN')} 条</span>${hits.length > SEARCH_PREVIEW_LIMIT ? renderSearchMoreLink('chain', hits.length, '条') : ''}</div>${body}</div>`;
}

function bindSearchChainBlock(container) {
  $$('.search-chain-item', container).forEach((button) => {
    button.addEventListener('click', () => {
      const keyword = ($('#graphSearch')?.value || '').trim();
      if (keyword) recordSearchKeyword(keyword);
      openChainFromSearch(button.dataset.industry);
    });
  });
}

function renderChainPicker(profile) {
  const entries = getAvailableIndustryEntries();
  const selectedIndustry = chainSelectionActive ? ensureCurrentIndustry(entries) : '';
  setChainSelectionMode(chainSelectionActive);
  renderChainFilterSidebar();
  const groups = getChainGroups();
  const groupsContainer = $('#chainPickerGroups');
  $('#chainSelectorPanel')?.classList.remove('is-split-result');
  // 搜索时隐藏左侧产业分类侧栏，结果区独占整行
  $('.chain-picker-layout')?.classList.toggle('searching', Boolean(getSearchText()));
  if (groupsContainer) {
    const query = getSearchText();
    // 关键词变化后不作停留在二级页
    if (searchDrilldown && searchDrilldown.query !== query) searchDrilldown = null;
    if (query && searchDrilldown) {
      // 二级页：某一类型检索结果的完整列表
      renderSearchDrilldownPage(groupsContainer, query);
    } else if (query) {
      // 同页依次展示产业图谱、产业环节、企业列表；三类均支持完整关键词与分词匹配，完整命中排在前面
      // 每类默认展示前 5 条，超出显示「查看全部」进入二级页；某类无匹配时在该分类标题下给出提示
      const chainHits = collectKeywordChainHits(query);
      const nodeHits = collectKeywordNodeHits(query);
      const companyHits = collectKeywordCompanyHits(query);
      groupsContainer.innerHTML = renderSearchChainBlock(chainHits, query)
        + renderSearchNodeBlock(nodeHits, query)
        + renderCompanyListBlock(companyHits, query);
      bindSearchChainBlock(groupsContainer);
      bindSearchNodeBlock(groupsContainer);
      bindCompanyListBlock(groupsContainer);
      bindSearchMoreLinks(groupsContainer);
    } else {
      groupsContainer.innerHTML = groups.map((group) => {
        // 六大未来产业为热门赛道，卡片做突出展示
        const isHotGroup = group.kind === 'system' && group.value === '六大未来产业';
        const cards = group.entries.map((entry) => renderChainCard(entry, selectedIndustry)).join('');
        return `<div class="chain-picker-group ${group.kind === 'category' ? 'category' : ''} ${isHotGroup ? 'future-hot' : ''}" data-group-value="${escapeHtml(group.value)}"><div class="chain-picker-group-heading"><strong>${escapeHtml(group.label)}</strong>${isHotGroup ? '<em class="hot-track-badge">🔥 最具前景 · 热门赛道</em>' : ''}${group.sublabel ? `<small>${escapeHtml(group.sublabel)}</small>` : ''}<span>${group.entries.length} 条</span></div><div class="chain-picker-group-list">${cards || '<div class="empty-chain-list">该分类下暂无匹配的产业链</div>'}</div></div>`;
      }).join('');
    }
    $$('.chain-picker-item', groupsContainer).forEach((button) => button.addEventListener('click', () => {
      if (!enterChainDetail(button.dataset.industry)) return;
      currentIndustry = button.dataset.industry;
      currentChainDisplayName = '';
      setChainSelectionMode(true);
      renderGraph();
      setWorkbenchSection('graphSection');
    }));
  }
  markActiveChainGroup();
  if (chainSelectionActive) renderSelectedChain(profile);
}

function getCurrentIndustryRegions() {
  const { type, name, province } = getSelectedFilterValues();
  const regions = regionCatalog.filter((region) => {
    if (province !== '不限' && region.province !== province) return false;
    return region.industryEntries.some((entry) => (
      (type === '不限' || entry.types.includes(type)) &&
      (name === '不限' || industryNameMatches(entry.name, name)) &&
      (!currentIndustry || industryNameMatches(entry.name, currentIndustry))
    ));
  });
  return regions.length ? regions : getCatalogMatches();
}

function getProfileCompanyRecords(profile = getProfile()) {
  const nodeNames = new Set(getAllNodes(profile).map((node) => node.name));
  return nodeCompanies.filter((company) => nodeNames.has(company.node));
}

function getVisibleCompanyRecords(profile = getProfile()) {
  if (!profile) return [];
  const query = getSearchText();
  const profileNodes = new Set(getAllNodes(profile).map((node) => node.name));
  return getProfileCompanyRecords(profile).filter((company) => (
    profileNodes.has(company.node) &&
    (!query || `${company.name}${company.displayName || ''}${company.node}${company.detail}`.toLowerCase().includes(query)) &&
    companyMatchesAdvancedFilters(company)
  ));
}

function getNodeVisibleCompanyCount(node) {
  return new Set(nodeCompanies
    .filter((company) => company.node === node.name && companyMatchesAdvancedFilters(company))
    .map((company) => company.name)).size;
}

/* ===================== 环节判断（优势 / 弱势 / 断链） ===================== */
const NODE_STATUS_META = {
  advantage: { label: '优势环节', className: 'advantage', note: '上链企业数量高于链条平均水平，环节相对成熟' },
  weak: { label: '弱势环节', className: 'weak', note: '上链企业数量低于链条平均水平，环节支撑相对薄弱' },
  break: { label: '断链环节', className: 'break', note: '暂未发现上链企业，存在断链风险，可作为引育补链的重点方向' }
};

function getNodeRawCompanyCount(node) {
  return new Set(nodeCompanies.filter((company) => company.node === node.name).map((company) => company.name)).size;
}

// 基于当前产业链全量样本统计环节判断：
// 无企业 → 断链；低于链条非零环节平均 → 弱势；其余 → 优势。
function buildNodeStatusIndex(profile = getProfile()) {
  const nodes = getAllNodes(profile);
  const counts = nodes.map((node) => ({ node, count: getNodeRawCompanyCount(node) }));
  const nonZeroCounts = counts.filter((item) => item.count > 0).map((item) => item.count);
  const average = nonZeroCounts.length ? nonZeroCounts.reduce((sum, value) => sum + value, 0) / nonZeroCounts.length : 0;
  const index = new Map();
  counts.forEach((item) => {
    const key = item.count === 0 ? 'break' : item.count < average ? 'weak' : 'advantage';
    index.set(item.node.name, { key, count: item.count, average });
  });
  return index;
}

function getNodeStatus(nodeName, statusIndex = null) {
  const entry = statusIndex?.get(nodeName);
  if (entry) return entry;
  const count = getNodeRawCompanyCount({ name: nodeName });
  return { key: count === 0 ? 'break' : 'advantage', count, average: 0 };
}

function renderPopoverTrigger(label, title, items = [], options = {}) {
  const data = items.map((item) => escapeHtml(item)).join('|');
  const wide = options.wide ? ' data-popover-wide="true"' : '';
  // 可点击的环节路径：把每条路径对应的图谱 / 环节 / 细分路径随触发点一起传给浮窗
  const links = Array.isArray(options.linkItems) && options.linkItems.length
    ? ` data-popover-links="${escapeHtml(JSON.stringify(options.linkItems.map(({ chain, node, subpath }) => ({ chain, node, subpath: subpath || '' }))))}"`
    : '';
  // 分层浮窗：按图谱分组的 [{ chain, items: [{ label, chain, node, subpath }] }]
  const groups = Array.isArray(options.groups) && options.groups.length
    ? ` data-popover-groups="${escapeHtml(JSON.stringify(options.groups))}"`
    : '';
  return `<span class="cell-popover-trigger${options.className ? ` ${options.className}` : ''}" tabindex="0" data-popover-title="${escapeHtml(title)}" data-popover-items="${data}"${wide}${links}${groups}>${label}</span>`;
}

/* ===================== 联系方式脱敏 =====================
 * 无完整查看权限时电话 / 邮箱脱敏展示：
 *   手机号 138****8888（前 3 后 4）、座机 0755-****12（区号 + 后 2 位）、
 *   邮箱 c****@domain.com（首字符 + 域名）。
 * 仅正式开通该链（收费用户且 hasFullChainAccess）时展示完整值；试用期内同样脱敏。 */
function maskPhone(value) {
  const text = String(value || '');
  if (!text) return text;
  if (text.includes('-')) {
    const [area, ...rest] = text.split('-');
    const tail = rest.join('').replace(/\s/g, '');
    if (tail.length <= 2) return `${area}-${'*'.repeat(Math.max(2, tail.length))}`;
    return `${area}-${'*'.repeat(Math.max(4, tail.length - 2))}${tail.slice(-2)}`;
  }
  const digits = text.replace(/\s/g, '');
  if (digits.length >= 7) return `${digits.slice(0, 3)}${'*'.repeat(digits.length - 7)}${digits.slice(-4)}`;
  if (digits.length > 2) return `${digits.slice(0, 1)}${'*'.repeat(digits.length - 1)}`;
  return digits;
}

function maskEmail(value) {
  const text = String(value || '');
  const at = text.indexOf('@');
  if (at <= 0) return text;
  const local = text.slice(0, at);
  const domain = text.slice(at);
  return `${local.slice(0, 1)}${'*'.repeat(Math.max(4, local.length - 1))}${domain}`;
}

// 完整联系方式可见性：只有「正式开通服务」才能看到完整电话与邮箱。
// 试用期内同样脱敏——试用只是放开图谱查看与企业清单的浏览范围，
// 联系方式属于服务权益，不对试用开放；限免链也只是免开通，不等于免脱敏。
function canViewFullContact(chainName) {
  const name = chainName || currentIndustry;
  return getUserType() === 'paid' && hasFullChainAccess(name);
}

function renderContactCell(values = [], options = {}) {
  if (!values.length) return '<span class="cell-empty">—</span>';
  const masked = options.masked === true;
  const shown = masked ? values.map((value) => (value.includes('@') ? maskEmail(value) : maskPhone(value))) : values;
  // 脱敏态不提供「全部 N 条」浮窗，避免从浮窗里漏出完整值
  const first = escapeHtml(shown[0]);
  const hasMore = !masked && shown.length > 1;
  const kind = values.some((value) => value.includes('@')) ? '邮箱' : '电话';
  const attrs = hasMore
    ? ` tabindex="0" data-popover-title="全部${kind}" data-popover-items="${shown.map((value) => escapeHtml(value)).join('|')}"`
    : '';
  const firstHtml = hasMore
    ? `<span class="cell-popover-trigger" title="${first}"${attrs}>${first}</span>`
    : `<span class="cell-contact-value${masked ? ' is-masked' : ''}" title="${first}">${first}</span>`;
  const moreHtml = hasMore
    ? `<button type="button" class="cell-more cell-popover-trigger"${attrs}>+${shown.length - 1}</button>`
    : '';
  return `<div class="cell-contact">${firstHtml}${moreHtml}</div>`;
}

/* ===================== 上链企业清单：筛选 / 导出 ===================== */
// group: primary 常驻首行（地区 / 环节），advanced 收进「更多筛选」
const COMPANY_FILTER_CONFIG = [
  { key: 'region', label: '所属地区', group: 'primary', empty: '全部地区', mode: 'multi', tree: true, searchable: true, searchHint: '搜索省 / 市 / 区县' },
  { key: 'node', label: '产业链环节', group: 'primary', empty: '全部环节', mode: 'multi', tree: true, searchable: true, searchHint: '搜索环节/节点' },
  { key: 'listed', label: '是否上市', group: 'advanced', empty: '不限', mode: 'single', options: [['all', '不限'], ['yes', '已上市'], ['no', '未上市']] },
  { key: 'honor', label: '企业荣誉', group: 'advanced', empty: '全部', mode: 'multi', searchable: true, searchHint: '搜索荣誉名称' },
  { key: 'phone', label: '联系电话', group: 'advanced', empty: '不限', mode: 'single', options: [['all', '不限'], ['yes', '有联系电话'], ['no', '无联系电话']] },
  { key: 'email', label: '联系邮箱', group: 'advanced', empty: '不限', mode: 'single', options: [['all', '不限'], ['yes', '有联系邮箱'], ['no', '无联系邮箱']] },
  {
    key: 'found', label: '成立日期', group: 'advanced', empty: '不限', mode: 'multi',
    options: [['lt3m', '3 个月内'], ['lt6m', '半年内'], ['lt1y', '1 年内'], ['y1_3', '1-3 年'], ['y3_5', '3-5 年'], ['y5_10', '5-10 年'], ['gt10', '10 年以上']]
  },
  {
    key: 'capital', label: '注册资本', group: 'advanced', empty: '不限', mode: 'multi',
    options: [['lt100', '100 万以内'], ['b100_200', '100-200 万'], ['b200_500', '200-500 万'], ['b500_1000', '500-1000 万'], ['b1000_5000', '1000-5000 万'], ['gt5000', '5000 万以上']]
  },
  // 产业分析·上链企业分布头部的环节多选（独立 scope，不影响清单/抽屉）
  { key: 'analysisNode', label: '产业环节', group: 'analysis', empty: '全部环节', mode: 'multi', tree: true, searchable: true, searchHint: '搜索环节/节点' }
];

function createCompanyFilterState() {
  return {
    region: new Set(),
    node: new Set(),
    honor: new Set(),
    found: new Set(),
    capital: new Set(),
    analysisNode: new Set(),
    listed: 'all',
    phone: 'all',
    email: 'all'
  };
}

// 筛选上下文：上链企业清单（list）与产业环节侧边栏（drawer）各持一份独立状态
const COMPANY_FILTER_SCOPES = {
  list: { state: createCompanyFilterState(), options: {}, optionsSource: '', advancedOpen: true, treeExpanded: { region: new Set(), node: new Set() } },
  drawer: { state: createCompanyFilterState(), options: {}, optionsSource: '', advancedOpen: true, treeExpanded: { region: new Set(), node: new Set() } },
  analysis: { state: createCompanyFilterState(), options: {}, optionsSource: '', advancedOpen: true, treeExpanded: { analysisNode: new Set() } }
};
let companyFilterEventsReady = false;

function filterCtx(scope = 'list') {
  return COMPANY_FILTER_SCOPES[scope] || COMPANY_FILTER_SCOPES.list;
}

function filterRoot(scope = 'list') {
  return document.querySelector(`.company-filter-bar[data-filter-scope="${scope}"]`);
}

// 抽屉里的筛选项基于当前环节企业，清单基于整条产业链
function getFilterSourceRecords(scope = 'list') {
  if (scope === 'drawer') return getDrawerNodeRecords();
  return getProfileCompanyRecords(getProfile());
}

function getCapitalInWan(company) {
  const text = String(company?.registeredCapital || '');
  const value = Number.parseFloat(text.replace(/,/g, ''));
  if (!Number.isFinite(value)) return 0;
  return text.includes('亿') ? value * 10000 : value;
}

function getCapitalBucketKey(company) {
  const wan = getCapitalInWan(company);
  if (wan < 100) return 'lt100';
  if (wan < 200) return 'b100_200';
  if (wan < 500) return 'b200_500';
  if (wan < 1000) return 'b500_1000';
  if (wan < 5000) return 'b1000_5000';
  return 'gt5000';
}

function getFoundedBucketKey(company) {
  const time = Date.parse(`${company?.registeredDate || ''}T00:00:00`);
  if (!Number.isFinite(time)) return '';
  const months = (Date.now() - time) / (1000 * 60 * 60 * 24 * 30.44);
  if (months < 0) return '';
  if (months <= 3) return 'lt3m';
  if (months <= 6) return 'lt6m';
  if (months <= 12) return 'lt1y';
  if (months <= 36) return 'y1_3';
  if (months <= 60) return 'y3_5';
  if (months <= 120) return 'y5_10';
  return 'gt10';
}

function getCompanyNodeMap(records = []) {
  const map = new Map();
  records.forEach((company) => {
    if (!map.has(company.name)) map.set(company.name, new Set());
    map.get(company.name).add(company.node);
  });
  return map;
}

// 一家企业可命中的地区路径：省、省/市、省/市/区，选任一层级都能筛到它
function companyRegionPaths(company) {
  const paths = [];
  if (company.province) paths.push(company.province);
  if (company.province && company.city) paths.push(`${company.province}/${company.city}`);
  if (company.province && company.city && company.district) paths.push(`${company.province}/${company.city}/${company.district}`);
  return paths;
}

// 一家企业可命中的环节路径：一级环节、二级节点、三级细分路径
function companyNodePaths(company) {
  const paths = [];
  if (company.stage) paths.push(company.stage);
  if (company.stage && company.node) paths.push(`${company.stage}/${company.node}`);
  if (company.stage && company.node && company.industryPath) paths.push(`${company.stage}/${company.node}/${company.industryPath}`);
  return paths;
}

function clearCompanyFilter(key, scope = 'list') {
  const state = filterCtx(scope).state;
  if (state[key] instanceof Set) state[key].clear();
  else state[key] = 'all';
}

function hasActiveCompanyFilters(scope = 'list') {
  const state = filterCtx(scope).state;
  return COMPANY_FILTER_CONFIG.some((filter) => {
    const value = state[filter.key];
    return value instanceof Set ? value.size > 0 : value !== 'all';
  });
}

function companyMatchesCompanyFilters(company, scope = 'list') {
  const { region, node, honor, found, capital, listed, phone, email } = filterCtx(scope).state;
  if (region.size && !companyRegionPaths(company).some((path) => region.has(path))) return false;
  if (node.size && !companyNodePaths(company).some((path) => node.has(path))) return false;
  if (listed !== 'all' && (company.listed === '是') !== (listed === 'yes')) return false;
  if (honor.size && !(company.honors || []).some((item) => honor.has(item))) return false;
  if (phone !== 'all' && ((company.phones || []).length > 0) !== (phone === 'yes')) return false;
  if (email !== 'all' && ((company.emails || []).length > 0) !== (email === 'yes')) return false;
  if (found.size && !found.has(getFoundedBucketKey(company))) return false;
  if (capital.size && !capital.has(getCapitalBucketKey(company))) return false;
  return true;
}

/* ---------- 树形筛选项构建：地区三级、环节三级 ---------- */
function buildFilterTree(records, getLevels) {
  const roots = new Map();
  records.forEach((company) => {
    const levels = getLevels(company).filter((label) => Boolean(label) && label !== '不限');
    if (!levels.length) return;
    let bucket = roots;
    let path = '';
    levels.forEach((label, index) => {
      path = path ? `${path}/${label}` : label;
      let entry = bucket.get(path);
      if (!entry) {
        entry = { value: path, label, level: index, count: 0, children: new Map(), names: new Set() };
        bucket.set(path, entry);
      }
      // 按企业名去重，和列表里的企业总数口径保持一致
      entry.names.add(company.name);
      entry.count = entry.names.size;
      bucket = entry.children;
    });
  });
  const toArray = (map) => [...map.values()]
    .map(({ names, ...entry }) => ({ ...entry, children: toArray(entry.children) }))
    .sort((first, second) => second.count - first.count || first.label.localeCompare(second.label, 'zh-Hans-CN'));
  return toArray(roots);
}

function flattenFilterTree(nodes, parentLabel = '') {
  const result = [];
  nodes.forEach((node) => {
    // 直辖市的省、市同名，展示时合并成「上海市 / 浦东新区」
    const segments = parentLabel ? [...parentLabel.split(' / '), node.label] : [node.label];
    const compact = segments.filter((segment, index) => segment !== segments[index - 1]);
    const fullLabel = compact.join(' / ');
    result.push({ value: node.value, label: node.label, level: node.level, count: node.count, fullLabel, children: node.children });
    if (node.children.length) result.push(...flattenFilterTree(node.children, fullLabel));
  });
  return result;
}

function buildCompanyFilterOptions(sourceRecords) {
  const records = Array.isArray(sourceRecords) ? sourceRecords : [];
  const countBy = (getter) => {
    const counter = new Map();
    records.forEach((company) => {
      const values = [].concat(getter(company) || []).filter(Boolean);
      values.forEach((value) => {
        if (!counter.has(value)) counter.set(value, new Set());
        counter.get(value).add(company.name);
      });
    });
    return [...counter.entries()]
      .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0], 'zh-Hans-CN'))
      .map(([value, names]) => [value, value, names.size]);
  };
  const buckets = (getter, options) => options.map(([value, label]) => {
    const count = new Set(records.filter((company) => getter(company) === value).map((company) => company.name)).size;
    return [value, label, count];
  });
  const foundFilter = COMPANY_FILTER_CONFIG.find((filter) => filter.key === 'found');
  const capitalFilter = COMPANY_FILTER_CONFIG.find((filter) => filter.key === 'capital');
  const regionTree = buildFilterTree(records, (company) => [company.province, company.city, company.district]);
  const nodeTree = buildFilterTree(records, (company) => [company.stage, company.node, company.industryPath]);
  const indexTree = (nodes, map) => nodes.forEach((node) => { map.set(node.value, node); indexTree(node.children, map); });
  const regionIndex = new Map();
  const nodeIndex = new Map();
  indexTree(regionTree, regionIndex);
  indexTree(nodeTree, nodeIndex);
  return {
    regionIndex,
    nodeIndex,
    regionTree,
    regionFlat: flattenFilterTree(regionTree),
    nodeTree,
    nodeFlat: flattenFilterTree(nodeTree),
    // 产业分析头部的环节多选复用同一棵环节树
    analysisNodeTree: nodeTree,
    analysisNodeFlat: flattenFilterTree(nodeTree),
    analysisNodeIndex: nodeIndex,
    honor: countBy((company) => company.honors || []),
    found: buckets(getFoundedBucketKey, foundFilter.options),
    capital: buckets(getCapitalBucketKey, capitalFilter.options),
    listed: [['all', '不限', new Set(records.map((company) => company.name)).size], ['yes', '已上市', new Set(records.filter((company) => company.listed === '是').map((company) => company.name)).size], ['no', '未上市', new Set(records.filter((company) => company.listed !== '是').map((company) => company.name)).size]],
    phone: [['all', '不限', new Set(records.map((company) => company.name)).size], ['yes', '有联系电话', new Set(records.filter((company) => (company.phones || []).length).map((company) => company.name)).size], ['no', '无联系电话', new Set(records.filter((company) => !(company.phones || []).length).map((company) => company.name)).size]],
    email: [['all', '不限', new Set(records.map((company) => company.name)).size], ['yes', '有联系邮箱', new Set(records.filter((company) => (company.emails || []).length).map((company) => company.name)).size], ['no', '无联系邮箱', new Set(records.filter((company) => !(company.emails || []).length).map((company) => company.name)).size]]
  };
}

function getCompanyFilterOptions(filter, scope = 'list') {
  const options = filterCtx(scope).options;
  if (filter.tree) return options[`${filter.key}Flat`] || [];
  if (filter.options) return options[filter.key] || filter.options;
  return options[filter.key] || [];
}

function getFilterOptionLabel(filter, value, scope = 'list') {
  if (filter.tree) {
    const found = (filterCtx(scope).options[`${filter.key}Flat`] || []).find((item) => item.value === value);
    if (found) return found.fullLabel;
    return String(value).split('/').join(' / ');
  }
  const tuple = (filter.options || []).find(([item]) => item === value);
  return tuple ? tuple[1] : value;
}

function renderCompanyFilterOption(filter, value, label, count, extra = {}, scope = 'list') {
  const state = filterCtx(scope).state[filter.key];
  const checked = state instanceof Set ? state.has(value) : state === value;
  const classes = ['filter-option'];
  if (checked) classes.push('is-checked');
  if (extra.partial) classes.push('is-partial');
  return `<button type="button" class="${classes.join(' ')}" data-filter-option="${filter.key}" data-value="${escapeHtml(value)}" role="option" aria-selected="${checked}" title="${escapeHtml(extra.title || label)}"><span class="filter-option-box" aria-hidden="true"></span><span class="filter-option-label">${escapeHtml(label)}</span><em class="filter-option-count">${count}</em></button>`;
}

function getFilterTreeExpanded(key, scope = 'list') {
  const ctx = filterCtx(scope);
  if (!ctx.treeExpanded[key]) ctx.treeExpanded[key] = new Set();
  return ctx.treeExpanded[key];
}

function hasCheckedDescendant(filter, node, scope = 'list') {
  const state = filterCtx(scope).state[filter.key];
  return (node.children || []).some((child) => state.has(child.value) || hasCheckedDescendant(filter, child, scope));
}

function renderFilterTreeRow(filter, node, displayLabel, displayLevel = node.level, scope = 'list') {
  const expanded = getFilterTreeExpanded(filter.key, scope);
  const isOpen = expanded.has(node.value);
  const hasChildren = (node.children || []).length > 0;
  const toggle = hasChildren
    ? `<button type="button" class="filter-tree-toggle${isOpen ? ' is-open' : ''}" data-tree-toggle="${filter.key}" data-value="${escapeHtml(node.value)}" aria-label="${isOpen ? '收起下级' : '展开下级'}" aria-expanded="${isOpen}"></button>`
    : '<span class="filter-tree-toggle is-empty" aria-hidden="true"></span>';
  const partial = !filterCtx(scope).state[filter.key].has(node.value) && hasCheckedDescendant(filter, node, scope);
  return `<div class="filter-tree-row" data-level="${displayLevel}">${toggle}${renderCompanyFilterOption(filter, node.value, displayLabel, node.count, { partial, title: String(node.value).split('/').join(' / ') }, scope)}</div>`;
}

function renderFilterTree(filter, keyword = '', scope = 'list') {
  const options = filterCtx(scope).options;
  const text = String(keyword || '').trim().toLowerCase();
  if (text) {
    // 搜索时平铺展示命中的省 / 市 / 区县或环节 / 节点 / 路径，并带上完整层级名
    const matched = (options[`${filter.key}Flat`] || [])
      .filter((item) => item.fullLabel.toLowerCase().includes(text) || item.label.toLowerCase().includes(text));
    if (!matched.length) return '<div class="filter-option-empty">没有匹配的项</div>';
    // 精确 / 前缀命中优先，其次按层级由高到低，再按企业数排序
    return matched
      .map((item) => {
        const label = item.label.toLowerCase();
        const score = label === text ? 0 : label.startsWith(text) ? 1 : label.includes(text) ? 2 : 3;
        return { item, score };
      })
      .sort((first, second) => first.score - second.score || first.item.level - second.item.level || second.item.count - first.item.count)
      .map(({ item }) => renderFilterTreeRow(filter, item, item.fullLabel, -1, scope))
      .join('');
  }
  const renderLevel = (nodes, parentLabel = '') => nodes.map((node) => {
    // 直辖市省、市同名时，市级显示为「XX（全市）」以便区分层级
    const label = parentLabel && node.label === parentLabel ? `${node.label}（全市）` : node.label;
    const row = renderFilterTreeRow(filter, node, label, node.level, scope);
    const isOpen = getFilterTreeExpanded(filter.key, scope).has(node.value);
    const children = isOpen && node.children.length ? renderLevel(node.children, node.label) : '';
    return row + children;
  }).join('');
  return renderLevel(options[`${filter.key}Tree`] || []) || '<div class="filter-option-empty">暂无可选内容</div>';
}

function renderCompanyFilterPanel(filter, scope = 'list') {
  const search = filter.searchable
    ? `<div class="filter-panel-search"><svg class="ui-icon mini"><use href="#icon-search"></use></svg><input type="search" data-filter-search="${filter.key}" placeholder="${escapeHtml(filter.searchHint || '搜索')}"/></div>`
    : '';
  const body = filter.tree
    ? renderFilterTree(filter, '', scope)
    : (getCompanyFilterOptions(filter, scope).map(([value, label, count]) => renderCompanyFilterOption(filter, value, label, count, {}, scope)).join('') || '<div class="filter-option-empty">暂无可选内容</div>');
  return `<div class="filter-drop-panel${filter.tree ? ' is-tree' : ''}" data-filter-panel="${filter.key}" hidden>${search}<div class="filter-option-list" data-filter-list="${filter.key}">${body}</div><div class="filter-panel-foot"><button type="button" class="filter-panel-reset" data-filter-reset="${filter.key}">重置</button><button type="button" class="filter-panel-done" data-filter-done="${filter.key}">完成</button></div></div>`;
}

function refreshFilterPanel(key, scope = 'list') {
  const filter = COMPANY_FILTER_CONFIG.find((item) => item.key === key);
  const panel = filterRoot(scope)?.querySelector(`[data-filter-panel="${key}"]`);
  const list = panel?.querySelector('[data-filter-list]');
  if (!filter || !list) return;
  if (filter.tree) {
    const keyword = panel.querySelector('input[type="search"]')?.value || '';
    list.innerHTML = renderFilterTree(filter, keyword, scope);
    return;
  }
  list.innerHTML = getCompanyFilterOptions(filter, scope).map(([value, label, count]) => renderCompanyFilterOption(filter, value, label, count, {}, scope)).join('') || '<div class="filter-option-empty">暂无可选内容</div>';
}

function getCompanyFilterValueLabel(filter, scope = 'list') {
  const state = filterCtx(scope).state[filter.key];
  if (!(state instanceof Set)) {
    const option = (filter.options || []).find(([value]) => value === state);
    return option ? option[1] : filter.empty;
  }
  if (!state.size) return filter.empty;
  const labels = [...state].map((value) => getFilterOptionLabel(filter, value, scope));
  return labels.length > 2 ? `${labels.slice(0, 2).join('、')} 等 ${labels.length} 项` : labels.join('、');
}

function syncCompanyFilterTriggers(scope = 'list') {
  const bar = filterRoot(scope);
  if (!bar) return;
  const state = filterCtx(scope).state;
  COMPANY_FILTER_CONFIG.forEach((filter) => {
    const valueLabel = bar.querySelector(`[data-filter-value="${filter.key}"]`);
    const text = getCompanyFilterValueLabel(filter, scope);
    if (valueLabel) valueLabel.textContent = text;
    const trigger = bar.querySelector(`[data-filter-trigger="${filter.key}"]`);
    const current = state[filter.key];
    const active = current instanceof Set ? current.size > 0 : current !== 'all';
    trigger?.classList.toggle('is-active', active);
    trigger?.setAttribute('title', `${filter.label}：${text}`);
  });
  syncCompanyAdvancedState(scope);
}

// 「更多筛选」按钮：收起时用角标提示还有多少个高级条件在生效
function getAdvancedFilterActiveCount(scope = 'list') {
  const state = filterCtx(scope).state;
  return COMPANY_FILTER_CONFIG.filter((filter) => filter.group !== 'primary').reduce((sum, filter) => {
    const current = state[filter.key];
    if (current instanceof Set) return sum + current.size;
    return sum + (current !== 'all' ? 1 : 0);
  }, 0);
}

function syncCompanyAdvancedState(scope = 'list') {
  const root = filterRoot(scope);
  if (!root) return;
  const advanced = root.querySelector('[data-filter-advanced]');
  const toggle = root.querySelector('[data-advanced-toggle]');
  const count = root.querySelector('[data-advanced-count]');
  if (!advanced || !toggle) return;
  const ctx = filterCtx(scope);
  const activeCount = getAdvancedFilterActiveCount(scope);
  if (count) {
    count.textContent = String(activeCount);
    count.hidden = activeCount === 0;
  }
  advanced.hidden = !ctx.advancedOpen;
  toggle.classList.toggle('is-active', activeCount > 0);
  toggle.classList.toggle('is-open', ctx.advancedOpen);
  toggle.setAttribute('aria-expanded', String(ctx.advancedOpen));
}

function syncCompanyFilterOptionStates(scope = 'list') {
  const root = filterRoot(scope);
  if (!root) return;
  const state = filterCtx(scope).state;
  root.querySelectorAll('[data-filter-option]').forEach((option) => {
    const key = option.dataset.filterOption;
    const current = state[key];
    if (!current) return;
    const checked = current instanceof Set ? current.has(option.dataset.value) : current === option.dataset.value;
    option.classList.toggle('is-checked', checked);
    option.setAttribute('aria-selected', String(checked));
    const filter = COMPANY_FILTER_CONFIG.find((item) => item.key === key);
    if (filter?.tree) {
      const node = filterCtx(scope).options[`${key}Index`]?.get(option.dataset.value);
      option.classList.toggle('is-partial', Boolean(node) && !checked && hasCheckedDescendant(filter, node, scope));
    }
  });
}

function renderCompanyFilterItem(filter, scope = 'list') {
  return `<div class="filter-dropdown" data-filter="${filter.key}"><button type="button" class="filter-drop-trigger" data-filter-trigger="${filter.key}" aria-haspopup="listbox" aria-expanded="false"><span class="filter-drop-name">${filter.label}</span><b class="filter-drop-value" data-filter-value="${filter.key}">${escapeHtml(getCompanyFilterValueLabel(filter, scope))}</b><i class="filter-drop-caret" aria-hidden="true"></i></button>${renderCompanyFilterPanel(filter, scope)}</div>`;
}

// 清单与侧边栏共用同一套筛选组件，各自维护 DOM（data-filter-scope）与状态
// 抽屉由产业环节点开，环节条件冗余，且筛选项全部平铺一行、不设「更多筛选」
/* 角色未开放「筛选功能」：隐藏清单与抽屉的筛选栏、已选条件与清空入口
 * 上链企业清单走 fg-list-filter，环节企业清单走 fg-node-filter，各自独立 */
function syncFilterPermissionVisibility() {
  const P = window.WuduFrontPerms;
  const listAllowed = P ? roleCan('fg-list-filter', 'fg-filter') : true;
  const drawerAllowed = P ? roleCan('fg-node-filter', 'fg-filter') : true;
  document.querySelectorAll('.company-filter-bar[data-filter-scope]').forEach((bar) => {
    // 产业分析内的筛选属于分析能力，由 fg-analysis-op 单独控制，不跟随后台清单筛选权限
    if (bar.dataset.filterScope === 'analysis') return;
    const allowed = bar.dataset.filterScope === 'drawer' ? drawerAllowed : listAllowed;
    bar.classList.toggle('is-hidden-by-role', !allowed);
  });
  document.querySelectorAll('[data-filter-chips]').forEach((chips) => {
    if (chips.dataset.filterChips === 'drawer') {
      chips.classList.toggle('is-hidden-by-role', !drawerAllowed);
      return;
    }
    // 产业分析的已选条件跟随分析操作权限
    if (chips.dataset.filterScope === 'analysis' || chips.dataset.filterChips === 'analysis') {
      chips.classList.toggle('is-hidden-by-role', !analysisOpAllowed());
      return;
    }
    chips.classList.toggle('is-hidden-by-role', !listAllowed);
  });
  // 抽屉内的「清空筛选」随筛选能力一并隐藏，但保留「显示 N / M 家」的结果计数
  document.querySelectorAll('.node-drawer .drawer-filter-summary [data-clear-filters]').forEach((button) => {
    button.classList.toggle('is-hidden-by-role', !drawerAllowed);
  });
  // 筛选栏与条件标签都隐藏后，抽屉筛选区只剩计数，去掉多余的上内边距
  const drawerFilters = document.querySelector('.node-drawer .drawer-filters');
  if (drawerFilters) drawerFilters.classList.toggle('is-filter-locked', !drawerAllowed);

  // 产业分析：未开放操作权限时，环节筛选与地区选择置灰、不可操作（仍可查看统计结果）
  const analysisOp = analysisOpAllowed();
  document.querySelectorAll('.company-filter-bar[data-filter-scope="analysis"]').forEach((bar) => {
    bar.classList.toggle('is-locked-by-role', !analysisOp);
  });
  const regionSelect = document.querySelector('#analysisRegionFilter');
  if (regionSelect) {
    regionSelect.disabled = !analysisOp;
    regionSelect.closest('.region-filter-box')?.classList.toggle('is-locked-by-role', !analysisOp);
  }
}
window.WuduSyncFilterPermission = syncFilterPermissionVisibility;

// 产业分析操作权限：可操作产业环节、地区、地图穿透等筛选
function analysisOpAllowed() {
  const P = window.WuduFrontPerms;
  // 历史数据只有 fg-analysis：视为同时具备操作权限
  return P ? roleCan('fg-analysis-op', 'fg-analysis') : true;
}
window.WuduAnalysisOpAllowed = analysisOpAllowed;

/* 按角色权限标记工作台页签的可用态
 * 产业分析 / 上链企业清单未开放时，页签置灰不可点，避免用户点进去才被拦 */
function syncWorkbenchTabPermission() {
  const P = window.WuduFrontPerms;
  const tabPerm = { analysisSection: 'fg-analysis', companySection: 'fg-company-list' };
  document.querySelectorAll('.workbench-tab[data-section]').forEach((tab) => {
    const perm = tabPerm[tab.dataset.section];
    const locked = Boolean(P && perm && !P.has(perm));
    tab.classList.toggle('is-locked-by-role', locked);
    tab.setAttribute('aria-disabled', String(locked));
  });
}
window.WuduSyncWorkbenchTabs = syncWorkbenchTabPermission;

function renderCompanyFilterBar(scope = 'list') {
  const root = filterRoot(scope);
  if (!root) return;
  syncFilterPermissionVisibility();
  const groups = root.querySelector('[data-filter-groups]');
  const advanced = root.querySelector('[data-filter-advanced]');
  const isDrawer = scope === 'drawer';
  if (!groups || (!isDrawer && !advanced)) return;
  const ctx = filterCtx(scope);
  const records = getFilterSourceRecords(scope);
  const source = scope === 'drawer'
    ? `${currentNode?.name || ''}|${currentNodePath}|${records.length}`
    : `${getProfile()?.title || ''}|${getProfile()?.nodeCount || 0}|${records.length}`;
  const renderReady = isDrawer ? groups.childElementCount : (groups.childElementCount && advanced.childElementCount);
  if (ctx.optionsSource === source && renderReady) {
    syncCompanyFilterTriggers(scope);
    return;
  }
  ctx.optionsSource = source;
  ctx.options = buildCompanyFilterOptions(records);
  ctx.treeExpanded.region = new Set();
  ctx.treeExpanded.node = new Set();
  if (isDrawer) {
    groups.innerHTML = COMPANY_FILTER_CONFIG.filter((filter) => filter.group !== 'analysis' && filter.key !== 'node').map((filter) => renderCompanyFilterItem(filter, scope)).join('');
    if (advanced) advanced.innerHTML = '';
  } else {
    groups.innerHTML = COMPANY_FILTER_CONFIG.filter((filter) => filter.group === 'primary').map((filter) => renderCompanyFilterItem(filter, scope)).join('');
    advanced.innerHTML = COMPANY_FILTER_CONFIG.filter((filter) => filter.group !== 'primary' && filter.group !== 'analysis').map((filter) => renderCompanyFilterItem(filter, scope)).join('');
  }
  syncCompanyFilterTriggers(scope);
}

function renderCompanyFilterChips(scope = 'list') {
  const chips = document.querySelector(`[data-filter-chips="${scope}"]`);
  if (!chips) return;
  const state = filterCtx(scope).state;
  const items = [];
  COMPANY_FILTER_CONFIG.forEach((filter) => {
    const current = state[filter.key];
    if (current instanceof Set) {
      [...current].forEach((value) => {
        const label = getFilterOptionLabel(filter, value, scope);
        items.push(`<span class="filter-chip">${escapeHtml(filter.label)}：${escapeHtml(label)}<button type="button" class="filter-chip-close" data-filter-remove="${filter.key}" data-value="${escapeHtml(value)}" aria-label="移除该筛选">×</button></span>`);
      });
    } else if (current !== 'all') {
      const option = (filter.options || []).find(([value]) => value === current);
      items.push(`<span class="filter-chip">${escapeHtml(filter.label)}：${escapeHtml(option ? option[1] : current)}<button type="button" class="filter-chip-close" data-filter-remove="${filter.key}" data-value="${current}" aria-label="移除该筛选">×</button></span>`);
    }
  });
  chips.hidden = !items.length;
  chips.innerHTML = items.length ? `${items.join('')}<button type="button" class="filter-chip-clear" data-clear-filter-chips="${scope}">清空全部</button>` : '';
}

function closeCompanyFilterPanels(exceptKey, scope = '') {
  const roots = scope ? [filterRoot(scope)].filter(Boolean) : [...document.querySelectorAll('.company-filter-bar[data-filter-scope]')];
  roots.forEach((root) => {
    root.querySelectorAll('.filter-drop-panel').forEach((panel) => {
      if (exceptKey && panel.dataset.filterPanel === exceptKey) return;
      panel.hidden = true;
      panel.closest('.filter-dropdown')?.querySelector('.filter-drop-trigger')?.setAttribute('aria-expanded', 'false');
    });
  });
}

function applyCompanyFilters(scope = 'list') {
  if (scope === 'analysis') {
    // 产业分析：重建下拉触发态并重算分布数据
    renderAnalysisNodeFilter();
    renderAnalysis(getProfile());
    return;
  }
  renderCompanyFilterBar(scope);
  syncCompanyFilterTriggers(scope);
  syncCompanyFilterOptionStates(scope);
  renderCompanyFilterChips(scope);
  if (scope === 'drawer') {
    // 勾选后重建卡片列表，保持原滚动位置，避免视图跳回顶部
    const board = document.getElementById('drawerCompanyList');
    const top = board ? board.scrollTop : 0;
    renderDrawerCompanies();
    if (board) board.scrollTop = top;
    return;
  }
  companyListPage = 0;
  renderCompanyList();
}

// 选中子级时把它的上级展开，避免选中项藏在折叠分支里
function ensureTreeAncestors(key, value, scope = 'list') {
  const expanded = getFilterTreeExpanded(key, scope);
  const segments = String(value).split('/');
  let path = '';
  let changed = false;
  segments.slice(0, -1).forEach((segment) => {
    path = path ? `${path}/${segment}` : segment;
    if (!expanded.has(path)) {
      expanded.add(path);
      changed = true;
    }
  });
  return changed;
}

function toggleCompanyFilterOption(key, value, scope = 'list') {
  const filter = COMPANY_FILTER_CONFIG.find((item) => item.key === key);
  if (!filter) return;
  const state = filterCtx(scope).state;
  const current = state[key];
  if (current instanceof Set) {
    if (current.has(value)) {
      current.delete(value);
    } else {
      current.add(value);
      // 层级互斥：选中子级时去掉已被覆盖的上级，选中上级时去掉其下所有子级
      if (filter.tree) {
        const segments = String(value).split('/');
        let path = '';
        segments.slice(0, -1).forEach((segment) => {
          path = path ? `${path}/${segment}` : segment;
          current.delete(path);
        });
        [...current].forEach((item) => {
          if (item !== value && item.startsWith(`${value}/`)) current.delete(item);
        });
      }
    }
  } else {
    state[key] = value;
  }
  applyCompanyFilters(scope);
  if (filter.tree && current instanceof Set && current.has(value) && ensureTreeAncestors(key, value, scope)) {
    refreshFilterPanel(key, scope);
  }
  if (filter.mode === 'single') closeCompanyFilterPanels('', scope);
}

function eventFilterScope(event) {
  const root = event.target.closest('[data-filter-scope]');
  return root?.dataset.filterScope || 'list';
}

function initCompanyFilters() {
  renderCompanyFilterBar('list');
  renderCompanyFilterChips('list');
  renderCompanyFilterBar('drawer');
  renderCompanyFilterChips('drawer');
  if (companyFilterEventsReady) return;
  companyFilterEventsReady = true;
  document.addEventListener('click', (event) => {
    const advancedToggle = event.target.closest('[data-advanced-toggle]');
    if (advancedToggle) {
      const scope = advancedToggle.dataset.advancedToggle || 'list';
      const ctx = filterCtx(scope);
      ctx.advancedOpen = !ctx.advancedOpen;
      if (!ctx.advancedOpen) closeCompanyFilterPanels('', scope);
      syncCompanyAdvancedState(scope);
      return;
    }
    const trigger = event.target.closest('[data-filter-trigger]');
    if (trigger) {
      const scope = eventFilterScope(event);
      const key = trigger.dataset.filterTrigger;
      const panel = trigger.parentElement.querySelector(`[data-filter-panel="${key}"]`);
      const willOpen = panel?.hidden;
      closeCompanyFilterPanels(key, scope);
      if (panel) panel.hidden = !willOpen;
      trigger.setAttribute('aria-expanded', String(Boolean(willOpen)));
      if (willOpen && panel) {
        const filter = COMPANY_FILTER_CONFIG.find((item) => item.key === key);
        if (filter?.tree) {
          [...filterCtx(scope).state[key]].forEach((value) => ensureTreeAncestors(key, value, scope));
          refreshFilterPanel(key, scope);
        }
        panel.classList.remove('is-flipped');
        // 以筛选条右边缘为界，超出时改为右对齐，避免面板被抽屉/卡片裁掉
        const bounds = (filterRoot(scope) || document.body).getBoundingClientRect();
        const rect = panel.getBoundingClientRect();
        if (rect.right > Math.min(window.innerWidth - 12, bounds.right + 8)) panel.classList.add('is-flipped');
        panel.querySelector('input[type="search"]')?.focus();
      }
      return;
    }
    if (event.target.closest('.filter-drop-panel')) return;
    closeCompanyFilterPanels();
  });
  document.addEventListener('click', (event) => {
    const treeToggle = event.target.closest('[data-tree-toggle]');
    if (treeToggle) {
      const scope = eventFilterScope(event);
      const key = treeToggle.dataset.treeToggle;
      const value = treeToggle.dataset.value;
      const expanded = getFilterTreeExpanded(key, scope);
      if (expanded.has(value)) expanded.delete(value);
      else expanded.add(value);
      refreshFilterPanel(key, scope);
      return;
    }
    const option = event.target.closest('[data-filter-option]');
    if (option) {
      toggleCompanyFilterOption(option.dataset.filterOption, option.dataset.value, eventFilterScope(event));
      return;
    }
    const reset = event.target.closest('[data-filter-reset]');
    if (reset) {
      const scope = eventFilterScope(event);
      clearCompanyFilter(reset.dataset.filterReset, scope);
      applyCompanyFilters(scope);
      refreshFilterPanel(reset.dataset.filterReset, scope);
      return;
    }
    const done = event.target.closest('[data-filter-done]');
    if (done) {
      closeCompanyFilterPanels('', eventFilterScope(event));
      return;
    }
    const remove = event.target.closest('[data-filter-remove]');
    if (remove) {
      const scope = eventFilterScope(event);
      const state = filterCtx(scope).state;
      if (state[remove.dataset.filterRemove] instanceof Set) state[remove.dataset.filterRemove].delete(remove.dataset.value);
      else state[remove.dataset.filterRemove] = 'all';
      applyCompanyFilters(scope);
      return;
    }
    const clearChips = event.target.closest('[data-clear-filter-chips]');
    if (clearChips) {
      const scope = clearChips.dataset.clearFilterChips || 'list';
      COMPANY_FILTER_CONFIG.forEach((filter) => clearCompanyFilter(filter.key, scope));
      applyCompanyFilters(scope);
      return;
    }
    const clearAll = event.target.closest('[data-clear-filters]');
    if (clearAll) {
      const scope = clearAll.dataset.clearFilters || 'list';
      COMPANY_FILTER_CONFIG.forEach((filter) => clearCompanyFilter(filter.key, scope));
      applyCompanyFilters(scope);
      if (scope === 'list') showToast('已清空企业筛选条件');
      return;
    }
  });
  document.addEventListener('input', (event) => {
    const input = event.target.closest('[data-filter-search]');
    if (!input) return;
    const scope = eventFilterScope(event);
    const key = input.dataset.filterSearch;
    const filter = COMPANY_FILTER_CONFIG.find((item) => item.key === key);
    if (filter?.tree) {
      const list = input.closest('.filter-drop-panel')?.querySelector('[data-filter-list]');
      if (list) list.innerHTML = renderFilterTree(filter, input.value, scope);
      return;
    }
    const keyword = input.value.trim().toLowerCase();
    const list = input.closest('.filter-drop-panel')?.querySelector('[data-filter-list]');
    if (!list) return;
    let visible = 0;
    list.querySelectorAll('[data-filter-option]').forEach((option) => {
      const matched = !keyword || option.textContent.toLowerCase().includes(keyword);
      option.hidden = !matched;
      if (matched) visible += 1;
    });
    const empty = list.querySelector('.filter-option-empty');
    if (empty) empty.hidden = visible > 0;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeCompanyFilterPanels();
  });
  window.addEventListener('resize', () => closeCompanyFilterPanels());
}

function getFilteredCompanyRows(profile = getProfile()) {
  const baseRecords = getProfileCompanyRecords(profile);
  const records = getVisibleCompanyRecords(profile);
  const nodeMap = getCompanyNodeMap(baseRecords);
  const filtered = records.filter((company) => companyMatchesCompanyFilters(company));
  return { baseRecords, records, nodeMap, filtered };
}

function buildCompanyTableRows(profile = getProfile()) {
  const { baseRecords, records, nodeMap, filtered } = getFilteredCompanyRows(profile);
  const byName = new Map();
  filtered.forEach((company) => {
    const existing = byName.get(company.name);
    const nodes = [...(nodeMap.get(company.name) || new Set([company.node]))];
    if (existing) {
      existing.nodes = [...new Set([...existing.nodes, ...nodes])];
      return;
    }
    byName.set(company.name, { company, nodes });
  });
  return {
    baseRecords,
    records,
    rows: [...byName.values()],
    uniqueTotal: new Set(baseRecords.map((company) => company.name)).size,
    matchedTotal: byName.size
  };
}

let companyListPage = 0;
const COMPANY_LIST_PAGE_SIZE = 20;

function renderCompanyList(profile = getProfile()) {
  const list = $('#onchainCompanyList');
  if (!list) return;
  // 未购买服务（无完整查看权限）时联系方式脱敏展示
  const maskedContact = !canViewFullContact();
  renderCompanyFilterBar('list');
  syncCompanyFilterTriggers('list');
  renderCompanyFilterChips('list');
  const { rows, uniqueTotal, matchedTotal } = buildCompanyTableRows(profile);
  const pageSize = COMPANY_LIST_PAGE_SIZE;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  if (companyListPage >= pageCount) companyListPage = pageCount - 1;
  if (companyListPage < 0) companyListPage = 0;
  const pageStart = companyListPage * pageSize;
  // 角色权限：整条产业链清单同样受可见条数约束，超出部分加遮罩
  const roleLimit = window.WuduFrontPerms?.listCompanyLimit() || 0;
  const cappedRows = roleLimit > 0 ? rows.slice(0, roleLimit) : rows;
  const limitedRows = roleLimit > 0 && rows.length > roleLimit;
  const visibleRows = cappedRows.slice(pageStart, pageStart + pageSize);
  setText('#companyListTotal', matchedTotal.toLocaleString('zh-CN'));
  setText('#companyListScope', profile
    ? `展示“${profile.title}”全部上链企业，支持分页浏览，点击企业名称可查看企业详情。`
    : '当前筛选只有官方产业体系命名，暂未接入对应的企业清单。');
  const filteredActive = hasActiveCompanyFilters();
  $('#companyListSummary').textContent = limitedRows
    ? `按当前服务权益展示前 ${cappedRows.length} 家，共 ${rows.length.toLocaleString('zh-CN')} 家匹配企业`
    : rows.length > pageSize
      ? `${filteredActive ? '筛选后' : ''}显示第 ${pageStart + 1}-${pageStart + visibleRows.length} 家，共 ${rows.length.toLocaleString('zh-CN')} 家匹配企业`
      : `${filteredActive ? '筛选后' : ''}显示 ${rows.length} / ${uniqueTotal} 家匹配企业`;
  if (!visibleRows.length) {
    list.innerHTML = '<div class="company-list-empty"><div class="empty-graph-icon">' + icon('building', 'ui-icon') + '</div><strong>当前条件暂无企业清单</strong><p>可放宽筛选条件或更换产业链后继续查看。</p></div>';
    return;
  }
  const head = `<thead><tr><th class="col-index">序号</th><th class="col-company">企业名称</th><th class="col-nodes">关联节点</th><th class="col-honor">企业荣誉</th><th class="col-phone">联系电话</th><th class="col-email">联系邮箱</th><th class="col-date">成立日期</th><th class="col-legal">法定代表人</th><th class="col-capital">注册资本</th><th class="col-region">省份</th><th class="col-region">城市</th><th class="col-region">区县</th></tr></thead>`;
  const body = visibleRows.map(({ company, nodes }, index) => {
    const honors = company.honors || [];
    // 单元格只展示一行：首个荣誉 + 剩余数量，全部内容见浮窗
    const honorChips = honors.slice(0, 1).map((honor) => `<span class="honor-chip" title="${escapeHtml(honor)}">${escapeHtml(honor)}</span>`);
    if (honors.length > 1) honorChips.push(renderPopoverTrigger(`+${honors.length - 1}`, '全部企业荣誉', honors));
    const statusTags = [
      `<span class="table-tag status">${escapeHtml(company.operatingStatus || '在营')}</span>`,
      company.listed === '是' ? '<span class="table-tag listed">已上市</span>' : '',
      company.stockCode ? `<span class="table-tag code">${escapeHtml(company.stockCode)}</span>` : ''
    ].join('');
    return `<tr><td class="cell-index">${String(pageStart + index + 1).padStart(2, '0')}</td><td class="cell-company"><button class="company-name-link" type="button" data-company-key="${escapeHtml(company.displayName || company.name)}" title="查看企业详情">${escapeHtml(company.displayName || company.name)}</button><div class="company-name-tags">${statusTags}</div></td><td class="cell-center">${renderPopoverTrigger(`${nodes.length} 个`, '关联产业链节点', nodes)}</td><td><div class="table-honor">${honorChips.join('') || '<span class="cell-empty">—</span>'}</div></td><td>${renderContactCell(company.phones || [], { masked: maskedContact })}</td><td>${renderContactCell(company.emails || [], { masked: maskedContact })}</td><td class="cell-date">${escapeHtml(company.registeredDate || '—')}</td><td class="cell-legal">${escapeHtml(company.legalPerson || '—')}</td><td class="cell-capital">${escapeHtml(company.registeredCapital || '—')}</td><td class="cell-region" title="${escapeHtml(company.province || '')}">${escapeHtml(company.province || '—')}</td><td class="cell-region" title="${escapeHtml(company.city || '')}">${escapeHtml(company.city || '—')}</td><td class="cell-region" title="${escapeHtml(company.district || '')}">${escapeHtml(company.district || '—')}</td></tr>`;
  }).join('');
  const pagerHtml = !limitedRows && pageCount > 1
    ? `<div class="company-list-pager search-result-pager"><button class="pager-button" type="button" data-list-pager="prev" aria-label="上一页" ${companyListPage === 0 ? 'disabled' : ''}><svg class="ui-icon mini"><use href="#icon-arrow-right"></use></svg></button><span class="pager-info">第 <b class="pager-current">${companyListPage + 1}</b> / ${pageCount} 页 · 共 ${rows.length.toLocaleString('zh-CN')} 家</span><button class="pager-button next" type="button" data-list-pager="next" aria-label="下一页" ${companyListPage === pageCount - 1 ? 'disabled' : ''}><svg class="ui-icon mini"><use href="#icon-arrow-right"></use></svg></button></div>`
    : '';
  const limitMaskHtml = limitedRows ? renderListLimitMask(roleLimit, rows.length, '当前产业链') : '';
  list.innerHTML = `<div class="company-table-scroll"><table class="company-table">${head}<tbody>${body}</tbody></table></div>${limitMaskHtml}${pagerHtml}`;
  window.WuduSyncExportEntryState?.();
  if (!limitedRows && pageCount > 1) {
    const goToPage = (page) => {
      companyListPage = Math.min(Math.max(page, 0), pageCount - 1);
      const top = list.scrollTop;
      renderCompanyList(profile);
      list.scrollTop = top;
    };
    $('[data-list-pager=prev]', list)?.addEventListener('click', () => goToPage(companyListPage - 1));
    $('[data-list-pager=next]', list)?.addEventListener('click', () => goToPage(companyListPage + 1));
  }
}

/* 导出入口状态：无导出权限时按钮显示「需开通」提示，点击弹开通服务窗
 * 判定与 requireExportPermission 同一口径（角色导出权限 + 收费用户 + 完整查看权限） */
function syncExportEntryState() {
  const lockedByService = !canExportCompanyList();
  const listLocked = lockedByService || !roleCan('fg-list-export', 'fg-export');
  const drawerLocked = lockedByService || !roleCan('fg-node-export', 'fg-export');
  [['#exportCompanyTable', listLocked], ['#drawerExportButton', drawerLocked]].forEach(([selector, locked]) => {
    const btn = $(selector);
    if (!btn) return;
    btn.classList.toggle('is-locked', locked);
    btn.setAttribute('title', locked ? '开通当前产业链后可导出完整联系方式的企业清单' : '按当前筛选结果导出企业清单');
  });
}
window.WuduSyncExportEntryState = syncExportEntryState;

// 企业清单导出：按当前筛选结果生成 Excel；抽屉（环节内）与名单页各自取自己的数据源
function exportCompanyTable(scope = 'list') {
  if (!requireExportPermission(null, scope)) return;
  if (!window.WuduXlsx) {
    showToast('导出组件未加载，请刷新页面后重试');
    return;
  }
  const isDrawer = scope === 'drawer';
  let rows = [];
  let sheetName = '上链企业清单';
  let fileLabel = '';
  if (isDrawer) {
    if (!currentNode) {
      showToast('请先打开一个产业环节再导出');
      return;
    }
    const records = getDrawerNodeRecords().filter((company) => companyMatchesCompanyFilters(company, 'drawer'));
    const nodeMap = new Map();
    nodeCompanies.forEach((item) => {
      if (!nodeMap.has(item.name)) nodeMap.set(item.name, new Set());
      nodeMap.get(item.name).add(item.node);
    });
    rows = records.map((company) => ({ company, nodes: [...(nodeMap.get(company.name) || new Set([company.node]))] }));
    sheetName = currentNode.name.slice(0, 28);
    fileLabel = currentNode.name;
  } else {
    const profile = getProfile();
    if (!profile) {
      showToast('当前产业链暂无可导出的企业清单');
      return;
    }
    rows = buildCompanyTableRows(profile).rows;
    sheetName = profile.title.slice(0, 28);
    fileLabel = profile.title;
  }
  if (!rows.length) {
    showToast('当前筛选条件下暂无可导出的企业');
    return;
  }
  const header = ['序号', '企业名称', '企业标签', '关联产业链节点', '企业荣誉', '联系电话', '联系邮箱', '成立日期', '法定代表人', '注册资本', '省份', '城市', '区县', '注册地址'];
  const data = rows.map(({ company, nodes }, index) => {
    const companyTags = [company.operatingStatus || '在营', company.listed === '是' ? '已上市' : '未上市', company.stockCode || ''].filter(Boolean).join('、');
    return [
      index + 1,
      company.displayName || company.name,
      companyTags,
      nodes.join('、'),
      (company.honors || []).join('、'),
      (company.phones || []).join('；'),
      (company.emails || []).join('；'),
      company.registeredDate || '',
      company.legalPerson || '',
      company.registeredCapital || '',
      company.province || '',
      company.city || '',
      company.district || '',
      company.registeredAddress || ''
    ];
  });
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  window.WuduXlsx.download(`上链企业清单-${fileLabel}-${stamp}.xlsx`, {
    name: sheetName || '上链企业清单',
    header,
    rows: data,
    widths: [6, 30, 18, 26, 22, 18, 26, 12, 12, 14, 12, 12, 12, 36]
  });
  showToast(`已导出 ${rows.length} 家企业清单`);
}

function renderAnalysisLegacy(profile = getProfile()) {
  const regions = getCurrentIndustryRegions();
  const nodes = getAllNodes(profile);
  const records = getProfileCompanyRecords(profile);
  const uniqueCompanyCount = new Set(records.map((company) => company.name)).size;
  const coreRecordCount = nodes.reduce((total, node) => total + (node.coreCount || 0), 0);
  const stageCount = profile?.stages?.length || 0;
  const nodeCount = nodes.length;
  const coreCompanies = records.filter((company) => company.type === '核心产品企业').length;
  const potentialCompanies = Math.max(0, records.length - coreCompanies);
  const corePercent = records.length ? Math.round(coreCompanies / records.length * 1000) / 10 : 0;
  $('#analysisCompanyCount').textContent = uniqueCompanyCount.toLocaleString('zh-CN');
  $('#analysisRowCount').innerHTML = profile ? `${profile.nodeCount.toLocaleString('zh-CN')} <i>条</i>` : '—';
  $('#analysisStageSummary').textContent = profile ? `覆盖 ${stageCount} 个一级环节` : '暂无图谱明细';
  $('#analysisCoreCount').textContent = profile ? coreRecordCount.toLocaleString('zh-CN') : '—';
  setText('#analysisScope', profile ? `基于“${profile.title}”当前筛选结果，查看区域覆盖、企业结构与环节分布。` : '当前筛选只有官方产业体系命名，暂无对应的产业链分析数据。');
  setText('#analysisScopeContext', `${profile?.title || currentIndustry || '当前产业'} · ${getFilterContext()}`);
  $('#analysisRegionCount').textContent = `${regions.length} 个省市`;
  $('#distributionSystemTotal').textContent = regions.length;
  $('#distributionStageTotal').textContent = stageCount || '—';
  $('#distributionNodeTotal').textContent = nodeCount || '—';
  $('#distributionSystemBar').style.width = `${Math.min(100, Math.max(8, regions.length / Math.max(1, regionCatalog.length) * 100))}%`;
  $('.distribution-highlight .teal-bar').style.width = `${Math.min(100, stageCount / 8 * 100)}%`;
  $('.distribution-highlight .amber-bar').style.width = `${Math.min(100, nodeCount / 60 * 100)}%`;
  $('#companyMixTotal').textContent = uniqueCompanyCount.toLocaleString('zh-CN');
  $('#companyMixChart').style.setProperty('--core-pct', `${corePercent}%`);
  $('#companyCorePct').textContent = `${corePercent}%`;
  $('#companyPotentialPct').textContent = `${Math.max(0, Math.round((100 - corePercent) * 10) / 10)}%`;
  const stages = (profile?.stages || []).map((stage) => ({ ...stage, value: stage.nodes.reduce((sum, node) => sum + node.rowCount, 0) })).sort((first, second) => second.value - first.value).slice(0, 5);
  const maxStageValue = Math.max(...stages.map((stage) => stage.value), 0);
  $('#analysisStageBars').innerHTML = stages.length ? stages.map((stage) => `<div><span>${escapeHtml(stage.title)}</span><i><b class="${stage.color}-fill" style="height: ${maxStageValue ? Math.max(8, Math.round(stage.value / maxStageValue * 100)) : 0}%"></b></i><strong>${stage.value.toLocaleString('zh-CN')}</strong></div>`).join('') : '<div class="stage-empty">暂无环节记录</div>';
  $('#analysisStageAxis').textContent = maxStageValue ? Math.round(maxStageValue / 2).toLocaleString('zh-CN') : '—';
  $('#analysisStageAxis').nextElementSibling.textContent = maxStageValue ? maxStageValue.toLocaleString('zh-CN') : '—';
  renderDistribution();
  companyListPage = 0;
  renderCompanyList(profile);
}

function getUniqueCompanyRecords(records = []) {
  return [...new Map(records.map((company) => [company.name, company])).values()];
}

function formatAnalysisPercent(value, total) {
  return total ? `${Math.round(value / total * 1000) / 10}%` : '0%';
}

// 模拟企业产业链关联强度评分（0-100），等级划分：核心≥75、重要50-74、一般25-49、边缘<25
function companyChainScore(company) {
  const seed = [...String(company.name)].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 100003, 7);
  return seed % 101;
}

function renderMetricBars(id, entries, emptyText = '当前条件暂无数据') {
  const container = $(`#${id}`);
  if (!container) return;
  const max = Math.max(...entries.map(([, value]) => value), 0);
  container.innerHTML = entries.length
    ? entries.map(([label, value], index) => `<div class="metric-bar-row"><span>${escapeHtml(label)}</span><i><b class="metric-bar-fill-${index % 4}" style="width:${max && value ? Math.max(5, Math.round(value / max * 100)) : 0}%"></b></i><strong>${value.toLocaleString('zh-CN')} 家</strong></div>`).join('')
    : `<div class="metric-empty">${escapeHtml(emptyText)}</div>`;
}

// 注册资本分布：竖向柱状图
const capitalColumnLabels = {
  '100万以内': '≤100万',
  '100万-200万': '100-200万',
  '200万-500万': '200-500万',
  '500万-1000万': '500-1000万',
  '1000万-5000万': '1000-5000万',
  '5000万以上': '≥5000万'
};

function renderCapitalColumns(id, buckets) {
  const container = $(`#${id}`);
  if (!container) return;
  const max = Math.max(...buckets.map(([, value]) => value), 0);
  container.innerHTML = buckets.length
    ? `<div class="capital-column-grid">${buckets.map(([label, value], index) => `<div class="capital-column" title="${escapeHtml(label)} ${value} 家"><span>${value.toLocaleString('zh-CN')}</span><div class="capital-column-track"><i class="capital-fill-${index % 4}" style="height:${max && value ? Math.max(4, Math.round(value / max * 100)) : 0}%"></i></div><small>${escapeHtml(capitalColumnLabels[label] || label)}</small></div>`).join('')}</div>`
    : '<div class="metric-empty">当前条件暂无数据</div>';
}

// 融资轮次占比：环形图
const financingDonutColors = ['#2478dc', '#4d9ade', '#168c7c', '#5fb8aa', '#d99a3d'];

function renderFinancingDonut(id, buckets) {
  const container = $(`#${id}`);
  if (!container) return;
  const total = buckets.reduce((sum, [, value]) => sum + value, 0);
  if (!total) {
    container.innerHTML = '<div class="metric-empty">当前条件暂无融资事件</div>';
    return;
  }
  let acc = 0;
  const segments = buckets.map(([, value], index) => {
    const start = acc / total * 100;
    acc += value;
    const end = acc / total * 100;
    return `${financingDonutColors[index % financingDonutColors.length]} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
  });
  const shareOf = (value) => `${Math.round(value / total * 1000) / 10}%`;
  container.innerHTML = `<div class="donut-chart financing-donut-ring" style="background:conic-gradient(${segments.join(',')})"><div><strong>${total.toLocaleString('zh-CN')}</strong><span>融资事件</span></div></div><div class="donut-legend">${buckets.map(([label, value], index) => `<div><i class="legend-square" style="background:${financingDonutColors[index % financingDonutColors.length]}"></i><span>${escapeHtml(label)}</span><b>${value.toLocaleString('zh-CN')} 起 · ${shareOf(value)}</b></div>`).join('')}</div>`;
}

// 年度融资事件：折线面积趋势图
function renderFinancingYearLine(id, entries, emptyText = '当前条件暂无数据') {
  const container = $(`#${id}`);
  if (!container) return;
  const max = Math.max(...entries.map(([, value]) => value), 0);
  if (!entries.length || !max) {
    container.innerHTML = `<div class="metric-empty">${escapeHtml(emptyText)}</div>`;
    return;
  }
  const width = 560;
  // 按容器实际宽高比确定视图高度，让折线图填满面板、避免底部留白
  const lineRect = container.getBoundingClientRect();
  const height = lineRect.width && lineRect.height
    ? Math.round(Math.min(320, Math.max(150, width * lineRect.height / lineRect.width)))
    : 178;
  const padX = 34;
  const padTop = 26;
  const padBottom = 30;
  const stepX = entries.length > 1 ? (width - padX * 2) / (entries.length - 1) : 0;
  const yOf = (value) => padTop + (1 - value / max) * (height - padTop - padBottom);
  const points = entries.map(([, value], index) => [padX + index * stepX, yOf(value)]);
  const linePath = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${points[points.length - 1][0].toFixed(1)} ${height - padBottom} L${points[0][0].toFixed(1)} ${height - padBottom} Z`;
  container.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="年度融资事件数量趋势图"><defs><linearGradient id="finYearArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2478dc" stop-opacity=".26"/><stop offset="1" stop-color="#2478dc" stop-opacity="0"/></linearGradient></defs>${[.25, .5, .75].map((ratio) => {
    const y = padTop + ratio * (height - padTop - padBottom);
    return `<line class="finyear-grid" x1="${padX}" y1="${y.toFixed(1)}" x2="${width - padX}" y2="${y.toFixed(1)}"></line>`;
  }).join('')}<line class="finyear-axis" x1="${padX}" y1="${height - padBottom}" x2="${width - padX}" y2="${height - padBottom}"></line><path d="${areaPath}" fill="url(#finYearArea)"></path><path class="finyear-line" d="${linePath}"></path>${points.map(([x, y], index) => `<circle class="finyear-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6"></circle><text class="finyear-value" x="${x.toFixed(1)}" y="${(y - 10).toFixed(1)}" text-anchor="middle">${entries[index][1].toLocaleString('zh-CN')}</text>`).join('')}${entries.map(([label], index) => `<text class="finyear-year" x="${points[index][0].toFixed(1)}" y="${height - 9}" text-anchor="middle">${escapeHtml(label)}</text>`).join('')}</svg>`;
}

const analysisTrendYears = [2022, 2023, 2024, 2025, 2026];

function parseCapitalWan(value) {
  const text = String(value || '');
  const amount = Number.parseFloat(text.replace(/,/g, '')) || 0;
  if (text.includes('亿')) return amount * 10000;
  if (text.includes('万')) return amount;
  return amount * 10000;
}

function renderDualTrendChart(id, entries, emptyText = '当前条件暂无数据') {
  const container = $(`#${id}`);
  if (!container) return;
  const max = Math.max(...entries.map((entry) => Math.max(entry.total, entry.newCount)), 0);
  const heightOf = (value) => (max && value ? Math.max(4, Math.round(value / max * 100)) : 0);
  container.innerHTML = entries.length
    ? `<div class="dual-trend-grid">${entries.map((entry) => `<div class="dual-trend-column"><div class="dual-trend-bars"><div class="dual-bar"><span>${entry.newCount.toLocaleString('zh-CN')}</span><i class="series-new" title="新注册企业 ${entry.newCount} 家" style="height:${heightOf(entry.newCount)}%"></i></div><div class="dual-bar"><span>${entry.total.toLocaleString('zh-CN')}</span><i class="series-total" title="企业总量 ${entry.total} 家" style="height:${heightOf(entry.total)}%"></i></div></div><small>${escapeHtml(entry.label)}</small></div>`).join('')}</div>`
    : `<div class="metric-empty">${escapeHtml(emptyText)}</div>`;
}

let analysisRegionFilter = '';
let analysisRegionOwner = '';

// 产业分析头部的"产业环节"多选下拉：复用企业清单筛选组件（analysis 作用域）
function renderAnalysisNodeFilter(profile = getProfile()) {
  const root = filterRoot('analysis');
  const mount = root?.querySelector('[data-filter-groups]');
  if (!root || !mount) return;
  const ctx = filterCtx('analysis');
  const records = getUniqueCompanyRecords(getVisibleCompanyRecords(profile));
  const source = `${profile?.title || ''}|${records.length}`;
  if (ctx.optionsSource !== source || !mount.childElementCount) {
    ctx.optionsSource = source;
    ctx.options = buildCompanyFilterOptions(records);
    ctx.treeExpanded.analysisNode = new Set();
    const filter = COMPANY_FILTER_CONFIG.find((item) => item.key === 'analysisNode');
    mount.innerHTML = renderCompanyFilterItem(filter, 'analysis');
  }
  syncCompanyFilterTriggers('analysis');
  syncCompanyFilterOptionStates('analysis');
}

function renderAnalysis(profile = getProfile()) {
  const records = getVisibleCompanyRecords(profile);
  const companies = getUniqueCompanyRecords(records);
  // 切换产业链后重置地区与环节筛选
  const regionOwner = profile?.title || currentIndustry || '';
  if (analysisRegionOwner !== regionOwner) {
    analysisRegionOwner = regionOwner;
    analysisRegionFilter = '';
    filterCtx('analysis').state.analysisNode.clear();
  }
  const regionScopedCompanies = analysisRegionFilter
    ? companies.filter((company) => company.province === analysisRegionFilter)
    : companies;
  // 产业环节多选：命中环节任一层级（一级环节 / 节点 / 细分路径）即保留
  const analysisNodeState = filterCtx('analysis').state.analysisNode;
  const scopedCompanies = analysisNodeState.size
    ? regionScopedCompanies.filter((company) => companyNodePaths(company).some((path) => analysisNodeState.has(path)))
    : regionScopedCompanies;
  const total = scopedCompanies.length;
  const coreCompanies = scopedCompanies.filter((company) => companyChainScore(company) >= 50).length;
  const provinceCounts = new Map();
  scopedCompanies.forEach((company) => provinceCounts.set(company.province, (provinceCounts.get(company.province) || 0) + 1));
  const topProvinces = [...provinceCounts].sort(([, first], [, second]) => second - first);
  const stageCounts = new Map((profile?.stages || []).map((stage) => [stage.title, 0]));
  scopedCompanies.forEach((company) => stageCounts.set(company.stage, (stageCounts.get(company.stage) || 0) + 1));
  const topStage = [...stageCounts].sort(([, first], [, second]) => second - first)[0];
  const topProvince = topProvinces[0];
  const secondProvince = topProvinces[1];
  const capitalBuckets = [['100万以内', 0], ['100万-200万', 0], ['200万-500万', 0], ['500万-1000万', 0], ['1000万-5000万', 0], ['5000万以上', 0]];
  scopedCompanies.forEach((company) => {
    const capital = parseCapitalWan(company.registeredCapital);
    const capitalIndex = capital <= 100 ? 0 : capital <= 200 ? 1 : capital <= 500 ? 2 : capital <= 1000 ? 3 : capital <= 5000 ? 4 : 5;
    capitalBuckets[capitalIndex][1] += 1;
  });

  const yearCounts = new Map(analysisTrendYears.map((year) => [year, 0]));
  scopedCompanies.forEach((company) => {
    const year = Number.parseInt(company.registeredDate, 10);
    if (yearCounts.has(year)) yearCounts.set(year, yearCounts.get(year) + 1);
  });
  let cumulativeTotal = 0;
  const trendEntries = analysisTrendYears.map((year) => {
    const newCount = yearCounts.get(year) || 0;
    cumulativeTotal += newCount;
    return { label: String(year), newCount, total: cumulativeTotal };
  });

  const financingCompanies = scopedCompanies.filter((company) => company.financingEvents > 0);
  const financingEvents = financingCompanies.reduce((sum, company) => sum + company.financingEvents, 0);
  const financingAmountWan = financingCompanies.reduce((sum, company) => sum + (company.financingAmountWan || 0), 0);
  // 融资轮次环形图按事件数汇总：每家企业的融资事件次数计入其对应轮次，与顶部融资事件总数口径一致
  const financingBuckets = ['天使轮', 'A轮', 'B轮', 'C轮及以上', '战略融资']
    .map((round) => [round, financingCompanies.filter((company) => company.financingRound === round).reduce((sum, company) => sum + company.financingEvents, 0)]);

  // 年度融资事件：按企业名确定性散列把事件分摊到统计年份，主年份占比更高以形成自然波动
  const financingYearEntries = analysisTrendYears.map((year) => [String(year), 0]);
  financingCompanies.forEach((company) => {
    const seed = [...String(company.name)].reduce((sum, ch) => sum + ch.charCodeAt(0) * 7, 0);
    const primaryIndex = seed % financingYearEntries.length;
    const primaryShare = 0.5 + (seed % 50) / 100;
    const secondaryIndex = (primaryIndex + 1 + (seed >> 3) % (financingYearEntries.length - 1)) % financingYearEntries.length;
    const totalEvents = company.financingEvents;
    financingYearEntries[primaryIndex][1] += Math.max(1, Math.round(totalEvents * primaryShare));
    financingYearEntries[secondaryIndex][1] += Math.max(0, totalEvents - Math.max(1, Math.round(totalEvents * primaryShare)));
  });

  const qualificationEntries = [
    ['上市公司', scopedCompanies.filter((company) => company.listed === '是').length],
    ['专精特新企业', scopedCompanies.filter((company) => (company.honors || []).some((honor) => honor.includes('专精特新'))).length],
    ['高新技术企业', scopedCompanies.filter((company) => (company.honors || []).some((honor) => honor.includes('高新技术'))).length],
    ['科技型中小企业', scopedCompanies.filter((company) => (company.honors || []).some((honor) => honor.includes('科技型中小企业'))).length]
  ];

  setText('#analysisScope', profile
    ? `基于“${profile.title}”当前可见企业样本，观察区域分布、企业结构、发展阶段与关键环节。`
    : '当前筛选只有官方产业体系命名，暂无对应的产业链分析数据。');
  setText('#analysisScopeContext', `${profile?.title || currentIndustry || '当前产业'} · ${getFilterContext()}`);
  setText('#analysisStoryTitle', total
    ? `${topProvince?.[0] || '当前区域'}的企业样本相对集中，${topStage?.[0] || '产业环节'}关联度较高`
    : '选择产业链后生成产业特征');
  setText('#analysisStoryText', total
    ? `当前筛选得到 ${total.toLocaleString('zh-CN')} 家去重企业样本，${topProvince?.[0] || '主要地区'}有 ${topProvince?.[1] || 0} 家${secondProvince ? `，${secondProvince[0]}有 ${secondProvince[1]} 家` : ''}；${topStage?.[0] || '主要环节'}关联 ${topStage?.[1] || 0} 家。重要及核心企业占 ${formatAnalysisPercent(coreCompanies, total)}。`
    : '请先选择一条有图谱明细的产业链，或放宽当前企业筛选条件。');
  const coveredStages = [...stageCounts.values()].filter((count) => count > 0).length;
  const stageTotal = stageCounts.size;
  const topProvinceShare = total && topProvince ? Math.round(topProvince[1] / total * 100) : 0;
  const shortProvince = (name) => String(name).replace(/省|市|壮族自治区|回族自治区|维吾尔自治区|自治区/g, '');
  const regionSelect = $('#analysisRegionFilter');
  if (regionSelect) {
    const allProvinces = [...new Set(companies.map((company) => company.province))];
    regionSelect.innerHTML = ['<option value="">全国</option>']
      .concat(allProvinces.map((province) => `<option value="${escapeHtml(province)}">${escapeHtml(province)}</option>`))
      .join('');
    regionSelect.value = analysisRegionFilter;
    syncCustomSelect(regionSelect);
  }
  renderAnalysisNodeFilter(profile);
  $('#distributionCompanyTotal').textContent = total.toLocaleString('zh-CN');
  $('#distributionCompanyNote').textContent = topProvince && total ? `Top1 ${shortProvince(topProvince[0])} ${topProvince[1].toLocaleString('zh-CN')} 家 · 占 ${topProvinceShare}%` : '当前条件暂无链上企业';
  $('#distributionCompanyBar').style.width = `${topProvinceShare}%`;
  $('#distributionStageTotal').textContent = coveredStages.toLocaleString('zh-CN');
  $('#distributionStageNote').textContent = stageTotal ? `已覆盖全部 ${stageTotal} 个产业环节的 ${Math.round(coveredStages / stageTotal * 100)}%` : '当前产业暂无环节数据';
  $('#distributionStageBar').style.width = `${stageTotal ? Math.round(coveredStages / stageTotal * 100) : 0}%`;
  $('#distributionCoreTotal').textContent = coreCompanies.toLocaleString('zh-CN');
  $('#distributionCoreNote').textContent = `关联强度 ≥50 分（核心+重要） · 占全部链上企业 ${formatAnalysisPercent(coreCompanies, total)}`;
  $('#distributionCoreBar').style.width = `${total ? Math.round(coreCompanies / total * 100) : 0}%`;
  renderDualTrendChart('listingTrendChart', trendEntries);
  $('#listingTrendNote').textContent = total
    ? `2022—2026 年度累计 ${total.toLocaleString('zh-CN')} 家 · ${analysisTrendYears[analysisTrendYears.length - 1]} 年新注册 ${(yearCounts.get(analysisTrendYears[analysisTrendYears.length - 1]) || 0).toLocaleString('zh-CN')} 家`
    : '当前筛选条件暂无企业样本';
  renderCapitalColumns('analysisCapitalColumns', capitalBuckets);
  const topCapital = [...capitalBuckets].sort((first, second) => second[1] - first[1])[0];
  $('#capitalNote').textContent = total && topCapital && topCapital[1]
    ? `注册资本主要集中在「${topCapital[0]}」区间，共 ${topCapital[1].toLocaleString('zh-CN')} 家，占链上企业总数量 ${formatAnalysisPercent(topCapital[1], total)}`
    : '当前筛选条件暂无企业样本';
  $('#financingEventTotal').textContent = `${financingEvents.toLocaleString('zh-CN')} 起`;
  $('#financingKpis').innerHTML = [
    ['获投企业', financingCompanies.length, '家'],
    ['融资事件', financingEvents, '起'],
    ['披露金额', Math.round(financingAmountWan / 100) / 100, '亿元']
  ].map(([label, value, unit]) => `<div><strong>${Number(value).toLocaleString('zh-CN')}</strong><span>${escapeHtml(label)}<i>${escapeHtml(unit)}</i></span></div>`).join('');
  renderFinancingDonut('analysisFinancingDonut', financingBuckets);
  $('#financingYearTotal').textContent = `${financingEvents.toLocaleString('zh-CN')} 起`;
  renderFinancingYearLine('analysisFinancingYearLine', financingYearEntries);
  $('#qualificationRate').textContent = `${total.toLocaleString('zh-CN')} 家`;
  $('#analysisQualificationGrid').innerHTML = qualificationEntries.map(([label, value]) => `<div class="qualification-card"><div class="qualification-copy"><span>${escapeHtml(label)}</span><strong>${value.toLocaleString('zh-CN')}<i>家</i></strong></div><div class="qualification-track"><b style="width:${total && value ? Math.max(4, Math.round(value / total * 100)) : 0}%"></b></div><small>占比 ${formatAnalysisPercent(value, total)}</small></div>`).join('');
  renderDistribution(companies);
  companyListPage = 0;
  renderCompanyList(profile);
}

/* 图谱详情内的环节搜索：命中的环节卡片高亮，关键词在环节名中标黄，方便定位。
 * 仅在回车或从检索结果跳转进入时滚动定位到首个命中环节，避免输入过程来回跳动 */
let nodeSearchScrollPending = false;

function applyGraphNodeHighlight() {
  const input = $('#nodeSearchInput');
  if (!input) return;
  const query = input.value.trim().toLowerCase();
  const cards = $$('#chainMap .node-card');
  let hitCount = 0;
  let firstHit = null;
  cards.forEach((card) => {
    const hit = Boolean(query) && card.textContent.toLowerCase().includes(query);
    card.classList.toggle('node-search-match', hit);
    if (hit) {
      hitCount += 1;
      if (!firstHit) firstHit = card;
    }
    const title = card.querySelector('.node-card-title strong');
    if (title) {
      const raw = title.dataset.raw || (title.dataset.raw = title.textContent);
      title.innerHTML = query ? highlightChainKeyword(raw, query) : escapeHtml(raw);
    }
  });
  // 细分环节（含层级链路里的各级名称）命中同样标黄，避免只亮卡片标题、子环节看不出命中
  $$('#chainMap .node-path-item').forEach((item) => {
    const nameEl = item.querySelector('.node-path-name');
    if (!nameEl) return;
    const raw = nameEl.dataset.raw || (nameEl.dataset.raw = nameEl.textContent);
    const hit = Boolean(query) && raw.toLowerCase().includes(query);
    item.classList.toggle('node-path-hit', hit);
    const dot = nameEl.querySelector('.node-path-dot');
    const dotHtml = dot ? `<i class="${dot.getAttribute('class')}"></i>` : '';
    nameEl.innerHTML = dotHtml + (query ? highlightChainKeyword(raw, query) : escapeHtml(raw));
  });
  const status = $('#nodeSearchStatus');
  if (status) status.textContent = query ? (hitCount ? `命中 ${hitCount} 个环节` : '未命中相关环节') : '';
  const clearButton = $('#clearNodeSearch');
  if (clearButton) clearButton.hidden = !query;
  if (firstHit && nodeSearchScrollPending) {
    firstHit.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  nodeSearchScrollPending = false;
}

function renderGraph() {
  const entries = getAvailableIndustryEntries();
  if (chainSelectionActive) ensureCurrentIndustry(entries);
  const profile = getProfile();
  const query = getSearchText();
  const chainMap = $('#chainMap');
  // 环节搜索条随图谱详情显隐：仅在已选中产业链且有图谱明细时出现在工具栏
  const nodeSearchBar = $('#nodeSearchBar');
  if (nodeSearchBar) nodeSearchBar.hidden = !(chainSelectionActive && profile);
  renderChainPicker(profile);
  if (!chainSelectionActive) {
    $('#graphNodeCount').textContent = '—';
    $('#graphCompanyCount').textContent = '—';
    $('#mapLegend').innerHTML = '';
    chainMap.innerHTML = '';
    chainMap.style.gridTemplateColumns = '';
    renderAnalysis(null);
    return;
  }
  setText('#graphTitle', currentIndustry || '未选择产业链');
  if (!profile) {
    $('#graphNodeCount').textContent = '—';
    $('#graphCompanyCount').textContent = '—';
    $('#mapLegend').innerHTML = '';
    chainMap.style.gridTemplateColumns = '';
    // 空态只是提示卡片：单列居中展示，不出现拖动画布的形态
    chainMap.classList.add('is-empty-map');
    chainMap.innerHTML = `<div class="empty-graph-state"><div class="empty-graph-icon">${icon('layers', 'ui-icon')}</div><strong>${escapeHtml(currentIndustry || '当前筛选')}</strong><p>当前筛选结果只有官方产业体系命名，暂无对应的产业链明细工作簿。</p><small>可继续调整筛选条件，或选择“集成电路 / 半导体与集成电路”查看已接入图谱。</small></div>`;
    renderAnalysis(null);
    return;
  }
  chainMap.classList.remove('is-empty-map');
  const visibleCompanyTotal = new Set(getVisibleCompanyRecords(profile).map((company) => company.name)).size;
  $('#graphNodeCount').textContent = profile.nodeCount.toLocaleString('zh-CN');
  $('#graphCompanyCount').textContent = visibleCompanyTotal.toLocaleString('zh-CN');
  $('#mapLegend').innerHTML = '<span class="legend-explainer"><i class="node-status-dot advantage"></i>优势环节</span><span class="legend-explainer"><i class="node-status-dot weak"></i>弱势环节</span><span class="legend-explainer"><i class="node-status-dot break"></i>断链环节</span>';
  const nodeStatusIndex = buildNodeStatusIndex(profile);
  const companyMatchNodes = new Set(nodeCompanies.filter((company) => company.name.toLowerCase().includes(query)).map((company) => company.node));
  // 折叠预览态：登录未购链仅展示环节卡片（细分环节收起），深层查看操作一律弹开通服务
  const previewMode = isChainPreviewMode();
  // 角色权限：折叠图谱下不提供展开 / 收起能力，环节卡片只保留一级环节名称
  const collapseLocked = !roleCan('fg-collapse');
  const flatGraph = previewMode || collapseLocked;
  // 列宽自适应：最小 240px 保底（放不下横向拖拉），列少时均摊铺满整行（如航空航天 3 列）
  chainMap.style.gridTemplateColumns = `repeat(${Math.max(profile.stages.length, 1)}, minmax(240px, 1fr))`;
  chainMap.innerHTML = profile.stages.map((stage, index) => {
    const stageNodes = stage.nodes;
    const stageCountLabel = `${stage.count} 类`;
    const stageHasPaths = stageNodes.some((node) => Array.isArray(node.paths) && node.paths.length);
    // 折叠预览态也保留列头箭头：提示可点击，点击弹开通服务窗
    const stageToggle = stageHasPaths && !collapseLocked
      ? `<button class="stage-toggle" type="button" data-stage-toggle aria-expanded="${previewMode ? 'false' : 'true'}" aria-label="${previewMode ? '开通后可展开' : '折叠'}${escapeHtml(stage.title)}阶段全部细分环节" title="${previewMode ? '开通后可展开本阶段细分环节' : '折叠本阶段全部细分环节'}">${icon('chevron-down', 'ui-icon mini')}</button>`
      : '';
    return `<div class="stage-column ${stage.color} ${index > 0 ? 'connected-stage' : ''}"><div class="stage-heading"><div><span>${String(index + 1).padStart(2, '0')}</span><strong>${escapeHtml(stage.title)}</strong></div><b class="stage-count">${stageCountLabel}${stageToggle}</b></div><div class="node-list">${stageNodes.length ?     stageNodes.map((node) => {
      const searchable = node.searchable.toLowerCase();
      const matches = query && (searchable.includes(query) || companyMatchNodes.has(node.name));
      const companyTotal = getNodeVisibleCompanyCount(node);
      const hasCompanies = companyTotal > 0;
      const statusMeta = NODE_STATUS_META[getNodeStatus(node.name, nodeStatusIndex).key];
      const hierarchy = flatGraph ? '' : renderNodeHierarchy(node, statusMeta.className);
      const hasSubPaths = Array.isArray(node.paths) && node.paths.length;
      // 折叠预览态保留卡片右侧箭头：提示可点击，点击弹开通服务窗
      const expandToggle = hierarchy
        ? `<button class="node-path-expand" type="button" aria-expanded="true" aria-label="收起细分环节" title="收起细分环节">${icon('chevron-down', 'ui-icon mini')}</button>`
        : (previewMode && hasSubPaths ? `<button class="node-path-expand" type="button" aria-expanded="false" aria-label="开通后查看细分环节" title="开通后可展开查看细分环节">${icon('chevron-down', 'ui-icon mini')}</button>` : '');
      return `<article class="node-card ${node.featured ? 'featured' : ''} ${hasCompanies ? 'has-companies' : ''} ${matches ? 'search-match' : ''}"><div class="node-card-head"><button class="node-card-main" type="button" data-node="${escapeHtml(node.name)}"><span class="node-card-title"><i class="node-role-dot is-${statusMeta.className}" title="${statusMeta.label}：${statusMeta.note}" aria-label="${statusMeta.label}"></i><strong title="${statusMeta.label}：${statusMeta.note}">${escapeHtml(node.name)}</strong></span></button>${expandToggle}</div>${hierarchy}</article>`;
    }).join('') : '<div class="empty-node-list">暂无符合条件的环节</div>'}</div></div>`;
  }).join('');
  $$('.node-card-main', chainMap).forEach((button) => button.addEventListener('click', () => {
    if (previewMode) {
      promptChainUpgrade('查看该环节的细分环节与企业清单');
      return;
    }
    openDrawer(button.dataset.node);
  }));
  $$('.node-path-item', chainMap).forEach((button) => button.addEventListener('click', (event) => {
    event.stopPropagation();
    openDrawer(button.dataset.node, button.dataset.path);
  }));
  $$('.node-path-toggle', chainMap).forEach((button) => button.addEventListener('click', (event) => {
    event.stopPropagation();
    event.preventDefault();
    // 角色权限：未开放「环节收起 / 展开」时不允许折叠
    if (!window.WuduFrontPerms?.has('fg-collapse')) {
      promptChainUpgrade('收起或展开产业链环节');
      return;
    }
    const branch = button.closest('.node-path-node');
    if (!branch) return;
    const collapsed = branch.classList.toggle('is-collapsed');
    const name = (button.dataset.pathToggle || '').split('>').pop().trim();
    button.setAttribute('aria-expanded', String(!collapsed));
    button.setAttribute('aria-label', `${collapsed ? '展开' : '收起'} ${name}`);
    button.setAttribute('title', `${collapsed ? '展开' : '收起'} ${name}`);
    syncStageToggle(branch.closest('.stage-column'));
  }));
  // 卡片头部右侧的图标：只切换本卡片的细分环节显隐，不打开企业清单；预览态点击弹开通服务窗
  $$('.node-path-expand', chainMap).forEach((button) => button.addEventListener('click', (event) => {
    event.stopPropagation();
    event.preventDefault();
    if (previewMode) {
      promptChainUpgrade('查看该环节的细分环节');
      return;
    }
    const details = button.closest('.node-card')?.querySelector('details.node-path-details');
    if (!details) return;
    details.open = !details.open;
    syncPathExpandButton(button, details.open);
    syncStageToggle(details.closest('.stage-column'));
  }));
  $$('.node-path-details', chainMap).forEach((details) => details.addEventListener('toggle', () => {
    syncPathExpandButton(details.closest('.node-card')?.querySelector('.node-path-expand'), details.open);
    syncStageToggle(details.closest('.stage-column'));
  }));
  $$('.stage-toggle', chainMap).forEach((button) => button.addEventListener('click', (event) => {
    event.stopPropagation();
    if (previewMode) {
      promptChainUpgrade('查看本阶段全部细分环节');
      return;
    }
    if (!window.WuduFrontPerms?.has('fg-collapse')) {
      promptChainUpgrade('收起或展开产业链环节');
      return;
    }
    const column = button.closest('.stage-column');
    if (!column) return;
    setStageExpanded(column, button.getAttribute('aria-expanded') !== 'true');
  }));
  // 图谱详情的环节搜索高亮在重渲染后保持
  applyGraphNodeHighlight();
  renderAnalysis(profile);
  // 鸟瞰图需在图谱 DOM 与布局完成后刷新（含全屏尺寸变化）
  window.requestAnimationFrame(() => window.WuduMinimap?.refresh());
}

// 让卡片右上角的展开/收起图标与细分环节实际状态保持一致
function syncPathExpandButton(button, expanded) {
  if (!button) return;
  button.setAttribute('aria-expanded', String(!!expanded));
  button.setAttribute('aria-label', expanded ? '收起细分环节' : '展开细分环节');
  button.setAttribute('title', expanded ? '收起细分环节' : '展开细分环节');
}

// 阶段级联动：一键折叠/展开该阶段下所有卡片细分环节与二级分支
function setStageExpanded(column, expanded) {
  if (!column) return;
  column.querySelectorAll('details.node-path-details').forEach((details) => {
    if (details.open !== expanded) details.open = expanded;
  });
  column.querySelectorAll('.node-path-toggle').forEach((toggle) => {
    const branch = toggle.closest('.node-path-node');
    if (!branch) return;
    branch.classList.toggle('is-collapsed', !expanded);
    const name = (toggle.dataset.pathToggle || '').split('>').pop().trim();
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', `${expanded ? '收起' : '展开'} ${name}`);
    toggle.setAttribute('title', `${expanded ? '收起' : '展开'} ${name}`);
  });
  syncStageToggle(column);
}

// 让阶段按钮的图标/文案与列内实际展开状态保持一致
function syncStageToggle(column) {
  if (!column) return;
  const button = column.querySelector('.stage-toggle');
  if (!button) return;
  const anyOpen = !!column.querySelector('details.node-path-details[open]')
    || !!column.querySelector('.node-path-node.has-children:not(.is-collapsed)');
  const stageName = column.querySelector('.stage-heading strong')?.textContent || '';
  button.setAttribute('aria-expanded', String(anyOpen));
  button.setAttribute('aria-label', `${anyOpen ? '折叠' : '展开'}${stageName}阶段全部细分环节`);
  button.setAttribute('title', anyOpen ? '折叠本阶段全部细分环节' : '展开本阶段全部细分环节');
  // 折叠会改变图谱实际高度，鸟瞰图需在下一帧按新布局重绘
  window.requestAnimationFrame(() => window.WuduMinimap?.refresh());
}

function applyGraphFilters() {
  renderGraph();
}

function buildNodeHierarchy(paths) {
  const roots = [];
  paths.filter(Boolean).forEach((path) => {
    const levels = path.split(/\s*>\s*/).map((level) => level.trim()).filter(Boolean);
    let siblings = roots;
    levels.forEach((name) => {
      let item = siblings.find((candidate) => candidate.name === name);
      if (!item) {
        item = { name, children: [] };
        siblings.push(item);
      }
      siblings = item.children;
    });
  });
  return roots;
}

// 细分环节以列表形式展示，只用圆点颜色表达所属环节的判断结果，不再使用色块背景。
// 有下级的环节在右侧单独提供展开/收起图标，点击名称本身仍是查看企业清单。
function renderNodePathItems(items, nodeName, statusKey, parentPath = []) {
  return items.map((item) => {
    const path = [...parentPath, item.name].join(' > ');
    const hasChildren = item.children.length > 0;
    return `<li class="node-path-node ${hasChildren ? 'has-children' : 'is-leaf'}"><div class="node-path-row"><button class="node-path-item" type="button" data-node="${escapeHtml(nodeName)}" data-path="${escapeHtml(path)}" aria-label="查看${escapeHtml(path)}的企业清单"><span class="node-path-name"><i class="node-path-dot is-${statusKey}"></i>${escapeHtml(item.name)}</span></button>${hasChildren ? `<button class="node-path-toggle" type="button" data-path-toggle="${escapeHtml(path)}" aria-expanded="true" aria-label="收起 ${escapeHtml(item.name)}" title="收起 ${escapeHtml(item.name)}">${icon('chevron-down', 'ui-icon mini')}</button>` : ''}</div>${hasChildren ? `<ul class="node-path-children">${renderNodePathItems(item.children, nodeName, statusKey, [...parentPath, item.name])}</ul>` : ''}</li>`;
  }).join('');
}

function renderNodeHierarchy(node, statusKey = 'advantage') {
  const paths = Array.isArray(node.paths) ? node.paths.filter(Boolean) : [];
  if (!paths.length) return '';
  const items = buildNodeHierarchy(paths);
  return `<details class="node-path-details" open><summary class="node-path-summary-sr">细分环节</summary><div class="node-path-body"><ul class="node-path-tree">${renderNodePathItems(items, node.name, statusKey)}</ul></div></details>`;
}

function getDrawerNodeRecords() {
  if (!currentNode) return [];
  return nodeCompanies.filter((company) => company.node === currentNode.name);
}

function openDrawer(nodeName, subpath = '') {
  // 折叠预览态：环节企业清单属深层信息，触发开通服务窗
  if (isChainPreviewMode()) {
    promptChainUpgrade('查看该环节的细分环节与企业清单');
    return;
  }
  // 角色权限：未开放环节企业清单时引导开通
  if (!window.WuduFrontPerms?.has('fg-node-companies')) {
    promptChainUpgrade('查看该环节企业清单');
    return;
  }
  const profileNode = getAllNodes().find((node) => node.name === nodeName);
  if (!profileNode) return;
  currentNode = profileNode;
  currentNodePath = subpath;
  const companyRecords = getDrawerNodeRecords();
  const representativeCount = profileNode.companyNames?.length ?? companyRecords.length;
  const backdrop = $('#drawerBackdrop');
  $('#drawerTitle').textContent = subpath ? subpath.split(' > ').slice(-1)[0] : profileNode.name;
  // 副标题展示从一级环节到当前环节的逐级路径，如：设计—微处理器—高级处理器—AI芯片
  const pathParts = [profileNode.stage, profileNode.name];
  if (subpath) pathParts.push(...subpath.split(' > '));
  $('#drawerSubtitle').textContent = pathParts.join('—');
  // 切换环节后重置侧边栏筛选，避免上一次的省市区/环节条件套到新环节上
  COMPANY_FILTER_SCOPES.drawer.state = createCompanyFilterState();
  COMPANY_FILTER_SCOPES.drawer.optionsSource = '';
  COMPANY_FILTER_SCOPES.drawer.treeExpanded = { region: new Set(), node: new Set() };
  COMPANY_FILTER_SCOPES.drawer.advancedOpen = true;
  renderCompanyFilterBar('drawer');
  renderCompanyFilterChips('drawer');
  backdrop.hidden = false;
  document.body.classList.add('drawer-open');
  $('#drawerCompanyList').scrollTop = 0;
  renderDrawerCompanies();
}

// 侧边栏企业清单：与「上链企业清单」表格同一套展现规范（序号/名称/状态/关联节点/荣誉/电话/邮箱/成立日期/法人/注册资本/省市区）
function renderDrawerCompanyRow(company, index, nodeNames) {
  const maskedContact = !canViewFullContact();
  const honors = company.honors || [];
  // 单元格只展示一行：首个荣誉 + 剩余数量，全部内容见浮窗
  const honorChips = honors.slice(0, 1).map((honor) => `<span class="honor-chip" title="${escapeHtml(honor)}">${escapeHtml(honor)}</span>`);
  if (honors.length > 1) honorChips.push(renderPopoverTrigger(`+${honors.length - 1}`, '全部企业荣誉', honors));
  const statusTags = [
    `<span class="table-tag status">${escapeHtml(company.operatingStatus || '在营')}</span>`,
    company.listed === '是' ? '<span class="table-tag listed">已上市</span>' : '',
    company.stockCode ? `<span class="table-tag code">${escapeHtml(company.stockCode)}</span>` : ''
  ].join('');
  return `<tr><td class="cell-index">${String(index + 1).padStart(2, '0')}</td><td class="cell-company"><button class="company-name-link" type="button" data-company-key="${escapeHtml(company.displayName || company.name)}" title="查看企业详情">${escapeHtml(company.displayName || company.name)}</button><div class="company-name-tags">${statusTags}</div></td><td class="cell-center">${renderPopoverTrigger(`${nodeNames.length} 个`, '关联产业链节点', nodeNames)}</td><td><div class="table-honor">${honorChips.join('') || '<span class="cell-empty">—</span>'}</div></td><td>${renderContactCell(company.phones || [], { masked: maskedContact })}</td><td>${renderContactCell(company.emails || [], { masked: maskedContact })}</td><td class="cell-date">${escapeHtml(company.registeredDate || '—')}</td><td class="cell-legal">${escapeHtml(company.legalPerson || '—')}</td><td class="cell-capital">${escapeHtml(company.registeredCapital || '—')}</td><td class="cell-region" title="${escapeHtml(company.province || '')}">${escapeHtml(company.province || '—')}</td><td class="cell-region" title="${escapeHtml(company.city || '')}">${escapeHtml(company.city || '—')}</td><td class="cell-region" title="${escapeHtml(company.district || '')}">${escapeHtml(company.district || '—')}</td></tr>`;
}

function renderDrawerCompanies() {
  if (!currentNode) return;
  const companyRecords = getDrawerNodeRecords();
  const list = companyRecords.filter((company) => companyMatchesCompanyFilters(company, 'drawer'));
  const total = currentNode.companyNames?.length ?? companyRecords.length;
  const board = $('#drawerCompanyList');
  if (!list.length) {
    $('#drawerFilterResult').textContent = `显示 0 / ${total} 家`;
    board?.classList.remove('is-limited');
    $('#drawerCompanyList').innerHTML = '<div class="empty-state">没有符合当前筛选的企业<br/><small>可以清空筛选条件后再试。</small></div>';
    return;
  }
  // 企业可能同时挂在多个环节，与清单表格一致展示「N 个」关联节点
  const nodeMap = new Map();
  nodeCompanies.forEach((item) => {
    if (!nodeMap.has(item.name)) nodeMap.set(item.name, new Set());
    nodeMap.get(item.name).add(item.node);
  });
  const head = `<thead><tr><th class="col-index">序号</th><th class="col-company">企业名称</th><th class="col-nodes">关联节点</th><th class="col-honor">企业荣誉</th><th class="col-phone">联系电话</th><th class="col-email">联系邮箱</th><th class="col-date">成立日期</th><th class="col-legal">法定代表人</th><th class="col-capital">注册资本</th><th class="col-region">省份</th><th class="col-region">城市</th><th class="col-region">区县</th></tr></thead>`;
  // 角色权限：环节企业清单按角色设定的条数截断，剩余部分用遮罩引导开通
  const limit = window.WuduFrontPerms?.nodeCompanyLimit() || 0;
  const limited = limit > 0 && list.length > limit;
  const visibleList = limited ? list.slice(0, limit) : list;
  const body = visibleList.map((company, index) => renderDrawerCompanyRow(company, index, [...(nodeMap.get(company.name) || new Set())])).join('');
  const tableHtml = `<div class="company-table-scroll"><table class="company-table">${head}<tbody>${body}</tbody></table></div>`;
  $('#drawerFilterResult').textContent = limited
    ? `显示 ${limit} / ${list.length} 家（当前权益上限 ${limit} 家）`
    : `显示 ${list.length} / ${total} 家`;
  $('#drawerCompanyList').innerHTML = limited
    ? `${tableHtml}${renderListLimitMask(limit, list.length, '该环节')}`
    : tableHtml;
  // 受限时切换容器布局，让表格与遮罩上下排布、遮罩参与剩余高度分配
  board?.classList.toggle('is-limited', limited);
  window.WuduSyncExportEntryState?.();
}

/* 清单可见条数限制的遮罩层：盖住剩余区域，并给出开通引导话术与按钮 */
function renderListLimitMask(limit, total, scopeLabel = '当前产业链') {
  const remain = total - limit;
  return `<div class="list-limit-mask">
    <div class="list-limit-mask-inner">
      <span class="list-limit-icon" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10.5" width="16" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/></svg></span>
      <strong>仅展示前 ${limit} 家企业</strong>
      <p>${scopeLabel}还有 <b>${remain}</b> 家企业未展示。开通正式服务后，可查看完整企业清单、联系方式、企业详情与导出能力。</p>
      <div class="list-limit-actions">
        <button class="button primary" type="button" data-limit-upgrade>立即开通服务</button>
        <button class="button secondary" type="button" data-limit-consult>咨询顾问</button>
      </div>
      <small>已展示 ${limit} / ${total} 家</small>
    </div>
  </div>`;
}

// 遮罩层按钮：开通服务窗 / 在线咨询
document.addEventListener('click', (event) => {
  if (event.target.closest('[data-limit-upgrade]')) {
    event.preventDefault();
    window.WuduAuth?.openUpgrade('开通后可查看完整企业清单、联系方式、企业详情与导出能力。', currentIndustry || '');
    return;
  }
  if (event.target.closest('[data-limit-consult]')) {
    event.preventDefault();
    window.WuduAuth?.openOnlineConsult?.('企业清单开通咨询');
  }
});

function closeDrawer() {
  $('#drawerBackdrop').hidden = true;
  document.body.classList.remove('drawer-open');
  currentNode = null;
  currentNodePath = '';
}

function setView(view) {
  if (view === 'analysis') view = 'graph';
  // 角色权限：未开放产业图谱查看时，图谱主视图不允许进入
  if (view === 'graph' && !window.WuduFrontPerms?.has('fg-view')) {
    promptChainUpgrade('查看产业图谱');
    return;
  }
  // AI智能为收费用户专属：游客弹登录窗，注册用户弹开通服务窗
  if (view === 'ai' && !requireAiPermission('AI智能')) return;
  // 智能上链调试阶段：注册用户与会员用户可用，游客弹登录窗
  if (view === 'ai-chain' && !requireAiChainPermission()) return;
  const meta = viewMeta[view];
  if (!meta) return;
  window.dispatchEvent(new CustomEvent('wudu-view-change', { detail: { view } }));
  $$('.primary-nav-item').forEach((item) => item.classList.toggle('active', item.dataset.view === view));
  $$('.nav-dropdown-ai').forEach((item) => item.classList.toggle('active', view === 'ai' || view === 'ai-chain'));
  $$('[data-ai-subview]').forEach((item) => item.classList.toggle('active', item.dataset.aiSubview === view));
  $$('.view-panel').forEach((panel) => panel.classList.toggle('active', panel.dataset.panel === view));
  $('.main-content')?.scrollTo(0, 0);
  if (view === 'graph') setWorkbenchSection('graphSection');
  if (view !== 'company-detail') window.CompanyDetail?.close();
}

// 个人中心等外部模块需要复用视图切换（内嵌页面，非浮层）
window.WuduSetView = setView;

// 当前产业链：供 front-perms 判断「角色配置是否对该链生效」
window.WuduCurrentChain = () => currentIndustry || '';

// 个人中心「我的服务」的服务名即产业链名，但与图谱目录存在少量别名差异，
// 这里统一映射后再进入详情，避免出现点进去是空图谱的情况
const SERVICE_CHAIN_ALIASES = {
  '氢能产业': '氢能',
  '半导体材料': '半导体与集成电路',
  '储能产业': '储能',
  '商业航天': '航空航天'
};

function resolveServiceChainName(name) {
  const key = String(name || '').trim();
  if (SERVICE_CHAIN_ALIASES[key]) return SERVICE_CHAIN_ALIASES[key];
  const allNames = new Set([
    ...nationalIndustryEntries.map((entry) => entry.name),
    ...regionCatalog.flatMap((region) => region.industryEntries.map((entry) => entry.name))
  ]);
  if (allNames.has(key)) return key;
  return [...allNames].find((catalogName) => industryNameMatches(catalogName, key)) || key;
}

// 从个人中心服务跳转到对应产业链图谱详情（沿用首页产业链入口的完整流程）
// options.activeService 表示点击的是「服务中」项目：该链已开通，登记授权后不再弹开通窗
// 弹窗文案始终用服务原始名称（name），与列表里的服务名保持一致
window.WuduOpenChainDetail = function (name, options) {
  const opts = options || {};
  const chainName = resolveServiceChainName(name);
  if (opts.activeService) {
    window.WuduGrantServiceChain(name);
    window.WuduGrantServiceChain(chainName);
  }
  if (!enterChainDetail(chainName, name)) return false;
  searchDrilldown = null;
  currentIndustry = chainName;
  // 标题用服务原名，保证列表与详情名称一致；内部数据仍按 chainName 匹配
  currentChainDisplayName = name || '';
  chainSelectionActive = true;
  setChainSelectionMode(true);
  setView('graph');
  renderGraph();
  setWorkbenchSection('graphSection');
  return true;
};

/* ===================== 首页 ===================== */
// 首页产业标签统计：优先真实图谱明细，其次按链名确定性生成模拟统计
function getChainStats(name) {
  const entryProfile = industryProfiles[name] || (name === '集成电路' ? industryProfiles['半导体与集成电路'] : null);
  if (entryProfile) {
    return { nodeCount: entryProfile.nodeCount, companyCount: new Set(getProfileCompanyRecords(entryProfile).map((company) => company.name)).size };
  }
  return getChainCardMockStats(name);
}

function renderHomeChainChips() {
  $$('.home-industry-list').forEach((container) => {
    const system = container.dataset.system;
    container.innerHTML = nationalIndustryEntries
      .filter((entry) => entry.type === system)
      .map((entry) => {
        const stats = getChainStats(entry.name);
        // 限免标识：集成电路全员限免，其余链登录后可折叠预览，与图谱选择页口径一致
        const normalizedName = normalizeIndustryName(entry.name);
        const isFreeSample = FREE_CHAIN_NAMES.includes(normalizedName);
        return `<button class="home-industry-item" type="button" data-industry="${escapeHtml(entry.name)}"><strong>${escapeHtml(entry.name)}</strong>${isFreeSample ? '<em class="free-tag" title="当前账号可免费查看该产业链图谱">限免</em>' : ''}<span class="home-industry-stats">节点 ${stats.nodeCount.toLocaleString('zh-CN')} · 企业 ${stats.companyCount.toLocaleString('zh-CN')}</span></button>`;
      })
      .join('');
  });
  $$('.home-industry-item').forEach((chip) => chip.addEventListener('click', () => {
    if (!enterChainDetail(chip.dataset.industry)) return;
    currentIndustry = chip.dataset.industry;
    currentChainDisplayName = '';
    chainSelectionActive = true;
    setChainSelectionMode(true);
    setView('graph');
    renderGraph();
  }));
  // 产业大类：点击后进入图谱的产业链清单，并定位到该大类分组
  const categoryContainer = $('#homeCategoryChips');
  if (categoryContainer) {
    categoryContainer.innerHTML = industryCategoryGroups
      .map((category) => `<button class="home-category-chip" type="button" data-category="${escapeHtml(category.name)}"><b>${escapeHtml(category.name)}</b><small>${[...new Set(category.chains)].length} 条</small></button>`)
      .join('');
    $$('.home-category-chip', categoryContainer).forEach((chip) => chip.addEventListener('click', () => {
      setView('graph');
      chainSelectionActive = false;
      setChainSelectionMode(false);
      currentIndustry = '';
      currentChainDisplayName = '';
      $('#graphSearch').value = '';
      syncGraphSearchClear();
      chainFilterState.value = chip.dataset.category;
      renderGraph();
      selectChainFilterOption(chip.dataset.category);
      showToast(`已定位到「${chip.dataset.category}」分类下的产业链`);
    }));
  }
  $$('[data-goto]').forEach((button) => button.addEventListener('click', () => setView(button.dataset.goto)));
}

/* ===================== 企业详情跳转 ===================== */
const companyRecordIndex = new Map();
nodeCompanies.forEach((company) => {
  const key = company.displayName || company.name;
  if (key && !companyRecordIndex.has(key)) companyRecordIndex.set(key, company);
});

const companyDetailOrigin = { view: 'graph', node: '', path: '' };

function openCompanyDetailRecord(record, scope = '') {
  if (!record) { showToast('未找到该企业的演示样本'); return; }
  // 游客不可查看企业详情：弹登录窗引导注册
  if (getUserType() === 'visitor') {
    window.WuduAuth?.openLogin('企业详情为登录用户专属，请先登录后查看。');
    return;
  }
  // 折叠预览态：企业详情属深层信息，触发开通服务窗
  if (isChainPreviewMode()) {
    promptChainUpgrade('查看企业详情');
    return;
  }
  // 角色权限：环节清单看上链清单各自的「查看企业详情」
  const detailScope = scope || (document.body.classList.contains('drawer-open') ? 'drawer' : 'list');
  const detailPerm = detailScope === 'drawer' ? 'fg-node-detail' : 'fg-list-detail';
  if (!roleCan(detailPerm, 'fg-company-detail')) {
    promptChainUpgrade('查看企业详情');
    return;
  }
  if (!window.CompanyDetail) { showToast('企业详情模块未加载，请刷新后重试'); return; }
  // 点击访问过的企业计入搜索框「历史查看记录」，小字说明与企业名称联想结果保持一致
  const chainTag = record.node && record.node !== '暂未上链' ? '上链企业' : '未上链企业';
  recordSearchView('company', {
    name: record.name,
    path: companyHistorySubtext({ name: record.name, path: [chainTag, companyOperatingLabel(record), tidyCompanyAddress(record.registeredAddress)].filter(Boolean).join(' · ') })
  });
  const activePanel = $('.view-panel.active');
  const activeView = activePanel?.dataset.panel || 'graph';
  companyDetailOrigin.view = activeView === 'company-detail' ? 'graph' : activeView;
  companyDetailOrigin.node = currentNode?.name || '';
  companyDetailOrigin.path = currentNodePath || '';
  closeDrawer();
  setView('company-detail');
  window.CompanyDetail.open(record);
  $$('.primary-nav-item').forEach((item) => item.classList.toggle('active', item.dataset.view === 'graph'));
}

function openCompanyDetailByKey(key, scope = '') {
  if (!key) return;
  const record = companyRecordIndex.get(key) || nodeCompanies.find((company) => company.name === key);
  openCompanyDetailRecord(record, scope);
}

function closeCompanyDetail() {
  const originNode = companyDetailOrigin.node;
  const originPath = companyDetailOrigin.path;
  const originView = companyDetailOrigin.view === 'company-detail' ? 'graph' : companyDetailOrigin.view;
  setView(originView);
  if (originView === 'graph') {
    setWorkbenchSection('companySection');
    if (originNode) openDrawer(originNode, originPath);
  }
}

// 产业分析地图/下拉选择地区：再点一次同地区取消筛选
function selectAnalysisRegion(province) {
  // 角色权限：未开放产业分析操作权限时，不允许筛选或地图穿透
  if (!analysisOpAllowed()) {
    promptChainUpgrade('产业分析的地区筛选与地图穿透');
    return;
  }
  analysisRegionFilter = analysisRegionFilter === province ? '' : province;
  renderAnalysis(getProfile());
  showToast(analysisRegionFilter
    ? `已按「${analysisRegionFilter.replace(/省|市|壮族自治区|回族自治区|维吾尔自治区|自治区/g, '')}」筛选产业分析数据`
    : '已恢复查看全国上链企业分布');
}

function renderDistribution(companies = getVisibleCompanyRecords()) {
  const counts = new Map();
  companies.forEach((company) => counts.set(company.province, (counts.get(company.province) || 0) + 1));
  const currentDistribution = [...counts].sort(([, first], [, second]) => second - first);
  const max = Math.max(...currentDistribution.map(([, count]) => count), 1);
  if (!chinaMapProjection) renderChinaMapBase();
  // 排名跟随区域筛选：全国看各省排名，选中省份后看该省各市排名
  const rankGroups = new Map();
  const rankingTitle = $('#rankingTitle');
  if (analysisRegionFilter) {
    companies.forEach((company) => {
      if (company.province !== analysisRegionFilter) return;
      const city = company.city || analysisRegionFilter;
      rankGroups.set(city, (rankGroups.get(city) || 0) + 1);
    });
    if (rankingTitle) rankingTitle.textContent = '城市排名';
  } else {
    currentDistribution.forEach(([province, count]) => rankGroups.set(province, count));
    if (rankingTitle) rankingTitle.textContent = '省份排名';
  }
  const rankEntries = [...rankGroups].sort(([, first], [, second]) => second - first);
  const rankMax = Math.max(...rankEntries.map(([, count]) => count), 1);
  const rankStrip = (name) => analysisRegionFilter
    ? String(name).replace(/市|地区|自治州|盟/g, '')
    : String(name).replace(/省|市|壮族自治区|回族自治区|维吾尔自治区|自治区/g, '');
  $('#provinceTop10').innerHTML = rankEntries.length
    ? rankEntries.map(([name, count], index) => `<div class="metric-bar-row"><span><em>${String(index + 1).padStart(2, '0')}</em>${escapeHtml(rankStrip(name))}</span><i><b class="metric-bar-fill-${index % 4}" style="width:${Math.max(6, Math.round(count / rankMax * 100))}%"></b></i><strong>${count.toLocaleString('zh-CN')} 家</strong></div>`).join('')
    : '<div class="metric-empty">当前条件暂无链上企业</div>';
  // 散点按 SVG 实际绘制区域换算百分比，保证与省份图形对齐；容器暂无尺寸时退回 viewBox 百分比
  const mapVisual = $('.china-map-visual');
  const mapRect = mapVisual?.getBoundingClientRect();
  const MAP_VIEW = { width: 880, height: 640 };
  const mapScale = mapRect && mapRect.width && mapRect.height ? Math.min(mapRect.width / MAP_VIEW.width, mapRect.height / MAP_VIEW.height) : 0;
  const drawWidth = MAP_VIEW.width * mapScale;
  const drawHeight = MAP_VIEW.height * mapScale;
  const drawOffsetX = mapRect ? (mapRect.width - drawWidth) / 2 : 0;
  const drawOffsetY = mapRect ? (mapRect.height - drawHeight) / 2 : 0;
  $('#provinceMapPoints').innerHTML = currentDistribution.map(([province, count]) => {
    const coordinate = chinaProvinceCenters.get(province);
    const projected = coordinate && chinaMapProjection ? chinaMapProjection(coordinate) : null;
    const position = mapLocations[province];
    if (!projected && !position) return '';
    const ratio = count / max;
    const level = ratio >= .7 ? 4 : ratio >= .45 ? 3 : ratio >= .22 ? 2 : 1;
    const label = province.replace(/省|市|壮族自治区|回族自治区|维吾尔自治区|自治区/g, '');
    const diameter = 12 + Math.round(ratio * 13);
    const left = projected && mapScale ? (drawOffsetX + projected.x * mapScale) / mapRect.width * 100
      : projected ? projected.x / MAP_VIEW.width * 100
      : position[0] / 6;
    const top = projected && mapScale ? (drawOffsetY + projected.y * mapScale) / mapRect.height * 100
      : projected ? projected.y / MAP_VIEW.height * 100
      : position[1] / 4;
    return `<button class="province-map-point level-${level}" type="button" style="left:${left}%;top:${top}%" data-province="${escapeHtml(province)}" title="${escapeHtml(province)} ${count} 家上链企业" aria-label="${escapeHtml(province)} ${count} 家上链企业"><i style="width:${diameter}px;height:${diameter}px"></i><span>${escapeHtml(label)} <b>${count}</b></span></button>`;
  }).join('');
  $$('.province-map-point').forEach((point) => {
    point.classList.toggle('is-active', point.dataset.province === analysisRegionFilter);
    point.addEventListener('click', () => selectAnalysisRegion(point.dataset.province));
  });
}

// 窗口尺寸变化后重新按绘制区域对齐散点
let distributionResizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(distributionResizeTimer);
  distributionResizeTimer = setTimeout(() => {
    if ($('#provinceMapPoints')?.childElementCount) renderDistribution();
  }, 200);
});

function getActiveConversation() {
  return aiConversations.find((conversation) => conversation.id === activeConversationId) || aiConversations[0];
}

function getAiContextSnapshot() {
  const industry = currentIndustry || $('#industryName')?.value || '半导体与集成电路';
  const province = $('#provinceSelect')?.value || '不限';
  const region = regionCatalog.find((item) => item.province === province);
  const regionLabel = province === '不限' ? '全国 31 省市' : `${province}${region?.system ? ` · ${region.system}` : ''}`;
  const regionScopeLabel = getRegionScopeLabel();
  const activeFilters = [
    regionScopeLabel !== '不限' ? `区域：${regionScopeLabel}` : ''
  ].filter(Boolean);
  return `${industry} / ${regionLabel} / ${activeFilters.length ? activeFilters.join(' · ') : '全部企业'}`;
}

function renderChatMessage(role, text, think) {
  const isUser = role === 'user';
  const message = document.createElement('div');
  message.className = `chat-message ${role}`;
  // 思考过程折叠条（默认收起，点击展开查看全文）
  const thinkBlock = !isUser && think
    ? `<div class="think-block"><button type="button" class="think-toggle" aria-expanded="false"><span>思考过程</span><i class="think-caret" aria-hidden="true"></i></button><div class="think-content">${escapeHtml(think)}</div></div>`
    : '';
  message.innerHTML = isUser
    ? `<div class="message-body"><span class="message-meta">你 · 刚刚</span><p>${escapeHtml(text)}</p></div>`
    : `<div class="message-avatar">${icon('spark', 'ui-icon mini')}</div><div class="message-body"><span class="message-meta">产业研究助手 · 刚刚</span>${thinkBlock}<p>${text}</p><div class="message-actions"><button type="button" data-copy-message="${escapeHtml(text.replace(/<[^>]+>/g, ''))}">复制</button><button type="button" class="feedback-button">有帮助</button></div></div>`;
  return message;
}

function renderConversationList() {
  const list = $('#conversationList');
  if (!list) return;
  list.innerHTML = aiConversations.map((conversation) => {
    const latest = conversation.messages[conversation.messages.length - 1];
    const preview = String(latest?.text || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const messageCount = conversation.messages.filter((message) => message.role === 'user').length;
    const isActive = conversation.id === activeConversationId;
    return `<button class="conversation-item ${isActive ? 'active' : ''}" type="button" data-conversation-id="${escapeHtml(conversation.id)}" aria-current="${isActive ? 'true' : 'false'}"><span class="conversation-item-icon">${icon('layers', 'ui-icon mini')}</span><span class="conversation-item-copy"><strong>${escapeHtml(conversation.title)}</strong><small>${escapeHtml(conversation.context)}</small><em>${messageCount ? `${messageCount} 条提问` : '尚未提问'} · ${escapeHtml(conversation.updated)}</em><span class="conversation-item-preview">${escapeHtml(preview)}</span></span></button>`;
  }).join('');
  $$('.conversation-item', list).forEach((button) => button.addEventListener('click', () => switchConversation(button.dataset.conversationId)));
}

function renderActiveConversation() {
  const conversation = getActiveConversation();
  const messages = $('#chatMessages');
  if (!conversation || !messages) return;
  messages.replaceChildren(...conversation.messages.map(({ role, text, think }) => renderChatMessage(role, text, think)));
  messages.scrollTop = messages.scrollHeight;
  const contextLabel = $('#chatContextLabel');
  if (contextLabel) contextLabel.textContent = `当前上下文：${conversation.context}`;
  $$('[data-copy-message]', messages).forEach((button) => button.addEventListener('click', () => showToast('回答内容已复制')));
}

function switchConversation(id) {
  if (!aiConversations.some((conversation) => conversation.id === id)) return;
  activeConversationId = id;
  renderConversationList();
  renderActiveConversation();
  $('#chatInput')?.focus();
}

function createConversation() {
  const id = `conversation-${Date.now()}`;
  aiConversations.unshift({
    id,
    title: '新对话',
    industry: currentIndustry || '半导体与集成电路',
    context: getAiContextSnapshot(),
    updated: '刚刚',
    messages: [{ role: 'assistant', text: '你好，这是一个新的产业研究对话。你可以从区域分布、核心环节或代表企业开始提问。' }]
  });
  activeConversationId = id;
  renderConversationList();
  renderActiveConversation();
  $('#chatInput')?.focus();
}

function getConversationTitle(question) {
  const title = question.replace(/[？?。！!，,：:；;\s]+/g, ' ').trim();
  return title.length > 18 ? `${title.slice(0, 18)}…` : title || '新对话';
}

function appendChatMessage(role, text) {
  const conversation = getActiveConversation();
  if (!conversation) return;
  conversation.messages.push({ role, text });
  conversation.updated = '刚刚';
  if (role === 'user' && conversation.title === '新对话') conversation.title = getConversationTitle(text);
  renderConversationList();
  renderActiveConversation();
}

function generateAnswer(question, conversation = getActiveConversation()) {
  const normalized = question.toLowerCase();
  const profile = conversation?.industry
    ? industryProfiles[conversation.industry] || Object.entries(industryProfiles).find(([name]) => industryNameMatches(name, conversation.industry))?.[1]
    : getProfile();
  if (!profile) return '<strong>当前产业：</strong>该产业目前只有官方体系命名，尚未接入产业链明细和代表企业数据。可以先返回产业图谱调整筛选范围。';
  const firstNodes = profile.stages.flatMap((stage) => stage.nodes).slice(0, 2).map((node) => node.name).join('”和“');
  if (normalized.includes('省') || normalized.includes('分布') || normalized.includes('集中')) return '<strong>地区判断：</strong>半导体与集成电路附件提供了省市官方产业体系，但代表企业记录没有注册省份字段，因此页面不会将企业样本虚构到具体省份。你可以通过省份和官方体系筛选相关产业链口径，再结合企业主体信息进行核验。';
  if (normalized.includes('补链') || normalized.includes('空白') || normalized.includes('机会')) return `<strong>建议优先关注：</strong>${profile.stages.filter((stage) => stage.nodes.some((node) => node.coreCount > 0)).slice(0, 3).map((stage) => stage.title).join('、')}等环节均有附件记录。没有核心标记的细分项应作为待核验线索，适合补充产品、技术和交付证据。`;
  if (normalized.includes('证据') || normalized.includes('复核')) return '<strong>证据判断：</strong>当前页面展示的是附件中的产业链层级和代表企业样本。正式上链仍需核验企业主体、产品能力、产业角色及相应的公开证据，附件中的代表企业不能直接等同于已完成上链。';
  if (normalized.includes('企业') || normalized.includes('名单')) return `<strong>可以这样查：</strong>在产业图谱中点击“${firstNodes}”等环节，右侧会打开代表企业清单。清单支持企业名称、未标注省份、企业类型和证据强度筛选。`;
  return `我已结合当前“${conversation?.context || `${profile.title} · 全国`}”进行判断。你可以继续问我区域产业体系、链上企业、层级节点或证据核验问题。`;
}

// 会话历史转纯文本（去掉 HTML 标记），供扣子上下文使用
function conversationHistoryForAi(conversation) {
  return conversation.messages
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .slice(-12)
    .map((message) => ({ role: message.role, content: String(message.text || '').replace(/<[^>]+>/g, '').trim() }))
    .filter((message) => message.content);
}

function sendChat() {
  const input = $('#chatInput');
  const question = input.value.trim();
  if (!question || sendChat.busy) return;
  input.value = '';
  const conversation = getActiveConversation();
  if (!conversation) return;
  if (conversation.title === '新对话') conversation.title = getConversationTitle(question);
  conversation.messages.push({ role: 'user', text: question });
  conversation.updated = '刚刚';
  renderConversationList();
  // 用户消息立即上屏，不等回复完成
  renderActiveConversation();

  const messages = $('#chatMessages');
  // 流式回答：气泡先上屏（思考中占位），增量更新；失败回落规则回答
  const pending = { role: 'assistant', text: '', pending: true };
  conversation.messages.push(pending);
  const pendingNode = renderChatMessage('assistant', '正在思考…');
  pendingNode.classList.add('is-pending');
  if (messages) {
    messages.appendChild(pendingNode);
    messages.scrollTop = messages.scrollHeight;
  }

  const finishPending = (text) => {
    pending.text = text;
    delete pending.pending;
    conversation.updated = '刚刚';
    renderConversationList();
    renderActiveConversation();
  };

  const fallback = () => {
    if (messages) pendingNode.remove();
    delete pending.think;
    finishPending(generateAnswer(question, conversation));
  };

  if (!window.CozeChat?.configured()) {
    fallback();
    return;
  }

  sendChat.busy = true;
  // 续接同一扣子会话（conversationId），保证与扣子 UI 内多轮对话上下文一致
  window.CozeChat.stream(conversationHistoryForAi(conversation), {
    // 深度思考模型：思考中在气泡内展开"思考过程"区块，全文实时滚动展示
    onThink: (think) => {
      pending.think = String(think);
      const body = pendingNode.querySelector('.message-body');
      if (!body) return;
      let block = body.querySelector('.think-block');
      if (!block) {
        body.querySelector('p').insertAdjacentHTML('beforebegin',
          '<div class="think-block is-open"><button type="button" class="think-toggle" aria-expanded="true"><span>思考过程</span><i class="think-caret" aria-hidden="true"></i></button><div class="think-content"></div></div>');
        block = body.querySelector('.think-block');
      }
      const content = block.querySelector('.think-content');
      content.textContent = pending.think;
      content.scrollTop = content.scrollHeight;
      if (messages) messages.scrollTop = messages.scrollHeight;
    },
    onDelta: (fullText) => {
      // 正式回答开始：折叠思考过程，正文展示结果
      const block = pendingNode.querySelector('.think-block');
      if (block) {
        block.classList.remove('is-open');
        block.querySelector('.think-toggle')?.setAttribute('aria-expanded', 'false');
      }
      const body = pendingNode.querySelector('.message-body p');
      if (body) body.innerHTML = window.CozeChat.format(fullText);
      if (messages) messages.scrollTop = messages.scrollHeight;
    }
  }, conversation.cozeId || '')
    // 完成后把 Markdown 转为 HTML 存入会话，重渲染时格式不丢；保存扣子会话 ID 供后续续接
    .then((result) => {
      if (result.conversationId) conversation.cozeId = result.conversationId;
      finishPending(window.CozeChat.format(result.text));
    })
    .catch((error) => {
      // 扣子会话可能失效，清掉 ID 让下次重新建会话
      delete conversation.cozeId;
      console.warn('[Coze] 对话失败，回落本地回答：', error);
      fallback();
    })
    .finally(() => {
      sendChat.busy = false;
    });
}

function clearActiveConversation() {
  const conversation = getActiveConversation();
  if (!conversation) return;
  conversation.messages = [{ role: 'assistant', text: '对话已清空。你可以继续询问半导体与集成电路的企业、节点、区域产业体系和证据情况。' }];
  delete conversation.cozeId;
  conversation.updated = '刚刚';
  renderConversationList();
  renderActiveConversation();
}


function setWorkbenchSection(sectionId) {
  if (!chainSelectionActive) return;
  // 折叠预览态：产业分析 / 上链企业清单等深层内容不可查看，触发开通服务窗
  if (sectionId !== 'graphSection' && isChainPreviewMode()) {
    promptChainUpgrade();
    return;
  }
  // 角色权限：未开放的页签不允许进入，改为引导开通
  const permOfSection = { analysisSection: 'fg-analysis', companySection: 'fg-company-list' };
  if (permOfSection[sectionId] && !window.WuduFrontPerms?.has(permOfSection[sectionId])) {
    promptChainUpgrade(permOfSection[sectionId] === 'fg-analysis' ? '查看产业分析' : '查看上链企业清单');
    return;
  }
  const target = document.getElementById(sectionId);
  if (!target) return;
  $$('.workbench-tab').forEach((tab) => {
    const isActive = tab.dataset.section === sectionId;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });
  $$('.workbench-section').forEach((section) => section.classList.toggle('active', section.id === sectionId));
  // 分析分栏从隐藏变为可见时，容器尺寸才有意义，需重新渲染地图散点与图表尺寸
  if (sectionId === 'analysisSection') {
    renderDistribution();
    renderAnalysis(getProfile());
    // 每次进入产业分析都按角色权限刷新筛选入口的可操作态
    syncFilterPermissionVisibility();
  }
}

// 图谱按“看图软件”方式平移：按住鼠标左键拖动即可左右/上下浏览，拖动后不触发节点点击。
function enableGraphPan() {
  const map = $('#chainMap');
  if (!map) return;
  const THRESHOLD = 4;
  let panning = false;
  let moved = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let startLeft = 0;
  let startTop = 0;

  const finish = () => {
    if (!panning) return;
    panning = false;
    map.classList.remove('is-panning');
    if (pointerId !== null && map.hasPointerCapture?.(pointerId)) map.releasePointerCapture(pointerId);
    pointerId = null;
    window.setTimeout(() => { moved = false; }, 60);
  };

  map.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.pointerType === 'touch') return;
    if (event.target.closest('input, select, textarea, a')) return;
    panning = true;
    moved = false;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    startLeft = map.scrollLeft;
    startTop = map.scrollTop;
  });

  map.addEventListener('pointermove', (event) => {
    if (!panning || event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (!moved && Math.abs(dx) + Math.abs(dy) < THRESHOLD) return;
    if (!moved) {
      moved = true;
      map.classList.add('is-panning');
      // 只在真正开始拖动后才捕获指针，否则会把普通点击的目标改到画布上
      if (map.setPointerCapture) map.setPointerCapture(event.pointerId);
    }
    map.scrollLeft = startLeft - dx;
    map.scrollTop = startTop - dy;
  });

  ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach((type) => {
    map.addEventListener(type, finish);
    window.addEventListener(type, finish);
  });

  // 拖动结束后拦截这次点击，避免误打开企业清单抽屉
  map.addEventListener('click', (event) => {
    if (!moved) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  map.addEventListener('dragstart', (event) => event.preventDefault());
}

function setGraphFullscreen(isFullscreen) {
  const graphBoard = $('.graph-board');
  const filters = $('#advancedFilters');
  const normalSlot = $('#companyFilterSlot');
  const fullscreenSlot = $('#fullscreenFilterSlot');
  if (!graphBoard) return;
  graphBoard.classList.toggle('fullscreen-map', isFullscreen);
  document.body.classList.toggle('fullscreen-open', isFullscreen);
  const fullscreenButton = $('#fullscreenButton');
  if (fullscreenButton) {
    const use = fullscreenButton.querySelector('use');
    if (use) use.setAttribute('href', isFullscreen ? '#icon-minimize' : '#icon-maximize');
    fullscreenButton.setAttribute('aria-label', isFullscreen ? '退出全屏' : '全屏查看');
    fullscreenButton.setAttribute('title', isFullscreen ? '退出全屏' : '全屏查看');
  }
  if (filters && normalSlot && fullscreenSlot) (isFullscreen ? fullscreenSlot : normalSlot).append(filters);
  // 全屏切换会改变画布可视尺寸，下一帧重算鸟瞰图缩放与视口框
  window.requestAnimationFrame(() => window.WuduMinimap?.refresh());
}

// 恢复图谱默认视图：退出全屏、清空环节搜索、展开全部分支、画布回到初始位置、鸟瞰图展开
function resetGraphView() {
  if ($('.graph-board')?.classList.contains('fullscreen-map')) setGraphFullscreen(false);
  const nodeSearch = $('#nodeSearchInput');
  if (nodeSearch) nodeSearch.value = '';
  applyGraphNodeHighlight();
  $$('#chainMap .stage-column').forEach((column) => setStageExpanded(column, true));
  window.WuduMinimap?.resetView();
  window.WuduMinimap?.setCollapsed(false);
  window.requestAnimationFrame(() => window.WuduMinimap?.refresh());
}

function initCellPopovers() {
  const popover = document.createElement('div');
  popover.className = 'cell-popover';
  popover.hidden = true;
  document.body.appendChild(popover);
  // 离开触发点后留 0.3s 缓冲，方便鼠标移入浮窗继续查看/复制内容
  const HIDE_DELAY = 300;
  let hideTimer = 0;
  let activeTrigger = null;
  const hide = () => {
    popover.hidden = true;
    activeTrigger = null;
  };
  const scheduleHide = () => {
    clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hide, HIDE_DELAY);
  };
  const show = (trigger) => {
    const items = String(trigger.dataset.popoverItems || '').split('|').filter(Boolean);
    let links = [];
    try { links = JSON.parse(trigger.dataset.popoverLinks || '[]'); } catch (error) { links = []; }
    if (!Array.isArray(links)) links = [];
    let groups = [];
    try { groups = JSON.parse(trigger.dataset.popoverGroups || '[]'); } catch (error) { groups = []; }
    if (!Array.isArray(groups)) groups = [];
    if (!items.length && !groups.length) return;
    const renderLinkItem = (label, link) => {
      const clickable = Boolean(link && link.chain && link.node);
      const attrs = clickable
        ? ` class="is-link" role="button" tabindex="0" title="点击进入对应产业链图谱并展开该环节" data-popover-chain="${escapeHtml(link.chain)}" data-popover-node="${escapeHtml(link.node)}" data-popover-subpath="${escapeHtml(link.subpath || '')}"`
        : '';
      const arrow = clickable ? '<svg class="ui-icon mini cell-popover-arrow"><use href="#icon-arrow-right"></use></svg>' : '';
      return `<li${attrs}>${escapeHtml(label)}${arrow}</li>`;
    };
    // 上链结果浮窗：左侧为产业链列表（默认选中第一条，名称过长省略），右侧展示所选产业链全称与其下企业上链环节（可滚动）
    const renderGroupTabs = () => {
      const chains = groups.map((group, index) => `<button class="cell-popover-chain${index === 0 ? ' is-active' : ''}" type="button" role="tab" aria-selected="${index === 0 ? 'true' : 'false'}" title="${escapeHtml(group.chain || '')}" data-popover-tab="${index}"><span class="cell-popover-chain-name">${escapeHtml(group.chain || '')}</span><small>${(group.items || []).length}</small></button>`).join('');
      const panels = groups.map((group, index) => `<div class="cell-popover-panel" role="tabpanel" data-popover-panel="${index}"${index === 0 ? '' : ' hidden'}><div class="cell-popover-detail-head"><b>${escapeHtml(group.chain || '')}</b><button class="cell-popover-jump" type="button" data-popover-jump-chain="${escapeHtml(group.chain || '')}" title="进入该产业链图谱查看完整图谱"><span>查看图谱</span><svg class="ui-icon mini"><use href="#icon-arrow-right"></use></svg></button></div><div class="cell-popover-node-list"><ul>${(group.items || []).map((item) => renderLinkItem(item.label, item)).join('')}</ul></div></div>`).join('');
      return `<div class="cell-popover-split"><div class="cell-popover-chains" role="tablist">${chains}</div><div class="cell-popover-detail"><div class="cell-popover-panels">${panels}</div><div class="cell-popover-scrollhint" hidden></div></div></div>`;
    };
    const bodyHtml = groups.length
      ? renderGroupTabs()
      : `<ul>${items.map((item, index) => renderLinkItem(item, links[index])).join('')}</ul>`;
    popover.innerHTML = `<strong>${escapeHtml(trigger.dataset.popoverTitle || '')}</strong>${bodyHtml}`;
    // 宽浮窗：用于较长文本（如企业所在环节的完整路径），换行显示并限制高度、内部可滚动
    popover.classList.toggle('is-wide', trigger.dataset.popoverWide === 'true');
    // 分组浮窗：高度由内部环节列表滚动承担，浮窗本身不滚动，避免标签栏被滚走
    popover.classList.toggle('is-grouped', groups.length > 0);
    popover.hidden = false;
    activeTrigger = trigger;
    updateScrollHint();
    position();
  };
  // 当前产业链下环节超出列表高度时，在浮窗底部提示可继续滚动查看
  const updateScrollHint = () => {
    const hint = popover.querySelector('.cell-popover-scrollhint');
    if (!hint) return;
    const panel = popover.querySelector('.cell-popover-panel:not([hidden])');
    const list = panel ? panel.querySelector('.cell-popover-node-list') : null;
    const overflow = Boolean(list && list.scrollHeight > list.clientHeight + 1);
    hint.hidden = !overflow;
    if (overflow) hint.textContent = `共 ${list.querySelectorAll('li').length} 个环节，上下滚动查看全部`;
  };
  // 浮窗定位：优先显示在触发点下方，空间不足时翻到上方
  const position = () => {
    if (!activeTrigger) return;
    const rect = activeTrigger.getBoundingClientRect();
    const box = popover.getBoundingClientRect();
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - box.width - 8);
    let top = rect.bottom + 6;
    if (top + box.height > window.innerHeight - 8) top = rect.top - box.height - 6;
    popover.style.left = `${left}px`;
    popover.style.top = `${Math.max(8, top)}px`;
  };
  // 点击浮窗里的环节路径：跳转至对应产业链图谱并展开该环节的企业清单抽屉
  // 与关键词查询结果中点击环节走同一跳转逻辑
  const activatePopoverLink = (node) => {
    const chainName = node.dataset.popoverChain;
    const nodeName = node.dataset.popoverNode;
    const subpath = node.dataset.popoverSubpath || '';
    if (!chainName || !nodeName) return;
    hide();
    jumpToChainNode(chainName, nodeName, subpath, { fromHistory: true });
  };
  popover.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    // 切换产业链标签：显示对应产业链下企业所在环节，其余面板收起
    const tab = event.target.closest('[data-popover-tab]');
    if (tab) {
      event.preventDefault();
      event.stopPropagation();
      const index = tab.dataset.popoverTab;
      $$('[data-popover-tab]', popover).forEach((item) => {
        const active = item.dataset.popoverTab === index;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      $$('[data-popover-panel]', popover).forEach((panel) => {
        panel.hidden = panel.dataset.popoverPanel !== index;
      });
      updateScrollHint();
      position();
      return;
    }
    const link = event.target.closest('[data-popover-chain]');
    // 进入所选产业链图谱（不展开具体环节抽屉）
    const jump = event.target.closest('[data-popover-jump-chain]');
    if (jump) {
      event.preventDefault();
      event.stopPropagation();
      const chainName = jump.dataset.popoverJumpChain;
      if (!chainName || !enterChainDetail(chainName)) return;
      hide();
      searchDrilldown = null;
      currentIndustry = chainName;
      currentChainDisplayName = '';
      chainSelectionActive = true;
      setChainSelectionMode(true);
      setView('graph');
      renderGraph();
      setWorkbenchSection('graphSection');
      return;
    }
    if (!link) return;
    event.preventDefault();
    event.stopPropagation();
    activatePopoverLink(link);
  });
  popover.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const link = event.target instanceof Element ? event.target.closest('[data-popover-chain]') : null;
    if (!link) return;
    event.preventDefault();
    event.stopPropagation();
    activatePopoverLink(link);
  });
  const isInside = (node) => Boolean(node && node.closest && node.closest('[data-popover-items], .cell-popover'));
  document.addEventListener('mouseover', (event) => {
    // 进入浮窗本身：取消隐藏，窗口保持打开
    if (event.target.closest && event.target.closest('.cell-popover')) {
      clearTimeout(hideTimer);
      return;
    }
    const trigger = event.target.closest('[data-popover-items]');
    if (!trigger) return;
    clearTimeout(hideTimer);
    if (trigger !== activeTrigger) show(trigger);
  });
  document.addEventListener('mouseout', (event) => {
    if (!isInside(event.target)) return;
    // 在两个触发点/浮窗之间移动时不隐藏，交给目标上的 mouseover 接管
    if (isInside(event.relatedTarget)) return;
    scheduleHide();
  });
  document.addEventListener('focusin', (event) => {
    const trigger = event.target.closest('[data-popover-items]');
    if (trigger) {
      clearTimeout(hideTimer);
      if (trigger !== activeTrigger) show(trigger);
    }
  });
  document.addEventListener('focusout', (event) => {
    if (event.target.closest('[data-popover-items]')) scheduleHide();
  });
  // 页面滚动、缩放会让浮窗错位，直接收起；
  // 但在浮窗内部滚动（查看较长的环节路径列表）不算页面滚动，不能收起浮窗
  window.addEventListener('scroll', (event) => {
    const target = event.target;
    if (target === popover || (target && target.closest && target.closest('.cell-popover'))) return;
    clearTimeout(hideTimer);
    hide();
  }, true);
  window.addEventListener('resize', () => {
    clearTimeout(hideTimer);
    hide();
  });
}

function init() {
  setSelectOptions($('#provinceSelect'), [['不限', '不限', '全部省市'], ...regionCatalog.map((item) => [item.province, item.province, item.system])]);
  setSelectOptions($('#industryName'), [['不限', '不限']]);
  populateIndustryNameOptions(false);
  initializeRegionScopePicker();
  renderGraph();
  // 首屏按当前角色能力定一次筛选栏/筛选项可见性与页签可用态
  syncFilterPermissionVisibility();
  syncWorkbenchTabPermission();
  // 点击顶部导航“产业图谱”：始终先进入产业链选择页（而非上次查看的链），
  // 让用户看到图谱已覆盖的产业链全貌；点具体链后再进入图谱详情
  // 仅绑定视图类导航（data-view）；外链（产业资讯）与下拉菜单（更多产品/更多服务）不参与视图切换
  $$('.primary-nav-item[data-view]').forEach((item) => item.addEventListener('click', () => {
    if (item.dataset.view === 'graph') {
      showChainPicker();
      setView('graph');
      return;
    }
    setView(item.dataset.view);
  }));
  // 登录 / 退出 / 会员类型变化：按新的用户权限重置产业链范围，并回到产业链选择页
  document.addEventListener('wudu-auth-change', () => {
    closeDrawer();
    // 登录 / 退出 / 角色变化后重新核对筛选能力，避免沿用上一个角色的可见性
    syncFilterPermissionVisibility();
    syncWorkbenchTabPermission();
    // 登录/开通/退出后尽量停留在当前页面：当前链仍可见时保持详情（如付款后立即解锁完整图谱），
    // 仅当当前链不再可见（如退出登录后非限免链）才回到产业链选择页
    if (currentIndustry && chainAllowed(currentIndustry)) {
      renderGraph();
      if ($('.view-panel.active')?.dataset.panel === 'graph') setWorkbenchSection('graphSection');
      return;
    }
    const scope = getChainScope();
    if (scope.chain) {
      if (currentIndustry && !chainAllowed(currentIndustry)) currentIndustry = scope.chain;
      if (!currentIndustry) currentIndustry = scope.chain;
    }
    chainSelectionActive = false;
    setChainSelectionMode(false);
    currentChainDisplayName = '';
    renderGraph();
    if ($('.view-panel.active')?.dataset.panel === 'graph') setWorkbenchSection('graphSection');
  });
  $$('.workbench-tab').forEach((tab) => {
    tab.setAttribute('aria-selected', String(tab.classList.contains('active')));
    tab.addEventListener('click', () => setWorkbenchSection(tab.dataset.section));
  });
  $('#graphSearchButton').addEventListener('click', runGraphSearch);
  // 查询按钮：点击时若联想浮窗开着，先关闭再执行查询
  $('#graphSearchButton').addEventListener('mousedown', (event) => { event.preventDefault(); });
  $('#graphSearch').addEventListener('keydown', (event) => { if (event.key === 'Enter' && !(searchAssistPanel && !searchAssistPanel.hidden && searchAssistActive >= 0)) runGraphSearch(); });
  $('#graphSearch').addEventListener('input', syncGraphSearchClear);
  // 搜索框联想浮窗：获得焦点展示历史搜索关键词与查看记录，输入关键词实时联想产业图谱 / 产业环节
  initSearchAssist();
  bindSearchAssist($('#graphSearch'), runGraphSearch);
  // 图谱详情的环节搜索：输入即高亮命中环节，回车滚动定位到首个命中
  $('#nodeSearchInput')?.addEventListener('input', applyGraphNodeHighlight);
  $('#nodeSearchInput')?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      nodeSearchScrollPending = true;
      applyGraphNodeHighlight();
    }
  });
  $('#clearNodeSearch')?.addEventListener('click', () => {
    $('#nodeSearchInput').value = '';
    applyGraphNodeHighlight();
    $('#nodeSearchInput').focus();
  });
  $('#clearGraphSearch').addEventListener('click', () => {
    $('#graphSearch').value = '';
    syncGraphSearchClear();
    renderGraph();
    $('#graphSearch').focus();
  });
  syncGraphSearchClear();
  renderHomeChainChips();
  // 核心能力横向手风琴：默认第一项展开，鼠标悬浮/点击切换展开列
  const homeCapabilityList = $('#homeCapabilityList');
  if (homeCapabilityList) {
    const activateCapRow = (row) => {
      if (row.classList.contains('is-active')) return;
      $$('.home-cap-col', homeCapabilityList).forEach((el) => el.classList.toggle('is-active', el === row));
    };
    $$('.home-cap-col', homeCapabilityList).forEach((row) => {
      row.addEventListener('mouseenter', () => activateCapRow(row));
      row.addEventListener('click', () => activateCapRow(row));
    });
  }
  ['#regionScope'].forEach((selector) => $(selector)?.addEventListener('change', () => { syncAdvancedOptionGroup($(selector)); applyGraphFilters(); }));
  $('#changeChainButton').addEventListener('click', () => { showChainPicker(); showToast('请选择要查看的产业链'); });
  $('#fullscreenButton').addEventListener('click', () => setGraphFullscreen(!$('.graph-board').classList.contains('fullscreen-map')));
  $('#resetGraphViewButton')?.addEventListener('click', resetGraphView);
  $('#analysisRegionFilter')?.addEventListener('change', (event) => {
    analysisRegionFilter = event.target.value;
    renderAnalysis(getProfile());
  });
  $('#closeDrawer').addEventListener('click', closeDrawer);
  $('#drawerBackdrop').addEventListener('click', (event) => { if (event.target === $('#drawerBackdrop')) closeDrawer(); });
  $('#drawerExportButton').addEventListener('click', () => exportCompanyTable('drawer'));
  ['#drawerCompanyList', '#onchainCompanyList'].forEach((selector) => {
    $(selector)?.addEventListener('click', (event) => {
      const nameLink = event.target.closest('[data-company-key]');
      if (!nameLink) return;
      event.preventDefault();
      // 抽屉里的企业详情走环节清单权限，名单页走清单页权限
      openCompanyDetailByKey(nameLink.dataset.companyKey, selector === '#drawerCompanyList' ? 'drawer' : 'list');
    });
  });
  $('#companyDetailBack')?.addEventListener('click', closeCompanyDetail);
  $('#sendChatButton').addEventListener('click', sendChat);
  // 思考过程折叠条：事件委托（会话重渲染后依然有效）
  $('#chatMessages').addEventListener('click', (event) => {
    const toggle = event.target.closest('.think-toggle');
    if (!toggle) return;
    const block = toggle.closest('.think-block');
    const open = block.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  $('#chatInput').addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendChat(); } });
  $$('.topic-button').forEach((button) => button.addEventListener('click', () => { $('#chatInput').value = button.dataset.prompt; sendChat(); }));
  $('#clearChatButton').addEventListener('click', clearActiveConversation);
  $('#newConversationButton').addEventListener('click', createConversation);
  const homeQueryInput = $('#homeQueryInput');
  // 首页检索框：跳转产业图谱并按关键词检索产业链
  const submitHomeQuery = () => {
    const text = homeQueryInput.value.trim();
    if (!text) { showToast('请输入检索关键词'); homeQueryInput.focus(); return; }
    closeSearchSuggestPanel();
    setView('graph');
    $('#graphSearch').value = text;
    syncGraphSearchClear();
    homeQueryInput.value = '';
    runGraphSearch();
  };
  $('#homeQuerySend').addEventListener('click', submitHomeQuery);
  homeQueryInput.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submitHomeQuery(); } });
  // 首页检索框同样支持联想浮窗：焦点展示历史、输入实时联想
  bindSearchAssist(homeQueryInput, submitHomeQuery);
  // 切换视图 / 打开抽屉等场景关掉浮窗，避免浮窗停留在旧位置
  window.addEventListener('wudu-view-change', closeSearchSuggestPanel);
  // 热门搜索：点击后填入关键词并直接执行全景检索
  $$('.home-hot-chip').forEach((chip) => chip.addEventListener('click', () => {
    homeQueryInput.value = chip.dataset.hotQuery || chip.textContent.trim();
    submitHomeQuery();
  }));
  // 后台「首页管理」配置的热门搜索词：存在配置时替换首页热词并重新绑定
  const adminHotSearch = readAdminHotSearchConfig();
  if (adminHotSearch.length) {
    const wrap = $('.home-hot-search');
    if (wrap) {
      wrap.innerHTML = '<span class="home-hot-label">热门搜索：</span>' + adminHotSearch.map((word) => `<button type="button" class="home-hot-chip" data-hot-query="${escapeHtml(word)}">${escapeHtml(word)}</button>`).join('');
      $$('.home-hot-chip', wrap).forEach((chip) => chip.addEventListener('click', () => {
        homeQueryInput.value = chip.dataset.hotQuery || chip.textContent.trim();
        submitHomeQuery();
      }));
    }
  }
  // 与右侧悬浮「在线咨询」打开同一个客服页面
  $('#solutionContactButton').addEventListener('click', () => {
    if (window.WuduAuth && typeof window.WuduAuth.openOnlineConsult === 'function') {
      window.WuduAuth.openOnlineConsult();
    }
  });
  $('#solutionArchButton').addEventListener('click', () => { document.getElementById('solutionArchSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  /* 解决方案页滚动入场动效：进入视口后为所在章节加 in-view，触发卡片/架构层错峰浮现 */
  const solutionViewEl = $('#solutionView');
  if (solutionViewEl && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add('in-view');
      });
    }, { threshold: 0.12 });
    solutionViewEl.querySelectorAll('.solution-section').forEach((sec) => revealObserver.observe(sec));
  }
  enhanceCustomSelects();
  enableGraphPan();
  initCellPopovers();
  initCompanyFilters();
  $('#exportCompanyTable')?.addEventListener('click', () => exportCompanyTable('list'));
  syncExportEntryState();
  ['#regionScope'].forEach((selector) => syncAdvancedOptionGroup($(selector)));
  renderConversationList();
  renderActiveConversation();
}

init();
