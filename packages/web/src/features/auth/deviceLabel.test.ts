import { describe, expect, it } from 'vitest';
import { deviceLabel } from './deviceLabel.js';

describe('deviceLabel', () => {
  it('erkennt gängige Geräte und Browser', () => {
    expect(
      deviceLabel(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      ),
    ).toBe('iPhone · Safari');
    expect(
      deviceLabel(
        'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
      ),
    ).toBe('Android · Chrome');
    expect(
      deviceLabel(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:132.0) Gecko/20100101 Firefox/132.0',
      ),
    ).toBe('Mac · Firefox');
  });

  it('fällt bei unbekanntem oder fehlendem User-Agent zurück', () => {
    expect(deviceLabel(null)).toBe('Unbekanntes Gerät');
    expect(deviceLabel('curl/8.0')).toBe('Unbekanntes Gerät');
  });
});
