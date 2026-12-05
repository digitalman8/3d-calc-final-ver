export type ProfitMode = 'margin' | 'markup';

export type FilamentMaterial = 'PLA' | 'PLA+' | 'PETG' | 'ABS' | 'ASA' | 'TPU' | 'Resina';

export type FilamentFinish =
  | 'Padrão'
  | 'Fosco'
  | 'Seda'
  | 'Brilhante'
  | 'Translúcido'
  | 'Metálico';

export interface SavedFilament {
  id: number;
  name: string;
  brand: string;
  material: FilamentMaterial;
  colorHex: string;
  finish: FilamentFinish;
  spoolWeightGrams: number;
  remainingGrams: number;
  pricePerSpool: number;
  pricePerKg: number;
  density: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface FilamentsSummary {
  totalSpools: number;
  totalRemainingGrams: number;
  totalStockValue: number;
  lowStockCount: number;
}

export interface PartItem {
  id: string;
  name: string;
  quantity: number;
  weightGrams: number;
  printTimeMinutes: number;
}

export interface FilamentEntry {
  id: string;
  savedFilamentId?: number;
  brand?: string;
  material: FilamentMaterial;
  colorName: string;
  colorHex: string;
  pricePerKg: number;
  weightGrams: number;
  density: number; // g/cm3 (PLA ~1.24, PETG ~1.27, ABS ~1.04)
}

export type PrinterFormFactor = 'corexy' | 'bedslinger' | 'cantilever' | 'resin';

export interface SavedPrinter {
  id: number;
  name: string;
  brand: string;
  model: string;
  formFactor: PrinterFormFactor;
  imageUrl: string;
  powerWatts: number;
  purchasePrice: number;
  lifespanHours: number;
  maintenancePerHour: number;
  depreciationPerHour: number;
  buildVolumeX: number;
  buildVolumeY: number;
  buildVolumeZ: number;
  nozzleMm: number;
  isDefault: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkshopSettings {
  kwhPrice: number;
}

export interface PrinterPreset {
  id: string;
  name: string;
  powerWatts: number;
  depreciationPerHour: number;
}

export interface ExtraCostItem {
  id: string;
  label: string;
  cost: number;
}

export type ChannelId =
  | 'direct_pix'
  | 'direct_card'
  | 'shopee'
  | 'ml_classic'
  | 'ml_premium'
  | 'amazon';

export type QuoteStatus =
  | 'orcado'
  | 'aprovado'
  | 'produzindo'
  | 'entregue'
  | 'cancelado';

export type AppTab = 'simulator' | 'quotes' | 'sales' | 'filaments' | 'printers';

export type SalesPeriod =
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'this_year'
  | 'all';

export interface SalesTimePoint {
  key: string;
  label: string;
  revenue: number;
  profit: number;
  cost: number;
  ordersCount: number;
}

export interface SalesChannelBreakdown {
  channelId: string;
  channelName: string;
  ordersCount: number;
  totalUnits: number;
  revenue: number;
  cost: number;
  profit: number;
  sharePct: number;
}

export interface DeliveredSalesSummary {
  period: SalesPeriod;
  granularity: 'day' | 'month';
  kpis: {
    revenue: number;
    productionCost: number;
    netProfit: number;
    averageTicket: number;
    averageMarginPct: number;
    ordersCount: number;
    totalUnits: number;
    totalWeightGrams: number;
    totalPrintMinutes: number;
  };
  series: SalesTimePoint[];
  byChannel: SalesChannelBreakdown[];
  items: SavedQuote[];
}

export interface ChannelOverride {
  commissionPct?: number;
  fixedFee?: number;
  shippingSubsidy?: number;
  installmentsMode?: boolean; // direct_card: 12x vs à vista
  cpfHighVolume?: boolean; // shopee: +R$3,00
  proPlan?: boolean; // amazon: R$0 fixed vs R$2
}

export interface QuoteState {
  clientName: string;
  projectName: string;
  sourceLabel: string;
  sourceLink: string;
  objectImageUrl: string;

  // Toggle: Multipeças
  multiPartEnabled: boolean;
  parts: PartItem[];

  // Toggle no Resumo (Bloco 5): Multiplicar para mais de 1 produto na mesma impressão
  batchMultiplierEnabled: boolean;
  batchMultiplierQty: number;

  // Materiais / Filamentos (used when single-part or as breakdown)
  filaments: FilamentEntry[];

  // Toggle: Extras / Acabamento
  extrasEnabled: boolean;
  extras: ExtraCostItem[];

  // Tempo e máquina
  printHours: number;
  printMinutes: number;
  savedPrinterId?: number;
  printerPresetId: string;
  powerWatts: number;
  kwhPrice: number;
  depreciationPerHour: number;

  // Toggle: Mão de obra
  laborEnabled: boolean;
  laborMinutes: number;
  laborHourlyRate: number;

  // Toggle: Taxa de falhas
  failureRateEnabled: boolean;
  failureRatePct: number;

  // Margem-alvo
  profitMode: ProfitMode; // 'margin' (sobre preço de venda) | 'markup' (sobre custo)
  targetProfitPct: number;

  // Toggle: Impostos
  taxEnabled: boolean;
  taxPct: number;

  // Customizações por canal
  selectedChannelId: ChannelId;
  channelOverrides: Partial<Record<ChannelId, ChannelOverride>>;
}

export interface ChannelSimulation {
  id: ChannelId;
  name: string;
  subtitle: string;
  badge?: string;
  suggestedPrice: number;
  unitSuggestedPrice: number;
  commissionPct: number;
  commissionValue: number;
  fixedFee: number;
  shippingSubsidy: number;
  taxValue: number;
  totalFees: number;
  netReceived: number;
  netProfit: number;
  effectiveMarginPct: number;
  note: string;
}

export interface CalculationResult {
  totalUnits: number;
  batchMultiplier: number;
  totalWeightGrams: number;
  totalFilamentMeters: number;
  spoolPercentUsed: number;
  totalPrintMinutes: number;

  materialCost: number;
  extrasCost: number;
  energyCost: number;
  depreciationCost: number;
  laborCost: number;
  baseProductionCost: number;
  failureReserveCost: number;
  totalProductionCost: number;

  unitProductionCost: number;
  suggestedPrice: number;
  unitSuggestedPrice: number;
  taxCost: number;
  netProfit: number;
  unitNetProfit: number;
  effectiveMarginPct: number;
  effectiveMarkupPct: number;

  channels: ChannelSimulation[];
}

export interface SavedQuote {
  id: number;
  code: string;
  createdAt: string;
  updatedAt: string;
  deliveredAt?: string | null;
  clientName: string;
  projectName: string;
  objectImageUrl: string;
  status: QuoteStatus;
  channelId: ChannelId;
  channelName: string;
  totalUnits: number;
  totalWeightGrams: number;
  totalPrintMinutes: number;
  totalProductionCost: number;
  suggestedPrice: number;
  unitSuggestedPrice: number;
  netProfit: number;
  effectiveMarginPct: number;
  notes: string;
  state: QuoteState;
}

export interface QuotesSummary {
  totalCount: number;
  openCount: number;
  openTotal: number;
  confirmedCount: number;
  confirmedTotal: number;
  confirmedProfit: number;
  byStatus: Record<QuoteStatus, number>;
}
