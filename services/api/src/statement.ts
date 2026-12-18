function categoryFor(text: string) {
  const rules: [RegExp, string][] = [
    [/rent|mortgage/i,'Housing'], [/grocery|market|supermarket|aldi|whole foods/i,'Groceries'],
    [/uber|lyft|transit|fuel|gas station/i,'Transport'], [/electric|utility|water bill/i,'Utilities'],
    [/netflix|spotify|subscription/i,'Subscriptions'], [/pharmacy|hospital|medical/i,'Healthcare'],
    [/cinema|theater/i,'Entertainment'], [/shop|amazon/i,'Shopping'],
  ];
  return rules.find(([r]) => r.test(text))?.[1] || 'Other';
}
export function extractTransactions(text: string) {
const rows: { title: string; category: string; amount: number; date: string }[] = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.trim().match(/^(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})\s+(.+?)\s+([+-]?\$?[\d,]+\.\d{2})\s*$/);
    if (!m) continue;
    const date = new Date(m[1]);
    const amount = Number(m[3].replace(/[$,]/g,''));
    if (!Number.isFinite(amount) || !amount || Number.isNaN(date.getTime())) continue;
    const income = amount > 0 && (/payroll|salary|deposit|interest|credit/i.test(m[2]) || m[3].startsWith('+'));
    rows.push({ date: date.toISOString().slice(0,10), title: m[2].slice(0,120), amount: income ? Math.abs(amount) : -Math.abs(amount), category: income ? 'Income' : categoryFor(m[2]) });
    if (rows.length >= 300) break;
  }
  return rows;
}
