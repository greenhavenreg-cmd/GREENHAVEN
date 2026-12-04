/** Offline, privacy-safe ranking evaluation primitives for Phase 7. */
export type RankingJudgement = { id: string; relevant: boolean; vertical: string }
export type RankedJudgement = RankingJudgement & { rank: number }

function safeK(k: number): number { return Number.isFinite(k) ? Math.max(1, Math.floor(k)) : 10 }

/** Items are evaluated in their declared `rank` order (stable for equal/missing ranks). */
function inRankOrder(items: RankedJudgement[]): RankedJudgement[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const ra = Number.isFinite(a.item.rank) ? a.item.rank : Number.MAX_SAFE_INTEGER
      const rb = Number.isFinite(b.item.rank) ? b.item.rank : Number.MAX_SAFE_INTEGER
      return ra - rb || a.index - b.index
    })
    .map(({ item }) => item)
}

export function precisionAtK(items: RankedJudgement[], k = 10): number {
  const n = safeK(k)
  if (!items.length) return 0
  const ordered = inRankOrder(items)
  return ordered.slice(0, n).filter(x => x.relevant).length / Math.min(n, ordered.length)
}

export function recallAtK(items: RankedJudgement[], totalRelevant: number, k = 10): number {
  if (!Number.isFinite(totalRelevant) || totalRelevant <= 0) return 0
  return Math.min(1, inRankOrder(items).slice(0, safeK(k)).filter(x => x.relevant).length / totalRelevant)
}

/**
 * NDCG@k with binary relevance. When `totalRelevant` is supplied, the ideal DCG
 * assumes every judged-relevant item (including ones the ranker failed to
 * return) could have been placed at the top, so missing relevant results lower
 * the score instead of being silently ignored.
 */
export function ndcgAtK(items: RankedJudgement[], k = 10, totalRelevant?: number): number {
  const n = safeK(k)
  const ordered = inRankOrder(items)
  const dcg = ordered.slice(0, n).reduce((sum, item, i) => sum + (item.relevant ? 1 / Math.log2(i + 2) : 0), 0)
  const knownRelevant = ordered.filter(x => x.relevant).length
  const relevantPool = Number.isFinite(totalRelevant) ? Math.max(knownRelevant, Math.floor(totalRelevant as number)) : knownRelevant
  const idealCount = Math.min(n, relevantPool)
  const idcg = Array.from({ length: idealCount }, (_, i) => 1 / Math.log2(i + 2)).reduce((a, b) => a + b, 0)
  return idcg > 0 ? Math.min(1, dcg / idcg) : 0
}

/**
 * Measures vertical exposure spread without using protected or sensitive traits.
 * Returns the max-min share gap; 0 means equal exposure across the compared kinds.
 * Pass `expectedVerticals` (verticals that had matching results) so a vertical
 * that received no exposure counts as share 0 instead of being ignored.
 */
export function verticalExposureGap(items: RankedJudgement[], k = 20, expectedVerticals: string[] = []): number {
  const sample = inRankOrder(items).slice(0, safeK(k))
  if (!sample.length) return 0
  const counts = new Map<string, number>()
  for (const vertical of expectedVerticals) counts.set(vertical, 0)
  for (const item of sample) counts.set(item.vertical, (counts.get(item.vertical) || 0) + 1)
  const shares = [...counts.values()].map(v => v / sample.length)
  return shares.length ? Math.max(...shares) - Math.min(...shares) : 0
}

export function evaluateRanking(input: {
  ranked: RankedJudgement[]; totalRelevant: number; k?: number; expectedVerticals?: string[]
}) {
  const k = safeK(input.k ?? 10)
  return {
    precisionAtK: precisionAtK(input.ranked, k),
    recallAtK: recallAtK(input.ranked, input.totalRelevant, k),
    ndcgAtK: ndcgAtK(input.ranked, k, input.totalRelevant),
    verticalExposureGap: verticalExposureGap(input.ranked, k, input.expectedVerticals ?? []),
    sampleSize: Math.min(input.ranked.length, k),
  }
}
