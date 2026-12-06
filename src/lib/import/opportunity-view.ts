import type { Opportunity } from './opportunities';

const DEMAND_RANK: Record<string, number> = { alta: 3, media: 2, baja: 1 };
const normalize = (value: string) => value.toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();

export function selectOpportunities(items: Opportunity[], query: string, demand: string, sort: string): Opportunity[] {
  const term = normalize(query);
  return items.filter(o => (demand === 'all' || o.ml_demand === demand) && (!term || normalize(`${o.title} ${o.category}`).includes(term)))
    .sort((a, b) => sort === 'recent' ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      : sort === 'demand' ? (DEMAND_RANK[b.ml_demand] || 0) - (DEMAND_RANK[a.ml_demand] || 0) || b.margin_pct - a.margin_pct
        : b.margin_pct - a.margin_pct);
}

// Temporary results can share IDs across responses; keep every proposal addressable.
export function mergeOpportunities(previous: Opportunity[], incoming: Opportunity[]): Opportunity[] {
  let temporaryId = Math.min(0, ...previous.map(o => o.id)) - 1;
  const added = incoming.map(o => o.id > 0 ? o : { ...o, id: temporaryId-- });
  const ids = new Set(added.map(o => o.id));
  return [...added, ...previous.filter(o => !ids.has(o.id))];
}
