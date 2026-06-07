import { describe, expect, it } from 'vitest';
import { categorize } from './categorize.js';

describe('categorize', () => {
  it('ordnet einfache Artikel korrekt zu', () => {
    expect(categorize('Apfel')).toBe('obst');
    expect(categorize('Tomate')).toBe('gemuese');
    expect(categorize('Milch')).toBe('kuehlwaren');
    expect(categorize('Hackfleisch')).toBe('fleisch');
    expect(categorize('Salami')).toBe('wurst');
    expect(categorize('Lachs')).toBe('fisch');
    expect(categorize('Brot')).toBe('backwaren');
    expect(categorize('Nudeln')).toBe('vorrat');
    expect(categorize('Wasser')).toBe('getraenke');
    expect(categorize('Spülmittel')).toBe('haushalt');
  });

  it('greift bei Umlauten und Compound-Wörtern', () => {
    expect(categorize('Vollmilch')).toBe('kuehlwaren');
    expect(categorize('Bio-Tomaten')).toBe('gemuese');
    expect(categorize('Käse')).toBe('kuehlwaren');
    expect(categorize('Hähnchenbrust')).toBe('fleisch');
  });

  it('berücksichtigt Plural über Singularrückbildung', () => {
    expect(categorize('Eier')).toBe('kuehlwaren');
    expect(categorize('Kartoffeln')).toBe('gemuese');
    expect(categorize('Brötchen')).toBe('backwaren');
  });

  it('priorisiert Qualifier (Dose / TK)', () => {
    expect(categorize('Dosentomaten')).toBe('konserven');
    expect(categorize('TK Erbsen')).toBe('tiefkuehl');
    expect(categorize('Tiefkühlpizza')).toBe('tiefkuehl');
  });

  it('fällt auf sonstiges zurück', () => {
    expect(categorize('Xylophon')).toBe('sonstiges');
    expect(categorize('   ')).toBe('sonstiges');
  });
});
