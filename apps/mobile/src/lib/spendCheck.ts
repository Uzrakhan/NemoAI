import type { FinanceData } from '../store/useAppStore';
import { getTotals } from './finance';

export function spendCheck(data: Pick<FinanceData, 'onboardingProfile'|'transactions'|'spendingBuffer'>, purchase: number, now = new Date()) {
  const { balance } = getTotals(data, now);
  const buffer = Math.max(0, data.spendingBuffer || 0);
  const daysLeft = Math.max(1, new Date(now.getFullYear(), now.getMonth()+1, 0).getDate() - now.getDate() + 1);
  const after = balance - Math.max(0, purchase);
  const available = Math.max(0, balance - buffer);
  return { balance, buffer, after, available, daysLeft, dailyPace: available / daysLeft, withinBuffer: after >= buffer };
}
