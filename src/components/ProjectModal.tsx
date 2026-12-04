import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Trash2, X } from 'lucide-react';
import { CURRENCIES, CurrencyCode, Project, ProjectInput, VALIDATION_LIMITS } from '../types/obra';

interface ProjectModalProps {
  open: boolean;
  editingProject: Project | null;
  onClose: () => void;
  onSave: (data: ProjectInput) => Promise<void>;
  onDelete?: (projectId: string) => Promise<void>;
}

export function ProjectModal({
  open,
  editingProject,
  onClose,
  onSave,
  onDelete,
}: ProjectModalProps) {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('ARS');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (editingProject) {
        setName(editingProject.name);
        setLocation(editingProject.location);
        setCurrency(editingProject.currency);
      } else {
        setName('');
        setLocation('');
        setCurrency('ARS');
      }
      setConfirmDelete(false);
      setError(null);
    }
  }, [open, editingProject]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Ingresa un nombre para identificar la obra.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: trimmedName,
        location: location.trim(),
        currency,
        totalBudget: editingProject?.totalBudget ?? 0,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la obra.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingProject || !onDelete) return;
    setSaving(true);
    setError(null);
    try {
      await onDelete(editingProject.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la obra.');
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#202426]/35 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white w-full sm:max-w-lg rounded-t-[24px] sm:rounded-[24px] border border-[#EDF0F1] shadow-[0_8px_24px_rgba(0,0,0,0.08)] overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EDF0F1]">
              <h2 id="project-modal-title" className="text-[17px] font-semibold text-[#202426]">
                {editingProject ? 'Configurar obra' : 'Nueva obra'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="w-9 h-9 text-[#747E80] hover:text-[#202426] bg-[#F8FAFB] hover:bg-[#EDF0F1] rounded-[10px] transition-colors flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4">
              {error && (
                <div className="p-3 bg-[#DF7777]/12 border border-[#DF7777]/30 rounded-[12px] text-xs text-[#B64545]">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="project-name" className="block text-xs font-medium text-[#747E80]">
                  Nombre de la obra
                </label>
                <input
                  id="project-name"
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.PROJECT_NAME_MAX}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Casa Los Álamos, Remodelación Cocina"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-[#F8FAFB] border border-[#EDF0F1] rounded-[12px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#429D80]/15 focus:border-[#429D80]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="project-location" className="block text-xs font-medium text-[#747E80]">
                  Ubicación o referencia <span className="text-[#A5ADAE] font-normal">(opcional)</span>
                </label>
                <input
                  id="project-location"
                  type="text"
                  maxLength={VALIDATION_LIMITS.PROJECT_LOCATION_MAX}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ej: Av. Libertador 1420 · Planta Alta"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-[#F8FAFB] border border-[#EDF0F1] rounded-[12px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#429D80]/15 focus:border-[#429D80]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="project-currency" className="block text-xs font-medium text-[#747E80]">
                  Moneda
                </label>
                <select
                  id="project-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-[#F8FAFB] border border-[#EDF0F1] rounded-[12px] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#429D80]/15 focus:border-[#429D80]"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {editingProject && onDelete && (
                <div className="pt-3 border-t border-[#EDF0F1]">
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B64545] hover:text-[#963636]"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Eliminar esta obra y todos sus gastos
                    </button>
                  ) : (
                    <div className="p-3.5 bg-[#DF7777]/12 border border-[#DF7777]/30 rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-[#B64545]">
                        ¿Seguro? Se borrarán todos los gastos registrados de esta obra.
                      </p>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="px-3.5 py-1.5 text-xs font-medium text-[#202426] bg-white border border-[#EDF0F1] rounded-[10px] hover:bg-[#F8FAFB]"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleDelete}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#DF7777] rounded-[10px] hover:bg-[#c85f5f] disabled:opacity-50"
                        >
                          Confirmar borrado
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 h-[42px] text-sm font-medium text-[#202426] bg-[#F8FAFB] border border-[#EDF0F1] rounded-[10px] hover:bg-[#EDF0F1] transition-all active:scale-[0.98]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 h-[42px] text-sm font-semibold text-white bg-[#429D80] hover:bg-[#287F66] rounded-[10px] transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  {saving ? 'Guardando...' : editingProject ? 'Guardar cambios' : 'Crear obra'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
