import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BarChart3,
  Building2,
  ChevronDown,
  Layers,
  LogOut,
  Menu,
  Plus,
  Receipt,
  Search,
  Settings2,
  Tag,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { useExpenses, useProjects, useWallet } from '../hooks/useObraData';
import { formatMoney, isDateOverdue } from '../lib/formatters';
import {
  DEFAULT_STAGES,
  Expense,
  ExpenseInput,
  ExpenseStatus,
  Project,
  ProjectInput,
  WalletEntry,
  WalletEntryInput,
} from '../types/obra';
import { CategorySummary } from './CategorySummary';
import { ExpenseList } from './ExpenseList';
import { ExpenseModal } from './ExpenseModal';
import { MarkPaidModal } from './MarkPaidModal';
import { ProjectConfigView } from './ProjectConfigView';
import { ProjectModal } from './ProjectModal';
import { WalletModal } from './WalletModal';
import { WalletView } from './WalletView';

type ViewTab = 'all' | 'planned' | 'paid' | 'wallet' | 'summary' | 'config';
type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

const STORAGE_KEY_PROJECT = 'obracontrol_selected_project_id';

export function Dashboard() {
  const { user, logout } = useAuth();
  const uid = user?.uid ?? null;
  const verified = Boolean(user?.emailVerified);

  const {
    projects,
    loading: projectsLoading,
    createProject,
    updateProject,
    updateProjectTaxonomy,
    deleteProject,
    createSampleProject,
  } = useProjects(uid, verified);

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_PROJECT);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (projectsLoading) return;
    if (projects.length === 0) {
      setSelectedProjectId(null);
      return;
    }
    const exists = projects.some((p) => p.id === selectedProjectId);
    if (!exists) {
      const firstId = projects[0].id;
      setSelectedProjectId(firstId);
      try {
        localStorage.setItem(STORAGE_KEY_PROJECT, firstId);
      } catch {
        // ignore storage errors
      }
    }
  }, [projects, projectsLoading, selectedProjectId]);

  const activeProject: Project | null = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId],
  );

  const {
    expenses,
    loading: expensesLoading,
    createExpense,
    updateExpense,
    markExpenseAsPaid,
    revertExpenseToPlanned,
    deleteExpense,
  } = useExpenses(
    uid,
    verified,
    activeProject?.id ?? null,
    activeProject?.stages[0] ?? DEFAULT_STAGES[0],
  );

  const {
    entries: walletEntries,
    loading: walletLoading,
    createWalletEntry,
    updateWalletEntry,
    deleteWalletEntry,
  } = useWallet(uid, verified, activeProject?.id ?? null);

  // Navigation & Filters
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ViewTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');

  // Modals
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [defaultExpenseStatus, setDefaultExpenseStatus] = useState<ExpenseStatus>('paid');
  const [markingPaidExpense, setMarkingPaidExpense] = useState<Expense | null>(null);
  const [confirmDeleteExpense, setConfirmDeleteExpense] = useState<Expense | null>(null);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWalletEntry, setEditingWalletEntry] = useState<WalletEntry | null>(null);
  const [confirmDeleteWalletEntry, setConfirmDeleteWalletEntry] = useState<WalletEntry | null>(null);
  const [creatingSample, setCreatingSample] = useState(false);

  const selectProject = (id: string) => {
    setSelectedProjectId(id);
    setCategoryFilter('ALL');
    setStageFilter('ALL');
    setMobileMenuOpen(false);
    try {
      localStorage.setItem(STORAGE_KEY_PROJECT, id);
    } catch {
      // ignore
    }
  };

  // Unique filter options (project config + any legacy labels present in expenses)
  const availableCategories = useMemo(() => {
    const base = activeProject?.categories ?? [];
    const extra = expenses.map((e) => e.category).filter((c) => c && !base.includes(c));
    return [...base, ...Array.from(new Set(extra))];
  }, [activeProject, expenses]);

  const availableStages = useMemo(() => {
    const base = activeProject?.stages ?? [];
    const extra = expenses.map((e) => e.stage).filter((s) => s && !base.includes(s));
    return [...base, ...Array.from(new Set(extra))];
  }, [activeProject, expenses]);

  // Financial Metrics
  const metrics = useMemo(() => {
    const paidList = expenses.filter((e) => e.status === 'paid');
    const plannedList = expenses.filter((e) => e.status === 'planned');
    const paidTotal = paidList.reduce((sum, e) => sum + e.amount, 0);
    const plannedTotal = plannedList.reduce((sum, e) => sum + e.amount, 0);
    const projectedTotal = paidTotal + plannedTotal;
    const overdueCount = plannedList.filter((e) => isDateOverdue(e.date)).length;
    const walletTotal = walletEntries.reduce((sum, entry) => sum + entry.amount, 0);
    const walletBalance = walletTotal - paidTotal;
    const walletUsedPct = walletTotal > 0 ? Math.min((paidTotal / walletTotal) * 100, 100) : 0;
    const walletPlannedPct =
      walletTotal > 0 ? Math.min((plannedTotal / walletTotal) * 100, Math.max(100 - walletUsedPct, 0)) : 0;

    return {
      paidTotal,
      paidCount: paidList.length,
      plannedTotal,
      plannedCount: plannedList.length,
      projectedTotal,
      overdueCount,
      walletTotal,
      walletBalance,
      walletUsedPct,
      walletPlannedPct,
    };
  }, [expenses, walletEntries]);

  // Filtered & Sorted Expenses
  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = expenses.filter((e) => {
      if (activeTab === 'paid' && e.status !== 'paid') return false;
      if (activeTab === 'planned' && e.status !== 'planned') return false;
      if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
      if (stageFilter !== 'ALL' && e.stage !== stageFilter) return false;
      if (q) {
        const haystack = `${e.title} ${e.vendor} ${e.notes} ${e.category} ${e.stage}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'date-desc') return b.date.localeCompare(a.date);
      if (sortBy === 'date-asc') return a.date.localeCompare(b.date);
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      return a.amount - b.amount;
    });

    return list;
  }, [expenses, activeTab, categoryFilter, stageFilter, searchQuery, sortBy]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses],
  );

  const hasFiltersOrSearch =
    stageFilter !== 'ALL' || categoryFilter !== 'ALL' || searchQuery.trim() !== '';

  const handleTabChange = (tab: ViewTab) => {
    setActiveTab(tab);
    if (tab === 'planned') {
      setSortBy('date-asc');
    } else if (tab === 'paid' || tab === 'all') {
      setSortBy('date-desc');
    }
  };

  const handleOpenNewExpense = (preferredStatus?: ExpenseStatus) => {
    setEditingExpense(null);
    setDefaultExpenseStatus(
      preferredStatus ?? (activeTab === 'planned' ? 'planned' : 'paid'),
    );
    setExpenseModalOpen(true);
  };

  const handleSaveProject = async (data: ProjectInput) => {
    if (editingProject) {
      await updateProject(editingProject, data);
    } else {
      const newId = await createProject(data);
      selectProject(newId);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    await deleteProject(projectId);
    if (selectedProjectId === projectId) {
      setSelectedProjectId(null);
    }
    setActiveTab('all');
  };

  const handleSaveExpense = async (data: ExpenseInput) => {
    if (!activeProject) return;
    if (editingExpense) {
      await updateExpense(activeProject.id, editingExpense, data);
    } else {
      await createExpense(activeProject.id, data);
    }
  };

  const handleDeleteExpenseFromModal = async (expenseId: string) => {
    if (!activeProject) return;
    await deleteExpense(activeProject.id, expenseId);
  };

  const handleConfirmMarkPaid = async (
    expense: Expense,
    finalAmount: number,
    paidDate: string,
  ) => {
    if (!activeProject) return;
    await markExpenseAsPaid(activeProject.id, expense, finalAmount, paidDate);
  };

  const handleSaveWalletEntry = async (data: WalletEntryInput) => {
    if (!activeProject) return;
    if (editingWalletEntry) {
      await updateWalletEntry(activeProject.id, editingWalletEntry.id, data);
    } else {
      await createWalletEntry(activeProject.id, data);
    }
  };

  const handleDeleteWalletEntryFromModal = async (entryId: string) => {
    if (!activeProject) return;
    await deleteWalletEntry(activeProject.id, entryId);
  };

  const handleExportCsv = () => {
    if (!activeProject || expenses.length === 0) return;
    const delimiter = ';';
    const headers = [
      'Estado',
      'Fecha',
      'Concepto',
      'Etapa',
      'Rubro',
      'Proveedor',
      'Monto',
      'Moneda',
      'Notas',
    ];
    const escapeCsv = (val: string | number) => {
      if (typeof val === 'number') {
        return String(val);
      }
      const str = String(val).replace(/\r?\n/g, ' ').replace(/"/g, '""');
      return `"${str}"`;
    };
    const sortedForExport = [...expenses].sort((a, b) => b.date.localeCompare(a.date));
    const rows = sortedForExport.map((e) => [
      e.status === 'paid' ? 'Pagado' : 'Por pagar',
      e.date,
      e.title,
      e.stage,
      e.category,
      e.vendor,
      e.amount,
      activeProject.currency,
      e.notes,
    ]);
    const csv = [
      headers.map(escapeCsv).join(delimiter),
      ...rows.map((r) => r.map(escapeCsv).join(delimiter)),
    ].join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gastos_${activeProject.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateSample = async () => {
    setCreatingSample(true);
    try {
      const id = await createSampleProject();
      selectProject(id);
    } finally {
      setCreatingSample(false);
    }
  };

  const handleSidebarViewSelect = (tab: ViewTab) => {
    handleTabChange(tab);
    setMobileMenuOpen(false);
  };

  const viewTitle =
    activeTab === 'wallet'
      ? 'Billetera de obra'
      : activeTab === 'summary'
        ? 'Resumen por etapa y rubro'
        : activeTab === 'config'
          ? 'Configuración de obra'
          : activeTab === 'planned'
            ? 'Futuros gastos'
            : activeTab === 'paid'
              ? 'Gastos realizados'
              : 'Control de gastos';

  const renderSidebar = (scope: 'desktop' | 'mobile') => {
    const isExpensesView = activeTab !== 'summary' && activeTab !== 'config' && activeTab !== 'wallet';
    const navItems = [
      {
        id: 'all' as const,
        label: 'Todos los gastos',
        icon: Receipt,
        active: isExpensesView,
        count: expenses.length,
      },
      {
        id: 'wallet' as const,
        label: 'Billetera',
        icon: Wallet,
        active: activeTab === 'wallet',
        count: walletEntries.length,
      },
      {
        id: 'summary' as const,
        label: 'Resumen por etapa y rubro',
        icon: BarChart3,
        active: activeTab === 'summary',
      },
      {
        id: 'config' as const,
        label: 'Configuración',
        icon: Settings2,
        active: activeTab === 'config',
      },
    ];

    return (
      <div
        className={`flex flex-col h-full bg-[#429D80] text-white ${
          scope === 'desktop'
            ? 'rounded-[22px] shadow-[0_8px_24px_rgba(30,80,65,0.08)]'
            : 'rounded-r-[22px] shadow-[0_8px_24px_rgba(0,0,0,0.16)]'
        }`}
      >
        <div className="px-5 h-16 flex items-center justify-between border-b border-white/15 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-white text-[#429D80] flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
              <Building2 className="w-4 h-4" strokeWidth={2} />
            </div>
            <span className="text-[17px] font-semibold tracking-tight text-white truncate">
              ObraControl
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden w-9 h-9 -mr-1 text-white/85 hover:text-white bg-white/15 hover:bg-white/25 rounded-[10px] flex items-center justify-center transition-colors"
            aria-label="Cerrar menú"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
          {activeProject && (
            <>
              {/* Active Obra Header */}
              <div className="px-2.5 pb-4 border-b border-white/15 space-y-1.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-white/70">Obra activa</p>
                  {projects.length > 1 ? (
                    <select
                      aria-label="Seleccionar obra"
                      value={activeProject.id}
                      onChange={(e) => selectProject(e.target.value)}
                      className="mt-1.5 w-full px-3 py-2 text-sm font-semibold text-white bg-white/15 border border-white/20 rounded-[12px] focus:outline-none focus:bg-white/20"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id} className="text-[#202426] bg-white">
                          {p.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-sm font-semibold text-white truncate mt-0.5">
                      {activeProject.name}
                    </p>
                  )}
                  {activeProject.location && (
                    <p className="text-xs text-white/75 truncate mt-0.5">
                      {activeProject.location}
                    </p>
                  )}
                </div>
              </div>

              {/* Primary Views */}
              <nav className="space-y-1.5" aria-label="Vistas principales">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSidebarViewSelect(item.id)}
                      className={`relative w-full text-left px-3.5 py-2.5 rounded-[12px] text-[13px] sm:text-sm font-medium transition-colors flex items-center justify-between gap-2 active:scale-[0.99] ${
                        item.active
                          ? 'text-white font-semibold'
                          : 'text-white/80 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {item.active && (
                        <motion.span
                          layoutId={`sidebar-active-bg-${scope}`}
                          transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                          className="absolute inset-0 bg-[#318D73] rounded-[12px]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                        <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof item.count === 'number' && (
                        <span
                          className={`relative z-10 text-xs font-mono tabular-nums shrink-0 ${
                            item.active ? 'text-white/95' : 'text-white/65'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </>
          )}
        </div>

        <div className="p-4 border-t border-white/15 space-y-3 shrink-0">
          <div className="min-w-0 px-1">
            <p className="text-sm font-medium text-white truncate">
              {user?.displayName || 'Propietario'}
            </p>
            <p className="text-xs text-white/75 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-2 px-4 h-[40px] text-xs font-semibold text-white bg-white/15 hover:bg-white/25 rounded-[10px] active:scale-[0.98] transition-all"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#E9EFF2] lg:p-5 flex justify-center">
      <div className="w-full max-w-[1400px] bg-[#F1F5F7] lg:rounded-[24px] lg:shadow-[0_20px_60px_rgba(40,70,65,0.08)] lg:border lg:border-white/80 flex min-h-screen lg:min-h-[calc(100vh-2.5rem)]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-68 xl:w-72 shrink-0 p-4 pr-0 sticky top-5 h-[calc(100vh-2.5rem)]">
          {renderSidebar('desktop')}
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-40 lg:hidden flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="fixed inset-0 bg-[#202426]/35 backdrop-blur-[1px]"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-72 max-w-[85vw] h-full z-10"
              >
                {renderSidebar('mobile')}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Area */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Main Content Viewport */}
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6">
            {/* Top Bar (Mobile Drawer Toggle + Desktop Section Header) */}
            <div className="flex items-center justify-between gap-3">
              <div className="lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="inline-flex items-center gap-2 px-3.5 h-[40px] text-sm font-medium text-[#202426] bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[12px] hover:bg-[#F8FAFB]"
                  aria-label="Abrir menú"
                >
                  <Menu className="w-4 h-4 text-[#429D80]" strokeWidth={1.75} />
                  <span className="truncate max-w-[220px]">
                    {activeProject ? activeProject.name : 'Menú'}
                  </span>
                </button>
              </div>

              <div className="hidden lg:flex items-baseline justify-between w-full">
                <div>
                  <h1 className="text-[26px] font-semibold tracking-tight text-[#202426]">
                    {viewTitle}
                  </h1>
                  {activeProject && (
                    <p className="text-xs text-[#747E80] mt-0.5">
                      {activeProject.name}
                      {activeProject.location ? ` · ${activeProject.location}` : ''}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {projectsLoading ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-24 bg-white border border-[#EDF0F1] rounded-[18px] animate-pulse"
                    />
                  ))}
                </div>
                <div className="h-64 bg-white border border-[#EDF0F1] rounded-[18px] animate-pulse" />
              </div>
            ) : !activeProject ? (
              <div className="bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[20px] p-8 sm:p-12 text-center max-w-xl mx-auto mt-8 space-y-5">
                <div className="w-12 h-12 rounded-full bg-[#E3F1EC] text-[#429D80] flex items-center justify-center mx-auto">
                  <Building2 className="w-6 h-6" strokeWidth={1.75} />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-semibold text-[#202426]">
                    Crea tu primera obra para comenzar
                  </h2>
                  <p className="text-sm text-[#747E80]">
                    Define el nombre de tu proyecto, la moneda y el presupuesto estimado (opcional)
                    para empezar a registrar gastos realizados y futuros pagos por etapa y rubro.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProject(null);
                      setProjectModalOpen(true);
                    }}
                    className="w-full sm:w-auto px-6 h-[42px] text-sm font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] transition-colors"
                  >
                    Crear mi primera obra
                  </button>
                  <button
                    type="button"
                    disabled={creatingSample}
                    onClick={handleCreateSample}
                    className="w-full sm:w-auto px-6 h-[42px] text-sm font-medium text-[#202426] bg-[#F8FAFB] border border-[#EDF0F1] hover:bg-[#EDF0F1] rounded-[10px] transition-colors disabled:opacity-50"
                  >
                    {creatingSample ? 'Cargando ejemplo...' : 'Cargar obra de ejemplo'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Financial KPI Cards */}
                <section aria-label="Resumen financiero de la obra" className="space-y-4">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                    <div className="bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[18px] p-4 sm:p-5 space-y-1.5">
                      <span className="text-[13px] font-medium text-[#747E80] block">
                        Gastado hasta hoy
                      </span>
                      <div className="text-[22px] sm:text-[26px] font-semibold font-mono text-[#202426] tabular-nums truncate">
                        {formatMoney(metrics.paidTotal, activeProject.currency)}
                      </div>
                    </div>

                    <div className="bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[18px] p-4 sm:p-5 space-y-1.5">
                      <span className="text-[13px] font-medium text-[#747E80] block">
                        Futuros gastos
                      </span>
                      <div className="text-[22px] sm:text-[26px] font-semibold font-mono text-[#202426] tabular-nums truncate">
                        {formatMoney(metrics.plannedTotal, activeProject.currency)}
                      </div>
                    </div>

                    <div className="bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[18px] p-4 sm:p-5 space-y-1.5">
                      <span className="text-[13px] font-medium text-[#747E80] block">
                        Total proyectado
                      </span>
                      <div className="text-[22px] sm:text-[26px] font-semibold font-mono text-[#202426] tabular-nums truncate">
                        {formatMoney(metrics.projectedTotal, activeProject.currency)}
                      </div>
                    </div>

                    <div
                      className={`rounded-[18px] p-4 sm:p-5 space-y-1.5 border transition-colors ${
                        metrics.walletBalance >= 0 && walletEntries.length > 0
                          ? 'bg-[#429D80] border-[#429D80] text-white shadow-[0_8px_24px_rgba(30,80,65,0.12)]'
                          : 'bg-white border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[13px] font-medium ${
                            metrics.walletBalance >= 0 && walletEntries.length > 0
                              ? 'text-white/85'
                              : 'text-[#747E80]'
                          }`}
                        >
                          Billetera
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingWalletEntry(null);
                            setWalletModalOpen(true);
                          }}
                          className={`text-xs font-semibold hover:underline shrink-0 ${
                            metrics.walletBalance >= 0 && walletEntries.length > 0
                              ? 'text-white'
                              : 'text-[#429D80] hover:text-[#287F66]'
                          }`}
                        >
                          + Agregar
                        </button>
                      </div>
                      {walletEntries.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setActiveTab('wallet')}
                          className={`text-left text-[22px] sm:text-[26px] font-semibold font-mono tabular-nums truncate block w-full hover:opacity-85 ${
                            metrics.walletBalance < 0 ? 'text-[#B64545]' : 'text-white'
                          }`}
                        >
                          {formatMoney(metrics.walletBalance, activeProject.currency)}
                        </button>
                      ) : (
                        <>
                          <div className="text-[22px] sm:text-[26px] font-semibold font-mono text-[#A5ADAE] tabular-nums truncate">
                            {formatMoney(metrics.walletBalance, activeProject.currency)}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingWalletEntry(null);
                              setWalletModalOpen(true);
                            }}
                            className="text-xs font-semibold text-[#429D80] hover:text-[#287F66] hover:underline"
                          >
                            Agregar a billetera
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {metrics.walletTotal > 0 && (
                    <div className="bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[16px] px-5 py-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#747E80] tabular-nums">
                        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className={`w-2.5 h-2.5 rounded-full inline-block ${
                                metrics.walletBalance < 0 ? 'bg-[#DF7777]' : 'bg-[#429D80]'
                              }`}
                            />
                            <span>
                              Gastado: {Math.round((metrics.paidTotal / metrics.walletTotal) * 100)}%
                            </span>
                          </span>
                          {metrics.plannedTotal > 0 && (
                            <>
                              <span className="inline-flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#E6A45B] inline-block" />
                                <span>
                                  Futuro: {Math.round((metrics.plannedTotal / metrics.walletTotal) * 100)}%
                                </span>
                              </span>
                              <span className="font-semibold text-[#202426]">
                                · Total: {Math.round((metrics.projectedTotal / metrics.walletTotal) * 100)}%
                              </span>
                            </>
                          )}
                        </div>

                        {metrics.walletBalance < 0 ? (
                          <span className="text-[#B64545] font-medium">
                            Los gastos realizados superan lo juntado en billetera
                          </span>
                        ) : metrics.plannedTotal > metrics.walletBalance ? (
                          <span className="text-[#B9772B] font-medium">
                            Faltan {formatMoney(metrics.plannedTotal - metrics.walletBalance, activeProject.currency)} para cubrir futuros gastos
                          </span>
                        ) : (
                          <span className="text-[#287F66] font-medium">
                            Saldo suficiente para gastos actuales y futuros
                          </span>
                        )}
                      </div>
                      <div className="h-2 w-full bg-[#F1F5F7] rounded-full overflow-hidden flex">
                        {metrics.walletUsedPct > 0 && (
                          <div
                            className={`h-full transition-all duration-300 ease-out ${
                              metrics.walletBalance < 0 ? 'bg-[#DF7777]' : 'bg-[#429D80]'
                            }`}
                            style={{ width: `${metrics.walletUsedPct}%` }}
                          />
                        )}
                        {metrics.walletPlannedPct > 0 && (
                          <div
                            className="h-full bg-[#E6A45B] transition-all duration-300 ease-out"
                            style={{ width: `${metrics.walletPlannedPct}%` }}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </section>

                {/* Workspace Toolbar */}
                {activeTab === 'wallet' || activeTab === 'config' || activeTab === 'summary' ? null : (
                  <section className="space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
                      <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 bg-[#E5ECEF] rounded-[12px] overflow-x-auto">
                        {(
                          [
                            { id: 'all', label: `Todos (${expenses.length})` },
                            { id: 'planned', label: `Futuros (${metrics.plannedCount})` },
                            { id: 'paid', label: `Realizados (${metrics.paidCount})` },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => handleTabChange(tab.id)}
                            className={`relative px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-[9px] transition-colors whitespace-nowrap text-center shrink-0 ${
                              activeTab === tab.id
                                ? 'text-[#202426] font-semibold'
                                : 'text-[#747E80] hover:text-[#202426]'
                            }`}
                          >
                            {activeTab === tab.id && (
                              <motion.span
                                layoutId="expense-tab-bg"
                                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                                className="absolute inset-0 bg-white rounded-[9px] shadow-[0_2px_6px_rgba(30,50,45,0.05)]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2.5 w-full md:w-auto">
                        <div className="hidden sm:block relative flex-1 md:w-64">
                          <Search className="w-4 h-4 text-[#A5ADAE] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Buscar concepto o proveedor..."
                            className={`w-full pl-10 py-2 text-sm bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-[#429D80]/15 focus:border-[#429D80] min-h-[42px] ${
                              searchQuery ? 'pr-9' : 'pr-4'
                            }`}
                          />
                          {searchQuery && (
                            <button
                              type="button"
                              onClick={() => setSearchQuery('')}
                              aria-label="Borrar búsqueda"
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#A5ADAE] hover:text-[#202426] rounded-[8px]"
                            >
                              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenNewExpense()}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 h-[42px] text-sm font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-4 h-4" strokeWidth={1.75} />
                          <span>Registrar gasto</span>
                        </button>
                      </div>
                    </div>

                    <div className="hidden sm:flex sm:flex-col lg:flex-row lg:items-center justify-between gap-2.5 bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[16px] sm:px-4 sm:py-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:flex-wrap items-center gap-2">
                        {/* Etapa Filter */}
                        <div className="relative flex items-center">
                          <Layers
                            className={`w-3.5 h-3.5 absolute left-3.5 pointer-events-none ${
                              stageFilter !== 'ALL' ? 'text-[#429D80]' : 'text-[#A5ADAE]'
                            }`}
                            strokeWidth={1.75}
                          />
                          <select
                            aria-label="Filtrar por etapa de obra"
                            value={stageFilter}
                            onChange={(e) => setStageFilter(e.target.value)}
                            className={`w-full lg:w-auto appearance-none pl-9 pr-8 py-2 text-xs sm:text-sm rounded-[10px] border transition-colors focus:outline-none focus:ring-2 focus:ring-[#429D80]/15 min-h-[38px] cursor-pointer ${
                              stageFilter !== 'ALL'
                                ? 'bg-[#E3F1EC] border-[#429D80]/30 text-[#287F66] font-medium'
                                : 'bg-[#F8FAFB] border-[#EDF0F1] text-[#202426] hover:bg-[#EDF0F1]'
                            }`}
                          >
                            <option value="ALL">Etapa: Todas</option>
                            {availableStages.map((st) => (
                              <option key={st} value={st}>
                                Etapa: {st}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-[#A5ADAE] absolute right-3 pointer-events-none" />
                        </div>

                        {/* Rubro Filter */}
                        <div className="relative flex items-center">
                          <Tag
                            className={`w-3.5 h-3.5 absolute left-3.5 pointer-events-none ${
                              categoryFilter !== 'ALL' ? 'text-[#429D80]' : 'text-[#A5ADAE]'
                            }`}
                            strokeWidth={1.75}
                          />
                          <select
                            aria-label="Filtrar por rubro"
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className={`w-full lg:w-auto appearance-none pl-9 pr-8 py-2 text-xs sm:text-sm rounded-[10px] border transition-colors focus:outline-none focus:ring-2 focus:ring-[#429D80]/15 min-h-[38px] cursor-pointer ${
                              categoryFilter !== 'ALL'
                                ? 'bg-[#E3F1EC] border-[#429D80]/30 text-[#287F66] font-medium'
                                : 'bg-[#F8FAFB] border-[#EDF0F1] text-[#202426] hover:bg-[#EDF0F1]'
                            }`}
                          >
                            <option value="ALL">Rubro: Todos</option>
                            {availableCategories.map((cat) => (
                              <option key={cat} value={cat}>
                                Rubro: {cat}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-[#A5ADAE] absolute right-3 pointer-events-none" />
                        </div>

                        {/* Sort Selector */}
                        <div className="relative flex items-center">
                          <ArrowUpDown className="w-3.5 h-3.5 text-[#A5ADAE] absolute left-3.5 pointer-events-none" strokeWidth={1.75} />
                          <select
                            aria-label="Ordenar gastos"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as SortOption)}
                            className="w-full lg:w-auto appearance-none pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#F8FAFB] border border-[#EDF0F1] text-[#202426] hover:bg-[#EDF0F1] rounded-[10px] transition-colors focus:outline-none focus:ring-2 focus:ring-[#429D80]/15 min-h-[38px] cursor-pointer"
                          >
                            <option value="date-desc">Orden: Más recientes</option>
                            <option value="date-asc">Orden: Próximos primero</option>
                            <option value="amount-desc">Orden: Mayor monto</option>
                            <option value="amount-asc">Orden: Menor monto</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-[#A5ADAE] absolute right-3 pointer-events-none" />
                        </div>
                      </div>

                      <div className="flex items-center justify-between lg:justify-end gap-3 pt-2 border-t border-[#EDF0F1] lg:pt-0 lg:border-t-0 text-xs shrink-0">
                        <span className="text-[#747E80] tabular-nums">
                          {filteredExpenses.length}{' '}
                          {filteredExpenses.length === 1 ? 'registro' : 'registros'}
                          {hasFiltersOrSearch && filteredExpenses.length > 0 && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <strong className="font-semibold text-[#202426]">
                                {formatMoney(filteredTotal, activeProject.currency)}
                              </strong>
                            </>
                          )}
                        </span>

                        {hasFiltersOrSearch && (
                          <button
                            type="button"
                            onClick={() => {
                              setCategoryFilter('ALL');
                              setStageFilter('ALL');
                              setSearchQuery('');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#202426] bg-[#F8FAFB] hover:bg-[#EDF0F1] rounded-[10px] transition-colors whitespace-nowrap"
                          >
                            <X className="w-3 h-3" strokeWidth={1.75} />
                            Limpiar
                          </button>
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {/* Main Content View */}
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={
                      activeTab === 'wallet' || activeTab === 'config' || activeTab === 'summary'
                        ? activeTab
                        : 'expenses'
                    }
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {activeTab === 'wallet' ? (
                      <WalletView
                        entries={walletEntries}
                        currency={activeProject.currency}
                        loading={walletLoading}
                        walletTotal={metrics.walletTotal}
                        paidTotal={metrics.paidTotal}
                        plannedTotal={metrics.plannedTotal}
                        walletBalance={metrics.walletBalance}
                        onAddEntry={() => {
                          setEditingWalletEntry(null);
                          setWalletModalOpen(true);
                        }}
                        onEditEntry={(entry) => {
                          setEditingWalletEntry(entry);
                          setWalletModalOpen(true);
                        }}
                        onDeleteEntry={(entry) => setConfirmDeleteWalletEntry(entry)}
                      />
                    ) : activeTab === 'config' ? (
                      <ProjectConfigView
                        project={activeProject}
                        expenses={expenses}
                        onUpdateProject={updateProject}
                        onUpdateTaxonomy={updateProjectTaxonomy}
                        onDeleteProject={handleDeleteProject}
                        onExportCsv={handleExportCsv}
                      />
                    ) : activeTab === 'summary' ? (
                      <CategorySummary
                        expenses={expenses}
                        categories={activeProject.categories}
                        stages={activeProject.stages}
                        currency={activeProject.currency}
                        totalBudget={0}
                        onSelectCategory={(cat) => {
                          setCategoryFilter(cat);
                          setStageFilter('ALL');
                          setActiveTab('all');
                        }}
                        onSelectStage={(st) => {
                          setStageFilter(st);
                          setCategoryFilter('ALL');
                          setActiveTab('all');
                        }}
                      />
                    ) : (
                      <ExpenseList
                        expenses={filteredExpenses}
                        currency={activeProject.currency}
                        loading={expensesLoading}
                        onEdit={(exp) => {
                          setEditingExpense(exp);
                          setExpenseModalOpen(true);
                        }}
                        onMarkPaid={(exp) => setMarkingPaidExpense(exp)}
                        onRevertToPlanned={(exp) => revertExpenseToPlanned(activeProject.id, exp)}
                        onDelete={(exp) => setConfirmDeleteExpense(exp)}
                        onAddFirst={() => handleOpenNewExpense()}
                        hasActiveFilters={
                          searchQuery.trim() !== '' ||
                          categoryFilter !== 'ALL' ||
                          stageFilter !== 'ALL' ||
                          activeTab !== 'all'
                        }
                        onResetFilters={() => {
                          setSearchQuery('');
                          setCategoryFilter('ALL');
                          setStageFilter('ALL');
                          setActiveTab('all');
                        }}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </>
            )}
          </main>
        </div>
      </div>

      {/* Modals */}
      <ProjectModal
        open={projectModalOpen}
        editingProject={editingProject}
        onClose={() => setProjectModalOpen(false)}
        onSave={handleSaveProject}
        onDelete={handleDeleteProject}
      />

      {activeProject && (
        <>
          <ExpenseModal
            open={expenseModalOpen}
            currency={activeProject.currency}
            categories={activeProject.categories}
            stages={activeProject.stages}
            editingExpense={editingExpense}
            defaultStatus={defaultExpenseStatus}
            defaultCategory={categoryFilter !== 'ALL' ? categoryFilter : undefined}
            defaultStage={stageFilter !== 'ALL' ? stageFilter : undefined}
            onClose={() => setExpenseModalOpen(false)}
            onSave={handleSaveExpense}
            onDelete={handleDeleteExpenseFromModal}
          />

          <MarkPaidModal
            expense={markingPaidExpense}
            currency={activeProject.currency}
            onClose={() => setMarkingPaidExpense(null)}
            onConfirm={handleConfirmMarkPaid}
          />

          <WalletModal
            open={walletModalOpen}
            currency={activeProject.currency}
            editingEntry={editingWalletEntry}
            onClose={() => setWalletModalOpen(false)}
            onSave={handleSaveWalletEntry}
            onDelete={handleDeleteWalletEntryFromModal}
          />
        </>
      )}

      {/* Delete Expense Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteExpense && activeProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmDeleteExpense(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#202426]/35 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white w-full max-w-sm rounded-[24px] border border-[#EDF0F1] shadow-[0_8px_24px_rgba(0,0,0,0.08)] p-6 space-y-4"
            >
              <h3 className="text-[17px] font-semibold text-[#202426]">Eliminar registro</h3>
              <p className="text-sm text-[#747E80]">
                ¿Deseas eliminar <strong className="text-[#202426]">{confirmDeleteExpense.title}</strong>{' '}
                ({formatMoney(confirmDeleteExpense.amount, activeProject.currency)})? Esta acción no
                se puede deshacer.
              </p>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteExpense(null)}
                  className="px-5 h-[40px] text-sm font-medium text-[#202426] bg-[#F8FAFB] border border-[#EDF0F1] rounded-[10px] hover:bg-[#EDF0F1] active:scale-[0.98] transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const target = confirmDeleteExpense;
                    setConfirmDeleteExpense(null);
                    await deleteExpense(activeProject.id, target.id);
                  }}
                  className="px-5 h-[40px] text-sm font-semibold text-white bg-[#DF7777] hover:bg-[#c85f5f] rounded-[10px] active:scale-[0.98] transition-all"
                >
                  Eliminar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Wallet Entry Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteWalletEntry && activeProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmDeleteWalletEntry(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#202426]/35 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white w-full max-w-sm rounded-[24px] border border-[#EDF0F1] shadow-[0_8px_24px_rgba(0,0,0,0.08)] p-6 space-y-4"
            >
              <h3 className="text-[17px] font-semibold text-[#202426]">Eliminar ingreso de billetera</h3>
              <p className="text-sm text-[#747E80]">
                ¿Deseas eliminar <strong className="text-[#202426]">{confirmDeleteWalletEntry.title}</strong>{' '}
                ({formatMoney(confirmDeleteWalletEntry.amount, activeProject.currency)})? Esta acción no
                se puede deshacer.
              </p>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteWalletEntry(null)}
                  className="px-5 h-[40px] text-sm font-medium text-[#202426] bg-[#F8FAFB] border border-[#EDF0F1] rounded-[10px] hover:bg-[#EDF0F1] active:scale-[0.98] transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const target = confirmDeleteWalletEntry;
                    setConfirmDeleteWalletEntry(null);
                    await deleteWalletEntry(activeProject.id, target.id);
                  }}
                  className="px-5 h-[40px] text-sm font-semibold text-white bg-[#DF7777] hover:bg-[#c85f5f] rounded-[10px] active:scale-[0.98] transition-all"
                >
                  Eliminar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
