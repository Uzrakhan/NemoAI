import test from 'node:test';
import assert from 'node:assert/strict';
import { extractTransactions } from '../services/api/src/statement';
import { getTotals, getCategoryTotals, answerQuestion } from '../apps/mobile/src/lib/finance';
import type { FinanceData } from '../apps/mobile/src/store/useAppStore';

test('extracts and categorizes common statement rows', () => {
  const rows = extractTransactions('2026-12-01 Payroll +$2,000.00\n2026-12-02 Whole Foods -$45.25\n2026-12-03 Netflix $12.00\nStatement total');
  assert.equal(rows.length, 3);
  assert.equal(rows[0].amount, 2000);
  assert.equal(rows[1].category, 'Groceries');
  assert.equal(rows[1].amount, -45.25);
  assert.equal(rows[2].category, 'Subscriptions');
});
test('uses current month transactions and profile estimates', () => {
  const month = new Date().toISOString().slice(0,7);
  const data: FinanceData = {
    onboardingProfile: {name:'Alex',age:'26',monthlyIncome:'4000',monthlyExpenses:'2000',incomeSource:'Salary',currentSavings:'500',currentDebt:'0',financialGoals:[],biggestChallenge:'',expenseBreakdown:{Housing:'1500'}},
    hasCompletedOnboarding:true, budgets:[],goals:[],conversations:[],reminders:false,
    transactions:[{id:'1',title:'Groceries',category:'Groceries',amount:-50,date:month+'-01'},{id:'2',title:'Bonus',category:'Income',amount:100,date:month+'-01'}],
  };
  assert.equal(getTotals(data).balance, 2050);
  assert.equal(getCategoryTotals(data).Housing, 1500);
  assert.match(answerQuestion('Where am I spending most?', data), /Housing/);
  assert.match(answerQuestion('Can I afford $100?', data), /1,950/);
});

import { spendCheck } from '../apps/mobile/src/lib/spendCheck';
test('spend check protects the cushion and accounts for days left', () => {
  const data: FinanceData = {
    onboardingProfile:{name:'Sam',age:'30',monthlyIncome:'4000',monthlyExpenses:'2500',incomeSource:'Salary',currentSavings:'0',currentDebt:'0',financialGoals:[],biggestChallenge:''},
    transactions:[],budgets:[],goals:[],conversations:[],reminders:false,spendingBuffer:500,hasCompletedOnboarding:true,
  };
  const result = spendCheck(data, 1200, new Date(2026,11,22));
  assert.equal(result.after,300);
  assert.equal(result.withinBuffer,false);
  assert.equal(result.daysLeft,10);
  assert.equal(result.dailyPace,100);
});
