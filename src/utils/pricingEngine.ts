import type {
  CalculationResult,
  ChannelId,
  ChannelSimulation,
  FilamentMaterial,
  PrinterPreset,
  QuoteState,
} from '../types/calculator';

export const MATERIAL_DENSITIES: Record<FilamentMaterial, number> = {
  PLA: 1.24,
  'PLA+': 1.24,
  PETG: 1.27,
  ABS: 1.04,
  ASA: 1.07,
  TPU: 1.21,
  Resina: 1.15,
};

export const MATERIAL_DEFAULT_PRICES: Record<FilamentMaterial, number> = {
  PLA: 110,
  'PLA+': 125,
  PETG: 130,
  ABS: 115,
  ASA: 165,
  TPU: 155,
  Resina: 190,
};

export const PRINTER_PRESETS: PrinterPreset[] = [
  { id: 'bambu-a1', name: 'Bambu Lab A1 / A1 Mini', powerWatts: 130, depreciationPerHour: 1.2 },
  { id: 'bambu-p1s', name: 'Bambu Lab P1S / X1C', powerWatts: 160, depreciationPerHour: 1.8 },
  { id: 'creality-k1', name: 'Creality K1 / K1 Max', powerWatts: 180, depreciationPerHour: 1.4 },
  { id: 'ender-3', name: 'Creality Ender 3 V3 / S1', powerWatts: 120, depreciationPerHour: 0.75 },
  { id: 'custom', name: 'Personalizada', powerWatts: 150, depreciationPerHour: 1.0 },
];

/**
 * Estimates filament length in meters for 1.75mm filament given weight (g) and density (g/cm³).
 * Cross-sectional area of 1.75mm diameter = pi * (0.0875 cm)^2 ≈ 0.0240528 cm².
 * Weight per meter (100 cm) = area * 100 * density.
 */
export function gramsToMeters(weightGrams: number, density = 1.24): number {
  const gramsPerMeter = Math.PI * 0.0875 * 0.0875 * 100 * density;
  return gramsPerMeter > 0 ? weightGrams / gramsPerMeter : 0;
}

/**
 * Reverse-calculates the required selling price so that after deducting
 * percentage fees (commission + tax) and fixed fees, the seller retains
 * exactly `totalCost + targetProfit`.
 */
function solveReversePrice(
  targetNetBeforeFees: number,
  commissionPct: number,
  taxPct: number,
  fixedFee: number,
  shippingSubsidy = 0
): number {
  const rate = (commissionPct + taxPct) / 100;
  if (rate >= 0.95) return (targetNetBeforeFees + fixedFee + shippingSubsidy) * 20;
  return (targetNetBeforeFees + fixedFee + shippingSubsidy) / (1 - rate);
}

/**
 * Shopee Brasil 2026 unified tiered fee schedule (CNPJ / standard CPF):
 * - < R$ 9,00: 20% + 50% of item price
 * - R$ 9,00 – R$ 79,99: 20% + R$ 4,50
 * - R$ 80,00 – R$ 99,99: 14% + R$ 16,00
 * - R$ 100,00 – R$ 199,99: 14% + R$ 20,00
 * - >= R$ 200,00: 14% + R$ 26,00
 * Optional: CPF > 450 orders / 90 days adds +R$ 3,00 fixed fee.
 */
