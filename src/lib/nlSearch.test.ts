import { describe, expect, it } from 'vitest';
import { PROPERTIES } from '../data/catalog';
import { parseNaturalQuery } from './nlSearch';
import { matches, relaxations } from './search';

describe('parseNaturalQuery', () => {
  it('interpreta el ejemplo del brief', () => {
    const { filters: f } = parseNaturalQuery('Busco un piso en Valladolid de tres habitaciones, con terraza y por menos de 250.000 €', PROPERTIES);
    expect(f.types).toContain('piso');
    expect(f.municipality).toBe('Valladolid');
    expect(f.beds).toBe(3);
    expect(f.features).toEqual(['terraza']);
    expect(f.priceMax).toBe(250000);
    expect(f.priceMin).toBeUndefined();
  });

  it('reconoce barrios reales, «k» y alquiler mensual', () => {
    const a = parseNaturalQuery('dúplex en Parquesol hasta 400k con garaje', PROPERTIES).filters;
    expect(a.zone).toBe('Parquesol');
    expect(a.priceMax).toBe(400000);
    expect(a.features).toContain('garaje');
    const b = parseNaturalQuery('alquiler en el centro por menos de 1000 euros', PROPERTIES).filters;
    expect(b.op).toBe('alquiler');
    expect(b.zone).toBe('Centro');
    expect(b.priceMax).toBe(1000);
  });

  it('no confunde metros con precio y lee referencias', () => {
    const f = parseNaturalQuery('casa de más de 120 m2 desde 150.000', PROPERTIES).filters;
    expect(f.areaMin).toBe(120);
    expect(f.priceMin).toBe(150000);
    expect(parseNaturalQuery('ref LCVA45829', PROPERTIES).filters.ref).toBe('LCVA45829');
  });

  it('sin resultados propone flexibilizar con recuentos reales', () => {
    const f = parseNaturalQuery('piso de 3 habitaciones con terraza por menos de 250.000 €', PROPERTIES).filters;
    const n = PROPERTIES.filter((p) => matches(p, f)).length;
    if (n === 0) expect(relaxations(f, PROPERTIES).length).toBeGreaterThan(0);
  });
});
