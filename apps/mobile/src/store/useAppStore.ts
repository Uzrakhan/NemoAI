import { create } from 'zustand';
import { getSupabaseClient } from '../lib/supabase';

export interface OnboardingProfile {
  name: string;
  age: string;
  monthlyIncome: string;
  incomeSource: string;
  monthlyExpenses: string;
  currentSavings: string;
  currentDebt: string;
  financialGoals: string[];
  biggestChallenge: string;
  employmentStatus?: string;
  occupation?: string;
  payFrequency?: string;
  additionalIncomeSource?: string;
  expenseBreakdown?: Record<string,string>;
  monthlyDebtRepayment?: string;
  otherCommitments?: string;
}
export interface Transaction {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
}
export interface Budget { category: string; limit: number }
export interface Goal { id: string; name: string; target: number; saved: number }
export interface ChatMessage { role: 'user' | 'nemo'; text: string }
export interface Conversation { id: string; messages: ChatMessage[] }
export interface FinanceData {
  onboardingProfile: OnboardingProfile;
  hasCompletedOnboarding: boolean;
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  conversations: Conversation[];
  reminders: boolean;
  spendingBuffer?: number;
}
const initialProfile: OnboardingProfile = {
  name: '', age: '', monthlyIncome: '', incomeSource: '', monthlyExpenses: '',
  currentSavings: '', currentDebt: '', financialGoals: [], biggestChallenge: '',
};
const emptyData = (): FinanceData => ({
  onboardingProfile: { ...initialProfile, financialGoals: [] },
  hasCompletedOnboarding: false, transactions: [], budgets: [], goals: [],
  conversations: [], reminders: false,
});
interface AppState extends FinanceData {
  userId: string | null;
  setHasCompletedOnboarding: (value: boolean) => void;
  updateOnboardingProfile: (partial: Partial<OnboardingProfile>) => void;
  resetOnboardingProfile: () => void;
  loadAccount: (id: string, data: unknown, name?: string) => Promise<void>;
  clearAccount: () => void;
  updateFinance: (partial: Partial<FinanceData>) => void;
  save: () => Promise<void>;
}
let legacyStorage = false;
let legacyMetadataPresent = false;
function missingTable(error: { code?: string } | null) { return error?.code === 'PGRST205' || error?.code === '42P01'; }
export const useAppStore = create<AppState>((set, get) => ({
  ...emptyData(), userId: null,
  setHasCompletedOnboarding: (value) => set({ hasCompletedOnboarding: value }),
  updateOnboardingProfile: (partial) => set((s) => ({
    onboardingProfile: { ...s.onboardingProfile, ...partial },
  })),
  resetOnboardingProfile: () => set({ onboardingProfile: { ...initialProfile } }),
  loadAccount: async (id, raw, name) => {
    const { data: row, error } = await getSupabaseClient().from('finance_profiles').select('data').eq('user_id', id).maybeSingle();
    if (error && !missingTable(error)) throw new Error('Could not load your financial profile. Please try again.');
    legacyStorage = Boolean(error && missingTable(error));
    legacyMetadataPresent = Boolean(raw);
    const stored = row?.data || raw;
    const data = stored && typeof stored === 'object' ? stored as Partial<FinanceData> : {};
    const defaults = emptyData();
    set({
      ...defaults, userId: id,
      hasCompletedOnboarding: data.hasCompletedOnboarding === true,
      transactions: Array.isArray(data.transactions) ? data.transactions : [],
      budgets: Array.isArray(data.budgets) ? data.budgets : [],
      goals: Array.isArray(data.goals) ? data.goals : [],
      conversations: Array.isArray(data.conversations) ? data.conversations : [],
      reminders: data.reminders === true, spendingBuffer: Number(data.spendingBuffer) || 0,
      onboardingProfile: { ...defaults.onboardingProfile, ...(data.onboardingProfile || {}), ...(name && !data.onboardingProfile?.name ? { name } : {}) },
    });
    if (!legacyStorage && !row && raw) {
      try { await get().save(); } catch { /* Keep the legacy profile available for a later save. */ }
    }
  },
  clearAccount: () => set({ ...emptyData(), userId: null }),
  updateFinance: (partial) => set(partial),
  save: async () => {
    const s = get();
    if (!s.userId) throw new Error('Please sign in to save your profile.');
    const data: FinanceData = {
      onboardingProfile: s.onboardingProfile, hasCompletedOnboarding: s.hasCompletedOnboarding,
      transactions: s.transactions, budgets: s.budgets, goals: s.goals,
      conversations: s.conversations.slice(-20), reminders: s.reminders, spendingBuffer: s.spendingBuffer || 0,
    };
    const client = getSupabaseClient();
    if (legacyStorage) {
      const { error } = await client.auth.updateUser({ data: { nemo_finance: data } });
      if (error) throw new Error(error.message);
      return;
    }
    const { error } = await client.from('finance_profiles').upsert({ user_id:s.userId, data, updated_at:new Date().toISOString() });
    if (error) throw new Error(error.message);
    if (legacyMetadataPresent) {
      const cleanup = await client.auth.updateUser({ data: { nemo_finance:null } });
      if (!cleanup.error) legacyMetadataPresent = false;
    }
  },
}));
