import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import type {
  AppTab,
  DeliveredSalesSummary,
  FilamentMaterial,
  FilamentsSummary,
  QuoteState,
  QuoteStatus,
  QuotesSummary,
  SalesPeriod,
  SavedFilament,
  SavedPrinter,
  SavedQuote,
  WorkshopSettings,
} from './types/calculator';
import type { ParsedModelData } from './utils/fileParser';
import {
  calculateQuote,
  formatBRL,
  formatDuration,
  MATERIAL_DEFAULT_PRICES,
  MATERIAL_DENSITIES,
} from './utils/pricingEngine';
import {
  createQuoteApi,
  deleteQuoteApi,
  duplicateQuoteApi,
  fetchQuotes,
  fetchSalesSummary,
  updateQuoteApi,
  updateQuoteStatusApi,
  type QuoteWritePayload,
} from './services/quotesApi';
import {
  adjustFilamentStockApi,
  createFilamentApi,
  deleteFilamentApi,
  fetchFilaments,
  updateFilamentApi,
  type FilamentWritePayload,
} from './services/filamentsApi';
import {
  createPrinterApi,
  deletePrinterApi,
  fetchPrinters,
  setDefaultPrinterApi,
  updatePrinterApi,
  updateWorkshopSettingsApi,
  type PrinterWritePayload,
} from './services/printersApi';
import { HeaderBar } from './components/HeaderBar';
import { FlowConnector } from './components/FlowConnector';
import { SavedQuotesView } from './components/SavedQuotesView';
import { SalesSummaryView } from './components/SalesSummaryView';
import { FilamentsShelfView } from './components/FilamentsShelfView';
import { FilamentFormModal } from './components/FilamentFormModal';
import { PrintersBenchView } from './components/PrintersBenchView';
import { PrinterFormModal } from './components/PrinterFormModal';
import {
  StockDeductModal,
  type PendingStockDeduction,
  type PendingStockDeductionItem,
} from './components/StockDeductModal';
import { QuotePrintModal, type PrintableQuoteData } from './components/QuotePrintModal';
import { InputFileBlock } from './components/blocks/InputFileBlock';
import { FilamentBlock } from './components/blocks/FilamentBlock';
import { PrintTimeBlock } from './components/blocks/PrintTimeBlock';
import { MarginFailureBlock } from './components/blocks/MarginFailureBlock';
import { SummaryPanel } from './components/blocks/SummaryPanel';
import { SalesChannelsBlock } from './components/blocks/SalesChannelsBlock';

const LEGACY_STORAGE_KEY = 'calc3d_saved_quotes_v1';

