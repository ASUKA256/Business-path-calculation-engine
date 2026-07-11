(function () {
  'use strict';

  const DATA = window.RW_DATA;
  const ENGINE = window.RW_ENGINE;
  const STORAGE_KEY = 'rwmedchip-platform-state-v2';
  const money0 = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 });
  const money2 = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const colors = { equipment: '#315d6c', project: '#9a7354', consumables: '#316d67', support: '#7d8f68' };
  const operatingFieldDefs = [
    { key: 'personnelCost', label: '人员工资及社保', unit: '元／年', source: '待企业校准', min: 0, max: 5000000, step: 10000 },
    { key: 'facilityCost', label: '实验与办公场地', unit: '元／年', source: '待企业校准', min: 0, max: 2000000, step: 10000 },
    { key: 'rndCost', label: '日常研发费用', unit: '元／年', source: '待企业校准', min: 0, max: 5000000, step: 10000 },
    { key: 'salesCost', label: '销售与市场费用', unit: '元／年', source: '待企业校准', min: 0, max: 3000000, step: 10000 },
    { key: 'adminCost', label: '行政、法务与财务', unit: '元／年', source: '待企业校准', min: 0, max: 1000000, step: 5000 },
    { key: 'softwareCost', label: '软件与系统费用', unit: '元／年', source: '待企业校准', min: 0, max: 500000, step: 1000 },
    { key: 'travelSupportCost', label: '差旅与客户支持', unit: '元／年', source: '待企业校准', min: 0, max: 1000000, step: 5000 },
    { key: 'depreciationCost', label: '折旧摊销', unit: '元／年', source: '待企业校准', min: 0, max: 1000000, step: 5000 },
    { key: 'incomeTaxRate', label: '所得税率', unit: '%', source: '财务口径', min: 0, max: 0.5, step: 0.01 }
  ];
  const capacityFieldDefs = [
    { key: 'maxAnnualProjects', label: '年度最大项目交付数', unit: '个／年', source: '待企业校准', min: 0, max: 200, step: 1 },
    { key: 'maxAnnualInstallations', label: '年度最大设备安装数', unit: '套／年', source: '待企业校准', min: 0, max: 100, step: 1 },
    { key: 'monthlyChipCapacity', label: '月度芯片产能', unit: '实验位／月', source: '待企业校准', min: 0, max: 100000, step: 100 },
    { key: 'maxSupportedCustomers', label: '最大同时支持客户数', unit: '家', source: '待企业校准', min: 0, max: 500, step: 1 }
  ];
  const cashflowFieldDefs = [
    { key: 'initialInvestment', label: '初始设备与研发投入', unit: '元', source: '待企业校准', min: 0, max: 20000000, step: 10000 },
    { key: 'upfrontPaymentRate', label: '客户预付款比例', unit: '%', source: '合同假设', min: 0, max: 1, step: 0.05 },
    { key: 'receivableDays', label: '应收账款天数', unit: '天', source: '合同假设', min: 0, max: 365, step: 5 },
    { key: 'inventoryDays', label: '存货周转天数', unit: '天', source: '运营假设', min: 0, max: 365, step: 5 },
    { key: 'payableDays', label: '供应商账期', unit: '天', source: '采购假设', min: 0, max: 365, step: 5 },
    { key: 'financingAmount', label: '已落实融资金额', unit: '元', source: '待企业校准', min: 0, max: 50000000, step: 10000 },
    { key: 'annualInterestRate', label: '年化资金成本', unit: '%', source: '财务口径', min: 0, max: 0.5, step: 0.01 }
  ];

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function defaultState() {
    return {
      version: DATA.version,
      view: 'overview',
      currentScenario: 'B2',
      params: clone(DATA.scenarios.B2.params),
      costMode: 'target',
      operating: clone(DATA.operatingDefaults),
      capacity: clone(DATA.capacityDefaults),
      cashflow: clone(DATA.cashflowDefaults),
      scoreMode: 'base'
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== DATA.version || !DATA.scenarios[parsed.currentScenario]) return defaultState();
      return Object.assign(defaultState(), parsed, {
        params: Object.assign(clone(DATA.scenarios[parsed.currentScenario].params), parsed.params || {}),
        operating: Object.assign(clone(DATA.operatingDefaults), parsed.operating || {}),
        capacity: Object.assign(clone(DATA.capacityDefaults), parsed.capacity || {}),
        cashflow: Object.assign(clone(DATA.cashflowDefaults), parsed.cashflow || {})
      });
    } catch (error) {
      console.warn('Unable to load saved state:', error);
      return defaultState();
    }
  }

  let state = loadState();
  let saveTimer = null;
  let toastTimer = null;

  function yuan(value) { return `¥${money0.format(Math.max(0, ENGINE.safeNumber(value)))}`; }
  function yuanSigned(value) {
    const number = ENGINE.safeNumber(value);
    return `${number < 0 ? '－' : ''}¥${money0.format(Math.abs(number))}`;
  }
  function wan(value) {
    const number = ENGINE.safeNumber(value);
    const abs = Math.abs(number);
    const decimals = abs >= 1000000 ? 1 : 2;
    return `${number < 0 ? '－' : ''}${(abs / 10000).toFixed(decimals)} 万元`;
  }
  function pct(value) { return value === null || value === undefined || !Number.isFinite(value) ? '—' : `${(value * 100).toFixed(1)}%`; }
  function decimal(value, digits) { return value === null || value === undefined || !Number.isFinite(value) ? '—' : Number(value).toFixed(digits === undefined ? 2 : digits); }
  function ceilCount(value) { return value === null || !Number.isFinite(value) ? '—' : `${Math.ceil(Math.max(0, value))} 家`; }

  function calculate(params, key) {
    return ENGINE.calculateBusiness(params || state.params, {
      costMode: state.costMode,
      operating: state.operating,
      capacity: state.capacity,
      cashflow: state.cashflow,
      scenarioKey: key || state.currentScenario
    });
  }

  function scheduleSave(message) {
    clearTimeout(saveTimer);
    document.getElementById('saveState').textContent = '正在保存…';
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        document.getElementById('saveState').textContent = message || '已自动保存到本机';
      } catch (error) {
        document.getElementById('saveState').textContent = '当前浏览器未启用本地保存';
      }
    }, 180);
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }

  function switchView(view) {
    state.view = view;
    document.querySelectorAll('[data-view-panel]').forEach(function (panel) {
      const active = panel.dataset.viewPanel === view;
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    });
    document.querySelectorAll('[data-view]').forEach(function (button) {
      button.classList.toggle('active', button.dataset.view === view);
    });
    scheduleSave();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function switchScenario(key) {
    if (!DATA.scenarios[key]) return;
    state.currentScenario = key;
    state.params = clone(DATA.scenarios[key].params);
    renderAll();
    scheduleSave(`已切换至 ${DATA.scenarios[key].name}`);
  }

  function validateValue(raw, field) {
    if (raw === '' || raw === null || raw === undefined) return { valid: false, message: '请输入数值' };
    const number = Number(raw);
    if (!Number.isFinite(number)) return { valid: false, message: '数值格式无效' };
    const actual = field.unit === '%' ? number / 100 : number;
    if (actual < field.min || actual > field.max) {
      const displayMin = field.unit === '%' ? field.min * 100 : field.min;
      const displayMax = field.unit === '%' ? field.max * 100 : field.max;
      return { valid: false, message: `范围 ${displayMin}—${displayMax}` };
    }
    return { valid: true, value: actual, message: '' };
  }

  function renderField(container, field, targetObject, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'parameter-field';
    const displayValue = field.unit === '%' ? Math.round(ENGINE.safeNumber(targetObject[field.key]) * 1000) / 10 : targetObject[field.key];
    wrap.innerHTML = `
      <div class="parameter-label-row">
        <label for="field-${container.id}-${field.key}">${field.label}</label>
        <span class="source-mini">${field.source}</span>
      </div>
      <div class="number-input">
        <input id="field-${container.id}-${field.key}" type="number" inputmode="decimal"
          min="${field.unit === '%' ? field.min * 100 : field.min}"
          max="${field.unit === '%' ? field.max * 100 : field.max}"
          step="${field.unit === '%' ? field.step * 100 : field.step}"
          value="${displayValue}" />
        <span>${field.unit}</span>
      </div>
      <div class="field-error"></div>`;
    const input = wrap.querySelector('input');
    const errorNode = wrap.querySelector('.field-error');
    const handle = function () {
      const result = validateValue(input.value, field);
      wrap.classList.toggle('invalid', !result.valid);
      input.setAttribute('aria-invalid', String(!result.valid));
      errorNode.textContent = result.message;
      if (!result.valid) return;
      targetObject[field.key] = result.value;
      if (onChange) onChange();
      scheduleSave();
    };
    input.addEventListener('input', handle);
    input.addEventListener('change', handle);
    container.appendChild(wrap);
  }

  function renderFieldGroup(containerId, defs, targetObject, onChange) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    defs.forEach(function (field) { renderField(container, field, targetObject, onChange); });
  }

  function renderScenarioCards() {
    const grid = document.getElementById('scenarioGrid');
    grid.innerHTML = '';
    Object.keys(DATA.scenarios).forEach(function (key) {
      const scenario = DATA.scenarios[key];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `scenario-card${state.currentScenario === key ? ' active' : ''}`;
      button.innerHTML = `
        <span class="scenario-index">${scenario.index}</span>
        <strong>${scenario.name}</strong>
        <p>${scenario.description}</p>
        <small>${scenario.condition}</small>
        <em>${scenario.code} · ${scenario.mode}</em>`;
      button.addEventListener('click', function () { switchScenario(key); });
      grid.appendChild(button);
    });
    document.getElementById('scenarioStage').textContent = DATA.scenarios[state.currentScenario].stage;
  }

  function renderRevenueBar(result) {
    const items = [
      ['设备', result.equipmentRevenue, colors.equipment],
      ['项目', result.projectRevenue, colors.project],
      ['耗材', result.consumablesRevenue, colors.consumables],
      ['模型及支持', result.modelSupportRevenue, colors.support]
    ];
    const bar = document.getElementById('ovRevenueBar');
    const legend = document.getElementById('ovRevenueLegend');
    bar.innerHTML = '';
    legend.innerHTML = '';
    items.forEach(function (item) {
      const share = result.totalRevenue > 0 ? item[1] / result.totalRevenue : 0;
      const segment = document.createElement('span');
      segment.className = 'bar-segment';
      segment.style.width = `${Math.max(0, share * 100)}%`;
      segment.style.background = item[2];
      bar.appendChild(segment);
      const row = document.createElement('div');
      row.className = 'legend-row';
      row.innerHTML = `<span class="legend-name"><i class="legend-dot" style="background:${item[2]}"></i>${item[0]}</span><strong>${wan(item[1])}</strong>`;
      legend.appendChild(row);
    });
  }

  function renderPriceScale(result) {
    const min = Math.max(0, result.minPrice || 0);
    const max = result.maxPrice !== null && result.maxPrice > min ? result.maxPrice : Math.max(min + 1, state.params.chipPrice * 1.5);
    const current = state.params.chipPrice;
    const position = max > min ? ENGINE.clamp((current - min) / (max - min), 0, 1) * 100 : 50;
    document.getElementById('ovCurrentMarker').style.left = `${position}%`;
    document.getElementById('ovMinLabel').textContent = `最低 ${yuan(min)}`;
    document.getElementById('ovCurrentLabel').textContent = `当前 ${yuan(current)}`;
    document.getElementById('ovMaxLabel').textContent = result.maxPrice === null ? '项目制结算' : `客户上限 ${yuan(max)}`;
  }

  function diagnosis(result) {
    if (state.currentScenario === 'A2') {
      return {
        title: '项目来源与交付能力',
        text: '该情景不依赖设备复购。经营结果主要受年度项目数、项目报价和单项目直接成本影响。'
      };
    }
    if (!result.priceFeasible) {
      return {
        title: '价格边界未通过',
        text: '当前售价、成本控制要求和客户预算无法同时满足，应先调整成本、配置或定价。'
      };
    }
    if (result.minRepurchaseRate !== null && result.minRepurchaseRate > 1) {
      return {
        title: '有效客户数量不足',
        text: `达到耗材收入目标需要的最低复购率为 ${pct(result.minRepurchaseRate)}，无法只依靠提高现有客户复购率完成。`
      };
    }
    if (result.targetCompletion !== null && result.targetCompletion < 1) {
      return {
        title: '耗材收入尚未达到阶段目标',
        text: `当前耗材收入完成目标的 ${pct(result.targetCompletion)}，后续需要增加有效客户或提高真实使用频率。`
      };
    }
    return {
      title: '当前门槛基本成立',
      text: '价格和耗材收入目标处于可执行区间，后续重点转向成本实测、产能和年度采购协议。'
    };
  }

  function renderOverview() {
    const result = calculate();
    const scenario = DATA.scenarios[state.currentScenario];
    document.getElementById('costModeLabel').textContent = state.costMode === 'target' ? '目标毛利口径' : '实际成本口径';
    document.getElementById('ovTotalRevenue').textContent = wan(result.totalRevenue);
    document.getElementById('ovGrossProfit').textContent = wan(result.grossProfit);
    document.getElementById('ovGrossMargin').textContent = pct(result.grossMargin);
    document.getElementById('ovMarginNote').textContent = state.costMode === 'target' ? '按目标毛利率加权' : '按录入直接成本计算';
    document.getElementById('ovRecurringShare').textContent = pct(result.recurringShare);
    document.getElementById('ovRecurringRevenue').textContent = `持续收入 ${wan(result.recurringRevenue)}`;
    document.getElementById('ovCustomerCost').textContent = result.annualCustomerCost === null ? '项目制结算' : wan(result.annualCustomerCost);
    document.getElementById('ovBudgetUsage').textContent = result.budgetUsage === null ? `项目报价 ${wan(state.params.projectPrice)}` : `占客户预算 ${pct(result.budgetUsage)}`;
    const status = document.getElementById('ovPriceStatus');
    status.textContent = result.priceFeasible ? '当前价格可行' : '需要调整';
    status.className = `status-value ${result.priceFeasible ? 'good' : 'warn'}`;
    document.getElementById('ovPriceRange').textContent = result.maxPrice === null ? '按项目成本与报价检验' : `${yuan(result.minPrice)}—${yuan(result.maxPrice)}`;
    renderRevenueBar(result);
    renderPriceScale(result);
    const diagnostic = diagnosis(result);
    document.getElementById('ovDiagnosisTitle').textContent = diagnostic.title;
    document.getElementById('ovDiagnosisText').textContent = diagnostic.text;
    document.getElementById('ovTargetShare').textContent = state.currentScenario === 'A2' ? '不适用' : `${wan(result.consumablesTarget)}（当前收入的 ${pct(result.totalRevenue > 0 ? result.consumablesTarget / result.totalRevenue : 0)}）`;
    document.getElementById('ovEffectiveCustomers').textContent = state.currentScenario === 'A2' ? '不适用' : `${decimal(result.effectiveCustomers)} 家`;
    document.getElementById('ovMinRepurchase').textContent = result.minRepurchaseRate === null ? '—' : pct(result.minRepurchaseRate);
    document.getElementById('ovMinCustomers').textContent = result.minEffectiveCustomers === null ? '—' : `${decimal(result.minEffectiveCustomers)}，实际至少 ${ceilCount(result.minEffectiveCustomers)}`;
    document.getElementById('summaryScenarioName').textContent = scenario.name;

    const conditions = state.currentScenario === 'A2'
      ? `年度项目 ${state.params.annualProjects} 个、项目包报价 ${yuan(state.params.projectPrice)}`
      : `新增装机 ${state.params.newInstallations} 家、存量装机 ${state.params.installedBase} 家、活跃率 ${pct(state.params.activationRate)}、复购率 ${pct(state.params.repurchaseRate)}、年度 ${state.params.annualBatches} 批、单批 ${state.params.unitsPerBatch} 个实验位、芯片售价 ${yuan(state.params.chipPrice)}`;
    let constraint;
    if (state.currentScenario === 'A2') constraint = '当前判断主要取决于项目来源、项目直接成本和交付能力。';
    else if (!result.priceFeasible) constraint = '当前价格边界未通过，应先调整成本、配置或客户预算假设。';
    else if (result.minRepurchaseRate > 1) constraint = `价格条件成立，但达到 ${wan(result.consumablesTarget)} 的耗材收入目标需要增加有效客户，不能只依靠提高复购率。`;
    else constraint = '当前价格与耗材收入门槛处于可调整范围，后续应使用真实订单、使用记录和成本数据校准。';
    const profitTail = result.operatingEnabled
      ? `纳入经营费用后，预计经营利润 ${wan(result.operatingProfit)}、净利润 ${wan(result.netProfit)}、净利率 ${pct(result.netMargin)}。`
      : '当前结果计算至毛利润，尚未纳入固定经营费用。';
    document.getElementById('conditionalSummary').textContent = `在${conditions}等条件下，${scenario.name}预计实现年收入 ${wan(result.totalRevenue)}、毛利润 ${wan(result.grossProfit)}、综合毛利率 ${pct(result.grossMargin)}，持续收入占比为 ${pct(result.recurringShare)}。${profitTail}${constraint}`;
  }

  function renderOverviewFields() {
    renderFieldGroup('overviewPrimaryFields', DATA.fields.primary, state.params, function () { renderAllOutputs(); });
    renderFieldGroup('overviewMoreFields', DATA.fields.commercial, state.params, function () { renderAllOutputs(); });
  }

  function renderCostFields() {
    const defs = state.costMode === 'target' ? DATA.fields.targetMargins : DATA.fields.actualCosts;
    document.getElementById('costFieldsTitle').textContent = state.costMode === 'target' ? '目标毛利参数' : '实际直接成本';
    document.getElementById('costFieldsNote').textContent = state.costMode === 'target' ? '默认值来自表 4 财务口径' : '当前默认值仅与台账测算对齐，需企业数据替换';
    document.getElementById('costModeNotice').textContent = state.costMode === 'target'
      ? '毛利润按各业务目标毛利率测算；成本控制上限用于价格边界判断。'
      : '毛利润按录入的设备、项目、芯片、模型包和支持服务直接成本计算。';
    renderFieldGroup('wbCostFields', defs, state.params, function () { renderAllOutputs(); });
  }

  function renderWorkbenchFields() {
    const allCommercial = DATA.fields.primary.concat(DATA.fields.commercial);
    renderFieldGroup('wbCommercialFields', allCommercial, state.params, function () { renderAllOutputs(); });
    renderCostFields();
    renderFieldGroup('operatingFields', operatingFieldDefs, state.operating, function () { renderAllOutputs(); });
    renderFieldGroup('capacityFields', capacityFieldDefs, state.capacity, function () { renderAllOutputs(); });
    renderFieldGroup('cashflowFields', cashflowFieldDefs, state.cashflow, function () { renderAllOutputs(); });
    document.getElementById('operatingToggle').checked = state.operating.enabled;
    document.getElementById('capacityToggle').checked = state.capacity.enabled;
    document.getElementById('cashflowToggle').checked = state.cashflow.enabled;
  }

  function marginFor(revenue, profit) { return revenue > 0 ? profit / revenue : 0; }

  function renderRevenueTable(result) {
    const rows = [
      ['设备', result.equipmentRevenue, result.equipmentDirectCost],
      ['项目服务', result.projectRevenue, result.projectDirectCost],
      ['芯片耗材', result.consumablesRevenue, result.consumablesDirectCost],
      ['模型包与支持', result.modelSupportRevenue, result.modelSupportDirectCost]
    ];
    const body = document.getElementById('wbRevenueTableBody');
    body.innerHTML = '';
    rows.forEach(function (row) {
      const profit = row[1] - row[2];
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${row[0]}</td><td>${yuan(row[1])}</td><td>${yuan(row[2])}</td><td>${yuanSigned(profit)}</td><td>${pct(marginFor(row[1], profit))}</td>`;
      body.appendChild(tr);
    });
    document.getElementById('wbTotalRevenue').textContent = yuan(result.totalRevenue);
    document.getElementById('wbDirectCost').textContent = yuan(result.directCost);
    document.getElementById('wbGrossProfit').textContent = yuanSigned(result.grossProfit);
    document.getElementById('wbGrossMargin').textContent = pct(result.grossMargin);
  }

  function resultBox(label, value, note, tone, progress) {
    const className = `result-box${tone ? ` ${tone}` : ''}`;
    const progressBar = progress === null || progress === undefined
      ? ''
      : `<div class="utilization-bar"><i style="width:${Math.min(100, Math.max(0, progress * 100))}%"></i></div>`;
    return `<article class="${className}"><span>${label}</span><strong>${value}</strong><small>${note || ''}</small>${progressBar}</article>`;
  }

  function renderOperating(result) {
    const container = document.getElementById('operatingResults');
    const breakEven = document.getElementById('breakEvenResults');
    if (!state.operating.enabled) {
      container.innerHTML = resultBox('经营利润', '未启用', '开启经营费用后计算', 'disabled')
        + resultBox('经营利润率', '—', '当前只计算至毛利润', 'disabled')
        + resultBox('税前利润', '—', '', 'disabled')
        + resultBox('净利润', '—', '', 'disabled')
        + resultBox('净利率', '—', '', 'disabled');
      breakEven.innerHTML = resultBox('盈亏平衡收入', '—', '需先启用经营费用', 'disabled')
        + resultBox('项目数反推', '—', '按单一项目路径估算', 'disabled')
        + resultBox('有效客户数反推', '—', '按单一复购路径估算', 'disabled');
      return;
    }
    container.innerHTML = resultBox('经营费用', wan(result.operatingExpense), '人员、场地、研发、销售及管理费用')
      + resultBox('经营利润', wan(result.operatingProfit), '毛利润－经营费用', result.operatingProfit >= 0 ? 'good' : 'warn')
      + resultBox('经营利润率', pct(result.operatingMargin), '经营利润÷收入', result.operatingMargin >= 0 ? 'good' : 'warn')
      + resultBox('净利润', wan(result.netProfit), '扣除资金成本与所得税', result.netProfit >= 0 ? 'good' : 'warn')
      + resultBox('净利率', pct(result.netMargin), '净利润÷收入', result.netMargin >= 0 ? 'good' : 'warn');
    breakEven.innerHTML = resultBox('盈亏平衡收入', wan(result.breakEvenRevenue), '按当前综合毛利率反推')
      + resultBox('盈亏平衡项目数', result.projectBreakEvenCount === null ? '—' : `${decimal(result.projectBreakEvenCount)} 个`, '仅按项目服务贡献测算')
      + resultBox('盈亏平衡有效客户数', result.customerBreakEvenCount === null ? '—' : `${decimal(result.customerBreakEvenCount)} 家`, '仅按耗材、模型及支持贡献测算');
  }

  function utilizationTone(value) { return value !== null && value > 1 ? 'warn' : (value !== null && value > 0.8 ? 'good' : ''); }
  function renderCapacity(result) {
    const container = document.getElementById('capacityResults');
    if (!state.capacity.enabled) {
      container.innerHTML = resultBox('项目交付', '未启用', '填写年度最大项目数后检查', 'disabled')
        + resultBox('设备安装', '未启用', '填写年度最大安装数后检查', 'disabled')
        + resultBox('芯片产能', '未启用', '填写月度芯片产能后检查', 'disabled')
        + resultBox('客户支持', '未启用', '填写最大支持客户数后检查', 'disabled');
      return;
    }
    const items = [
      ['项目交付利用率', result.projectUtilization, `${state.params.annualProjects}／${state.capacity.maxAnnualProjects || '未填'} 个`],
      ['设备安装利用率', result.installationUtilization, `${state.params.newInstallations}／${state.capacity.maxAnnualInstallations || '未填'} 套`],
      ['芯片产能利用率', result.chipUtilization, `${money0.format(result.annualChipUnits)}／${state.capacity.monthlyChipCapacity ? money0.format(state.capacity.monthlyChipCapacity * 12) : '未填'} 实验位`],
      ['客户支持利用率', result.supportUtilization, `${state.params.installedBase}／${state.capacity.maxSupportedCustomers || '未填'} 家`]
    ];
    container.innerHTML = items.map(function (item) {
      return resultBox(item[0], item[1] === null ? '未设置' : pct(item[1]), item[2], utilizationTone(item[1]), item[1]);
    }).join('');
  }

  function renderCashflow(result) {
    const container = document.getElementById('cashflowResults');
    if (!state.cashflow.enabled) {
      container.innerHTML = resultBox('应收占用', '未启用', '', 'disabled')
        + resultBox('存货占用', '未启用', '', 'disabled')
        + resultBox('营运资金需求', '未启用', '', 'disabled')
        + resultBox('现金周转周期', '未启用', '', 'disabled')
        + resultBox('启动资金缺口', '未启用', '', 'disabled');
      return;
    }
    container.innerHTML = resultBox('应收账款占用', wan(result.accountsReceivable), '按未预付收入和回款天数估算')
      + resultBox('存货占用', wan(result.inventoryOccupation), '按耗材直接成本和存货天数估算')
      + resultBox('营运资金需求', wan(result.netWorkingCapital), '应收＋存货－应付')
      + resultBox('现金周转周期', `${decimal(result.cashConversionCycle, 0)} 天`, '应收天数＋存货天数－应付天数')
      + resultBox('启动资金缺口', wan(result.startupFundingNeed), '初始投入＋营运资金－已落实融资', result.startupFundingNeed > 0 ? 'warn' : 'good');
  }

  function renderScenarioComparison() {
    const body = document.getElementById('scenarioComparisonBody');
    body.innerHTML = '';
    Object.keys(DATA.scenarios).forEach(function (key) {
      const scenario = DATA.scenarios[key];
      const result = calculate(scenario.params, key);
      const tr = document.createElement('tr');
      if (key === state.currentScenario) tr.className = 'current';
      const customerCost = result.annualCustomerCost === null ? '项目制结算' : wan(result.annualCustomerCost);
      tr.innerHTML = `<td>${scenario.code} ${scenario.name}</td><td>${wan(result.totalRevenue)}</td><td>${wan(result.grossProfit)}</td><td>${pct(result.grossMargin)}</td><td>${pct(result.recurringShare)}</td><td>${customerCost}</td><td>${scenario.narrative}</td>`;
      body.appendChild(tr);
    });
  }

  function renderCustomerRanking() {
    const preset = DATA.scoring.presets[state.scoreMode];
    const rows = ENGINE.scoreCustomers(DATA.customerProfiles, preset.weights);
    const container = document.getElementById('customerRanking');
    container.innerHTML = `<div class="customer-row header"><div>排名</div><div>客户类型</div><div>得分</div><div>适配路径</div><div>阶段角色</div><div>判断依据</div></div>`;
    rows.forEach(function (row, index) {
      const div = document.createElement('div');
      div.className = 'customer-row';
      div.innerHTML = `
        <div class="customer-rank">${index + 1}</div>
        <div><strong>${row.name}</strong><div class="score-bar"><i style="width:${row.score}%"></i></div></div>
        <div>${row.score.toFixed(1)}</div>
        <div>${row.path}</div>
        <div>${row.role}</div>
        <div class="customer-note">${row.note}</div>`;
      container.appendChild(div);
    });
    document.querySelectorAll('[data-score-mode]').forEach(function (button) {
      button.classList.toggle('active', button.dataset.scoreMode === state.scoreMode);
    });
  }

  function renderSources() {
    const list = document.getElementById('sourceList');
    list.innerHTML = '';
    DATA.sources.forEach(function (source) {
      const article = document.createElement('article');
      article.className = 'evidence-card';
      article.innerHTML = `<header><h4>${source.title}</h4><span>${source.type}</span></header><p>${source.note}</p>${source.url ? `<a href="${source.url}" target="_blank" rel="noreferrer">查看原始来源</a>` : ''}`;
      list.appendChild(article);
    });
  }

  function renderAllOutputs() {
    const result = calculate();
    renderOverview();
    renderRevenueTable(result);
    renderOperating(result);
    renderCapacity(result);
    renderCashflow(result);
    renderScenarioComparison();
    renderCustomerRanking();
  }

  function renderAll() {
    renderScenarioCards();
    renderOverviewFields();
    renderWorkbenchFields();
    renderSources();
    renderAllOutputs();
    switchView(state.view || 'overview');
    document.querySelectorAll('[data-cost-mode]').forEach(function (button) {
      button.classList.toggle('active', button.dataset.costMode === state.costMode);
    });
    document.getElementById('footerVersion').textContent = `版本 ${DATA.version}`;
  }

  function exportState() {
    const payload = Object.assign({}, state, { exportedAt: new Date().toISOString() });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `蓉微智芯_${DATA.scenarios[state.currentScenario].code}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast('当前方案已导出');
  }

  function importState(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || !DATA.scenarios[parsed.currentScenario]) throw new Error('文件结构不符合要求');
        state = Object.assign(defaultState(), parsed, {
          version: DATA.version,
          params: Object.assign(clone(DATA.scenarios[parsed.currentScenario].params), parsed.params || {}),
          operating: Object.assign(clone(DATA.operatingDefaults), parsed.operating || {}),
          capacity: Object.assign(clone(DATA.capacityDefaults), parsed.capacity || {}),
          cashflow: Object.assign(clone(DATA.cashflowDefaults), parsed.cashflow || {})
        });
        renderAll();
        scheduleSave('已导入方案');
        showToast('方案导入成功');
      } catch (error) {
        showToast(`导入失败：${error.message}`);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  document.querySelectorAll('[data-view]').forEach(function (button) {
    button.addEventListener('click', function () { switchView(button.dataset.view); });
  });
  document.getElementById('resetBtn').addEventListener('click', function () {
    state.params = clone(DATA.scenarios[state.currentScenario].params);
    renderAll();
    scheduleSave('已恢复当前情景');
    showToast('已恢复当前情景默认值');
  });
  document.getElementById('exportBtn').addEventListener('click', exportState);
  document.getElementById('importInput').addEventListener('change', function (event) {
    importState(event.target.files && event.target.files[0]);
    event.target.value = '';
  });
  document.getElementById('toggleMoreParams').addEventListener('click', function (event) {
    const expanded = event.currentTarget.getAttribute('aria-expanded') === 'true';
    event.currentTarget.setAttribute('aria-expanded', String(!expanded));
    event.currentTarget.textContent = expanded ? '展开更多参数' : '收起更多参数';
    document.getElementById('overviewMoreFields').hidden = expanded;
  });
  document.querySelectorAll('[data-cost-mode]').forEach(function (button) {
    button.addEventListener('click', function () {
      state.costMode = button.dataset.costMode;
      renderCostFields();
      renderAllOutputs();
      document.querySelectorAll('[data-cost-mode]').forEach(function (item) { item.classList.toggle('active', item === button); });
      scheduleSave();
    });
  });
  document.querySelectorAll('[data-score-mode]').forEach(function (button) {
    button.addEventListener('click', function () {
      state.scoreMode = button.dataset.scoreMode;
      renderCustomerRanking();
      scheduleSave();
    });
  });
  document.getElementById('operatingToggle').addEventListener('change', function (event) {
    state.operating.enabled = event.target.checked;
    renderAllOutputs();
    scheduleSave();
  });
  document.getElementById('capacityToggle').addEventListener('change', function (event) {
    state.capacity.enabled = event.target.checked;
    renderAllOutputs();
    scheduleSave();
  });
  document.getElementById('cashflowToggle').addEventListener('change', function (event) {
    state.cashflow.enabled = event.target.checked;
    renderAllOutputs();
    scheduleSave();
  });
  document.getElementById('loadOperatingDemo').addEventListener('click', function () {
    state.operating = clone(DATA.operatingDemo);
    renderWorkbenchFields();
    renderAllOutputs();
    scheduleSave('已载入演示费用假设');
    showToast('演示费用仅用于展示，需企业数据替换');
  });
  document.getElementById('clearOperating').addEventListener('click', function () {
    state.operating = clone(DATA.operatingDefaults);
    renderWorkbenchFields();
    renderAllOutputs();
    scheduleSave('已清空经营费用');
  });

  renderAll();
})();
