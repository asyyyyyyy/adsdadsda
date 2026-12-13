import { CurrencyCode } from '../types/dashboard';

export function formatCurrency(
  pesoValue: number,
  _currency: CurrencyCode = 'PHP',
  options?: { compact?: boolean; showSign?: boolean; decimals?: number }
): string {
  const abs = Math.abs(pesoValue);
  const decimals = options?.decimals ?? (abs >= 1000 && options?.compact ? 1 : 2);

  let formatted: string;
  if (options?.compact && abs >= 1_000_000) {
    formatted = `${(abs / 1_000_000).toFixed(decimals)}M`;
  } else if (options?.compact && abs >= 1_000) {
    formatted = `${(abs / 1_000).toFixed(decimals)}K`;
  } else {
    formatted = abs.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  const sign = pesoValue < 0 ? '-' : options?.showSign && pesoValue > 0 ? '+' : '';
  return `${sign}₱${formatted}`;
}

export function formatPercent(value: number, showSign = true): string {
  const sign = value > 0 && showSign ? '+' : value < 0 ? '-' : '';
  return `${sign}${Math.abs(value).toFixed(2)}%`;
}