function solveShopee2026(
  targetNet: number,
  taxPct: number,
  cpfHighVolume: boolean,
  customCommission?: number,
  customFixed?: number
): { price: number; commissionPct: number; fixedFee: number; tierLabel: string } {
  const cpfExtra = cpfHighVolume ? 3.0 : 0;

  if (customCommission !== undefined || customFixed !== undefined) {
    const comm = customCommission ?? 20;
    const fixed = (customFixed ?? 4.5) + cpfExtra;
    const price = solveReversePrice(targetNet, comm, taxPct, fixed);
    return { price, commissionPct: comm, fixedFee: fixed, tierLabel: 'Taxa personalizada' };
  }

  const tiers = [
    { min: 9, max: 79.99, comm: 20, fixed: 4.5 + cpfExtra, label: 'Faixa R$ 9 – R$ 79,99 (20% + R$ 4,50)' },
    { min: 80, max: 99.99, comm: 14, fixed: 16.0 + cpfExtra, label: 'Faixa R$ 80 – R$ 99,99 (14% + R$ 16,00)' },
    { min: 100, max: 199.99, comm: 14, fixed: 20.0 + cpfExtra, label: 'Faixa R$ 100 – R$ 199,99 (14% + R$ 20,00)' },
    { min: 200, max: Infinity, comm: 14, fixed: 26.0 + cpfExtra, label: 'Faixa ≥ R$ 200 (14% + R$ 26,00)' },
  ];

  // Try each tier and pick the first valid self-consistent tier
  for (const tier of tiers) {
    const candidate = solveReversePrice(targetNet, tier.comm, taxPct, tier.fixed);
    if (candidate >= tier.min && candidate <= tier.max) {
      return { price: candidate, commissionPct: tier.comm, fixedFee: tier.fixed, tierLabel: tier.label };
    }
    // If candidate is below min of this tier, check if previous tier overflowed into this tier
    if (candidate < tier.min) {
      // Boundary price at tier.min
      return {
        price: tier.min,
        commissionPct: tier.comm,
        fixedFee: tier.fixed,
        tierLabel: `${tier.label} (piso da faixa)`,
      };
    }
  }

  const top = tiers[tiers.length - 1];
  return {
    price: solveReversePrice(targetNet, top.comm, taxPct, top.fixed),
    commissionPct: top.comm,
    fixedFee: top.fixed,
    tierLabel: top.label,
  };
}

/**
 * Mercado Livre 2026:
 * - < R$ 79,00: commission% + fixed fee (~R$ 6,50)
 * - >= R$ 79,00: commission% + free shipping subsidy (default R$ 18,90, editable)
 */
function solveMercadoLivre(
  targetNet: number,
  taxPct: number,
  commissionPct: number,
  fixedUnder79: number,
  shippingOver79: number
): { price: number; fixedFee: number; shippingSubsidy: number; note: string } {
  const under79 = solveReversePrice(targetNet, commissionPct, taxPct, fixedUnder79, 0);
  if (under79 < 79) {
    return {
      price: under79,
      fixedFee: fixedUnder79,
      shippingSubsidy: 0,
      note: `Abaixo de R$ 79: tarifa fixa de R$ ${fixedUnder79.toFixed(2).replace('.', ',')}`,
    };
  }
  const over79 = solveReversePrice(targetNet, commissionPct, taxPct, 0, shippingOver79);
  return {
    price: Math.max(79, over79),
    fixedFee: 0,
    shippingSubsidy: shippingOver79,
    note: `Acima de R$ 79: sem taxa fixa + subsídio frete grátis`,
  };
}

