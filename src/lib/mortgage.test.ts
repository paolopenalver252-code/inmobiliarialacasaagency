import { describe, expect, it } from 'vitest';
import { calculateMortgage, clampYears, estimateTaxes, monthlyPayment, parseMoney, parseRate, sumCosts, variableRate } from './mortgage';

describe('monthlyPayment (sistema francés)', () => {
  it('calcula la cuota de referencia: 150.000 € al 3 % a 30 años', () => {
    expect(monthlyPayment(150000, 3, 30)).toBeCloseTo(632.41, 2);
  });

  it('coincide con la fórmula P·r / (1 − (1 + r)^−n)', () => {
    const P = 173100;
    const r = 2.5 / 100 / 12;
    const n = 25 * 12;
    const expected = (P * r) / (1 - Math.pow(1 + r, -n));
    expect(monthlyPayment(P, 2.5, 25)).toBeCloseTo(expected, 8);
  });

  it('con interés 0 % reparte el capital en cuotas iguales', () => {
    expect(monthlyPayment(120000, 0, 10)).toBeCloseTo(1000, 10);
  });

  it('devuelve 0 si no hay capital que financiar', () => {
    expect(monthlyPayment(0, 3, 30)).toBe(0);
    expect(monthlyPayment(-5000, 3, 30)).toBe(0);
  });

  it('devuelve NaN con datos imposibles', () => {
    expect(monthlyPayment(100000, -1, 30)).toBeNaN();
    expect(monthlyPayment(100000, 3, 0)).toBeNaN();
    expect(monthlyPayment(Number.NaN, 3, 30)).toBeNaN();
  });
});

describe('calculateMortgage', () => {
  // Ejemplo real de la ficha 144-jm: 52.000 € + 6.060 € de gastos publicados
  const base = { price: 52000, costs: 6060, savings: 15000, years: 30, annualRate: 2.5 };

  it('P = precio + gastos − ahorro', () => {
    const r = calculateMortgage(base);
    expect(r.ok).toBe(true);
    expect(r.totalCost).toBe(58060);
    expect(r.loan).toBe(43060);
    expect(r.months).toBe(360);
    expect(r.monthly).toBeCloseTo(monthlyPayment(43060, 2.5, 30), 10);
  });

  it('intereses totales e importe devuelto son coherentes', () => {
    const r = calculateMortgage(base);
    expect(r.totalRepaid).toBeCloseTo(r.monthly * 360, 6);
    expect(r.totalInterest).toBeCloseTo(r.totalRepaid - r.loan, 6);
    expect(r.totalInterest).toBeGreaterThan(0);
  });

  it('porcentaje de ahorro sobre el coste total y de financiación sobre el precio', () => {
    const r = calculateMortgage(base);
    expect(r.savingsShare).toBeCloseTo(15000 / 58060, 10);
    expect(r.financingPct).toBeCloseTo(43060 / 52000, 10);
  });

  it('pago íntegro con ahorros: sin préstamo, cuota 0 y excedente', () => {
    const r = calculateMortgage({ ...base, savings: 70000 });
    expect(r.ok).toBe(true);
    expect(r.loan).toBe(0);
    expect(r.monthly).toBe(0);
    expect(r.totalInterest).toBe(0);
    expect(r.fullyCovered).toBe(true);
    expect(r.surplus).toBe(70000 - 58060);
    expect(r.savingsShare).toBe(1);
  });

  it('si los ahorros cubren todo, el tipo de interés no es obligatorio', () => {
    const r = calculateMortgage({ ...base, savings: 58060, annualRate: null });
    expect(r.ok).toBe(true);
    expect(r.monthly).toBe(0);
  });

  it('interés 0 %', () => {
    const r = calculateMortgage({ ...base, annualRate: 0 });
    expect(r.monthly).toBeCloseTo(43060 / 360, 10);
    expect(r.totalInterest).toBeCloseTo(0, 6);
  });

  it('campos vacíos: gastos y ahorro vacíos cuentan como 0', () => {
    const r = calculateMortgage({ price: 100000, costs: null, savings: null, years: 20, annualRate: 3 });
    expect(r.ok).toBe(true);
    expect(r.loan).toBe(100000);
  });

  it('precio vacío o tipo vacío: no calcula y lo indica', () => {
    expect(calculateMortgage({ ...base, price: null }).issues).toContain('price-missing');
    expect(calculateMortgage({ ...base, annualRate: null }).issues).toContain('rate-missing');
    const r = calculateMortgage({ ...base, annualRate: null });
    expect(r.ok).toBe(false);
    expect(r.monthly).toBe(0);
  });

  it('valores negativos se rechazan', () => {
    expect(calculateMortgage({ ...base, price: -1 }).issues).toContain('price-negative');
    expect(calculateMortgage({ ...base, costs: -10 }).issues).toContain('costs-negative');
    expect(calculateMortgage({ ...base, savings: -10 }).issues).toContain('savings-negative');
    expect(calculateMortgage({ ...base, annualRate: -0.5 }).issues).toContain('rate-negative');
  });

  it('plazo inválido', () => {
    expect(calculateMortgage({ ...base, years: 0 }).issues).toContain('years-invalid');
    expect(calculateMortgage({ ...base, years: null }).issues).toContain('years-invalid');
    expect(calculateMortgage({ ...base, years: Number.NaN }).issues).toContain('years-invalid');
  });

  it('la cuota disminuye al ampliar el plazo y aumenta con el tipo', () => {
    const a = calculateMortgage({ ...base, years: 20 }).monthly;
    const b = calculateMortgage({ ...base, years: 35 }).monthly;
    const c = calculateMortgage({ ...base, annualRate: 4 }).monthly;
    expect(b).toBeLessThan(a);
    expect(c).toBeGreaterThan(calculateMortgage(base).monthly);
  });
});