const INITIAL_STATE: QuoteState = {
  clientName: '',
  projectName: 'Suporte Headset Minimalista',
  sourceLabel: 'Exemplo inicial',
  sourceLink: '',
  objectImageUrl: '',

  multiPartEnabled: false,
  parts: [
    { id: 'p1', name: 'Base Principal', quantity: 1, weightGrams: 82, printTimeMinutes: 145 },
    { id: 'p2', name: 'Haste Superior', quantity: 1, weightGrams: 36, printTimeMinutes: 80 },
  ],

  batchMultiplierEnabled: false,
  batchMultiplierQty: 5,

  filaments: [
    {
      id: 'f1',
      material: 'PLA+',
      colorName: 'Preto',
      colorHex: '#1E293B',
      pricePerKg: 125,
      weightGrams: 118,
      density: MATERIAL_DENSITIES['PLA+'],
    },
  ],

  extrasEnabled: false,
  extras: [{ id: 'e1', label: 'Embalagem + Etiqueta', cost: 3.5 }],

  printHours: 3,
  printMinutes: 45,
  printerPresetId: 'bambu-a1',
  powerWatts: 130,
  kwhPrice: 0.95,
  depreciationPerHour: 1.2,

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

const EMPTY_SUMMARY: QuotesSummary = {
  totalCount: 0,
  openCount: 0,
  openTotal: 0,
  confirmedCount: 0,
  confirmedTotal: 0,
  confirmedProfit: 0,
  byStatus: {
    orcado: 0,
    aprovado: 0,
    produzindo: 0,
    entregue: 0,
    cancelado: 0,
  },
};

const EMPTY_FILAMENTS_SUMMARY: FilamentsSummary = {
  totalSpools: 0,
  totalRemainingGrams: 0,
  totalStockValue: 0,
  lowStockCount: 0,
};

function readLegacyQuotes(): Array<{
  clientName?: string;
  projectName?: string;
  totalUnits?: number;
  totalWeightGrams?: number;
  totalPrintMinutes?: number;
  totalProductionCost?: number;
  suggestedPrice?: number;
  netProfit?: number;
  effectiveMarginPct?: number;
  state?: Partial<QuoteState>;
}> {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('simulator');
  const [state, setState] = useState<QuoteState>(INITIAL_STATE);
  const [editingQuote, setEditingQuote] = useState<{ id: number; code: string } | null>(null);

  // Quotes state (SQLite backend)
  const [quotes, setQuotes] = useState<SavedQuote[]>([]);
  const [summary, setSummary] = useState<QuotesSummary>(EMPTY_SUMMARY);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Filaments shelf state (SQLite backend)
  const [savedFilaments, setSavedFilaments] = useState<SavedFilament[]>([]);
  const [filamentsSummary, setFilamentsSummary] = useState<FilamentsSummary>(
    EMPTY_FILAMENTS_SUMMARY
  );
  const [loadingFilaments, setLoadingFilaments] = useState(false);
  const [filamentModalOpen, setFilamentModalOpen] = useState(false);
  const [editingFilament, setEditingFilament] = useState<SavedFilament | null>(null);
  const [defaultModalMaterial, setDefaultModalMaterial] = useState<FilamentMaterial>('PLA+');
  const [isSavingFilament, setIsSavingFilament] = useState(false);

  // Printers bench & workshop settings state (SQLite backend)
  const [savedPrinters, setSavedPrinters] = useState<SavedPrinter[]>([]);
  const [workshopSettings, setWorkshopSettings] = useState<WorkshopSettings>({ kwhPrice: 0.95 });
  const [loadingPrinters, setLoadingPrinters] = useState(false);
  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [editingPrinter, setEditingPrinter] = useState<SavedPrinter | null>(null);
  const [isSavingPrinter, setIsSavingPrinter] = useState(false);
  const [defaultPrinterApplied, setDefaultPrinterApplied] = useState(false);

  // Optional Stock Deduction modal when moving a quote to "Produzindo"
  const [pendingDeduction, setPendingDeduction] = useState<PendingStockDeduction | null>(null);
  const [isDeductingStock, setIsDeductingStock] = useState(false);

  // Filters for Saved Quotes tab
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [monthFilter, setMonthFilter] = useState('');

  // Delivered Sales Summary tab state
  const [salesSummary, setSalesSummary] = useState<DeliveredSalesSummary | null>(null);
  const [loadingSales, setLoadingSales] = useState(false);
  const [salesPeriod, setSalesPeriod] = useState<SalesPeriod>('this_month');
  const [salesChannel, setSalesChannel] = useState('todos');

  // Legacy localStorage count
  const [legacyCount, setLegacyCount] = useState(() => readLegacyQuotes().length);

  // Print/PDF Modal
  const [printData, setPrintData] = useState<PrintableQuoteData | null>(null);

  // Toast
  const [toast, setToast] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);

  const result = useMemo(() => calculateQuote(state), [state]);

  const selectedChannel = useMemo(
    () =>
      result.channels.find((c) => c.id === state.selectedChannelId) ?? result.channels[0],
    [result.channels, state.selectedChannelId]
  );

  const officialPrice = selectedChannel?.suggestedPrice ?? result.suggestedPrice;
  const officialUnitPrice = selectedChannel?.unitSuggestedPrice ?? result.unitSuggestedPrice;
  const officialProfit = selectedChannel?.netProfit ?? result.netProfit;
  const officialMargin = selectedChannel?.effectiveMarginPct ?? result.effectiveMarginPct;

  const showToast = (text: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ text, kind });
    setTimeout(() => setToast(null), 3200);
  };

  const loadQuotes = useCallback(async () => {
    setLoadingQuotes(true);
    try {
      const data = await fetchQuotes({
        search,
        status: statusFilter,
        month: monthFilter,
      });
      setQuotes(data.items);
      setSummary(data.summary);
      setApiError(null);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Falha ao conectar no servidor');
    } finally {
      setLoadingQuotes(false);
    }
  }, [search, statusFilter, monthFilter]);

  const loadFilaments = useCallback(async () => {
    setLoadingFilaments(true);
    try {
      const data = await fetchFilaments();
      setSavedFilaments(data.items);
      setFilamentsSummary(data.summary);
    } catch {
      // ignore if API temporarily offline; error is surfaced via quotes check
    } finally {
      setLoadingFilaments(false);
    }
  }, []);

  const loadPrinters = useCallback(async () => {
    setLoadingPrinters(true);
    try {
      const data = await fetchPrinters();
      setSavedPrinters(data.items);
      setWorkshopSettings(data.settings);
    } catch {
      // ignore if API temporarily offline
    } finally {
      setLoadingPrinters(false);
    }
  }, []);

  const loadSalesSummary = useCallback(async () => {
    setLoadingSales(true);
    try {
      const data = await fetchSalesSummary({
        period: salesPeriod,
        channel: salesChannel,
      });
      setSalesSummary(data);
    } catch {
      // ignore if API temporarily offline
    } finally {
      setLoadingSales(false);
    }
  }, [salesPeriod, salesChannel]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadQuotes();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadQuotes]);

  useEffect(() => {
    void loadSalesSummary();
  }, [loadSalesSummary]);

  useEffect(() => {
    void loadFilaments();
    void loadPrinters();
  }, [loadFilaments, loadPrinters]);

  // Apply default saved printer & workshop kWh once on initial load
  useEffect(() => {
    if (defaultPrinterApplied || savedPrinters.length === 0) return;
    const def = savedPrinters.find((p) => p.isDefault) ?? savedPrinters[0];
    if (def) {
      setState((prev) => ({
        ...prev,
        savedPrinterId: def.id,
        printerPresetId: `saved-${def.id}`,
        powerWatts: def.powerWatts,
        depreciationPerHour: def.depreciationPerHour,
        kwhPrice: workshopSettings.kwhPrice,
      }));
      setDefaultPrinterApplied(true);
    }
  }, [savedPrinters, workshopSettings.kwhPrice, defaultPrinterApplied]);

  const patchState = (patch: Partial<QuoteState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyParsedModel = (data: ParsedModelData) => {
    setState((prev) => {
      const nextFilaments = [...prev.filaments];
      if (nextFilaments.length > 0) {
        const mat = data.material ?? nextFilaments[0].material;
        nextFilaments[0] = {
          ...nextFilaments[0],
          material: mat,
          density: MATERIAL_DENSITIES[mat],
          pricePerKg:
            data.material && data.material !== nextFilaments[0].material
              ? MATERIAL_DEFAULT_PRICES[mat]
              : nextFilaments[0].pricePerKg,
          weightGrams: data.weightGrams,
        };
      }
      return {
        ...prev,
        projectName: data.projectName,
        sourceLabel: data.sourceLabel,
        objectImageUrl: data.imageUrl ?? prev.objectImageUrl,
        printHours: data.printHours,
        printMinutes: data.printMinutes,
        filaments: nextFilaments,
        multiPartEnabled: false,
      };
    });
  };

  // Filament Shelf actions
  const handleSaveFilament = async (payload: FilamentWritePayload, editingId?: number) => {
    setIsSavingFilament(true);
    try {
      if (editingId) {
        const updated = await updateFilamentApi(editingId, payload);
        // Sync updated price/color if currently linked in the simulator
        setState((prev) => ({
          ...prev,
          filaments: prev.filaments.map((f) =>
            f.savedFilamentId === updated.id
              ? {
                  ...f,
                  brand: updated.brand,
                  material: updated.material,
                  colorName: updated.name,
                  colorHex: updated.colorHex,
                  pricePerKg: updated.pricePerKg,
                  density: updated.density,
                }
              : f
          ),
        }));
        showToast(`Rolo "${updated.name}" atualizado na estante.`);
      } else {
        const created = await createFilamentApi(payload);
        showToast(`Rolo "${created.name}" adicionado à estante!`);
      }
      setFilamentModalOpen(false);
      setEditingFilament(null);
      await loadFilaments();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao salvar filamento', 'err');
    } finally {
      setIsSavingFilament(false);
    }
  };

  const handleAdjustFilamentStock = async (
    id: number,
    opts: { deltaGrams?: number; setRemainingGrams?: number }
  ) => {
    try {
      const updated = await adjustFilamentStockApi(id, opts);
      await loadFilaments();
      showToast(`Estoque de "${updated.name}" ajustado para ${updated.remainingGrams.toFixed(0)}g.`);
    } catch {
      showToast('Erro ao ajustar estoque do filamento.', 'err');
    }
  };

  const handleDeleteFilament = async (id: number) => {
    try {
      await deleteFilamentApi(id);
      await loadFilaments();
      showToast('Filamento removido da estante.');
    } catch {
      showToast('Erro ao remover filamento.', 'err');
    }
  };

  const handleUseSpoolInSimulator = (spool: SavedFilament, mode: 'replace' | 'add') => {
    setState((prev) => {
      if (mode === 'add') {
        return {
          ...prev,
          filaments: [
            ...prev.filaments,
            {
              id: `fil-${Date.now()}`,
              savedFilamentId: spool.id,
              brand: spool.brand,
              material: spool.material,
              colorName: spool.name,
              colorHex: spool.colorHex,
              pricePerKg: spool.pricePerKg,
              weightGrams: 25,
              density: spool.density,
            },
          ],
        };
      }

      const first = prev.filaments[0];
      const updatedFirst = {
        id: first?.id ?? `fil-${Date.now()}`,
        savedFilamentId: spool.id,
        brand: spool.brand,
        material: spool.material,
        colorName: spool.name,
        colorHex: spool.colorHex,
        pricePerKg: spool.pricePerKg,
        weightGrams: first?.weightGrams ?? 100,
        density: spool.density,
      };
      return {
        ...prev,
        filaments: [updatedFirst, ...prev.filaments.slice(1)],
      };
    });

    setActiveTab('simulator');
    showToast(
      mode === 'add'
        ? `"${spool.name}" adicionado como cor extra (AMS) na simulação!`
        : `"${spool.name}" (${spool.material}) aplicado na simulação!`
    );
  };

  // Printers Bench actions
  const handleSavePrinter = async (payload: PrinterWritePayload, editingId?: number) => {
    setIsSavingPrinter(true);
    try {
      if (editingId) {
        const updated = await updatePrinterApi(editingId, payload);
        setState((prev) =>
          prev.savedPrinterId === updated.id
            ? {
                ...prev,
                powerWatts: updated.powerWatts,
                depreciationPerHour: updated.depreciationPerHour,
              }
            : prev
        );
        showToast(`Impressora "${updated.name}" atualizada!`);
      } else {
        const created = await createPrinterApi(payload);
        showToast(`Impressora "${created.name}" adicionada à bancada!`);
      }
      setPrinterModalOpen(false);
      setEditingPrinter(null);
      await loadPrinters();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao salvar impressora', 'err');
    } finally {
      setIsSavingPrinter(false);
    }
  };

  const handleSetDefaultPrinter = async (id: number) => {
    try {
      const updated = await setDefaultPrinterApi(id);
      await loadPrinters();
      showToast(`"${updated.name}" definida como impressora padrão!`);
    } catch {
      showToast('Erro ao definir impressora padrão.', 'err');
    }
  };

  const handleDeletePrinter = async (id: number) => {
    try {
      await deletePrinterApi(id);
      await loadPrinters();
      showToast('Impressora removida da bancada.');
    } catch {
      showToast('Erro ao remover impressora.', 'err');
    }
  };

  const handleSaveKwhPrice = async (kwhPrice: number) => {
    try {
      const updated = await updateWorkshopSettingsApi(kwhPrice);
      setWorkshopSettings(updated);
      setState((prev) => ({ ...prev, kwhPrice: updated.kwhPrice }));
      showToast(`Tarifa de energia atualizada para ${formatBRL(updated.kwhPrice)}/kWh.`);
    } catch {
      showToast('Erro ao atualizar tarifa de energia.', 'err');
    }
  };

  const handleUsePrinterInSimulator = (printer: SavedPrinter) => {
    setState((prev) => ({
      ...prev,
      savedPrinterId: printer.id,
      printerPresetId: `saved-${printer.id}`,
      powerWatts: printer.powerWatts,
      depreciationPerHour: printer.depreciationPerHour,
      kwhPrice: workshopSettings.kwhPrice,
    }));
    setActiveTab('simulator');
    showToast(`"${printer.name}" (${printer.powerWatts}W) selecionada na simulação!`);
  };

  // Quotes actions
  const buildPayload = (): QuoteWritePayload => ({
    clientName: state.clientName.trim(),
    projectName: state.projectName.trim() || 'Projeto 3D',
    objectImageUrl: state.objectImageUrl,
    channelId: state.selectedChannelId,
    channelName: selectedChannel?.name ?? 'Venda Direta (PIX)',
    totalUnits: result.totalUnits,
    totalWeightGrams: result.totalWeightGrams,
    totalPrintMinutes: result.totalPrintMinutes,
    totalProductionCost: result.totalProductionCost,
    suggestedPrice: officialPrice,
    unitSuggestedPrice: officialUnitPrice,
    netProfit: officialProfit,
    effectiveMarginPct: officialMargin,
    state,
  });

  const handleSaveQuote = async (forceCreateNew = false) => {
    setIsSaving(true);
    try {
      const payload = buildPayload();
      if (editingQuote && !forceCreateNew) {
        const updated = await updateQuoteApi(editingQuote.id, payload);
        setState((prev) => ({ ...prev, objectImageUrl: updated.objectImageUrl }));
        showToast(`Orçamento ${updated.code} atualizado com sucesso!`);
      } else {
        const created = await createQuoteApi(payload);
        setEditingQuote({ id: created.id, code: created.code });
        setState((prev) => ({ ...prev, objectImageUrl: created.objectImageUrl }));
        showToast(`Orçamento ${created.code} salvo no banco!`);
      }
      await loadQuotes();
      await loadSalesSummary();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erro ao salvar orçamento no servidor',
        'err'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditQuote = (quote: SavedQuote) => {
    const mergedState: QuoteState = {
      ...INITIAL_STATE,
      ...quote.state,
      objectImageUrl: quote.objectImageUrl || quote.state?.objectImageUrl || '',
      selectedChannelId: quote.channelId || quote.state?.selectedChannelId || 'direct_pix',
    };
    setState(mergedState);
    setEditingQuote({ id: quote.id, code: quote.code });
    setActiveTab('simulator');
    showToast(`Editando orçamento ${quote.code}.`);
  };

  const handleStatusChange = async (id: number, status: QuoteStatus) => {
    try {
      const targetQuote = quotes.find((q) => q.id === id);
      const updated = await updateQuoteStatusApi(id, status);
      await loadQuotes();
      await loadSalesSummary();
      showToast(`${updated.code} atualizado para "${status}".`);

      // Optional suggestion to deduct filament stock when entering "Produzindo"
      if (status === 'produzindo' && targetQuote && targetQuote.status !== 'produzindo') {
        const qState = targetQuote.state;
        const batchMult = qState?.batchMultiplierEnabled
          ? Math.max(1, qState.batchMultiplierQty || 1)
          : 1;
        const linkedItems: PendingStockDeductionItem[] = [];

        if (qState?.filaments?.length) {
          const singleMultiPart = qState.multiPartEnabled && qState.filaments.length === 1;
          for (const fil of qState.filaments) {
            if (!fil.savedFilamentId) continue;
            const shelfSpool = savedFilaments.find((s) => s.id === fil.savedFilamentId);
            if (!shelfSpool) continue;
            const grams = singleMultiPart
              ? targetQuote.totalWeightGrams
              : fil.weightGrams * batchMult;
            if (grams > 0) {
              linkedItems.push({ filament: shelfSpool, gramsToDeduct: grams });
            }
          }
        }

        if (linkedItems.length > 0) {
          setPendingDeduction({
            quoteCode: updated.code,
            projectName: updated.projectName,
            items: linkedItems,
          });
        }
      }
    } catch {
      showToast('Erro ao atualizar status.', 'err');
    }
  };

  const handleConfirmStockDeduction = async (
    deductions: Array<{ filamentId: number; grams: number }>
  ) => {
    setIsDeductingStock(true);
    try {
      for (const d of deductions) {
        await adjustFilamentStockApi(d.filamentId, { deltaGrams: -d.grams });
      }
      await loadFilaments();
      setPendingDeduction(null);
      showToast('Baixa aplicada na Estante de Filamentos!');
    } catch {
      showToast('Erro ao dar baixa no estoque.', 'err');
    } finally {
      setIsDeductingStock(false);
    }
  };

  const handleDuplicateQuote = async (id: number) => {
    try {
      const dup = await duplicateQuoteApi(id);
      await loadQuotes();
      showToast(`Orçamento duplicado como ${dup.code}!`);
    } catch {
      showToast('Erro ao duplicar orçamento.', 'err');
    }
  };

  const handleDeleteQuote = async (id: number) => {
    try {
      await deleteQuoteApi(id);
      if (editingQuote?.id === id) setEditingQuote(null);
      await loadQuotes();
      await loadSalesSummary();
      showToast('Orçamento excluído.');
    } catch {
      showToast('Erro ao excluir orçamento.', 'err');
    }
  };

  const handleMigrateLegacy = async () => {
    const legacy = readLegacyQuotes();
    if (legacy.length === 0) return;
    setIsSaving(true);
    try {
      for (const item of legacy) {
        const mergedState: QuoteState = { ...INITIAL_STATE, ...(item.state ?? {}) };
        await createQuoteApi({
          clientName: item.clientName ?? mergedState.clientName ?? '',
          projectName: item.projectName ?? mergedState.projectName ?? 'Projeto Importado',
          objectImageUrl: mergedState.objectImageUrl ?? '',
          channelId: mergedState.selectedChannelId ?? 'direct_pix',
          channelName: 'Venda Direta (PIX)',
          totalUnits: item.totalUnits ?? 1,
          totalWeightGrams: item.totalWeightGrams ?? 0,
          totalPrintMinutes: item.totalPrintMinutes ?? 0,
          totalProductionCost: item.totalProductionCost ?? 0,
          suggestedPrice: item.suggestedPrice ?? 0,
          unitSuggestedPrice: (item.suggestedPrice ?? 0) / Math.max(1, item.totalUnits ?? 1),
          netProfit: item.netProfit ?? 0,
          effectiveMarginPct: item.effectiveMarginPct ?? 0,
          state: mergedState,
        });
      }
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      setLegacyCount(0);
      await loadQuotes();
      showToast(`${legacy.length} orçamento(s) migrado(s) para o SQLite!`);
    } catch {
      showToast('Erro ao migrar orçamentos antigos.', 'err');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    const defPrinter = savedPrinters.find((p) => p.isDefault) ?? savedPrinters[0];
    setState({
      ...INITIAL_STATE,
      savedPrinterId: defPrinter?.id,
      printerPresetId: defPrinter ? `saved-${defPrinter.id}` : INITIAL_STATE.printerPresetId,
      powerWatts: defPrinter?.powerWatts ?? INITIAL_STATE.powerWatts,
      depreciationPerHour: defPrinter?.depreciationPerHour ?? INITIAL_STATE.depreciationPerHour,
      kwhPrice: workshopSettings.kwhPrice,
    });
    setEditingQuote(null);
    showToast('Nova simulação iniciada.');
  };

  const openPrintFromSimulator = () => {
    setPrintData({
      code: editingQuote?.code,
      clientName: state.clientName,
      projectName: state.projectName || 'Projeto 3D',
      objectImageUrl: state.objectImageUrl,
      channelName: selectedChannel?.name ?? 'Venda Direta (PIX)',
      totalUnits: result.totalUnits,
      totalWeightGrams: result.totalWeightGrams,
      totalPrintMinutes: result.totalPrintMinutes,
      materialsSummary: state.filaments.map((f) => f.material).join(' + '),
      suggestedPrice: officialPrice,
      unitSuggestedPrice: officialUnitPrice,
    });
  };

  const openPrintFromSaved = (q: SavedQuote) => {
    const mats = q.state?.filaments?.map((f) => f.material).join(' + ') || 'Filamento 3D';
    setPrintData({
      code: q.code,
      clientName: q.clientName,
      projectName: q.projectName,
      objectImageUrl: q.objectImageUrl,
      channelName: q.channelName,
      totalUnits: q.totalUnits,
      totalWeightGrams: q.totalWeightGrams,
      totalPrintMinutes: q.totalPrintMinutes,
      materialsSummary: mats,
      suggestedPrice: q.suggestedPrice,
      unitSuggestedPrice: q.unitSuggestedPrice,
      createdAt: q.createdAt,
      notes: q.notes,
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <HeaderBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        savedCount={summary.totalCount}
        deliveredCount={summary.byStatus.entregue}
        filamentsCount={filamentsSummary.totalSpools}
        printersCount={savedPrinters.length}
        editingCode={editingQuote?.code ?? null}
        onReset={handleReset}
        onQuickSave={() => void handleSaveQuote(false)}
        isSaving={isSaving}
        suggestedPrice={officialPrice}
        totalWeightGrams={result.totalWeightGrams}
      />

      <main className="no-print mx-auto w-full max-w-[1920px] flex-1 px-4 py-4 sm:px-6 sm:py-5">
        {activeTab === 'quotes' ? (
          <SavedQuotesView
            quotes={quotes}
            summary={summary}
            loading={loadingQuotes}
            apiError={apiError}
            search={search}
            statusFilter={statusFilter}
            monthFilter={monthFilter}
            legacyLocalCount={legacyCount}
            onSearchChange={setSearch}
            onStatusFilterChange={setStatusFilter}
            onMonthFilterChange={setMonthFilter}
            onEditQuote={handleEditQuote}
            onStatusChange={(id, status) => void handleStatusChange(id, status)}
            onDuplicateQuote={(id) => void handleDuplicateQuote(id)}
            onDeleteQuote={(id) => void handleDeleteQuote(id)}
            onPrintQuote={openPrintFromSaved}
            onNewQuote={() => {
              setEditingQuote(null);
              setActiveTab('simulator');
            }}
            onMigrateLegacy={() => void handleMigrateLegacy()}
          />
        ) : activeTab === 'sales' ? (
          <SalesSummaryView
            data={salesSummary}
            loading={loadingSales}
            period={salesPeriod}
            channelFilter={salesChannel}
            onPeriodChange={setSalesPeriod}
            onChannelFilterChange={setSalesChannel}
            onPrintQuote={openPrintFromSaved}
            onEditQuote={handleEditQuote}
            onGoToQuotes={() => setActiveTab('quotes')}
          />
        ) : activeTab === 'filaments' ? (
          <FilamentsShelfView
            filaments={savedFilaments}
            summary={filamentsSummary}
            loading={loadingFilaments}
            onAddNew={(mat) => {
              setEditingFilament(null);
              setDefaultModalMaterial(mat ?? 'PLA+');
              setFilamentModalOpen(true);
            }}
            onEdit={(fil) => {
              setEditingFilament(fil);
              setFilamentModalOpen(true);
            }}
            onDelete={(id) => void handleDeleteFilament(id)}
            onAdjustStock={(id, opts) => void handleAdjustFilamentStock(id, opts)}
            onUseInSimulator={handleUseSpoolInSimulator}
          />
        ) : activeTab === 'printers' ? (
          <PrintersBenchView
            printers={savedPrinters}
            settings={workshopSettings}
            loading={loadingPrinters}
            onAddNew={() => {
              setEditingPrinter(null);
              setPrinterModalOpen(true);
            }}
            onEdit={(printer) => {
              setEditingPrinter(printer);
              setPrinterModalOpen(true);
            }}
            onDelete={(id) => void handleDeletePrinter(id)}
            onSetDefault={(id) => void handleSetDefaultPrinter(id)}
            onUseInSimulator={handleUsePrinterInSimulator}
            onSaveKwhPrice={(kwh) => void handleSaveKwhPrice(kwh)}
          />
        ) : (
          <>
            {/* Live interconnected process strip */}
            <div
              aria-label="Fluxo de cálculo em tempo real"
              className="mb-4 flex items-center gap-2 overflow-x-auto rounded-xl border border-[#E4D0BF] bg-[#FFFBF6]/95 px-3.5 py-2 text-xs shadow-xs"
            >
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-[10px] font-bold text-[#0369A1]">01</span>
                <span className="font-medium text-[#3B332E]">
                  {result.totalUnits > 1 ? `${result.totalUnits} produtos` : '1 produto'}
                </span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#0EA5E9]" />
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-[10px] font-bold text-[#0369A1]">02</span>
                <span className="text-[#5C5550]">Filamento:</span>
                <strong className="font-mono text-[#1E242B] tabular-nums">
                  {result.totalWeightGrams.toFixed(0)}g ({formatBRL(result.materialCost)})
                </strong>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#0EA5E9]" />
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-[10px] font-bold text-[#0369A1]">03</span>
                <span className="text-[#5C5550]">Tempo:</span>
                <strong className="font-mono text-[#1E242B] tabular-nums">
                  {formatDuration(result.totalPrintMinutes)} (
                  {formatBRL(result.energyCost + result.depreciationCost + result.laborCost)})
                </strong>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#0EA5E9]" />
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-[10px] font-bold text-[#15803D]">04</span>
                <span className="text-[#5C5550]">Margem:</span>
                <strong className="font-mono text-[#16A34A] tabular-nums">
                  {officialMargin.toFixed(0)}%
                </strong>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-[10px] font-bold text-[#15803D]">05</span>
                <span className="text-[#5C5550]">{selectedChannel?.name ?? 'Direto'}:</span>
                <strong className="font-mono text-[#16A34A] tabular-nums">
                  {formatBRL(officialPrice)}
                </strong>
              </div>
            </div>

            {/* Main Workspace: 4 Process Blocks (Left/Center) + Sticky Summary (Right) */}
            <div className="flex flex-col xl:flex-row xl:items-stretch gap-3 xl:gap-0">
              {/* Left/Center 2x2 connected process grid */}
              <div className="flex-1 flex flex-col">
                {/* Row 1: Block 01 -> Block 02 */}
                <div className="flex flex-col lg:flex-row items-stretch gap-3 lg:gap-0">
                  <div className="flex-1">
                    <InputFileBlock
                      state={state}
                      onChange={patchState}
                      onApplyParsedModel={handleApplyParsedModel}
                    />
                  </div>
                  <FlowConnector direction="right" />
                  <div className="flex-1">
                    <FilamentBlock
                      state={state}
                      result={result}
                      savedFilaments={savedFilaments}
                      onChange={patchState}
                      onOpenShelf={() => setActiveTab('filaments')}
                    />
                  </div>
                </div>

                {/* Vertical connector Row 1 -> Row 2 */}
                <FlowConnector
                  direction="down"
                  label="Material definido → Tempo & Custos"
                />

                {/* Row 2: Block 03 -> Block 04 */}
                <div className="flex flex-col lg:flex-row items-stretch gap-3 lg:gap-0">
                  <div className="flex-1">
                    <PrintTimeBlock
                      state={state}
                      result={result}
                      savedPrinters={savedPrinters}
                      workshopKwhPrice={workshopSettings.kwhPrice}
                      onChange={patchState}
                      onOpenBench={() => setActiveTab('printers')}
                    />
                  </div>
                  <FlowConnector direction="right" />
                  <div className="flex-1">
                    <MarginFailureBlock state={state} result={result} onChange={patchState} />
                  </div>
                </div>
              </div>

              {/* Horizontal connector to Summary Panel */}
              <FlowConnector direction="right" label="Total" />

              {/* Right Column: Sticky Summary Panel (Block 05) */}
              <aside className="w-full xl:w-[370px] 2xl:w-[410px] shrink-0">
                <div className="xl:sticky xl:top-[72px]">
                  <SummaryPanel
                    state={state}
                    result={result}
                    editingCode={editingQuote?.code ?? null}
                    isSaving={isSaving}
                    onChange={patchState}
                    onSaveQuote={() => void handleSaveQuote(false)}
                    onSaveAsNew={() => void handleSaveQuote(true)}
                    onCancelEdit={() => setEditingQuote(null)}
                    onOpenPrintModal={openPrintFromSimulator}
                  />
                </div>
              </aside>
            </div>

            {/* Vertical connector down to Sales Channels Simulation */}
            <FlowConnector
              direction="down"
              label="Custo + Lucro Alvo → Simulação por Canal de Vendas"
              className="my-2"
            />

            {/* Full-Width Bottom Block: Sales Channels Simulation (Block 06) */}
            <SalesChannelsBlock state={state} result={result} onChange={patchState} />
          </>
        )}
      </main>

      {/* Modals */}
      <FilamentFormModal
        open={filamentModalOpen}
        editing={editingFilament}
        defaultMaterial={defaultModalMaterial}
        isSaving={isSavingFilament}
        onClose={() => {
          setFilamentModalOpen(false);
          setEditingFilament(null);
        }}
        onSubmit={(payload, editingId) => void handleSaveFilament(payload, editingId)}
      />

      <PrinterFormModal
        open={printerModalOpen}
        editing={editingPrinter}
        kwhPrice={workshopSettings.kwhPrice}
        isSaving={isSavingPrinter}
        onClose={() => {
          setPrinterModalOpen(false);
          setEditingPrinter(null);
        }}
        onSubmit={(payload, editingId) => void handleSavePrinter(payload, editingId)}
      />

      <StockDeductModal
        pending={pendingDeduction}
        isSubmitting={isDeductingStock}
        onClose={() => setPendingDeduction(null)}
        onConfirm={(deductions) => void handleConfirmStockDeduction(deductions)}
      />

      <QuotePrintModal data={printData} onClose={() => setPrintData(null)} />

      {/* Toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium text-white shadow-lg ${
            toast.kind === 'err'
              ? 'border-[#FCA5A5] bg-[#991B1B]'
              : 'border-[#86EFAC] bg-[#1E242B]'
          }`}
        >
          {toast.kind === 'err' ? (
            <AlertCircle className="h-4 w-4 text-[#FCA5A5]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
