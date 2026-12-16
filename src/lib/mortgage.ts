// Potenaris: HIP-INM-001 (lógica) · procedencia: Potenaris-Code/systems/simuladores/hipoteca/mortgage.ts (MyM y Javier Martín). Sin cambios.
/**
 * Cálculos del simulador hipotecario (sistema de amortización francés).
 *
 *   P = precio + impuestos y gastos − ahorro aportado
 *   r = TIN anual / 100 / 12
 *   n = años × 12
 *   cuota = P · r / (1 − (1 + r)^(−n))      (si r = 0 → cuota = P / n)
 *
 * Todas las funciones son puras y toleran entradas vacías o inválidas.
 */

export const MIN_YEARS = 5;
export const MAX_YEARS = 40;

export interface PurchaseCosts {
  /** Notaría */
  notary: number;
  /** Registro de la propiedad */
  registry: number;
  /** Gestoría */
  agency: number;
  /** Impuestos (ITP o IVA + AJD, según el inmueble) */
  taxes: number;
  /** Tasación (gasto de la hipoteca) */
  appraisal: number;
}

export const COST_KEYS: (keyof PurchaseCosts)[] = ['notary', 'registry', 'agency', 'taxes', 'appraisal'];

/** Interpreta un importe escrito en formato español ("190.000", "1.250,50 €"). Devuelve null si está vacío o no es válido. */
export function parseMoney(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  const s = input.replace(/[\s€]/g, '').replace(/\./g, '').replace(',', '.');
  if (s === '' || s === '-' || !/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Interpreta un porcentaje ("2,5", "2.5", "3 %"). Admite negativos (p. ej. un índice de referencia). */
export function parseRate(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  const s = input.replace(/[\s%]/g, '').replace(',', '.');
  if (s === '' || s === '-' || !/^-?\d+(\.\d+)?$/.test(s) && !/^-?\.\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function sumCosts(costs: Partial<Record<keyof PurchaseCosts, number | null>>): number {
  return COST_KEYS.reduce((acc, k) => {
    const v = costs[k];
    return acc + (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
  }, 0);
}

/** Cuota mensual del sistema francés. Devuelve 0 si no hay capital que financiar y NaN si los datos no permiten calcularla. */
export function monthlyPayment(principal: number, annualRatePct: number, years: number): number {
  if (![principal, annualRatePct, years].every(Number.isFinite)) return NaN;
  if (principal <= 0) return 0;
  const n = Math.round(years * 12);
  if (n <= 0 || annualRatePct < 0) return NaN;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return principal / n;
  return (principal * r) / (1 - Math.pow(1 + r, -n));
}

/** Tipo aplicable en modalidad variable: índice de referencia + diferencial (nunca inferior a 0). */
export function variableRate(index: number | null, spread: number | null): { rate: number | null; floored: boolean } {
  if (index === null || spread === null) return { rate: null, floored: false };
  const raw = index + spread;
  if (raw < 0) return { rate: 0, floored: true };
  return { rate: Math.round(raw * 1e6) / 1e6, floored: false };
}

/** Impuestos estimados al cambiar el precio, manteniendo el tipo que aplicaba la ficha original. */
export function estimateTaxes(price: number | null, taxRate: number | null): number | null {
  if (price === null || taxRate === null || !Number.isFinite(price) || !Number.isFinite(taxRate) || price < 0) return null;
  return Math.round(price * taxRate);
}

export interface MortgageInput {
  price: number | null;
  costs: number | null;
  savings: number | null;
  years: number | null;
  annualRate: number | null;
}

export type MortgageIssue =
  | 'price-missing'
  | 'price-negative'
  | 'costs-negative'
  | 'savings-negative'
  | 'years-invalid'
  | 'rate-missing'
  | 'rate-negative';

export interface MortgageResult {
  ok: boolean;
  issues: MortgageIssue[];
  /** Precio + impuestos y gastos */
  totalCost: number;
  /** Capital solicitado al banco */
  loan: number;
  /** Ahorro que excede del coste total (pago íntegro con ahorros) */
  surplus: number;
  /** Ahorro aportado sobre el coste total, 0–1 */
  savingsShare: number;
  /** Capital solicitado sobre el precio del inmueble (porcentaje de financiación), 0–∞ */
  financingPct: number;
  fullyCovered: boolean;
  monthly: number;
  months: number;
  totalInterest: number;
  totalRepaid: number;
}

const EMPTY: Omit<MortgageResult, 'ok' | 'issues'> = {
  totalCost: 0,
  loan: 0,
  surplus: 0,
  savingsShare: 0,
  financingPct: 0,
  fullyCovered: false,
  monthly: 0,
  months: 0,
  totalInterest: 0,
  totalRepaid: 0,
};

export function calculateMortgage(input: MortgageInput): MortgageResult {
  const issues: MortgageIssue[] = [];
  const { price, costs, savings, years, annualRate } = input;

  if (price === null || !Number.isFinite(price) || price === 0) issues.push('price-missing');
  else if (price < 0) issues.push('price-negative');
  if (costs !== null && costs < 0) issues.push('costs-negative');
  if (savings !== null && savings < 0) issues.push('savings-negative');
  if (years === null || !Number.isFinite(years) || years < 1 || years > 50) issues.push('years-invalid');

  const p = price !== null && price > 0 ? price : 0;
  const c = costs !== null && costs > 0 ? costs : 0;
  const s = savings !== null && savings > 0 ? savings : 0;
  const totalCost = p + c;
  const loan = Math.max(0, totalCost - s);
  const surplus = Math.max(0, s - totalCost);
  const fullyCovered = totalCost > 0 && loan === 0;

  // El tipo solo es imprescindible si hay algo que financiar.
  if (loan > 0) {
    if (annualRate === null || !Number.isFinite(annualRate)) issues.push('rate-missing');
    else if (annualRate < 0) issues.push('rate-negative');
  }

  const base = {
    ...EMPTY,
    totalCost,
    loan,
    surplus,
    fullyCovered,
    savingsShare: totalCost > 0 ? Math.min(1, s / totalCost) : 0,
    financingPct: p > 0 ? loan / p : 0,
  };

  if (issues.length) return { ok: false, issues, ...base };

  const n = Math.round((years as number) * 12);
  if (loan === 0) return { ok: true, issues, ...base, months: n };

  const monthly = monthlyPayment(loan, annualRate as number, years as number);
  if (!Number.isFinite(monthly)) return { ok: false, issues: ['rate-missing'], ...base };
  const totalRepaid = monthly * n;
  return {
    ok: true,
    issues,
    ...base,
    months: n,
    monthly,
    totalRepaid,
    totalInterest: Math.max(0, totalRepaid - loan),
  };
}

export function clampYears(y: number): number {
  return Math.min(MAX_YEARS, Math.max(MIN_YEARS, Math.round(y)));
}