describe('interpretación de entradas', () => {
  it('parseMoney entiende el formato español', () => {
    expect(parseMoney('190.000')).toBe(190000);
    expect(parseMoney('1.250,50 €')).toBe(1250.5);
    expect(parseMoney(' 52000 ')).toBe(52000);
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('abc')).toBeNull();
    expect(parseMoney('-')).toBeNull();
    expect(parseMoney('-300')).toBe(-300);
    expect(parseMoney(null)).toBeNull();
    expect(parseMoney(Number.NaN)).toBeNull();
  });

  it('parseRate admite coma o punto decimal y negativos', () => {
    expect(parseRate('2,5')).toBe(2.5);
    expect(parseRate('2.75 %')).toBe(2.75);
    expect(parseRate('-0,25')).toBe(-0.25);
    expect(parseRate('')).toBeNull();
    expect(parseRate('1,2,3')).toBeNull();
  });

  it('variableRate suma índice y diferencial y nunca baja de 0', () => {
    expect(variableRate(2.2, 0.8)).toEqual({ rate: 3, floored: false });
    expect(variableRate(-0.5, 0.3)).toEqual({ rate: 0, floored: true });
    expect(variableRate(null, 0.8)).toEqual({ rate: null, floored: false });
  });

  it('sumCosts ignora vacíos y negativos', () => {
    expect(sumCosts({ notary: 600, registry: 400, agency: 300, taxes: 4160, appraisal: 600 })).toBe(6060);
    expect(sumCosts({ notary: 600, registry: null, taxes: -5 })).toBe(600);
  });

  it('estimateTaxes mantiene el tipo de la ficha (8 % ITP en 144-jm)', () => {
    const rate = 4160 / 52000;
    expect(estimateTaxes(52000, rate)).toBe(4160);
    expect(estimateTaxes(60000, rate)).toBe(4800);
    expect(estimateTaxes(null, rate)).toBeNull();
  });

  it('clampYears limita el plazo a 5–40 años', () => {
    expect(clampYears(2)).toBe(5);
    expect(clampYears(45)).toBe(40);
    expect(clampYears(25.4)).toBe(25);
  });
});
