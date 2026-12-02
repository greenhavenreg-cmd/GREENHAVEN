import type { Conversation } from "@/lib/ghc-types"

/** Canonical messaging classification. A generic group is not a Community Chat. */
export function isCommunityMessagingConversation(
  conversation: Conversation | null | undefined,
): boolean {
  if (!conversation) return false
  const row = conversation as Conversation & { kind?: string; communityId?: string; isCommunity?: boolean }
  return row.kind === "community" || row.isCommunity === true || Boolean(String(row.communityId || "").trim())
}

export function isGroupMessagingConversation(
  conversation: Conversation | null | undefined,
): boolean {
  if (!conversation) return false
  const row = conversation as Conversation & { kind?: string }
  return row.kind === "group" || conversation.conversationType === "group"
}
