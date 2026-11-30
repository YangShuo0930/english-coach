/* 英语教练 · 学习内容数据 */

// 默认风景照（来自 Windows 自带壁纸，可在「设置」里换成自己的照片）
const PHOTOS = ['icon.png'];

// 每周的视频和每日安排在 weekly.js 里

const WEEKS = [
  { n: 1, start: '2026-01-01', end: '2035-12-31', theme: 'Practice\nEvery Day', input: '每天精听一个视频', output: '复述 + 和 Claude 对话' }
];

const STEPS = [
  { t: '看视频', icon: 'play', d: '第一遍不开字幕抓大意，第二遍开字幕。记住 3 个要点就够了。', go: 'videos', btn: '去看视频' },
  { t: '记下不会的', icon: 'bookmark', d: '用「精听」一句一句过原声：听不懂就再放一遍、放慢，实在不行再看字幕；还是不懂的点「存为难句」，再发给 Claude。', go: 'listen', btn: '去精听' },
  { t: 'Claude 教你', icon: 'message', d: '在 Claude 对话里学意思和用法，再自己造 1 句。', go: null, btn: '在 Claude 里完成' },
  { t: '复述', icon: 'repeat', d: '合上字幕，用自己的话说 1–2 分钟。先录音，再发给 Claude。', go: 'recorder', btn: '去录音' },
  { t: '对话', icon: 'users', d: '和 Claude 对话：视频内容 → 你自己的经历和看法。', go: null, btn: '在 Claude 里完成' },
  { t: '复盘', icon: 'clipboard', d: '写复盘卡：3 个好表达 + 2 句改好的句子 + 1 句见面用的句子。', go: 'review', btn: '写复盘卡' }
];

const RESCUE = [
  ['Sorry, could you say that again a bit more slowly?', '不好意思，可以说慢一点再说一遍吗？', '没听清 / 太快'],
  ['Let me show you on the map.', '我在地图上给您看。', '说不清楚时，用图帮你说话'],
  ['Is it okay if I explain this part in Chinese?', '这部分我可以用中文解释吗？', '卡住了'],
  ['Just to make sure I understand, you mean...?', '我确认一下，您的意思是……？', '不确定自己理解得对不对'],
  ['Give me a second to think.', '让我想一下。', '需要时间组织语言'],
  ["That's a great question. I haven't thought about that yet, but I'll look into it.", '好问题，我还没想到，回去会研究一下。', '被问住了'],
  ['How do you say this in English?', '这个用英文怎么说？', '想不起某个词'],
  ['Sorry, what I mean is...', '不好意思，我的意思是……', '说错了想重说']
];

const SCRIPT_TEMPLATE = `Hi, / thank you so much for meeting me today.

My name is [你的名字]. / I'm [你的身份，比如 a first-year master's student]. / Before this, / I studied [以前学的专业].

Recently / I've been working on [项目主题]. / My main question is [研究问题].

I have two main findings. / First, [发现 1]. / Second, [发现 2].

I'd really like to hear your advice / on whether this is a good direction.`;

