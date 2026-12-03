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
      <div className="flex flex-col h-full bg-white border-r border-slate-200">
        <div className="px-5 h-16 flex items-center justify-between border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900 truncate">
              ObraControl
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-2 -mr-2 text-slate-500 hover:text-slate-900"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {activeProject && (
            <>
              {/* Active Obra Header */}
              <div className="px-2.5 pb-3 border-b border-slate-100 space-y-2">
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">Obra activa</p>
                  {projects.length > 1 ? (
                    <select
                      aria-label="Seleccionar obra"
                      value={activeProject.id}
                      onChange={(e) => selectProject(e.target.value)}
                      className="mt-1 w-full px-2.5 py-1.5 text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {activeProject.name}
                    </p>
                  )}
                  {activeProject.location && (
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {activeProject.location}
                    </p>
                  )}
                </div>
              </div>

              {/* Primary Views */}
              <nav className="space-y-1" aria-label="Vistas principales">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSidebarViewSelect(item.id)}
                      className={`relative w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between gap-2 active:scale-[0.99] ${
                        item.active ? 'text-white' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.active && (
                        <motion.span
                          layoutId={`sidebar-active-bg-${scope}`}
                          transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                          className="absolute inset-0 bg-slate-900 rounded-lg"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof item.count === 'number' && (
                        <span
                          className={`relative z-10 text-xs font-mono tabular-nums shrink-0 ${
                            item.active ? 'text-slate-300' : 'text-slate-400'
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

        <div className="p-4 border-t border-slate-200 space-y-3 shrink-0">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">
              {user?.displayName || 'Propietario'}
            </p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg active:scale-[0.98] transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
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
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-72 max-w-[85vw] h-full z-10 shadow-xl"
            >
              {renderSidebar('mobile')}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Mobile-only Drawer Toggle Bar (hidden on desktop) */}
          <div className="lg:hidden flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 min-h-[40px]"
              aria-label="Abrir menú"
            >
              <Menu className="w-4 h-4" />
              <span className="truncate max-w-[220px]">
                {activeProject ? activeProject.name : 'Menú'}
              </span>
            </button>
          </div>
          {projectsLoading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
                ))}
              </div>
              <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : !activeProject ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 text-center max-w-xl mx-auto mt-8 space-y-5">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto">
                <Building2 className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-semibold text-slate-900">
                  Crea tu primera obra para comenzar
                </h2>
                <p className="text-sm text-slate-500">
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
                  className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors min-h-[44px]"
                >
                  Crear mi primera obra
                </button>
                <button
                  type="button"
                  disabled={creatingSample}
                  onClick={handleCreateSample}
                  className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors min-h-[44px] disabled:opacity-50"
                >
                  {creatingSample ? 'Cargando ejemplo...' : 'Cargar obra de ejemplo'}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Financial KPI Strip */}
              <section
                aria-label="Resumen financiero de la obra"
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                  <div className="p-4 sm:p-5 space-y-1">
                    <span className="text-xs font-medium text-slate-500">Gastado hasta hoy</span>
                    <div className="text-xl sm:text-2xl font-semibold font-mono text-slate-900 tabular-nums truncate">
                      {formatMoney(metrics.paidTotal, activeProject.currency)}
                    </div>
                    <p className="text-xs text-emerald-700 font-medium">
                      {metrics.paidCount} {metrics.paidCount === 1 ? 'pago realizado' : 'pagos realizados'}
                    </p>
                  </div>

                  <div className="p-4 sm:p-5 space-y-1 border-l border-slate-200 lg:border-l-0">
                    <span className="text-xs font-medium text-slate-500">Futuros gastos</span>
                    <div className="text-xl sm:text-2xl font-semibold font-mono text-slate-900 tabular-nums truncate">
                      {formatMoney(metrics.plannedTotal, activeProject.currency)}
                    </div>
                    <p
                      className={`text-xs font-medium ${
                        metrics.overdueCount > 0 ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      {metrics.plannedCount}{' '}
                      {metrics.plannedCount === 1 ? 'pendiente' : 'pendientes'}
                      {metrics.overdueCount > 0 ? ` · ${metrics.overdueCount} vencidos` : ''}
                    </p>
                  </div>

                  <div className="p-4 sm:p-5 space-y-1">
                    <span className="text-xs font-medium text-slate-500">Total proyectado</span>
                    <div className="text-xl sm:text-2xl font-semibold font-mono text-slate-900 tabular-nums truncate">
                      {formatMoney(metrics.projectedTotal, activeProject.currency)}
                    </div>
                    <p className="text-xs text-slate-500">Pagado + compromisos futuros</p>
                  </div>

                  <div className="p-4 sm:p-5 space-y-1 border-l border-slate-200 lg:border-l-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">Billetera</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingWalletEntry(null);
                          setWalletModalOpen(true);
                        }}
                        className="text-xs font-medium text-blue-700 hover:underline shrink-0"
                      >
                        + Agregar
                      </button>
                    </div>
                    {walletEntries.length > 0 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setActiveTab('wallet')}
                          className={`text-left text-xl sm:text-2xl font-semibold font-mono tabular-nums truncate block w-full hover:opacity-80 ${
                            metrics.walletBalance < 0 ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {formatMoney(metrics.walletBalance, activeProject.currency)}
                        </button>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          Juntado: {formatMoney(metrics.walletTotal, activeProject.currency)}
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="text-xl sm:text-2xl font-semibold font-mono text-slate-400 tabular-nums">
                          {formatMoney(metrics.walletBalance, activeProject.currency)}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingWalletEntry(null);
                            setWalletModalOpen(true);
                          }}
                          className="text-xs font-medium text-blue-700 hover:underline"
                        >
                          Agregar a billetera
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {metrics.walletTotal > 0 && (
                  <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-200 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={`w-2.5 h-2.5 rounded-sm inline-block ${
                              metrics.walletBalance < 0 ? 'bg-red-500' : 'bg-emerald-600'
                            }`}
                          />
                          <span>
                            Gastado: {Math.round((metrics.paidTotal / metrics.walletTotal) * 100)}%
                          </span>
                        </span>
                        {metrics.plannedTotal > 0 && (
                          <>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
                              <span>
                                Futuro: {Math.round((metrics.plannedTotal / metrics.walletTotal) * 100)}%
                              </span>
                            </span>
                            <span className="font-semibold text-slate-800">
                              · Total: {Math.round((metrics.projectedTotal / metrics.walletTotal) * 100)}%
                            </span>
                          </>
                        )}
                      </div>

                      {metrics.walletBalance < 0 ? (
                        <span className="text-red-700 font-medium">
                          Los gastos realizados superan lo juntado en billetera
                        </span>
                      ) : metrics.plannedTotal > metrics.walletBalance ? (
                        <span className="text-amber-800 font-medium">
                          Faltan {formatMoney(metrics.plannedTotal - metrics.walletBalance, activeProject.currency)} para cubrir futuros gastos
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-medium">
                          Saldo suficiente para gastos actuales y futuros
                        </span>
                      )}
                    </div>
                    <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden flex">
                      {metrics.walletUsedPct > 0 && (
                        <div
                          className={`h-full transition-all duration-300 ease-out ${
                            metrics.walletBalance < 0 ? 'bg-red-500' : 'bg-emerald-600'
                          }`}
                          style={{ width: `${metrics.walletUsedPct}%` }}
                        />
                      )}
                      {metrics.walletPlannedPct > 0 && (
                        <div
                          className="h-full bg-amber-500 transition-all duration-300 ease-out"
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
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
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
                          className={`relative px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            activeTab === tab.id
                              ? 'text-slate-900'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {activeTab === tab.id && (
                            <motion.span
                              layoutId="expense-tab-bg"
                              transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                              className="absolute inset-0 bg-white rounded-md shadow-sm"
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2.5 w-full md:w-auto">
                      <div className="relative flex-1 md:w-64">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Buscar concepto o proveedor..."
                          className={`w-full pl-9 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 min-h-[40px] ${
                            searchQuery ? 'pr-8' : 'pr-3'
                          }`}
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label="Borrar búsqueda"
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenNewExpense()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg active:scale-[0.98] transition-all whitespace-nowrap shrink-0 min-h-[40px]"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Registrar gasto</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-2.5 sm:px-3.5 sm:py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:flex-wrap items-center gap-2">
                      {/* Etapa Filter */}
                      <div className="relative flex items-center">
                        <Layers
                          className={`w-3.5 h-3.5 absolute left-3 pointer-events-none ${
                            stageFilter !== 'ALL' ? 'text-blue-700' : 'text-slate-400'
                          }`}
                        />
                        <select
                          aria-label="Filtrar por etapa de obra"
                          value={stageFilter}
                          onChange={(e) => setStageFilter(e.target.value)}
                          className={`w-full lg:w-auto appearance-none pl-8 pr-8 py-2 text-xs sm:text-sm rounded-lg border transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 min-h-[38px] cursor-pointer ${
                            stageFilter !== 'ALL'
                              ? 'bg-blue-50/60 border-blue-300 text-blue-900 font-medium'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <option value="ALL">Etapa: Todas</option>
                          {availableStages.map((st) => (
                            <option key={st} value={st}>
                              Etapa: {st}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
                      </div>

                      {/* Rubro Filter */}
                      <div className="relative flex items-center">
                        <Tag
                          className={`w-3.5 h-3.5 absolute left-3 pointer-events-none ${
                            categoryFilter !== 'ALL' ? 'text-blue-700' : 'text-slate-400'
                          }`}
                        />
                        <select
                          aria-label="Filtrar por rubro"
                          value={categoryFilter}
                          onChange={(e) => setCategoryFilter(e.target.value)}
                          className={`w-full lg:w-auto appearance-none pl-8 pr-8 py-2 text-xs sm:text-sm rounded-lg border transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 min-h-[38px] cursor-pointer ${
                            categoryFilter !== 'ALL'
                              ? 'bg-blue-50/60 border-blue-300 text-blue-900 font-medium'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <option value="ALL">Rubro: Todos</option>
                          {availableCategories.map((cat) => (
                            <option key={cat} value={cat}>
                              Rubro: {cat}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
                      </div>

                      {/* Sort Selector */}
                      <div className="relative flex items-center">
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                        <select
                          aria-label="Ordenar gastos"
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as SortOption)}
                          className="w-full lg:w-auto appearance-none pl-8 pr-8 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 text-slate-700 hover:border-slate-300 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 min-h-[38px] cursor-pointer"
                        >
                          <option value="date-desc">Orden: Más recientes</option>
                          <option value="date-asc">Orden: Próximos primero</option>
                          <option value="amount-desc">Orden: Mayor monto</option>
                          <option value="amount-asc">Orden: Menor monto</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between lg:justify-end gap-3 pt-2 border-t border-slate-100 lg:pt-0 lg:border-t-0 text-xs shrink-0">
                      <span className="text-slate-500 tabular-nums">
                        {filteredExpenses.length}{' '}
                        {filteredExpenses.length === 1 ? 'registro' : 'registros'}
                        {hasFiltersOrSearch && filteredExpenses.length > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <strong className="font-semibold text-slate-900">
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
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                        >
                          <X className="w-3 h-3" />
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white w-full max-w-sm rounded-xl border border-slate-200 shadow-xl p-6 space-y-4"
            >
              <h3 className="text-base font-semibold text-slate-900">Eliminar registro</h3>
              <p className="text-sm text-slate-600">
                ¿Deseas eliminar <strong className="text-slate-900">{confirmDeleteExpense.title}</strong>{' '}
                ({formatMoney(confirmDeleteExpense.amount, activeProject.currency)})? Esta acción no
                se puede deshacer.
              </p>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteExpense(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 active:scale-[0.98] transition-all"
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
                  className="px-4 py-2 text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg active:scale-[0.98] transition-all"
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white w-full max-w-sm rounded-xl border border-slate-200 shadow-xl p-6 space-y-4"
            >
              <h3 className="text-base font-semibold text-slate-900">Eliminar ingreso de billetera</h3>
              <p className="text-sm text-slate-600">
                ¿Deseas eliminar <strong className="text-slate-900">{confirmDeleteWalletEntry.title}</strong>{' '}
                ({formatMoney(confirmDeleteWalletEntry.amount, activeProject.currency)})? Esta acción no
                se puede deshacer.
              </p>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteWalletEntry(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 active:scale-[0.98] transition-all"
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
                  className="px-4 py-2 text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg active:scale-[0.98] transition-all"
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
