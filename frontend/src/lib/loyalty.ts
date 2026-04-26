export interface LoyaltyTier {
  name: string;
  emoji: string;
  min: number;
  max: number | null;
  color: string;
}

export const LOYALTY_TIERS: LoyaltyTier[] = [
  { name: "Bronze",   emoji: "🥉", min: 1,       max: 3000,   color: "text-amber-600 bg-amber-50 border-amber-200" },
  { name: "Silver",   emoji: "🥈", min: 3001,    max: 10000,  color: "text-slate-500 bg-slate-100 border-slate-200" },
  { name: "Gold",     emoji: "🥇", min: 10001,   max: 50000,  color: "text-yellow-600 bg-yellow-50 border-yellow-200" },
  { name: "Platinum", emoji: "💎", min: 50001,   max: 100000, color: "text-sky-600 bg-sky-50 border-sky-200" },
  { name: "Diamond",  emoji: "⭐", min: 100001,  max: null,   color: "text-violet-600 bg-violet-50 border-violet-200" },
];

export function getTier(totalSpent: number): LoyaltyTier | null {
  if (totalSpent <= 0) return null;
  return [...LOYALTY_TIERS].reverse().find((t) => totalSpent >= t.min) ?? LOYALTY_TIERS[0];
}

export function getNextTier(totalSpent: number): { tier: LoyaltyTier; remaining: number } | null {
  const nextIdx = LOYALTY_TIERS.findIndex((t) => totalSpent < t.min);
  if (nextIdx === -1) return null;
  const next = LOYALTY_TIERS[nextIdx];
  return { tier: next, remaining: next.min - totalSpent };
}

export function calcCustomerStats(
  customer_id: string,
  quotes: Array<{ customer_id: string; status: string; confirmation: { total_real: number | null } | null }>
) {
  const completed = quotes.filter(
    (q) => q.customer_id === customer_id && q.status === "done" && q.confirmation
  );
  const totalSpent = completed.reduce((sum, q) => sum + (q.confirmation?.total_real ?? 0), 0);
  const orderCount = completed.length;
  return { totalSpent, orderCount };
}