const VOCAB = [
  { key: 'A', name: '数据中心基础', items: [
    ['data centre (DC)', '数据中心', 'A data centre is basically a building full of servers.'],
    ['hyperscaler', '超大规模云服务商（如 AWS、Google、Microsoft）', 'Hyperscalers like Google and Microsoft are expanding quickly in Southeast Asia.'],
    ['colocation (colo)', '托管型数据中心（把机房空间租给多个客户）', 'A colocation operator rents space to many different companies.'],
    ['hyperscale campus', '超大规模数据中心园区', 'A hyperscale campus can need hundreds of megawatts.'],
    ['server', '服务器', 'Each rack holds dozens of servers.'],
    ['rack', '机柜', 'AI racks use much more power than normal racks.'],
    ['AI training / inference', 'AI 训练 / 推理', 'Training needs huge clusters, but inference needs to be close to users.'],
    ['latency', '延迟（数据传输所需时间）', 'Low latency is one reason data centres want to stay near Singapore.'],
    ['computing power / compute', '算力', 'Countries are now competing for computing power.'],
    ['GPU', '图形处理器（AI 芯片）', 'The new building is designed for GPU clusters.'],
    ['semiconductor / chip', '半导体 / 芯片', 'Data centres depend on chips made in Taiwan.'],
    ['operator', '运营商', 'The operator chose this site because the land was cheap.'],
    ['subsea cable', '海底光缆', 'Singapore is a regional hub for subsea cables.'],
    ['connectivity', '网络连通性', 'Good connectivity makes a location attractive.'],
    ['digital infrastructure', '数字基础设施', 'Data centres are the backbone of digital infrastructure.']
  ] },
  { key: 'B', name: '电力与电网', items: [
    ['power demand', '电力需求', 'AI is pushing up power demand very fast.'],
    ['the grid / electricity grid', '电网', 'The local grid cannot handle so much new load.'],
    ['grid capacity', '电网容量', 'Grid capacity is now the main bottleneck.'],
    ['bottleneck', '瓶颈', 'For AI, power is a bigger bottleneck than land.'],
    ['substation', '变电站', 'The site is right next to a new substation.'],
    ['transmission line', '输电线路', 'They need new transmission lines to bring power in.'],
    ['megawatt (MW) / gigawatt (GW)', '兆瓦 / 吉瓦', 'This campus will use about three hundred megawatts.'],
    ['load', '用电负荷', 'Data centres are a large and constant load.'],
    ['baseload power', '基荷电力（全天稳定供应的电）', 'Data centres need reliable baseload power.'],
    ['grid connection', '并网接入', 'Getting a grid connection can take several years.'],
    ['interconnection queue', '并网排队', 'Many projects are stuck in the interconnection queue.'],
    ['utility', '电力公司 / 公用事业公司', 'The utility has to build new lines for the project.'],
    ['power purchase agreement (PPA)', '购电协议', 'The company signed a PPA for solar power.'],
    ['renewable energy', '可再生能源', 'Singapore has very little space for renewable energy.'],
    ['natural gas', '天然气', "Most of Singapore's electricity comes from natural gas."],
    ['gas-fired power plant', '燃气电厂', 'Some new gas-fired plants are built just for data centres.'],
    ['electricity import / interconnector', '电力进口 / 跨境输电线路', 'Singapore plans to import low-carbon electricity from the region.'],
    ['behind-the-meter', '表后供电（电厂直接供给用户，不经公共电网）', 'Some data centres build their own power plant behind the meter.'],
    ['PUE (power usage effectiveness)', '电能使用效率（越接近 1 越好）', 'A lower PUE means the building wastes less energy.']
  ] },
  { key: 'C', name: '水、冷却与环境', items: [
    ['cooling', '冷却 / 制冷', 'Cooling uses a lot of energy in a hot climate.'],
    ['liquid cooling', '液冷', 'AI chips often need liquid cooling.'],
    ['tropical climate', '热带气候', 'The tropical climate makes cooling more expensive.'],
    ['water consumption', '用水量', 'Water consumption is a growing concern in Johor.'],
    ['water stress', '水资源压力', 'Some regions already face serious water stress.'],
    ['recycled water', '再生水', 'Some operators use recycled water for cooling.'],
    ['energy efficiency', '能效', 'New data centres must meet high energy efficiency standards.'],
    ['carbon emissions', '碳排放', 'Data centres add a lot to carbon emissions.'],
    ['decarbonisation', '脱碳', 'Decarbonisation is hard when demand grows so fast.'],
    ['waste heat', '余热', 'Waste heat could be reused by nearby buildings.'],
    ['environmental impact', '环境影响', 'We should look at the environmental impact on local communities.']
  ] },
  { key: 'D', name: '土地与选址', items: [
    ['land use', '土地利用', 'I mapped the land use around each data centre.'],
    ['zoning', '用地分区 / 区划', 'Data centres usually fall under industrial zoning.'],
    ['industrial land', '工业用地', 'Industrial land in Singapore is very limited.'],
    ['industrial park', '工业园区', 'Many data centres are located inside industrial parks.'],
    ['site selection', '选址', 'Site selection depends on power, land and fibre.'],
    ['criteria', '标准 / 条件（单数 criterion）', 'We used five criteria for site selection.'],
    ['plot / parcel', '地块', 'This plot is about ten hectares.'],
    ['hectare', '公顷', 'The campus covers around twenty hectares.'],
    ['land cost', '地价 / 土地成本', 'Land cost in Johor is much lower than in Singapore.'],
    ['proximity', '邻近 / 距离近', 'Proximity to Singapore is a big advantage.'],
    ['greenfield / brownfield', '未开发用地 / 已开发再利用用地', 'Most new projects there are on greenfield sites.'],
    ['cluster', '集聚 / 集群', 'Data centres tend to cluster where power is available.'],
    ['spatial distribution', '空间分布', 'This map shows the spatial distribution of data centres.'],
    ['buffer zone', '缓冲区', 'We drew a five-kilometre buffer around each substation.'],
    ['suitability analysis', '适宜性分析', 'I did a suitability analysis in GIS.'],
    ['land bank', '土地储备', 'Developers are building a land bank near substations.'],
    ['spillover', '溢出效应', 'Johor benefits from spillover from Singapore.'],
    ['footprint', '占地 / （环境）足迹', 'Data centres have a large physical footprint.']
  ] },
  { key: 'E', name: '规划治理与政策', items: [
    ['governance', '治理', 'My research looks at the governance of data centres.'],
    ['planning approval / permit', '规划审批 / 许可', 'The project is still waiting for planning approval.'],
    ['development control', '开发控制', 'Development control decides what can be built where.'],
    ['master plan', '总体规划', 'The new master plan sets aside land for data centres.'],
    ['moratorium', '暂停令（暂停审批）', 'Singapore paused new data centres from 2019 to 2022.'],
    ['incentive / tax incentive', '激励 / 税收优惠', 'Governments offer tax incentives to attract data centres.'],
    ['regulation', '监管 / 法规', 'Singapore has stricter regulation than Johor.'],
    ['local government', '地方政府', 'Local governments often have very little say.'],
    ['state government', '州政府', 'In Malaysia, the state government controls land.'],
    ['jurisdiction', '管辖权 / 管辖区', 'This region crosses three different jurisdictions.'],
    ['stakeholder', '利益相关方', 'We should talk to stakeholders on both sides of the border.'],
    ['public consultation', '公众咨询 / 公众参与', 'There was very little public consultation.'],
    ['community opposition', '社区反对', 'Community opposition is growing in some places.'],
    ['special economic zone (SEZ)', '经济特区', 'Johor and Singapore signed an agreement on a special economic zone.'],
    ['cross-border cooperation', '跨境合作', 'The SEZ is a new form of cross-border cooperation.'],
    ['trade-off', '权衡 / 取舍', 'There is a trade-off between growth and resources.']
  ] },
  { key: 'F', name: '地产与投资', items: [
    ['asset class', '资产类别', 'Data centres have become a major asset class.'],
    ['REIT', '房地产投资信托（读作 reet）', 'Singapore has several data centre REITs.'],
    ['developer', '开发商', 'The developer bought land next to the substation.'],
    ['capital expenditure (capex)', '资本支出', 'AI is driving huge capex by tech companies.'],
    ['yield', '收益率', 'Investors like the stable yield of data centres.'],
    ['cap rate (capitalisation rate)', '资本化率', 'The cap rate shows how investors value an asset.'],
    ['lease / tenant', '租约 / 租户', 'A long lease with a big tech tenant is very valuable.'],
    ['pre-leased', '预租的（建成前已签租约）', 'Most of the capacity was pre-leased before construction.'],
    ['build-to-suit', '定制开发（按租户需求建造）', 'The developer offered a build-to-suit facility.'],
    ['valuation', '估值', 'Power access has a big effect on land valuation.'],
    ['stranded asset', '搁浅资产（提前失去价值的资产）', 'If power never arrives, the project becomes a stranded asset.'],
    ['return on investment (ROI)', '投资回报', 'Investors look at the return over twenty years.']
  ] },
  { key: 'G', name: '研究关键词', items: [
    ['powered land', '带电力的土地（已锁定电网接入的土地）', 'Powered land is worth much more than ordinary land.'],
    ['political ecology', '政治生态学', 'Political ecology asks who gains and who loses from resource use.'],
    ['political economy', '政治经济学', 'I want to understand the political economy of data centres.'],
    ['nexus', '纽带 / 关联', 'His paper talks about a fossil–AI nexus.'],
    ['fossil fuel', '化石燃料', 'AI growth may keep fossil fuels in use for longer.'],
    ['lock-in', '锁定效应', 'New gas plants can create carbon lock-in.'],
    ['preemption', '（上级政府）凌驾于地方权力之上', 'Preemption means a higher level of government overrides local rules.'],
    ['cloud capitalism', '云资本主义', 'Cloud capitalism still depends on land, water and power.'],
    ['geopolitical / geopolitics', '地缘政治的 / 地缘政治', 'Chips have become a geopolitical issue.'],
    ['state power / the state', '国家权力 / 国家', 'The state plays a central role in building this infrastructure.'],
    ['statecraft', '治国手段 / 国家治理术', 'Industrial policy is a form of statecraft.'],
    ['sovereignty', '主权（如 data sovereignty 数据主权）', 'Many countries now talk about AI sovereignty.'],
    ['extraction', '攫取 / 资源掠夺', 'Some scholars see data centres as a new form of extraction.'],
    ['uneven development', '不平衡发展', 'Data centres can deepen uneven development across a region.'],
    ['frontier', '前沿地带 / 新扩张地带', 'Johor is becoming a new data centre frontier.']
  ] },
  { key: 'H', name: '介绍地图和研究', items: [
    ['case study', '案例研究', 'Johor is my main case study.'],
    ['research question', '研究问题', 'My research question is why data centres are moving to Johor.'],
    ['method / methodology', '方法 / 方法论', 'My method combines GIS mapping and policy review.'],
    ['dataset', '数据集', 'I built a dataset of data centre locations.'],
    ['overlay', '叠加（图层）', 'I overlaid the data centres on the power grid map.'],
    ['legend', '图例', 'The legend shows three types of land use.'],
    ['be concentrated in', '集中在……', 'Most projects are concentrated near the border.'],
    ['compared with', '与……相比', 'Compared with Singapore, Johor has much more land.'],
    ['finding', '研究发现', 'My main finding is that power matters more than land.'],
    ['limitation', '局限', 'One limitation is that the data is not complete.'],
    ['implication', '启示 / 意义', 'This has implications for regional planning.']
  ] }
];
