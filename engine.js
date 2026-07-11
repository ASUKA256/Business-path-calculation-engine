(function (root) {
  'use strict';

  function safeNumber(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? number : (fallback || 0);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function calculateBusiness(params, options) {
    const p = params || {};
    const settings = options || {};
    const costMode = settings.costMode === 'actual' ? 'actual' : 'target';
    const operating = settings.operating || {};
    const capacity = settings.capacity || {};
    const cashflow = settings.cashflow || {};

    const equipmentRevenue = safeNumber(p.newInstallations) * safeNumber(p.equipmentPrice);
    const projectRevenue = safeNumber(p.annualProjects) * safeNumber(p.projectPrice);
    const activeCustomers = safeNumber(p.installedBase) * clamp(safeNumber(p.activationRate), 0, 1);
    const effectiveCustomers = activeCustomers * clamp(safeNumber(p.repurchaseRate), 0, 1);
    const annualChipUnits = effectiveCustomers * safeNumber(p.annualBatches) * safeNumber(p.unitsPerBatch);
    const consumablesRevenue = annualChipUnits * safeNumber(p.chipPrice);
    const supportRevenue = safeNumber(p.installedBase) * safeNumber(p.supportFee);
    const modelCustomers = safeNumber(p.installedBase) * clamp(safeNumber(p.modelAdoptionRate), 0, 1);
    const modelRevenue = modelCustomers * safeNumber(p.modelPrice);
    const modelSupportRevenue = supportRevenue + modelRevenue;
    const totalRevenue = equipmentRevenue + projectRevenue + consumablesRevenue + modelSupportRevenue;

    let equipmentDirectCost;
    let projectDirectCost;
    let consumablesDirectCost;
    let modelDirectCost;
    let supportDirectCost;

    if (costMode === 'actual') {
      equipmentDirectCost = safeNumber(p.newInstallations) * safeNumber(p.equipmentUnitCost);
      projectDirectCost = safeNumber(p.annualProjects) * safeNumber(p.projectUnitCost);
      consumablesDirectCost = annualChipUnits * safeNumber(p.chipUnitCost);
      modelDirectCost = modelCustomers * safeNumber(p.modelUnitCost);
      supportDirectCost = safeNumber(p.installedBase) * safeNumber(p.supportCostPerCustomer);
    } else {
      equipmentDirectCost = equipmentRevenue * (1 - clamp(safeNumber(p.equipmentMargin), 0, 0.99));
      projectDirectCost = projectRevenue * (1 - clamp(safeNumber(p.projectMargin), 0, 0.99));
      consumablesDirectCost = consumablesRevenue * (1 - clamp(safeNumber(p.chipMargin), 0, 0.99));
      modelDirectCost = modelRevenue * (1 - clamp(safeNumber(p.supportMargin), 0, 0.99));
      supportDirectCost = supportRevenue * (1 - clamp(safeNumber(p.supportMargin), 0, 0.99));
    }

    const modelSupportDirectCost = modelDirectCost + supportDirectCost;
    const directCost = equipmentDirectCost + projectDirectCost + consumablesDirectCost + modelSupportDirectCost;
    const grossProfit = totalRevenue - directCost;
    const grossMargin = totalRevenue > 0 ? grossProfit / totalRevenue : 0;
    const recurringRevenue = consumablesRevenue + modelSupportRevenue;
    const recurringShare = totalRevenue > 0 ? recurringRevenue / totalRevenue : 0;

    // 与当前 Excel 口径保持一致：客户年度负担不包含可选模型包费用。
    const annualCustomerCost = safeNumber(p.annualBatches) * safeNumber(p.unitsPerBatch) > 0
      ? safeNumber(p.equipmentPrice) / Math.max(1, safeNumber(p.depreciationYears, 5))
        + safeNumber(p.supportFee)
        + safeNumber(p.annualBatches) * safeNumber(p.unitsPerBatch) * safeNumber(p.chipPrice)
      : null;
    const budgetUsage = annualCustomerCost === null || safeNumber(p.customerBudget) <= 0
      ? null
      : annualCustomerCost / safeNumber(p.customerBudget);

    const costForBoundary = costMode === 'actual'
      ? safeNumber(p.chipUnitCost)
      : safeNumber(p.chipCostCeiling);
    const targetChipMargin = clamp(safeNumber(p.chipMargin), 0, 0.99);
    const minPrice = costForBoundary / Math.max(0.01, 1 - targetChipMargin);
    const residualBudget = safeNumber(p.customerBudget)
      - safeNumber(p.equipmentPrice) / Math.max(1, safeNumber(p.depreciationYears, 5))
      - safeNumber(p.supportFee);
    const usageUnits = safeNumber(p.annualBatches) * safeNumber(p.unitsPerBatch);
    const maxPrice = usageUnits > 0 ? residualBudget / usageUnits : null;
    const priceFeasible = maxPrice === null
      ? true
      : safeNumber(p.chipPrice) >= minPrice && safeNumber(p.chipPrice) <= maxPrice;

    const consumablesTarget = Math.max(0, safeNumber(p.consumablesTargetRevenue));
    const repurchaseDenominator = safeNumber(p.installedBase)
      * clamp(safeNumber(p.activationRate), 0, 1)
      * safeNumber(p.annualBatches)
      * safeNumber(p.unitsPerBatch)
      * safeNumber(p.chipPrice);
    const minRepurchaseRate = repurchaseDenominator > 0
      ? consumablesTarget / repurchaseDenominator
      : null;
    const perEffectiveCustomerRevenue = usageUnits * safeNumber(p.chipPrice);
    const minEffectiveCustomers = perEffectiveCustomerRevenue > 0
      ? consumablesTarget / perEffectiveCustomerRevenue
      : null;
    const frequencyDenominator = effectiveCustomers * safeNumber(p.unitsPerBatch) * safeNumber(p.chipPrice);
    const minAnnualBatches = frequencyDenominator > 0
      ? consumablesTarget / frequencyDenominator
      : null;
    const targetCompletion = consumablesTarget > 0 ? consumablesRevenue / consumablesTarget : null;

    const operatingEnabled = Boolean(operating.enabled);
    const operatingExpense = operatingEnabled
      ? safeNumber(operating.personnelCost)
        + safeNumber(operating.facilityCost)
        + safeNumber(operating.rndCost)
        + safeNumber(operating.salesCost)
        + safeNumber(operating.adminCost)
        + safeNumber(operating.softwareCost)
        + safeNumber(operating.travelSupportCost)
        + safeNumber(operating.depreciationCost)
      : null;
    const interestExpense = cashflow.enabled
      ? safeNumber(cashflow.financingAmount) * clamp(safeNumber(cashflow.annualInterestRate), 0, 1)
      : 0;
    const operatingProfit = operatingEnabled ? grossProfit - operatingExpense : null;
    const operatingMargin = operatingEnabled && totalRevenue > 0 ? operatingProfit / totalRevenue : null;
    const preTaxProfit = operatingEnabled ? operatingProfit - interestExpense : null;
    const incomeTax = operatingEnabled ? Math.max(0, preTaxProfit) * clamp(safeNumber(operating.incomeTaxRate), 0, 1) : null;
    const netProfit = operatingEnabled ? preTaxProfit - incomeTax : null;
    const netMargin = operatingEnabled && totalRevenue > 0 ? netProfit / totalRevenue : null;

    const breakEvenRevenue = operatingEnabled && grossMargin > 0 ? operatingExpense / grossMargin : null;
    const projectContribution = costMode === 'actual'
      ? safeNumber(p.projectPrice) - safeNumber(p.projectUnitCost)
      : safeNumber(p.projectPrice) * clamp(safeNumber(p.projectMargin), 0, 0.99);
    const projectBreakEvenCount = operatingEnabled && projectContribution > 0
      ? operatingExpense / projectContribution
      : null;

    const customerChipRevenue = safeNumber(p.annualBatches) * safeNumber(p.unitsPerBatch) * safeNumber(p.chipPrice);
    const customerSupportRevenue = safeNumber(p.supportFee) + clamp(safeNumber(p.modelAdoptionRate), 0, 1) * safeNumber(p.modelPrice);
    const customerChipCost = costMode === 'actual'
      ? safeNumber(p.annualBatches) * safeNumber(p.unitsPerBatch) * safeNumber(p.chipUnitCost)
      : customerChipRevenue * (1 - clamp(safeNumber(p.chipMargin), 0, 0.99));
    const customerSupportCost = costMode === 'actual'
      ? safeNumber(p.supportCostPerCustomer) + clamp(safeNumber(p.modelAdoptionRate), 0, 1) * safeNumber(p.modelUnitCost)
      : customerSupportRevenue * (1 - clamp(safeNumber(p.supportMargin), 0, 0.99));
    const customerContribution = customerChipRevenue + customerSupportRevenue - customerChipCost - customerSupportCost;
    const customerBreakEvenCount = operatingEnabled && customerContribution > 0
      ? operatingExpense / customerContribution
      : null;

    const capacityEnabled = Boolean(capacity.enabled);
    const projectUtilization = capacityEnabled && safeNumber(capacity.maxAnnualProjects) > 0
      ? safeNumber(p.annualProjects) / safeNumber(capacity.maxAnnualProjects)
      : null;
    const installationUtilization = capacityEnabled && safeNumber(capacity.maxAnnualInstallations) > 0
      ? safeNumber(p.newInstallations) / safeNumber(capacity.maxAnnualInstallations)
      : null;
    const chipCapacityAnnual = safeNumber(capacity.monthlyChipCapacity) * 12;
    const chipUtilization = capacityEnabled && chipCapacityAnnual > 0
      ? annualChipUnits / chipCapacityAnnual
      : null;
    const supportUtilization = capacityEnabled && safeNumber(capacity.maxSupportedCustomers) > 0
      ? safeNumber(p.installedBase) / safeNumber(capacity.maxSupportedCustomers)
      : null;

    const cashEnabled = Boolean(cashflow.enabled);
    const accountsReceivable = cashEnabled
      ? totalRevenue * (1 - clamp(safeNumber(cashflow.upfrontPaymentRate), 0, 1))
        * Math.max(0, safeNumber(cashflow.receivableDays)) / 365
      : null;
    const inventoryOccupation = cashEnabled
      ? consumablesDirectCost * Math.max(0, safeNumber(cashflow.inventoryDays)) / 365
      : null;
    const accountsPayable = cashEnabled
      ? directCost * Math.max(0, safeNumber(cashflow.payableDays)) / 365
      : null;
    const netWorkingCapital = cashEnabled ? accountsReceivable + inventoryOccupation - accountsPayable : null;
    const cashConversionCycle = cashEnabled
      ? Math.max(0, safeNumber(cashflow.receivableDays))
        + Math.max(0, safeNumber(cashflow.inventoryDays))
        - Math.max(0, safeNumber(cashflow.payableDays))
      : null;
    const startupFundingNeed = cashEnabled
      ? Math.max(0, safeNumber(cashflow.initialInvestment) + netWorkingCapital - safeNumber(cashflow.financingAmount))
      : null;
    const simplifiedCashFlow = cashEnabled && operatingEnabled
      ? netProfit + safeNumber(operating.depreciationCost) - Math.max(0, netWorkingCapital)
      : null;

    return {
      equipmentRevenue,
      projectRevenue,
      consumablesRevenue,
      supportRevenue,
      modelRevenue,
      modelSupportRevenue,
      totalRevenue,
      activeCustomers,
      effectiveCustomers,
      annualChipUnits,
      equipmentDirectCost,
      projectDirectCost,
      consumablesDirectCost,
      modelSupportDirectCost,
      directCost,
      grossProfit,
      grossMargin,
      recurringRevenue,
      recurringShare,
      annualCustomerCost,
      budgetUsage,
      minPrice,
      maxPrice,
      priceFeasible,
      consumablesTarget,
      minRepurchaseRate,
      minEffectiveCustomers,
      minAnnualBatches,
      targetCompletion,
      operatingEnabled,
      operatingExpense,
      interestExpense,
      operatingProfit,
      operatingMargin,
      preTaxProfit,
      incomeTax,
      netProfit,
      netMargin,
      breakEvenRevenue,
      projectBreakEvenCount,
      customerBreakEvenCount,
      capacityEnabled,
      projectUtilization,
      installationUtilization,
      chipUtilization,
      supportUtilization,
      cashEnabled,
      accountsReceivable,
      inventoryOccupation,
      accountsPayable,
      netWorkingCapital,
      cashConversionCycle,
      startupFundingNeed,
      simplifiedCashFlow
    };
  }

  function scoreCustomers(profiles, weights) {
    const normalized = weights || [];
    return (profiles || []).map(function (profile) {
      const score = profile.scores.reduce(function (sum, value, index) {
        return sum + value * safeNumber(normalized[index]);
      }, 0);
      return Object.assign({}, profile, { score: score });
    }).sort(function (a, b) { return b.score - a.score; });
  }

  const api = { calculateBusiness, scoreCustomers, clamp, safeNumber };
  root.RW_ENGINE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
