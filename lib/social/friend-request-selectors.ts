import type { FriendRequest } from "@/lib/ghc-types"

export interface FriendRequestRelationshipIds {
  outgoingFriendRequestIds: string[]
  incomingFriendRequestIds: string[]
}

/**
 * Derive pending relationship IDs from the canonical request collection.
 * These IDs are selectors, not independently persisted session state.
 * Legacy rows without a recipient remain visible as incoming requests only
 * when they originate from another account.
 */
export function deriveFriendRequestRelationshipIds(
  requests: readonly FriendRequest[] | null | undefined,
  currentUserId: string | null | undefined,
): FriendRequestRelationshipIds {
  const me = String(currentUserId || "").trim()
  const outgoing = new Set<string>()
  const incoming = new Set<string>()

  for (const request of requests || []) {
    const from = String(request?.fromUserId || "").trim()
    const to = String(request?.toUserId || "").trim()

    if (from === me || from === "current-user") {
      if (to && to !== me && to !== "current-user") outgoing.add(to)
    }

    const isAddressedToMe = Boolean(to && me && to === me)
    const isLegacyIncoming = !to && Boolean(from && from !== me && from !== "current-user")
    if (isAddressedToMe || isLegacyIncoming) {
      if (from && from !== me && from !== "current-user") incoming.add(from)
    }
  }

  return {
    outgoingFriendRequestIds: Array.from(outgoing),
    incomingFriendRequestIds: Array.from(incoming),
  }
}
