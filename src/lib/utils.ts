import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(num: number): string {
  if (Math.abs(num) >= 1_000_000) {
    return (num / 1_000_000).toFixed(1) + "M";
  }
  if (Math.abs(num) >= 1_000) {
    return (num / 1_000).toFixed(1) + "K";
  }
  return num.toLocaleString();
}

export function formatPercent(rate: number): string {
  return (rate * 100).toFixed(1) + "%";
}

export function formatGrowth(num: number): string {
  const prefix = num > 0 ? "+" : "";
  return prefix + formatNumber(num);
}
