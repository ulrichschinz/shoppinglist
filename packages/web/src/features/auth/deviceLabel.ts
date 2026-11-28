/** Macht aus einem User-Agent eine kurze, lesbare Gerätebezeichnung. */
export function deviceLabel(userAgent: string | null): string {
  const ua = userAgent ?? '';
  const device =
    [
      [/iPhone/, 'iPhone'],
      [/iPad/, 'iPad'],
      [/Android/, 'Android'],
      [/Macintosh|Mac OS X/, 'Mac'],
      [/Windows/, 'Windows'],
      [/Linux/, 'Linux'],
    ].find(([re]) => (re as RegExp).test(ua))?.[1] ?? 'Unbekanntes Gerät';
  // Reihenfolge zählt: Edge und Chrome nennen sich beide auch „Safari".
  const browser = [
    [/Edg\//, 'Edge'],
    [/Firefox\/|FxiOS/, 'Firefox'],
    [/Chrome\/|CriOS/, 'Chrome'],
    [/Safari\//, 'Safari'],
  ].find(([re]) => (re as RegExp).test(ua))?.[1];
  return browser ? `${String(device)} · ${String(browser)}` : String(device);
}
