import type { FinanceData } from '../store/useAppStore';

export const categories = ['Housing', 'Groceries', 'Transport', 'Utilities', 'Shopping', 'Entertainment', 'Subscriptions', 'Healthcare', 'Other'];
export const money = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
export function getTotals(data: Pick<FinanceData, 'onboardingProfile' | 'transactions'>, now = new Date()) {
  const month = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0');
  const current = data.transactions.filter(t => t.date.startsWith(month));
  const income = (Number(data.onboardingProfile.monthlyIncome) || 0) + current.reduce((s,t) => s + Math.max(0,t.amount), 0);
  const expenses = (Number(data.onboardingProfile.monthlyExpenses) || 0) + current.reduce((s,t) => s + Math.max(0,-t.amount), 0);
  return { income, expenses, balance: income - expenses, current };
}
export function getCategoryTotals(data: Pick<FinanceData, 'onboardingProfile' | 'transactions'>) {
  const totals: Record<string,number> = {};
  Object.entries(data.onboardingProfile.expenseBreakdown || {}).forEach(([category,value]) => { totals[category] = Number(value) || 0; });
  getTotals(data).current.filter(t => t.amount < 0).forEach(t => { totals[t.category] = (totals[t.category] || 0) - t.amount; });
  return totals;
}
export function answerQuestion(question: string, data: FinanceData, previous?: string): string {
  const { income, expenses, balance, current } = getTotals(data);
  let q = question.toLowerCase();
  if (/^(and|what about|how about|why|tell me more|how so|which one)/.test(q) && previous) q += ' ' + previous.toLowerCase();
  if (/subscription/.test(q)) {
    const total = getCategoryTotals(data).Subscriptions || 0;
    return total ? 'You recorded ' + money(total) + ' in subscriptions this month. Review each subscription for value before cancelling.' : 'No subscription transactions are recorded this month. Your onboarding expense estimate may include them.';
  }
  if (/where|biggest|largest|category|spend most/.test(q)) {
    const totals = getCategoryTotals(data);
    const top = Object.entries(totals).sort((a,b) => b[1]-a[1])[0];
    return top ? 'Your largest recorded category this month is ' + top[0] + ' at ' + money(top[1]) + '. Your starting expense estimate is not categorized.' : 'There are no categorized expenses this month yet. Add transactions to see your largest category.';
  }
  const amount = q.match(/(?:\$|usd\s*)(\d+(?:\.\d+)?)/);
  if (amount && /afford|spend|purchase|buy/.test(q)) return 'An additional ' + money(Number(amount[1])) + ' would leave ' + money(balance - Number(amount[1])) + ' of your estimated monthly balance. Consider upcoming bills and an emergency buffer.';
  if (/save|saving|afford|left|balance|earn|budget|spend|expense|income|money|reduce/.test(q)) {
    const position = 'Your estimated monthly income is ' + money(income) + ' and expenses are ' + money(expenses) + ', leaving ' + money(balance) + '. ';
    if (/save|saving/.test(q)) return position + (balance > 0 ? 'Consider reserving some of that amount for savings after allowing for unexpected costs.' : 'Your estimate has no surplus yet. Review expenses and commitments before setting a savings target.');
    if (/afford|spend more/.test(q)) return position + 'Tell me the amount and what it is for to help assess it.';
    return position + 'These figures combine your onboarding estimates and this month’s added transactions.';
  }
  if (amount) return 'An additional ' + money(Number(amount[1])) + ' would leave ' + money(balance - Number(amount[1])) + ' of your estimated monthly balance. Consider upcoming bills and an emergency buffer.';
  return 'I can help with your monthly balance, spending categories, subscriptions or savings. What would you like to explore?';
}
