import { Pipe, PipeTransform } from '@angular/core';

const SUFFIXES = ['', 'K', 'M', 'B', 'T'];

/** Format a number compactly: 1234 -> "1.2K", 1e15 -> "1.0e15". Below 10,000 integers stay exact. */
export function compactNumber(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || typeof value !== 'number' || !isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs < 10000) {
    return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(decimals)));
  }
  const tier = Math.floor(Math.log10(abs) / 3);
  if (tier >= SUFFIXES.length) {
    return value.toExponential(decimals).replace('e+', 'e');
  }
  let scaled = value / Math.pow(1000, tier);
  let out = scaled.toFixed(decimals);
  // 999.96K rounds up to "1000.0K": promote a tier
  if (Math.abs(Number(out)) >= 1000) {
    if (tier + 1 >= SUFFIXES.length) return value.toExponential(decimals).replace('e+', 'e');
    scaled = value / Math.pow(1000, tier + 1);
    return scaled.toFixed(decimals) + SUFFIXES[tier + 1];
  }
  return out + SUFFIXES[tier];
}

@Pipe({ name: 'compactNumber' })
export class CompactNumberPipe implements PipeTransform {
  transform(value: number | string | null | undefined, decimals = 1): string {
    if (typeof value === 'string') value = value.trim() === '' ? NaN : Number(value);
    return compactNumber(value, decimals);
  }
}
