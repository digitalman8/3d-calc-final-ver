import { describe, expect, it } from 'vitest';
import { calculateQuote } from './pricingEngine';
import type { QuoteState } from '../types/calculator';

const baseState: QuoteState = {
  clientName: 'Cliente Teste',
  projectName: 'Peça Teste',
  sourceLabel: 'Manual',
  sourceLink: '',
  objectImageUrl: '',
  multiPartEnabled: false,
  batchMultiplierEnabled: false,
  batchMultiplierQty: 5,
  parts: [
    { id: '1', name: 'Base', quantity: 2, weightGrams: 50, printTimeMinutes: 90 },
    { id: '2', name: 'Tampa', quantity: 2, weightGrams: 25, printTimeMinutes: 45 },
  ],
  filaments: [
    {
      id: 'f1',
      material: 'PLA',
      colorName: 'Preto',
      colorHex: '#1E293B',
      pricePerKg: 100,
      weightGrams: 100,
      density: 1.24,
    },
  ],
  extrasEnabled: false,
  extras: [{ id: 'e1', label: 'Embalagem', cost: 4 }],
  printHours: 2,
  printMinutes: 0,
  printerPresetId: 'bambu-a1',
  powerWatts: 100,
  kwhPrice: 1.0,
  depreciationPerHour: 1.0,
  laborEnabled: false,
  laborMinutes: 15,
  laborHourlyRate: 40,
  failureRateEnabled: true,
  failureRatePct: 10,
  profitMode: 'margin',
  targetProfitPct: 50,
  taxEnabled: false,
  taxPct: 6,
  selectedChannelId: 'direct_pix',
  channelOverrides: {},
};

describe('pricingEngine', () => {
  it('calculates base production cost and margin on selling price accurately', () => {
    const res = calculateQuote(baseState);
    // Material: 100g @ R$100/kg = R$10.00
    // Energy: 0.1kW * 2h * R$1.00 = R$0.20
    // Depreciation: 2h * R$1.00 = R$2.00
    // Base = 12.20; Failure 10% = 1.22; Total cost = 13.42
    expect(res.materialCost).toBeCloseTo(10, 2);
    expect(res.energyCost).toBeCloseTo(0.2, 2);
    expect(res.depreciationCost).toBeCloseTo(2.0, 2);
    expect(res.failureReserveCost).toBeCloseTo(1.22, 2);
    expect(res.totalProductionCost).toBeCloseTo(13.42, 2);

    // Margin 50% on selling price => Suggested = 13.42 / 0.5 = 26.84
    expect(res.suggestedPrice).toBeCloseTo(26.84, 2);
    expect(res.netProfit).toBeCloseTo(13.42, 2);
    expect(res.effectiveMarginPct).toBeCloseTo(50, 1);
  });

  it('respects failureRateEnabled=false and markup mode', () => {
    const res = calculateQuote({
      ...baseState,
      failureRateEnabled: false,
      profitMode: 'markup',
      targetProfitPct: 100,
    });
    expect(res.failureReserveCost).toBe(0);
    expect(res.totalProductionCost).toBeCloseTo(12.2, 2);
    expect(res.suggestedPrice).toBeCloseTo(24.4, 2);
    expect(res.effectiveMarkupPct).toBeCloseTo(100, 1);
  });

  it('calculates multi-part totals when multiPartEnabled is true', () => {
    const res = calculateQuote({ ...baseState, multiPartEnabled: true });
    // 2*50g + 2*25g = 150g; 4 units total; 2*90 + 2*45 = 270min
    expect(res.totalUnits).toBe(4);
    expect(res.totalWeightGrams).toBe(150);
    expect(res.totalPrintMinutes).toBe(270);
    expect(res.unitSuggestedPrice).toBeCloseTo(res.suggestedPrice / 4, 2);
  });

  it('preserves target net profit across Shopee and Mercado Livre channels', () => {
    const res = calculateQuote(baseState);
    const shopee = res.channels.find((c) => c.id === 'shopee')!;
    const mlClassic = res.channels.find((c) => c.id === 'ml_classic')!;

    // Shopee under R$ 79.99 uses 20% + R$ 4.50
    expect(shopee.commissionPct).toBe(20);
    expect(shopee.fixedFee).toBe(4.5);
    expect(shopee.netProfit).toBeCloseTo(res.netProfit, 1);

    // ML Classic under R$ 79 uses 12% + R$ 6.50
    expect(mlClassic.commissionPct).toBe(12);
    expect(mlClassic.fixedFee).toBe(6.5);
    expect(mlClassic.netProfit).toBeCloseTo(res.netProfit, 1);
  });

  it('scales total cost, weight, time, and price when batchMultiplierEnabled is true', () => {
    const single = calculateQuote(baseState);
    const batch5 = calculateQuote({
      ...baseState,
      batchMultiplierEnabled: true,
      batchMultiplierQty: 5,
    });

    expect(batch5.batchMultiplier).toBe(5);
    expect(batch5.totalUnits).toBe(5);
    expect(batch5.totalWeightGrams).toBeCloseTo(single.totalWeightGrams * 5, 2);
    expect(batch5.totalPrintMinutes).toBe(single.totalPrintMinutes * 5);
    expect(batch5.totalProductionCost).toBeCloseTo(single.totalProductionCost * 5, 2);
    expect(batch5.suggestedPrice).toBeCloseTo(single.suggestedPrice * 5, 2);
    expect(batch5.unitSuggestedPrice).toBeCloseTo(single.suggestedPrice, 2);
  });
});
