(function (root) {
  'use strict';

  const scenarios = {
    A2: {
      index: '01',
      code: 'A2',
      name: '项目服务切入',
      mode: '模型 A',
      stage: '稳定运营',
      description: '客户有明确实验需求，但暂不采购设备。',
      condition: '项目报价能够覆盖交付成本，年度项目来源相对稳定。',
      narrative: '先通过项目服务形成现金流和案例，暂不以设备复购作为成立前提。',
      params: {
        projectPrice: 60000,
        annualProjects: 6,
        projectMargin: 0.40,
        projectUnitCost: 36000,
        equipmentPrice: 258000,
        newInstallations: 0,
        equipmentMargin: 0.30,
        equipmentUnitCost: 180600,
        installedBase: 0,
        activationRate: 0,
        repurchaseRate: 0,
        annualBatches: 0,
        unitsPerBatch: 0,
        chipPrice: 450,
        chipCostCeiling: 225,
        chipMargin: 0.50,
        chipUnitCost: 225,
        supportFee: 0,
        supportMargin: 0.60,
        supportCostPerCustomer: 0,
        modelPrice: 8000,
        modelAdoptionRate: 0,
        modelUnitCost: 3200,
        customerBudget: 200000,
        depreciationYears: 5,
        consumablesTargetRevenue: 0
      }
    },
    B2: {
      index: '02',
      code: 'B2',
      name: '多点设备试点',
      mode: '模型 B',
      stage: '稳定运营',
      description: '客户愿意试装设备，开始出现真实使用和初期复购。',
      condition: '形成少量存量装机，设备使用记录和首轮耗材采购能够持续跟踪。',
      narrative: '设备销售、项目服务和初期耗材同时验证，收入仍以设备和项目为主。',
      params: {
        projectPrice: 60000,
        annualProjects: 6,
        projectMargin: 0.40,
        projectUnitCost: 36000,
        equipmentPrice: 258000,
        newInstallations: 2,
        equipmentMargin: 0.30,
        equipmentUnitCost: 180600,
        installedBase: 3,
        activationRate: 0.70,
        repurchaseRate: 0.50,
        annualBatches: 8,
        unitsPerBatch: 9,
        chipPrice: 450,
        chipCostCeiling: 225,
        chipMargin: 0.50,
        chipUnitCost: 225,
        supportFee: 10000,
        supportMargin: 0.60,
        supportCostPerCustomer: 4000,
        modelPrice: 8000,
        modelAdoptionRate: 0,
        modelUnitCost: 3200,
        customerBudget: 200000,
        depreciationYears: 5,
        consumablesTargetRevenue: 141003
      }
    },
    C2: {
      index: '03',
      code: 'C2',
      name: '标准复购形成',
      mode: '模型 C',
      stage: '稳定运营',
      description: '设备保持使用，模型和耗材能够标准化交付。',
      condition: '客户形成稳定实验计划，耗材、模型包和支持服务能够重复交付。',
      narrative: '持续收入开始形成，当前客户规模仍是收入扩大的主要限制。',
      params: {
        projectPrice: 60000,
        annualProjects: 0,
        projectMargin: 0.40,
        projectUnitCost: 36000,
        equipmentPrice: 258000,
        newInstallations: 2,
        equipmentMargin: 0.30,
        equipmentUnitCost: 180600,
        installedBase: 3,
        activationRate: 0.70,
        repurchaseRate: 0.50,
        annualBatches: 8,
        unitsPerBatch: 9,
        chipPrice: 450,
        chipCostCeiling: 225,
        chipMargin: 0.50,
        chipUnitCost: 225,
        supportFee: 10000,
        supportMargin: 0.60,
        supportCostPerCustomer: 4000,
        modelPrice: 8000,
        modelAdoptionRate: 0.50,
        modelUnitCost: 3200,
        customerBudget: 200000,
        depreciationYears: 5,
        consumablesTargetRevenue: 141003
      }
    },
    C3: {
      index: '04',
      code: 'C3',
      name: '高频年度协议',
      mode: '模型 C',
      stage: '规模化场景',
      description: '客户高频使用并采用年度最低采购量。',
      condition: '存量客户扩大，批量降价、规模化降本和年度采购协议同时成立。',
      narrative: '耗材、模型包和年度支持成为重要收入来源，收入结构更接近长期目标。',
      params: {
        projectPrice: 100000,
        annualProjects: 0,
        projectMargin: 0.45,
        projectUnitCost: 55000,
        equipmentPrice: 250000,
        newInstallations: 4,
        equipmentMargin: 0.35,
        equipmentUnitCost: 162500,
        installedBase: 8,
        activationRate: 0.85,
        repurchaseRate: 0.70,
        annualBatches: 12,
        unitsPerBatch: 12,
        chipPrice: 425,
        chipCostCeiling: 170,
        chipMargin: 0.60,
        chipUnitCost: 170,
        supportFee: 15000,
        supportMargin: 0.65,
        supportCostPerCustomer: 5250,
        modelPrice: 12000,
        modelAdoptionRate: 0.75,
        modelUnitCost: 4200,
        customerBudget: 300000,
        depreciationYears: 5,
        consumablesTargetRevenue: 444993.6
      }
    }
  };

  const fields = {
    primary: [
      { key: 'annualProjects', label: '年度项目数', unit: '个／年', source: '运营假设', min: 0, max: 30, step: 1 },
      { key: 'newInstallations', label: '新增装机数', unit: '家／年', source: '运营假设', min: 0, max: 20, step: 1 },
      { key: 'installedBase', label: '存量装机数', unit: '家', source: '运营假设', min: 0, max: 80, step: 1 },
      { key: 'activationRate', label: '装机活跃率', unit: '%', source: '运营假设', min: 0, max: 1, step: 0.05 },
      { key: 'repurchaseRate', label: '活跃客户复购率', unit: '%', source: '运营假设', min: 0, max: 1, step: 0.05 },
      { key: 'annualBatches', label: '年度实验批次', unit: '批／客户', source: '实验结构', min: 0, max: 52, step: 1 },
      { key: 'unitsPerBatch', label: '单批耗材用量', unit: '实验位', source: '实验结构', min: 0, max: 60, step: 1 },
      { key: 'chipPrice', label: '芯片售价', unit: '元／实验位', source: '公开价格', min: 0, max: 5000, step: 25 }
    ],
    commercial: [
      { key: 'projectPrice', label: '项目包报价', unit: '元／项目', source: '同类校准', min: 0, max: 500000, step: 5000 },
      { key: 'equipmentPrice', label: '设备售价', unit: '元／套', source: '公开价格', min: 0, max: 1000000, step: 5000 },
      { key: 'supportFee', label: '年度支持费', unit: '元／客户', source: '同类校准', min: 0, max: 100000, step: 1000 },
      { key: 'modelPrice', label: '模型包价格', unit: '元／客户', source: '同类校准', min: 0, max: 100000, step: 1000 },
      { key: 'modelAdoptionRate', label: '模型包采用率', unit: '%', source: '运营假设', min: 0, max: 1, step: 0.05 },
      { key: 'customerBudget', label: '客户年度预算', unit: '元／客户', source: '情景假设', min: 0, max: 1000000, step: 10000 },
      { key: 'depreciationYears', label: '设备摊销年限', unit: '年', source: '财务口径', min: 1, max: 10, step: 1 },
      { key: 'consumablesTargetRevenue', label: '目标耗材收入', unit: '元／年', source: '经营目标', min: 0, max: 10000000, step: 10000 }
    ],
    targetMargins: [
      { key: 'equipmentMargin', label: '设备目标毛利率', unit: '%', source: '财务口径', min: 0, max: 0.9, step: 0.05 },
      { key: 'projectMargin', label: '项目目标毛利率', unit: '%', source: '财务口径', min: 0, max: 0.9, step: 0.05 },
      { key: 'chipMargin', label: '芯片目标毛利率', unit: '%', source: '财务口径', min: 0, max: 0.9, step: 0.05 },
      { key: 'supportMargin', label: '模型与支持目标毛利率', unit: '%', source: '财务口径', min: 0, max: 0.9, step: 0.05 },
      { key: 'chipCostCeiling', label: '芯片成本控制上限', unit: '元／实验位', source: '反推口径', min: 0, max: 5000, step: 10 }
    ],
    actualCosts: [
      { key: 'equipmentUnitCost', label: '单套设备直接成本', unit: '元／套', source: '待企业校准', min: 0, max: 1000000, step: 5000 },
      { key: 'projectUnitCost', label: '单项目直接成本', unit: '元／项目', source: '待企业校准', min: 0, max: 500000, step: 5000 },
      { key: 'chipUnitCost', label: '单实验位芯片成本', unit: '元／实验位', source: '待企业校准', min: 0, max: 5000, step: 10 },
      { key: 'modelUnitCost', label: '单模型包直接成本', unit: '元／客户', source: '待企业校准', min: 0, max: 100000, step: 500 },
      { key: 'supportCostPerCustomer', label: '单客户年度支持成本', unit: '元／客户', source: '待企业校准', min: 0, max: 100000, step: 500 }
    ]
  };

  const customerProfiles = [
    {
      name: '高校／科研院所课题组',
      scores: [85, 55, 65, 60, 80, 60],
      path: 'A→B',
      role: '早期案例与项目验证',
      note: '需求明确、接触路径较清晰，预算分散，设备更适合通过公共平台共享。'
    },
    {
      name: '高校／科研公共平台',
      scores: [80, 80, 75, 75, 70, 75],
      path: 'B→C',
      role: '设备试点与多课题共享',
      note: '平台预算和多课题共用条件较好，适合作为设备试点与耗材验证入口。'
    },
    {
      name: '医院／临床转化团队',
      scores: [80, 65, 55, 60, 45, 55],
      path: 'A→B／联合研发',
      role: '临床场景验证',
      note: '临床价值较强，但伦理、样本和采购链条较长。'
    },
    {
      name: '创新药企／Biotech',
      scores: [90, 85, 75, 75, 55, 80],
      path: 'B→C',
      role: '中长期研发应用',
      note: '支付能力和研发价值较高，进入门槛和数据可靠性要求也更高。'
    },
    {
      name: 'CRO 机构',
      scores: [80, 75, 85, 80, 55, 85],
      path: 'B→C',
      role: '标准服务与高频复购',
      note: '使用频率和复购潜力较高，需求受下游订单、自建和压价影响。'
    },
    {
      name: '产业园／转化平台／孵化器',
      scores: [65, 75, 55, 60, 70, 50],
      path: 'B',
      role: '示范试点与项目导流',
      note: '具备平台采购和示范价值，需防止设备成为展示性资产。'
    }
  ];

  const scoring = {
    labels: ['需求强度', '付款能力', '使用频率', '标准化匹配', '采购可达性', '复购触发'],
    presets: {
      base: { name: '综合适配', weights: [0.20, 0.15, 0.25, 0.15, 0.10, 0.15] },
      entry: { name: '近期进入', weights: [0.25, 0.10, 0.15, 0.15, 0.25, 0.10] },
      recurring: { name: '长期复购', weights: [0.15, 0.20, 0.25, 0.15, 0.05, 0.20] }
    }
  };

  const sources = [
    { type: '公开价格', title: '深圳大学微流控芯片灌流培养系统采购', note: '国内整套设备采购价约 25.8 万元，用于运营场景设备价格锚定。', url: 'https://bidding.szu.edu.cn/info/1024/34697.htm' },
    { type: '公开价格', title: 'ibidi 2026 Price List', note: '微流控泵与系统价格用于设备价格区间参照。', url: 'https://ibidi.com/img/cms/downloads/pl/ibidi_Price_List_USA_150dpi.pdf' },
    { type: '公开价格', title: 'AIM Biotech idenTx 与 organiX', note: '标准化器官芯片产品公开价格，用于单实验位价格校准。', url: 'https://aimbiotech.com/product/identx-40-plate-box-of-5/' },
    { type: '公开价格', title: 'AIM Biotech VasQ / AngioPrime', note: '血管模型产品单套与批量价格，用于功能性芯片和模型包参照。', url: 'https://aimbiotech.com/product/vasq-1-kit/' },
    { type: '同类校准', title: '微流控培训公开报价', note: '约 4000—5000 元／人，用于培训、维护和年度支持费校准。', url: 'https://tinkerbio.com/en/nd.jsp?fromColId=2&id=244' },
    { type: '同类校准', title: '血管动物实验服务公开案例', note: '约 2.68—2.74 万元／例，用于项目服务收费对象与价格下限参照。', url: 'https://static.sse.com.cn/stock/disclosure/announcement/c/201905/000098_20190524_IY9N.pdf' },
    { type: '运营假设', title: '项目内部情景参数', note: '项目数、装机数、活跃率、复购率与使用频率为课程测算情景，后续由订单和使用记录替换。', url: '' },
    { type: '反推口径', title: '成本控制上限', note: '部分单位成本由售价与目标毛利率反推，用于判断成本边界，不代表企业已核算的真实成本。', url: '' }
  ];

  const operatingDefaults = {
    enabled: false,
    personnelCost: 0,
    facilityCost: 0,
    rndCost: 0,
    salesCost: 0,
    adminCost: 0,
    softwareCost: 0,
    travelSupportCost: 0,
    depreciationCost: 0,
    incomeTaxRate: 0.25
  };

  const operatingDemo = {
    enabled: true,
    personnelCost: 420000,
    facilityCost: 60000,
    rndCost: 120000,
    salesCost: 80000,
    adminCost: 30000,
    softwareCost: 12000,
    travelSupportCost: 30000,
    depreciationCost: 20000,
    incomeTaxRate: 0.25
  };

  const capacityDefaults = {
    enabled: false,
    maxAnnualProjects: 0,
    maxAnnualInstallations: 0,
    monthlyChipCapacity: 0,
    maxSupportedCustomers: 0
  };

  const cashflowDefaults = {
    enabled: false,
    initialInvestment: 0,
    upfrontPaymentRate: 0.30,
    receivableDays: 60,
    inventoryDays: 45,
    payableDays: 30,
    financingAmount: 0,
    annualInterestRate: 0.05
  };

  root.RW_DATA = {
    version: '2.0.0',
    scenarios,
    fields,
    customerProfiles,
    scoring,
    sources,
    operatingDefaults,
    operatingDemo,
    capacityDefaults,
    cashflowDefaults
  };
})(typeof window !== 'undefined' ? window : globalThis);
