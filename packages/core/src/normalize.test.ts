import { describe, expect, it } from 'vitest';
import { normalize, singularForms } from './normalize.js';

describe('normalize', () => {
  it('foldet Umlaute und ß', () => {
    expect(normalize('Käse')).toBe('kaese');
    expect(normalize('Müsli')).toBe('muesli');
    expect(normalize('Weißbrot')).toBe('weissbrot');
  });

  it('macht Bindestriche und Ziffern zu Wortgrenzen', () => {
    expect(normalize('Bio-Tomaten')).toBe('bio tomaten');
    expect(normalize('Vollmilch 1,5%')).toBe('vollmilch');
    expect(normalize('  H-Milch ')).toBe('h milch');
  });

  it('liefert leeren String für reine Symbole/Zahlen', () => {
    expect(normalize('123 %')).toBe('');
  });
});

describe('singularForms', () => {
  it('schneidet gängige Pluralendungen ab', () => {
    expect(singularForms('tomaten')).toContain('tomate');
    expect(singularForms('eier')).toContain('ei');
  });

  it('enthält immer die Ausgangsform', () => {
    expect(singularForms('reis')).toContain('reis');
  });
});
