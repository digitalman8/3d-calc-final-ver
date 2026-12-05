import {
  BarChart3,
  Box,
  Calculator,
  Clock,
  DatabaseBackup,
  FolderKanban,
  Layers,
  RotateCcw,
  Save,
  Sliders,
} from 'lucide-react';
import type { AppTab } from '../types/calculator';
import { formatBRL } from '../utils/pricingEngine';

interface HeaderBarProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  savedCount: number;
  deliveredCount: number;
  filamentsCount: number;
  printersCount: number;
  editingCode: string | null;
  onReset: () => void;
  onQuickSave: () => void;
  isSaving: boolean;
  suggestedPrice: number;
  totalWeightGrams: number;
}

export function HeaderBar({
  activeTab,
  onTabChange,
  savedCount,
  deliveredCount,
  filamentsCount,
  printersCount,
  editingCode,
  onReset,
  onQuickSave,
  isSaving,
  suggestedPrice,
  totalWeightGrams,
}: HeaderBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#E4D0BF] bg-[#FFFBF6]/95 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1920px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0369A1] text-white shadow-sm">
            <Box className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-[#1E242B]">
                Calc3D
              </span>
              <span className="rounded-md border border-[#86EFAC] bg-[#DCFCE7] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#15803D]">
                SQLite Ativo
              </span>
            </div>
            <p className="text-[11px] text-[#6B5E54] leading-tight">
              Precificação objetiva para impressão 3D
            </p>
          </div>
        </div>

        {/* Navigation tabs */}
        <nav
          aria-label="Módulos"
          className="flex items-center gap-1 rounded-xl border border-[#E8D7C8] bg-[#F7EBE0] p-1"
        >
          <button
            type="button"
            onClick={() => onTabChange('simulator')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'simulator'
                ? 'bg-[#FFFBF6] text-[#0369A1] shadow-xs border border-[#E4D0BF]'
                : 'text-[#5C5550] hover:bg-[#FFFBF6]/60 hover:text-[#1E242B]'
            }`}
          >
            <Calculator className="h-3.5 w-3.5" />
            Simulação de Preço
          </button>
          <button
            type="button"
            onClick={() => onTabChange('quotes')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'quotes'
                ? 'bg-[#FFFBF6] text-[#0369A1] shadow-xs border border-[#E4D0BF]'
                : 'text-[#5C5550] hover:bg-[#FFFBF6]/60 hover:text-[#1E242B]'
            }`}
          >
            <FolderKanban className="h-3.5 w-3.5" />
            Orçamentos
            <span className="ml-0.5 rounded-full bg-[#0369A1] px-1.5 py-0.2 font-mono text-[10px] text-white tabular-nums">
              {savedCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('sales')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'sales'
                ? 'bg-[#FFFBF6] text-[#15803D] shadow-xs border border-[#86EFAC]'
                : 'text-[#5C5550] hover:bg-[#FFFBF6]/60 hover:text-[#1E242B]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Resumo de Vendas
            <span className="ml-0.5 rounded-full bg-[#16A34A] px-1.5 py-0.2 font-mono text-[10px] text-white tabular-nums">
              {deliveredCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('filaments')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'filaments'
                ? 'bg-[#FFFBF6] text-[#0369A1] shadow-xs border border-[#E4D0BF]'
                : 'text-[#5C5550] hover:bg-[#FFFBF6]/60 hover:text-[#1E242B]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Filamentos
            <span className="ml-0.5 rounded-full bg-[#B68B67] px-1.5 py-0.2 font-mono text-[10px] text-white tabular-nums">
              {filamentsCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('printers')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'printers'
                ? 'bg-[#FFFBF6] text-[#0369A1] shadow-xs border border-[#E4D0BF]'
                : 'text-[#5C5550] hover:bg-[#FFFBF6]/60 hover:text-[#1E242B]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            Impressoras
            <span className="ml-0.5 rounded-full bg-[#6E3B1D] px-1.5 py-0.2 font-mono text-[10px] text-white tabular-nums">
              {printersCount}
            </span>
          </button>
        </nav>

        {/* Right live readout & actions */}
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-3 rounded-xl border border-[#E8D7C8] bg-[#F7EBE0]/80 px-3 py-1.5 text-xs">
            <div className="flex items-center gap-1.5 text-[#5C5550]">
              <Clock className="h-3.5 w-3.5 text-[#0369A1]" />
              <span className="font-mono font-semibold text-[#1E242B] tabular-nums">
                {totalWeightGrams.toFixed(0)}g
              </span>
            </div>
            <span className="h-3.5 w-px bg-[#DEC8B7]" />
            <div className="flex items-center gap-1">
              <span className="text-[#6B5E54]">Orçamento:</span>
              <span className="font-mono font-bold text-[#16A34A] tabular-nums">
                {formatBRL(suggestedPrice)}
              </span>
            </div>
          </div>

          <a
            href="/api/backup"
            download
            title="Baixar backup completo do banco SQLite (.db)"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4D0BF] bg-[#FFFBF6] px-2.5 py-2 text-xs font-medium text-[#5C5550] hover:border-[#0369A1] hover:text-[#0369A1] transition-colors cursor-pointer"
          >
            <DatabaseBackup className="h-3.5 w-3.5" />
            <span className="hidden 2xl:inline">Backup</span>
          </a>

          {activeTab === 'simulator' && (
            <>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4D0BF] bg-[#FFFBF6] px-2.5 py-2 text-xs font-medium text-[#5C5550] hover:border-[#D99B7B] hover:text-[#1E242B] transition-colors cursor-pointer"
                title="Nova simulação limpa"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Limpar</span>
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={onQuickSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#15803D] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                {isSaving
                  ? 'Salvando...'
                  : editingCode
                    ? `Atualizar ${editingCode}`
                    : 'Salvar Orçamento'}
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
