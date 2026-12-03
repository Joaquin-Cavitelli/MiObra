import { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getTodayIso } from '../lib/formatters';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_STAGES,
  Expense,
  ExpenseInput,
  Project,
  ProjectInput,
  WalletEntry,
  WalletEntryInput,
  sanitizeExpenseInput,
  sanitizeLabelList,
  sanitizeProjectInput,
  sanitizeWalletEntryInput,
} from '../types/obra';

export function useProjects(userId: string | null, emailVerified: boolean) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId || !emailVerified) {
      setProjects([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const path = 'projects';
    const q = query(collection(db, path), where('ownerId', '==', userId));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: Project[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            location: String(data.location ?? ''),
            currency: data.currency ?? 'ARS',
            totalBudget: Number(data.totalBudget ?? 0),
            categories: sanitizeLabelList(
              Array.isArray(data.categories) ? data.categories : undefined,
              DEFAULT_CATEGORIES,
            ),
            stages: sanitizeLabelList(
              Array.isArray(data.stages) ? data.stages : undefined,
              DEFAULT_STAGES,
            ),
            ownerId: String(data.ownerId ?? ''),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        items.sort((a, b) => {
          const tA = a.createdAt?.toMillis() ?? 0;
          const tB = b.createdAt?.toMillis() ?? 0;
          return tA - tB;
        });
        setProjects(items);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return () => unsubscribe();
  }, [userId, emailVerified]);

  const createProject = async (rawInput: ProjectInput): Promise<string> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const clean = sanitizeProjectInput(rawInput);
    if (!clean.name) throw new Error('El nombre de la obra es obligatorio.');

    const projectRef = doc(collection(db, 'projects'));
    const path = `projects/${projectRef.id}`;
    try {
      await setDoc(projectRef, {
        name: clean.name,
        location: clean.location,
        currency: clean.currency,
        totalBudget: clean.totalBudget,
        categories: clean.categories,
        stages: clean.stages,
        ownerId: userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return projectRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const updateProject = async (
    project: Project,
    rawInput: ProjectInput,
  ): Promise<void> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const clean = sanitizeProjectInput({
      ...rawInput,
      categories: rawInput.categories ?? project.categories,
      stages: rawInput.stages ?? project.stages,
    });
    if (!clean.name) throw new Error('El nombre de la obra es obligatorio.');

    const path = `projects/${project.id}`;
    try {
      await updateDoc(doc(db, 'projects', project.id), {
        name: clean.name,
        location: clean.location,
        currency: clean.currency,
        totalBudget: clean.totalBudget,
        categories: clean.categories,
        stages: clean.stages,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const updateProjectTaxonomy = async (
    project: Project,
    nextCategories: string[],
    nextStages: string[],
    expenses: Expense[],
    categoryRenames: Record<string, string> = {},
    stageRenames: Record<string, string> = {},
  ): Promise<void> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const cleanCategories = sanitizeLabelList(nextCategories, DEFAULT_CATEGORIES);
    const cleanStages = sanitizeLabelList(nextStages, DEFAULT_STAGES);

    const projectPath = `projects/${project.id}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'projects', project.id), {
        categories: cleanCategories,
        stages: cleanStages,
        updatedAt: serverTimestamp(),
      });

      for (const exp of expenses) {
        const mappedCategory = categoryRenames[exp.category] ?? exp.category;
        const mappedStage = stageRenames[exp.stage] ?? exp.stage;
        const needsUpdate =
          mappedCategory !== exp.category ||
          mappedStage !== exp.stage ||
          exp.hasLegacyPaymentMethod;

        if (needsUpdate) {
          const expRef = doc(db, 'projects', project.id, 'expenses', exp.id);
          const payload: Record<string, unknown> = {
            category: mappedCategory,
            stage: mappedStage,
            updatedAt: serverTimestamp(),
          };
          if (exp.hasLegacyPaymentMethod) {
            payload.paymentMethod = deleteField();
          }
          batch.update(expRef, payload);
        }
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, projectPath);
    }
  };

  const deleteProject = async (projectId: string): Promise<void> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const expensesPath = `projects/${projectId}/expenses`;
    const projectPath = `projects/${projectId}`;
    try {
      const expQuery = query(
        collection(db, 'projects', projectId, 'expenses'),
        where('ownerId', '==', userId),
      );
      const walletQuery = query(
        collection(db, 'projects', projectId, 'walletEntries'),
        where('ownerId', '==', userId),
      );
      const [expSnap, walletSnap] = await Promise.all([
        getDocs(expQuery),
        getDocs(walletQuery),
      ]);
      if (!expSnap.empty || !walletSnap.empty) {
        const batch = writeBatch(db);
        expSnap.docs.forEach((expDoc) => {
          batch.delete(expDoc.ref);
        });
        walletSnap.docs.forEach((wDoc) => {
          batch.delete(wDoc.ref);
        });
        await batch.commit();
      }
      await deleteDoc(doc(db, 'projects', projectId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${projectPath} (${expensesPath})`);
    }
  };

  const createSampleProject = async (): Promise<string> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const projectId = await createProject({
      name: 'Casa Los Álamos',
      location: 'Obra Nueva · 120 m²',
      currency: 'ARS',
      totalBudget: 0,
      categories: [...DEFAULT_CATEGORIES],
      stages: [...DEFAULT_STAGES],
    });

    const today = getTodayIso();
    const addDays = (days: number) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      return d.toISOString().slice(0, 10);
    };

    const sampleExpenses: ExpenseInput[] = [
      {
        title: 'Movimiento de suelo y nivelación con máquina',
        category: 'Mano de obra',
        stage: 'Preparación del terreno',
        status: 'paid',
        amount: 520000,
        date: addDays(-18),
        vendor: 'Excavaciones Sur',
        notes: 'Jornada completa + retiro de tierra',
      },
      {
        title: 'Hormigón elaborado H21 + mallas SIMA para platea',
        category: 'Materiales',
        stage: 'Platea',
        status: 'paid',
        amount: 1480000,
        date: addDays(-10),
        vendor: 'Hormigones del Valle',
        notes: 'Remito 0021-4410',
      },
      {
        title: 'Amoladora angular y nivel láser para replanteo',
        category: 'Herramientas',
        stage: 'Estructura',
        status: 'paid',
        amount: 245000,
        date: today,
        vendor: 'Ferretería Industrial',
        notes: 'Equipo propio de obra',
      },
      {
        title: 'Ladrillos portantes, hierro del 10 y cemento',
        category: 'Materiales',
        stage: 'Estructura',
        status: 'planned',
        amount: 1620000,
        date: addDays(4),
        vendor: 'Corralón del Norte',
        notes: 'Presupuesto vigente 10 días',
      },
      {
        title: 'Certificado mano de obra encadenado y mampostería',
        category: 'Mano de obra',
        stage: 'Estructura',
        status: 'planned',
        amount: 1150000,
        date: addDays(12),
        vendor: 'Cuadrilla García',
        notes: 'Contra avance al 100% de muros',
      },
      {
        title: 'Porcelanato 60x60cm (48 m²) y adhesivo impermeable',
        category: 'Materiales',
        stage: 'Terminaciones',
        status: 'planned',
        amount: 1380000,
        date: addDays(25),
        vendor: 'Cerámicos Del Valle',
        notes: 'Reserva pendiente de seña',
      },
    ];

    const sampleWallet: WalletEntryInput[] = [
      {
        title: 'Fondo inicial reservado para obra',
        amount: 2500000,
        date: addDays(-20),
        notes: 'Ahorro acumulado previo al inicio',
      },
      {
        title: 'Aporte mensual destinado a estructura',
        amount: 1200000,
        date: addDays(-3),
        notes: 'Ingreso extra reservado',
      },
    ];

    const batch = writeBatch(db);
    const expensesCol = collection(db, 'projects', projectId, 'expenses');
    sampleExpenses.forEach((raw) => {
      const clean = sanitizeExpenseInput(raw);
      const ref = doc(expensesCol);
      batch.set(ref, {
        projectId,
        ownerId: userId,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const walletCol = collection(db, 'projects', projectId, 'walletEntries');
    sampleWallet.forEach((raw) => {
      const clean = sanitizeWalletEntryInput(raw);
      const ref = doc(walletCol);
      batch.set(ref, {
        projectId,
        ownerId: userId,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `projects/${projectId}/expenses`);
    }

    return projectId;
  };

  return {
    projects,
    loading,
    createProject,
    updateProject,
    updateProjectTaxonomy,
    deleteProject,
    createSampleProject,
  };
}

export function useExpenses(
  userId: string | null,
  emailVerified: boolean,
  projectId: string | null,
  defaultStage: string = DEFAULT_STAGES[0],
) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId || !emailVerified || !projectId) {
      setExpenses([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const path = `projects/${projectId}/expenses`;
    const q = query(
      collection(db, 'projects', projectId, 'expenses'),
      where('ownerId', '==', userId),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: Expense[] = snapshot.docs.map((d) => {
          const data = d.data();
          const hasLegacyStageMissing = typeof data.stage !== 'string' || !data.stage.trim();
          const hasLegacyPaymentMethod = 'paymentMethod' in data;
          return {
            id: d.id,
            projectId: String(data.projectId ?? projectId),
            ownerId: String(data.ownerId ?? ''),
            title: String(data.title ?? ''),
            category: String(data.category ?? DEFAULT_CATEGORIES[0]),
            stage: hasLegacyStageMissing ? defaultStage : String(data.stage),
            status: data.status === 'paid' ? 'paid' : 'planned',
            amount: Number(data.amount ?? 0),
            date: String(data.date ?? ''),
            vendor: String(data.vendor ?? ''),
            notes: String(data.notes ?? ''),
            hasLegacyPaymentMethod,
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        setExpenses(items);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return () => unsubscribe();
  }, [userId, emailVerified, projectId, defaultStage]);

  const createExpense = async (targetProjectId: string, rawInput: ExpenseInput): Promise<void> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const clean = sanitizeExpenseInput(rawInput);
    if (!clean.title) throw new Error('El concepto del gasto es obligatorio.');
    if (clean.amount <= 0) throw new Error('El monto debe ser mayor a cero.');

    const expRef = doc(collection(db, 'projects', targetProjectId, 'expenses'));
    const path = `projects/${targetProjectId}/expenses/${expRef.id}`;
    try {
      await setDoc(expRef, {
        projectId: targetProjectId,
        ownerId: userId,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const updateExpense = async (
    targetProjectId: string,
    expense: Expense,
    rawInput: ExpenseInput,
  ): Promise<void> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const clean = sanitizeExpenseInput(rawInput);
    if (!clean.title) throw new Error('El concepto del gasto es obligatorio.');
    if (clean.amount <= 0) throw new Error('El monto debe ser mayor a cero.');

    const path = `projects/${targetProjectId}/expenses/${expense.id}`;
    const payload: Record<string, unknown> = {
      title: clean.title,
      category: clean.category,
      stage: clean.stage,
      status: clean.status,
      amount: clean.amount,
      date: clean.date,
      vendor: clean.vendor,
      notes: clean.notes,
      updatedAt: serverTimestamp(),
    };
    if (expense.hasLegacyPaymentMethod) {
      payload.paymentMethod = deleteField();
    }

    try {
      await updateDoc(doc(db, 'projects', targetProjectId, 'expenses', expense.id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const markExpenseAsPaid = async (
    targetProjectId: string,
    expense: Expense,
    finalAmount: number,
    paidDate: string,
  ): Promise<void> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const clean = sanitizeExpenseInput({
      title: expense.title || 'Gasto',
      category: expense.category,
      stage: expense.stage,
      status: 'paid',
      amount: finalAmount,
      date: paidDate,
      vendor: expense.vendor,
      notes: expense.notes,
    });
    if (clean.amount <= 0) throw new Error('El monto pagado debe ser mayor a cero.');

    const path = `projects/${targetProjectId}/expenses/${expense.id}`;
    const payload: Record<string, unknown> = {
      status: 'paid',
      amount: clean.amount,
      date: clean.date,
      stage: clean.stage,
      updatedAt: serverTimestamp(),
    };
    if (expense.hasLegacyPaymentMethod) {
      payload.paymentMethod = deleteField();
    }

    try {
      await updateDoc(doc(db, 'projects', targetProjectId, 'expenses', expense.id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const revertExpenseToPlanned = async (
    targetProjectId: string,
    expense: Expense,
  ): Promise<void> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const path = `projects/${targetProjectId}/expenses/${expense.id}`;
    const payload: Record<string, unknown> = {
      status: 'planned',
      amount: expense.amount,
      date: expense.date,
      stage: expense.stage || defaultStage,
      updatedAt: serverTimestamp(),
    };
    if (expense.hasLegacyPaymentMethod) {
      payload.paymentMethod = deleteField();
    }

    try {
      await updateDoc(doc(db, 'projects', targetProjectId, 'expenses', expense.id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteExpense = async (targetProjectId: string, expenseId: string): Promise<void> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const path = `projects/${targetProjectId}/expenses/${expenseId}`;
    try {
      await deleteDoc(doc(db, 'projects', targetProjectId, 'expenses', expenseId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  return {
    expenses,
    loading,
    createExpense,
    updateExpense,
    markExpenseAsPaid,
    revertExpenseToPlanned,
    deleteExpense,
  };
}

export function useWallet(
  userId: string | null,
  emailVerified: boolean,
  projectId: string | null,
) {
  const [entries, setEntries] = useState<WalletEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId || !emailVerified || !projectId) {
      setEntries([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const path = `projects/${projectId}/walletEntries`;
    const q = query(
      collection(db, 'projects', projectId, 'walletEntries'),
      where('ownerId', '==', userId),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: WalletEntry[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            projectId: String(data.projectId ?? projectId),
            ownerId: String(data.ownerId ?? ''),
            title: String(data.title ?? ''),
            amount: Number(data.amount ?? 0),
            date: String(data.date ?? ''),
            notes: String(data.notes ?? ''),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        items.sort((a, b) => b.date.localeCompare(a.date));
        setEntries(items);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return () => unsubscribe();
  }, [userId, emailVerified, projectId]);

  const createWalletEntry = async (
    targetProjectId: string,
    rawInput: WalletEntryInput,
  ): Promise<void> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const clean = sanitizeWalletEntryInput(rawInput);
    if (!clean.title) throw new Error('Ingresa una descripción para el ingreso.');
    if (clean.amount <= 0) throw new Error('El monto debe ser mayor a cero.');

    const ref = doc(collection(db, 'projects', targetProjectId, 'walletEntries'));
    const path = `projects/${targetProjectId}/walletEntries/${ref.id}`;
    try {
      await setDoc(ref, {
        projectId: targetProjectId,
        ownerId: userId,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const updateWalletEntry = async (
    targetProjectId: string,
    entryId: string,
    rawInput: WalletEntryInput,
  ): Promise<void> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const clean = sanitizeWalletEntryInput(rawInput);
    if (!clean.title) throw new Error('Ingresa una descripción para el ingreso.');
    if (clean.amount <= 0) throw new Error('El monto debe ser mayor a cero.');

    const path = `projects/${targetProjectId}/walletEntries/${entryId}`;
    try {
      await updateDoc(doc(db, 'projects', targetProjectId, 'walletEntries', entryId), {
        title: clean.title,
        amount: clean.amount,
        date: clean.date,
        notes: clean.notes,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteWalletEntry = async (
    targetProjectId: string,
    entryId: string,
  ): Promise<void> => {
    if (!userId) throw new Error('Usuario no autenticado');
    const path = `projects/${targetProjectId}/walletEntries/${entryId}`;
    try {
      await deleteDoc(doc(db, 'projects', targetProjectId, 'walletEntries', entryId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  return {
    entries,
    loading,
    createWalletEntry,
    updateWalletEntry,
    deleteWalletEntry,
  };
}
