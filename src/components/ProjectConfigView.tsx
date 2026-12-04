import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Download, GripVertical, Pencil, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PWAInstallCard } from './PWAInstallCard';
import {
  CURRENCIES,
  CurrencyCode,
  Expense,
  Project,
  ProjectInput,
  VALIDATION_LIMITS,
} from '../types/obra';

interface ProjectConfigViewProps {
  project: Project;
  expenses: Expense[];
  onUpdateProject: (project: Project, input: ProjectInput) => Promise<void>;
  onUpdateTaxonomy: (
    project: Project,
    nextCategories: string[],
    nextStages: string[],
    expenses: Expense[],
    categoryRenames?: Record<string, string>,
    stageRenames?: Record<string, string>,
  ) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
  onExportCsv: () => void;
}

interface EditableListSectionProps {
  listId: string;
  title: string;
  description: string;
  items: string[];
  usedCounts: Record<string, number>;
  placeholder: string;
  addLabel: string;
  onAdd: (label: string) => Promise<void>;
  onRename: (index: number, nextLabel: string) => Promise<void>;
  onReorder: (nextItems: string[]) => Promise<void>;
  onRemove: (index: number, fallbackTarget?: string) => Promise<void>;
}

function reorderList(list: string[], fromIndex: number, toIndex: number): string[] {
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

function EditableListSection({
  listId,
  title,
  description,
  items,
  usedCounts,
  placeholder,
  addLabel,
  onAdd,
  onRename,
  onReorder,
  onRemove,
}: EditableListSectionProps) {
  const [localItems, setLocalItems] = useState<string[]>(items);
  const [newItem, setNewItem] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [deletingIndex, setDeletingIndex] = useState<number | null>(null);
  const [reassignTarget, setReassignTarget] = useState<string>('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLocalItems(items);
  }, [items]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = newItem.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX);
    if (!trimmed) return;
    if (localItems.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setError('Ya existe un elemento con ese nombre.');
      return;
    }
    if (localItems.length >= VALIDATION_LIMITS.LABELS_ARRAY_MAX) {
      setError(`Máximo ${VALIDATION_LIMITS.LABELS_ARRAY_MAX} elementos permitidos.`);
      return;
    }

    setBusy(true);
    try {
      await onAdd(trimmed);
      setNewItem('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo agregar.');
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (index: number) => {
    setError(null);
    setDeletingIndex(null);
    setEditingIndex(index);
    setEditingValue(localItems[index]);
  };

  const commitEdit = async (index: number) => {
    setError(null);
    const trimmed = editingValue.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX);
    if (!trimmed) {
      setError('El nombre no puede quedar vacío.');
      return;
    }
    const duplicate = localItems.some(
      (item, idx) => idx !== index && item.toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      setError('Ya existe otro elemento con ese nombre.');
      return;
    }
    if (trimmed === localItems[index]) {
      setEditingIndex(null);
      return;
    }

    setBusy(true);
    try {
      await onRename(index, trimmed);
      setEditingIndex(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo renombrar.');
    } finally {
      setBusy(false);
    }
  };

  const startDelete = (index: number) => {
    setError(null);
    setEditingIndex(null);
    const targetName = localItems[index];
    const usedCount = usedCounts[targetName] ?? 0;
    const otherOptions = localItems.filter((_, i) => i !== index);
    if (usedCount === 0 && localItems.length > 1) {
      setBusy(true);
      onRemove(index)
        .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo eliminar.'))
        .finally(() => setBusy(false));
      return;
    }
    setDeletingIndex(index);
    setReassignTarget(otherOptions[0] ?? '');
  };

  const confirmDelete = async (index: number) => {
    setBusy(true);
    setError(null);
    try {
      await onRemove(index, reassignTarget);
      setDeletingIndex(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar.');
    } finally {
      setBusy(false);
    }
  };

  const commitReorder = async (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= localItems.length ||
      toIndex >= localItems.length
    ) {
      return;
    }

    const previous = localItems;
    const next = reorderList(localItems, fromIndex, toIndex);
    setLocalItems(next);
    setError(null);
    setBusy(true);
    try {
      await onReorder(next);
    } catch (err) {
      setLocalItems(previous);
      setError(err instanceof Error ? err.message : 'No se pudo guardar el orden.');
    } finally {
      setBusy(false);
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    if (busy || editingIndex !== null || deletingIndex !== null) {
      e.preventDefault();
      return;
    }
    setDragIndex(index);
    setDragOverIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragIndex !== null && dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDrop = async (e: React.DragEvent, toIndex: number) => {
    e.preventDefault();
    const fromIndex = dragIndex;
    setDragIndex(null);
    setDragOverIndex(null);
    if (fromIndex !== null && fromIndex !== toIndex) {
      await commitReorder(fromIndex, toIndex);
    }
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleTouchStart = (index: number) => {
    if (busy || editingIndex !== null || deletingIndex !== null) return;
    setDragIndex(index);
    setDragOverIndex(index);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (dragIndex === null || e.touches.length === 0) return;
    const touch = e.touches[0];
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const card = el?.closest(`[data-dnd-list="${listId}"]`) as HTMLElement | null;
    if (card) {
      const targetAttr = card.getAttribute('data-dnd-index');
      const targetIdx = targetAttr ? Number(targetAttr) : NaN;
      if (!Number.isNaN(targetIdx) && targetIdx !== dragOverIndex) {
        setDragOverIndex(targetIdx);
      }
    }
  };

  const handleTouchEnd = async () => {
    const fromIndex = dragIndex;
    const toIndex = dragOverIndex;
    setDragIndex(null);
    setDragOverIndex(null);
    if (fromIndex !== null && toIndex !== null && fromIndex !== toIndex) {
      await commitReorder(fromIndex, toIndex);
    }
  };

  return (
    <section className="space-y-3.5">
      <div className="px-1">
        <h3 className="text-[17px] font-semibold text-[#202426]">{title}</h3>
        <p className="text-xs text-[#747E80] mt-0.5">{description}</p>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="p-3 bg-[#DF7777]/12 border border-[#DF7777]/30 rounded-[12px] text-xs text-[#B64545]"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {localItems.map((item, index) => {
            const count = usedCounts[item] ?? 0;
            const isEditing = editingIndex === index;
            const isDeleting = deletingIndex === index;
            const isDragging = dragIndex === index;
            const isDropTarget = dragIndex !== null && dragOverIndex === index && dragIndex !== index;
            const canDrag = !busy && !isEditing && !isDeleting && localItems.length > 1;

            return (
              <motion.div
                key={item}
                layout="position"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <div
                  data-dnd-list={listId}
                  data-dnd-index={index}
                  draggable={canDrag}
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`w-full bg-white border rounded-[16px] p-3.5 sm:px-4 sm:py-3.5 space-y-2.5 shadow-[0_4px_16px_rgba(30,50,45,0.035)] transition-all select-none ${
                    isDragging
                      ? 'opacity-50 border-[#D8E0E2] scale-[0.99]'
                      : isDropTarget
                        ? 'border-[#429D80] bg-[#E3F1EC]/55 ring-2 ring-[#429D80]/15'
                        : 'border-[#EDF0F1] hover:border-[#D8E0E2]'
                  } ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    {isEditing ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={VALIDATION_LIMITS.LABEL_MAX}
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitEdit(index);
                            } else if (e.key === 'Escape') {
                              setEditingIndex(null);
                            }
                          }}
                          className="flex-1 px-3.5 py-1.5 min-h-[38px] text-base sm:text-sm bg-[#F8FAFB] border border-[#429D80] rounded-[12px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#429D80]/15"
                          autoFocus
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => commitEdit(index)}
                          aria-label="Guardar nombre"
                          className="w-8 h-8 text-[#287F66] bg-[#E3F1EC] hover:bg-[#d3eae1] rounded-[10px] transition-colors flex items-center justify-center shrink-0"
                        >
                          <Check className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setEditingIndex(null)}
                          aria-label="Cancelar edición"
                          className="w-8 h-8 text-[#747E80] bg-[#F8FAFB] hover:bg-[#EDF0F1] rounded-[10px] transition-colors flex items-center justify-center shrink-0"
                        >
                          <X className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0 flex items-center gap-2.5">
                          <button
                            type="button"
                            onTouchStart={() => handleTouchStart(index)}
                            onTouchMove={handleTouchMove}
                            onTouchEnd={handleTouchEnd}
                            disabled={!canDrag}
                            aria-label={`Arrastrar ${item} para reordenar`}
                            title="Arrastrar para cambiar el orden"
                            className="p-1 -ml-1 text-[#A5ADAE] hover:text-[#202426] touch-none cursor-grab active:cursor-grabbing disabled:opacity-30 shrink-0"
                          >
                            <GripVertical className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                          <span className="text-xs font-mono text-[#A5ADAE] tabular-nums w-5 shrink-0">
                            {index + 1}.
                          </span>
                          <span className="text-sm font-medium text-[#202426] truncate">{item}</span>
                          <span className="text-xs text-[#A5ADAE] font-mono tabular-nums shrink-0">
                            · {count} {count === 1 ? 'gasto' : 'gastos'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={busy || index === 0}
                            onClick={() => commitReorder(index, index - 1)}
                            aria-label="Subir"
                            title="Subir"
                            className="w-8 h-8 text-[#747E80] hover:text-[#202426] bg-[#F8FAFB] hover:bg-[#EDF0F1] rounded-[10px] disabled:opacity-30 transition-colors flex items-center justify-center"
                          >
                            <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            disabled={busy || index === localItems.length - 1}
                            onClick={() => commitReorder(index, index + 1)}
                            aria-label="Bajar"
                            title="Bajar"
                            className="w-8 h-8 text-[#747E80] hover:text-[#202426] bg-[#F8FAFB] hover:bg-[#EDF0F1] rounded-[10px] disabled:opacity-30 transition-colors flex items-center justify-center"
                          >
                            <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => startEdit(index)}
                            aria-label="Editar nombre"
                            title="Editar nombre"
                            className="w-8 h-8 text-[#747E80] hover:text-[#202426] bg-[#F8FAFB] hover:bg-[#EDF0F1] rounded-[10px] transition-colors flex items-center justify-center"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            disabled={busy || localItems.length <= 1}
                            onClick={() => startDelete(index)}
                            aria-label="Eliminar"
                            title={
                              localItems.length <= 1
                                ? 'Debe existir al menos una opción'
                                : 'Eliminar'
                            }
                            className="w-8 h-8 text-[#747E80] hover:text-[#B64545] bg-[#F8FAFB] hover:bg-[#DF7777]/15 rounded-[10px] disabled:opacity-30 transition-colors flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  <AnimatePresence>
                    {isDeleting && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="p-3.5 bg-[#E6A45B]/12 border border-[#E6A45B]/30 rounded-[12px] space-y-2.5"
                      >
                        <p className="text-xs text-[#202426]">
                          Hay <strong>{count}</strong>{' '}
                          {count === 1 ? 'gasto asignado' : 'gastos asignados'} a{' '}
                          <strong>{item}</strong>. Elige a qué opción moverlos antes de eliminar:
                        </p>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <select
                            value={reassignTarget}
                            onChange={(e) => setReassignTarget(e.target.value)}
                            className="flex-1 px-3.5 py-2 text-base sm:text-xs bg-white border border-[#E6A45B]/45 rounded-[12px] focus:outline-none"
                          >
                            {localItems
                              .filter((_, i) => i !== index)
                              .map((opt) => (
                                <option key={opt} value={opt}>
                                  Mover a: {opt}
                                </option>
                              ))}
                          </select>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setDeletingIndex(null)}
                              className="px-3.5 py-1.5 text-xs font-medium text-[#202426] bg-white border border-[#EDF0F1] rounded-[10px] hover:bg-[#F8FAFB] active:scale-95 transition-all"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => confirmDelete(index)}
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#DF7777] rounded-[10px] hover:bg-[#c85f5f] active:scale-95 transition-all disabled:opacity-50"
                            >
                              Mover y eliminar
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <form
        onSubmit={handleAdd}
        className="w-full bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[16px] p-3 flex gap-2"
      >
        <input
          type="text"
          maxLength={VALIDATION_LIMITS.LABEL_MAX}
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-3.5 h-[42px] text-base sm:text-sm bg-[#F8FAFB] border border-[#EDF0F1] rounded-[12px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#429D80]/15 focus:border-[#429D80]"
        />
        <button
          type="submit"
          disabled={busy || !newItem.trim()}
          className="inline-flex items-center gap-1.5 px-4 h-[42px] text-sm font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] active:scale-[0.98] transition-all disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>{addLabel}</span>
        </button>
      </form>
    </section>
  );
}

export function ProjectConfigView({
  project,
  expenses,
  onUpdateProject,
  onUpdateTaxonomy,
  onDeleteProject,
  onExportCsv,
}: ProjectConfigViewProps) {
  const [name, setName] = useState(project.name);
  const [location, setLocation] = useState(project.location);
  const [currency, setCurrency] = useState<CurrencyCode>(project.currency);
  const [savingInfo, setSavingInfo] = useState(false);
  const [infoSavedMessage, setInfoSavedMessage] = useState(false);
  const [infoError, setInfoError] = useState<string | null>(null);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);

  useEffect(() => {
    setName(project.name);
    setLocation(project.location);
    setCurrency(project.currency);
    setConfirmDeleteProject(false);
    setInfoError(null);
    setInfoSavedMessage(false);
  }, [project]);

  const categoryCounts = expenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + 1;
    return acc;
  }, {});

  const stageCounts = expenses.reduce<Record<string, number>>((acc, e) => {
    acc[e.stage] = (acc[e.stage] ?? 0) + 1;
    return acc;
  }, {});

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setInfoError(null);
    setInfoSavedMessage(false);
    const trimmedName = name.trim();
    if (!trimmedName) {
      setInfoError('El nombre de la obra es obligatorio.');
      return;
    }

    setSavingInfo(true);
    try {
      await onUpdateProject(project, {
        name: trimmedName,
        location: location.trim(),
        currency,
        totalBudget: project.totalBudget ?? 0,
        categories: project.categories,
        stages: project.stages,
      });
      setInfoSavedMessage(true);
      setTimeout(() => setInfoSavedMessage(false), 2500);
    } catch (err) {
      setInfoError(err instanceof Error ? err.message : 'No se pudo actualizar la obra.');
    } finally {
      setSavingInfo(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <EditableListSection
          listId="categories"
          title="Rubros de gasto"
          description="Arrastra las tarjetas para ordenar los rubros disponibles al registrar gastos."
          items={project.categories}
          usedCounts={categoryCounts}
          placeholder="Nuevo rubro (ej: Honorarios, Fletes)..."
          addLabel="Agregar"
          onAdd={async (label) => {
            await onUpdateTaxonomy(
              project,
              [...project.categories, label],
              project.stages,
              expenses,
            );
          }}
          onRename={async (index, nextLabel) => {
            const oldLabel = project.categories[index];
            const nextList = project.categories.map((c, i) => (i === index ? nextLabel : c));
            await onUpdateTaxonomy(
              project,
              nextList,
              project.stages,
              expenses,
              { [oldLabel]: nextLabel },
              {},
            );
          }}
          onReorder={async (nextList) => {
            await onUpdateTaxonomy(project, nextList, project.stages, expenses);
          }}
          onRemove={async (index, fallbackTarget) => {
            const oldLabel = project.categories[index];
            const nextList = project.categories.filter((_, i) => i !== index);
            const renames = fallbackTarget ? { [oldLabel]: fallbackTarget } : {};
            await onUpdateTaxonomy(project, nextList, project.stages, expenses, renames, {});
          }}
        />

        <EditableListSection
          listId="stages"
          title="Etapas de obra"
          description="Arrastra las tarjetas para definir la secuencia constructiva de la obra."
          items={project.stages}
          usedCounts={stageCounts}
          placeholder="Nueva etapa (ej: Techo, Pintura)..."
          addLabel="Agregar"
          onAdd={async (label) => {
            await onUpdateTaxonomy(
              project,
              project.categories,
              [...project.stages, label],
              expenses,
            );
          }}
          onRename={async (index, nextLabel) => {
            const oldLabel = project.stages[index];
            const nextList = project.stages.map((s, i) => (i === index ? nextLabel : s));
            await onUpdateTaxonomy(
              project,
              project.categories,
              nextList,
              expenses,
              {},
              { [oldLabel]: nextLabel },
            );
          }}
          onReorder={async (nextList) => {
            await onUpdateTaxonomy(project, project.categories, nextList, expenses);
          }}
          onRemove={async (index, fallbackTarget) => {
            const oldLabel = project.stages[index];
            const nextList = project.stages.filter((_, i) => i !== index);
            const renames = fallbackTarget ? { [oldLabel]: fallbackTarget } : {};
            await onUpdateTaxonomy(project, project.categories, nextList, expenses, {}, renames);
          }}
        />
      </div>

      {/* General Project Info */}
      <div className="bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[18px] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EDF0F1]">
          <h3 className="text-[17px] font-semibold text-[#202426]">Datos generales de la obra</h3>
          <p className="text-xs text-[#747E80] mt-0.5">
            Ajusta el nombre, ubicación o moneda de esta obra.
          </p>
        </div>

        <form onSubmit={handleSaveGeneral} className="p-6 space-y-5">
          {infoError && (
            <div className="p-3 bg-[#DF7777]/12 border border-[#DF7777]/30 rounded-[12px] text-xs text-[#B64545]">
              {infoError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="cfg-name" className="block text-xs font-medium text-[#747E80]">
                Nombre de la obra
              </label>
              <input
                id="cfg-name"
                type="text"
                required
                maxLength={VALIDATION_LIMITS.PROJECT_NAME_MAX}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 h-[42px] text-base sm:text-sm bg-[#F8FAFB] border border-[#EDF0F1] rounded-[12px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#429D80]/15 focus:border-[#429D80]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cfg-location" className="block text-xs font-medium text-[#747E80]">
                Ubicación o referencia
              </label>
              <input
                id="cfg-location"
                type="text"
                maxLength={VALIDATION_LIMITS.PROJECT_LOCATION_MAX}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 h-[42px] text-base sm:text-sm bg-[#F8FAFB] border border-[#EDF0F1] rounded-[12px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#429D80]/15 focus:border-[#429D80]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cfg-currency" className="block text-xs font-medium text-[#747E80]">
                Moneda
              </label>
              <select
                id="cfg-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3.5 h-[42px] text-base sm:text-sm bg-[#F8FAFB] border border-[#EDF0F1] rounded-[12px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#429D80]/15 focus:border-[#429D80]"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#EDF0F1]">
            <div>
              {!confirmDeleteProject ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteProject(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B64545] hover:text-[#963636]"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Eliminar esta obra
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#B64545]">
                    ¿Seguro? Se borrarán todos sus gastos.
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteProject(false)}
                    className="px-3.5 py-1.5 text-xs font-medium text-[#202426] bg-[#F8FAFB] border border-[#EDF0F1] rounded-[10px] hover:bg-[#EDF0F1]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(project.id)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#DF7777] rounded-[10px] hover:bg-[#c85f5f]"
                  >
                    Confirmar borrado
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <AnimatePresence>
                {infoSavedMessage && (
                  <motion.span
                    initial={{ opacity: 0, x: 4 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="text-xs font-semibold text-[#287F66]"
                  >
                    Cambios guardados
                  </motion.span>
                )}
              </AnimatePresence>
              <button
                type="submit"
                disabled={savingInfo}
                className="px-5 h-[42px] text-sm font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {savingInfo ? 'Guardando...' : 'Guardar datos de obra'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Export Data */}
      <div className="bg-white border border-[#EDF0F1] shadow-[0_4px_16px_rgba(30,50,45,0.035)] rounded-[18px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-[17px] font-semibold text-[#202426]">Exportar registros</h3>
          <p className="text-xs text-[#747E80] mt-0.5">
            {expenses.length > 0
              ? `Descarga los ${expenses.length} ${expenses.length === 1 ? 'gasto registrado' : 'gastos registrados'} en formato CSV para abrir en Excel o Google Sheets.`
              : 'Registra al menos un gasto para poder exportar el detalle en CSV.'}
          </p>
        </div>
        <button
          type="button"
          disabled={expenses.length === 0}
          onClick={onExportCsv}
          className="inline-flex items-center justify-center gap-2 px-5 h-[40px] text-sm font-medium text-[#202426] bg-[#F8FAFB] border border-[#EDF0F1] hover:bg-[#EDF0F1] rounded-[10px] active:scale-[0.98] transition-all disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" strokeWidth={1.75} />
          <span>Exportar CSV</span>
        </button>
      </div>

      {/* Install App on Device */}
      <PWAInstallCard />
    </div>
  );
}