export function calculateQuote(state: QuoteState): CalculationResult {
  // 1. Units, batch multiplier, weight, and print time
  const batchMultiplier = state.batchMultiplierEnabled
    ? Math.max(1, Math.round(state.batchMultiplierQty || 1))
    : 1;

  const baseUnits = state.multiPartEnabled
    ? Math.max(
        1,
        state.parts.reduce((sum, p) => sum + Math.max(1, p.quantity), 0)
      )
    : 1;

  const totalUnits = baseUnits * batchMultiplier;

  const primaryFilamentPricePerKg = state.filaments[0]?.pricePerKg ?? 115;
  const primaryDensity = state.filaments[0]?.density ?? 1.24;

  let baseWeightGrams = 0;
  let baseFilamentMeters = 0;
  let baseMaterialCost = 0;

  if (state.multiPartEnabled) {
    // Sum weight from parts, and distribute proportionally across filaments or use primary price
    const partsWeight = state.parts.reduce(
      (sum, p) => sum + Math.max(0, p.weightGrams) * Math.max(1, p.quantity),
      0
    );
    const filamentDeclaredWeight = state.filaments.reduce(
      (sum, f) => sum + Math.max(0, f.weightGrams),
      0
    );

    if (filamentDeclaredWeight > 0 && state.filaments.length > 1) {
      // Weighted average price & density from configured filaments
      const weightedPrice =
        state.filaments.reduce((sum, f) => sum + f.pricePerKg * f.weightGrams, 0) /
        filamentDeclaredWeight;
      const weightedDensity =
        state.filaments.reduce((sum, f) => sum + f.density * f.weightGrams, 0) /
        filamentDeclaredWeight;

      baseWeightGrams = partsWeight;
      baseFilamentMeters = gramsToMeters(baseWeightGrams, weightedDensity);
      baseMaterialCost = (baseWeightGrams / 1000) * weightedPrice;
    } else {
      baseWeightGrams = partsWeight;
      baseFilamentMeters = gramsToMeters(baseWeightGrams, primaryDensity);
      baseMaterialCost = (baseWeightGrams / 1000) * primaryFilamentPricePerKg;
    }
  } else {
    for (const f of state.filaments) {
      const g = Math.max(0, f.weightGrams);
      baseWeightGrams += g;
      baseFilamentMeters += gramsToMeters(g, f.density);
      baseMaterialCost += (g / 1000) * Math.max(0, f.pricePerKg);
    }
  }

  const totalWeightGrams = baseWeightGrams * batchMultiplier;
  const totalFilamentMeters = baseFilamentMeters * batchMultiplier;
  const materialCost = baseMaterialCost * batchMultiplier;
  const spoolPercentUsed = (totalWeightGrams / 1000) * 100;

  // 2. Print time
  const basePrintMinutes = state.multiPartEnabled
    ? state.parts.reduce(
        (sum, p) => sum + Math.max(0, p.printTimeMinutes) * Math.max(1, p.quantity),
        0
      )
    : Math.max(0, state.printHours) * 60 + Math.max(0, state.printMinutes);

  const totalPrintMinutes = basePrintMinutes * batchMultiplier;
  const totalPrintHours = totalPrintMinutes / 60;

  // 3. Operational costs
  const energyCost = (Math.max(0, state.powerWatts) / 1000) * totalPrintHours * Math.max(0, state.kwhPrice);
  const depreciationCost = totalPrintHours * Math.max(0, state.depreciationPerHour);
  const laborCost = state.laborEnabled
    ? (Math.max(0, state.laborMinutes) / 60) * Math.max(0, state.laborHourlyRate) * batchMultiplier
    : 0;
  const extrasCost = state.extrasEnabled
    ? state.extras.reduce((sum, item) => sum + Math.max(0, item.cost), 0) * batchMultiplier
    : 0;

  const baseProductionCost = materialCost + energyCost + depreciationCost + laborCost + extrasCost;

  // 4. Failure rate reserve (applied on material + machine time cost)
  const failureBase = materialCost + energyCost + depreciationCost;
  const failureReserveCost = state.failureRateEnabled
    ? failureBase * (Math.max(0, state.failureRatePct) / 100)
    : 0;

  const totalProductionCost = baseProductionCost + failureReserveCost;
  const unitProductionCost = totalProductionCost / totalUnits;

  // 5. Target profit & suggested direct price
  const taxPct = state.taxEnabled ? Math.max(0, Math.min(50, state.taxPct)) : 0;
  const targetPct = Math.max(0, state.targetProfitPct);

  let suggestedPrice = 0;
  let targetNetProfit = 0;

  if (state.profitMode === 'margin') {
    // Margin on selling price: NetProfit / Price = targetPct / 100
    // Price - Price*(taxPct/100) - totalProductionCost = Price*(targetPct/100)
    // Price * (1 - taxPct/100 - targetPct/100) = totalProductionCost
    const denom = Math.max(0.05, 1 - (taxPct + targetPct) / 100);
    suggestedPrice = totalProductionCost / denom;
    targetNetProfit = suggestedPrice * (targetPct / 100);
  } else {
    // Markup on cost: NetProfit = totalProductionCost * (targetPct / 100)
    targetNetProfit = totalProductionCost * (targetPct / 100);
    suggestedPrice = solveReversePrice(totalProductionCost + targetNetProfit, 0, taxPct, 0);
  }

  const taxCost = suggestedPrice * (taxPct / 100);
  const netProfit = suggestedPrice - totalProductionCost - taxCost;
  const unitSuggestedPrice = suggestedPrice / totalUnits;
  const unitNetProfit = netProfit / totalUnits;
  const effectiveMarginPct = suggestedPrice > 0 ? (netProfit / suggestedPrice) * 100 : 0;
  const effectiveMarkupPct = totalProductionCost > 0 ? (netProfit / totalProductionCost) * 100 : 0;

  // Target net after channel fees & taxes so EVERY channel preserves the exact same net profit!
  const targetNetForChannels = totalProductionCost + targetNetProfit;

  // 6. Sales channels simulation (Brazil 2026)
  const buildChannel = (
    id: ChannelId,
    name: string,
    subtitle: string,
    price: number,
    commissionPct: number,
    fixedFee: number,
    shippingSubsidy: number,
    note: string,
    badge?: string
  ): ChannelSimulation => {
    const commissionValue = price * (commissionPct / 100);
    const channelTaxValue = price * (taxPct / 100);
    const totalFees = commissionValue + fixedFee + shippingSubsidy;
    const netReceived = price - totalFees;
    const channelNetProfit = netReceived - channelTaxValue - totalProductionCost;
    const channelMargin = price > 0 ? (channelNetProfit / price) * 100 : 0;

    return {
      id,
      name,
      subtitle,
      badge,
      suggestedPrice: price,
      unitSuggestedPrice: price / totalUnits,
      commissionPct,
      commissionValue,
      fixedFee,
      shippingSubsidy,
      taxValue: channelTaxValue,
      totalFees,
      netReceived,
      netProfit: channelNetProfit,
      effectiveMarginPct: channelMargin,
      note,
    };
  };

  // Channel 1: Venda Direta PIX / Dinheiro
  const pixOv = state.channelOverrides.direct_pix;
  const pixComm = pixOv?.commissionPct ?? 0;
  const pixFixed = pixOv?.fixedFee ?? 0;
  const pixPrice = solveReversePrice(targetNetForChannels, pixComm, taxPct, pixFixed);

  // Channel 2: Venda Direta Cartão Crédito
  const cardOv = state.channelOverrides.direct_card;
  const is12x = cardOv?.installmentsMode ?? false;
  const cardComm = cardOv?.commissionPct ?? (is12x ? 10.5 : 3.0);
  const cardFixed = cardOv?.fixedFee ?? 0;
  const cardPrice = solveReversePrice(targetNetForChannels, cardComm, taxPct, cardFixed);

  // Channel 3: Shopee Brasil 2026
  const shopeeOv = state.channelOverrides.shopee;
  const shopeeCpf = shopeeOv?.cpfHighVolume ?? false;
  const shopeeCalc = solveShopee2026(
    targetNetForChannels,
    taxPct,
    shopeeCpf,
    shopeeOv?.commissionPct,
    shopeeOv?.fixedFee
  );

  // Channel 4: Mercado Livre Clássico
  const mlClassicOv = state.channelOverrides.ml_classic;
  const mlClassicComm = mlClassicOv?.commissionPct ?? 12.0;
  const mlClassicFixed = mlClassicOv?.fixedFee ?? 6.5;
  const mlClassicShip = mlClassicOv?.shippingSubsidy ?? 18.9;
  const mlClassicCalc = solveMercadoLivre(
    targetNetForChannels,
    taxPct,
    mlClassicComm,
    mlClassicFixed,
    mlClassicShip
  );

  // Channel 5: Mercado Livre Premium
  const mlPremOv = state.channelOverrides.ml_premium;
  const mlPremComm = mlPremOv?.commissionPct ?? 17.0;
  const mlPremFixed = mlPremOv?.fixedFee ?? 6.5;
  const mlPremShip = mlPremOv?.shippingSubsidy ?? 18.9;
  const mlPremCalc = solveMercadoLivre(
    targetNetForChannels,
    taxPct,
    mlPremComm,
    mlPremFixed,
    mlPremShip
  );

  // Channel 6: Amazon Brasil
  const amzOv = state.channelOverrides.amazon;
  const amzPro = amzOv?.proPlan ?? false;
  const amzComm = amzOv?.commissionPct ?? 13.0;
  const amzFixed = amzOv?.fixedFee ?? (amzPro ? 0 : 2.0);
  const amzPrice = solveReversePrice(targetNetForChannels, amzComm, taxPct, amzFixed);

  const channels: ChannelSimulation[] = [
    buildChannel(
      'direct_pix',
      'Venda Direta (PIX)',
      'WhatsApp, Instagram ou presencial',
      pixPrice,
      pixComm,
      pixFixed,
      0,
      pixComm === 0 ? 'Taxa zero no PIX direto' : `Gateway PIX ${pixComm}%`,
      'Melhor Margem'
    ),
    buildChannel(
      'direct_card',
      is12x ? 'Cartão de Crédito (12x)' : 'Cartão de Crédito (À vista)',
      'Maquininha / Link de pagamento',
      cardPrice,
      cardComm,
      cardFixed,
      0,
      is12x ? 'Média 12x InfinitePay / Ton / SumUp' : 'Média crédito à vista (2,7% – 3,2%)'
    ),
    buildChannel(
      'shopee',
      'Shopee Brasil',
      'Tabela unificada 2026 (Frete Grátis)',
      shopeeCalc.price,
      shopeeCalc.commissionPct,
      shopeeCalc.fixedFee,
      0,
      shopeeCalc.tierLabel,
      'Escalonada 2026'
    ),
    buildChannel(
      'ml_classic',
      'Mercado Livre Clássico',
      'Exposição padrão (sem 12x s/ juros)',
      mlClassicCalc.price,
      mlClassicComm,
      mlClassicCalc.fixedFee,
      mlClassicCalc.shippingSubsidy,
      mlClassicCalc.note
    ),
    buildChannel(
      'ml_premium',
      'Mercado Livre Premium',
      'Exposição máxima + 12x sem juros',
      mlPremCalc.price,
      mlPremComm,
      mlPremCalc.fixedFee,
      mlPremCalc.shippingSubsidy,
      mlPremCalc.note,
      '12x s/ Juros'
    ),
    buildChannel(
      'amazon',
      'Amazon Brasil',
      amzPro ? 'Plano Profissional (R$ 19/mês)' : 'Plano Individual (+R$ 2/item)',
      amzPrice,
      amzComm,
      amzFixed,
      0,
      `Comissão média categoria Casa/3D (${amzComm}%)`
    ),
  ];

  return {
    totalUnits,
    batchMultiplier,
    totalWeightGrams,
    totalFilamentMeters,
    spoolPercentUsed,
    totalPrintMinutes,
    materialCost,
    extrasCost,
    energyCost,
    depreciationCost,
    laborCost,
    baseProductionCost,
    failureReserveCost,
    totalProductionCost,
    unitProductionCost,
    suggestedPrice,
    unitSuggestedPrice,
    taxCost,
    netProfit,
    unitNetProfit,
    effectiveMarginPct,
    effectiveMarkupPct,
    channels,
  };
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatDuration(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}
