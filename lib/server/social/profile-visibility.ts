import { socialRest } from "@/lib/server/social/rpc"

/**
 * Resolve public profile visibility from the canonical profile setting.
 * Matches-only access requires two durable, reciprocal like signals.
 * Any unavailable database read fails closed.
 */
export async function canViewProfileByVisibility(
  viewerId: string,
  ownerId: string,
  visibility: unknown,
): Promise<boolean> {
  const viewer = String(viewerId || "").trim()
  const owner = String(ownerId || "").trim()
  if (!viewer || !owner) return false
  if (viewer === owner) return true

  const mode = String(visibility || "everyone").trim().toLowerCase()
  if (["hidden", "private", "no-one", "no_one"].includes(mode)) return false
  if (mode !== "matches-only") return true

  const outgoingQuery = new URLSearchParams({
    from_user_id: `eq.${viewer}`,
    to_user_id: `eq.${owner}`,
    signal: "eq.like",
    select: "from_user_id",
    limit: "1",
  })
  const incomingQuery = new URLSearchParams({
    from_user_id: `eq.${owner}`,
    to_user_id: `eq.${viewer}`,
    signal: "eq.like",
    select: "from_user_id",
    limit: "1",
  })
  const [outgoing, incoming] = await Promise.all([
    socialRest<Array<{ from_user_id?: string }>>(`ghc_match_signals?${outgoingQuery.toString()}`),
    socialRest<Array<{ from_user_id?: string }>>(`ghc_match_signals?${incomingQuery.toString()}`),
  ])
  return outgoing.ok && incoming.ok &&
    Array.isArray(outgoing.data) && outgoing.data.length > 0 &&
    Array.isArray(incoming.data) && incoming.data.length > 0
}
