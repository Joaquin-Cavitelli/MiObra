import { Timestamp } from 'firebase/firestore';

export const CURRENCIES = [
  { code: 'ARS', label: 'Peso argentino ($)', symbol: '$', locale: 'es-AR' },
  { code: 'USD', label: 'Dólar estadounidense (US$)', symbol: 'US$', locale: 'en-US' },
  { code: 'EUR', label: 'Euro (€)', symbol: '€', locale: 'es-ES' },
  { code: 'MXN', label: 'Peso mexicano ($)', symbol: 'MX$', locale: 'es-MX' },
  { code: 'CLP', label: 'Peso chileno ($)', symbol: 'CLP$', locale: 'es-CL' },
  { code: 'COP', label: 'Peso colombiano ($)', symbol: 'COP$', locale: 'es-CO' },
  { code: 'PEN', label: 'Sol peruano (S/)', symbol: 'S/', locale: 'es-PE' },
  { code: 'UYU', label: 'Peso uruguayo ($U)', symbol: '$U', locale: 'es-UY' },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]['code'];

export const DEFAULT_CATEGORIES = ['Materiales', 'Mano de obra', 'Herramientas'] as const;

export const DEFAULT_STAGES = [
  'Preparación del terreno',
  'Platea',
  'Estructura',
  'Instalaciones',
  'Terminaciones',
] as const;

export type ExpenseStatus = 'paid' | 'planned';

export const VALIDATION_LIMITS = {
  ID_MAX: 128,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  DISPLAY_NAME_MAX: 100,
  EMAIL_MAX: 254,
  PROJECT_NAME_MAX: 100,
  PROJECT_LOCATION_MAX: 140,
  BUDGET_MAX: 1_000_000_000_000,
  LABEL_MAX: 60,
  LABELS_ARRAY_MAX: 30,
  EXPENSE_TITLE_MAX: 160,
  EXPENSE_AMOUNT_MAX: 1_000_000_000_000,
  EXPENSE_VENDOR_MAX: 120,
  EXPENSE_NOTES_MAX: 500,
  DATE_REGEX: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
} as const;

export interface Project {
  id: string;
  name: string;
  location: string;
  currency: CurrencyCode;
  totalBudget: number;
  categories: string[];
  stages: string[];
  ownerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ProjectInput {
  name: string;
  location: string;
  currency: CurrencyCode;
  totalBudget: number;
  categories?: string[];
  stages?: string[];
}

export interface Expense {
  id: string;
  projectId: string;
  ownerId: string;
  title: string;
  category: string;
  stage: string;
  status: ExpenseStatus;
  amount: number;
  date: string; // YYYY-MM-DD
  vendor: string;
  notes: string;
  hasLegacyPaymentMethod?: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ExpenseInput {
  title: string;
  category: string;
  stage: string;
  status: ExpenseStatus;
  amount: number;
  date: string;
  vendor: string;
  notes: string;
}

export function sanitizeLabelList(items: string[] | undefined, fallback: readonly string[]): string[] {
  if (!Array.isArray(items)) return [...fallback];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of items) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
    if (cleaned.length >= VALIDATION_LIMITS.LABELS_ARRAY_MAX) break;
  }
  return cleaned.length > 0 ? cleaned : [...fallback];
}

export function sanitizeProjectInput(input: ProjectInput): Required<ProjectInput> {
  const name = input.name.trim().slice(0, VALIDATION_LIMITS.PROJECT_NAME_MAX);
  const location = input.location.trim().slice(0, VALIDATION_LIMITS.PROJECT_LOCATION_MAX);
  const validCurrency = CURRENCIES.some((c) => c.code === input.currency) ? input.currency : 'ARS';
  const rawBudget = Number(input.totalBudget);
  const totalBudget =
    Number.isFinite(rawBudget) && rawBudget >= 0
      ? Math.min(Math.round(rawBudget * 100) / 100, VALIDATION_LIMITS.BUDGET_MAX)
      : 0;

  return {
    name,
    location,
    currency: validCurrency,
    totalBudget,
    categories: sanitizeLabelList(input.categories, DEFAULT_CATEGORIES),
    stages: sanitizeLabelList(input.stages, DEFAULT_STAGES),
  };
}

export function sanitizeExpenseInput(
  input: ExpenseInput,
  allowedCategories?: string[],
  allowedStages?: string[],
): ExpenseInput {
  const title = input.title.trim().slice(0, VALIDATION_LIMITS.EXPENSE_TITLE_MAX);
  const rawCategory = input.category.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX);
  const fallbackCat = allowedCategories?.[0] ?? DEFAULT_CATEGORIES[0];
  const category = rawCategory || fallbackCat;

  const rawStage = input.stage.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX);
  const fallbackStage = allowedStages?.[0] ?? DEFAULT_STAGES[0];
  const stage = rawStage || fallbackStage;

  const status: ExpenseStatus = input.status === 'paid' ? 'paid' : 'planned';
  const rawAmount = Number(input.amount);
  const amount =
    Number.isFinite(rawAmount) && rawAmount > 0
      ? Math.min(Math.round(rawAmount * 100) / 100, VALIDATION_LIMITS.EXPENSE_AMOUNT_MAX)
      : 0;
  const date = VALIDATION_LIMITS.DATE_REGEX.test(input.date)
    ? input.date
    : new Date().toISOString().slice(0, 10);
  const vendor = input.vendor.trim().slice(0, VALIDATION_LIMITS.EXPENSE_VENDOR_MAX);
  const notes = input.notes.trim().slice(0, VALIDATION_LIMITS.EXPENSE_NOTES_MAX);

  return {
    title,
    category,
    stage,
    status,
    amount,
    date,
    vendor,
    notes,
  };
}

export interface WalletEntry {
  id: string;
  projectId: string;
  ownerId: string;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface WalletEntryInput {
  title: string;
  amount: number;
  date: string;
  notes: string;
}

export function sanitizeWalletEntryInput(input: WalletEntryInput): WalletEntryInput {
  const title = input.title.trim().slice(0, VALIDATION_LIMITS.EXPENSE_TITLE_MAX);
  const rawAmount = Number(input.amount);
  const amount =
    Number.isFinite(rawAmount) && rawAmount > 0
      ? Math.min(Math.round(rawAmount * 100) / 100, VALIDATION_LIMITS.EXPENSE_AMOUNT_MAX)
      : 0;
  const date = VALIDATION_LIMITS.DATE_REGEX.test(input.date)
    ? input.date
    : new Date().toISOString().slice(0, 10);
  const notes = input.notes.trim().slice(0, VALIDATION_LIMITS.EXPENSE_NOTES_MAX);

  return {
    title,
    amount,
    date,
    notes,
  };
}
