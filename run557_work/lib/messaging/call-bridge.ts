/**
 * Bridges chat thread actions → DirectCallController with relationship checks.
 */

import { getDirectCallController, resolveCallRelationship } from "@/lib/calls/direct-call-controller"
import type { CallKind } from "@/lib/calls/call-types"

export async function startDirectCallFromThread(opts: {
  localUserId: string
  peerUserId: string
  peerName: string
  peerPhoto?: string | null
  conversationId?: string | null
  kind: CallKind
  isFriend: boolean
  isMatch: boolean
  isMutualFollow?: boolean
  isBlocked?: boolean
  isMuted?: boolean
}): Promise<{ ok: boolean; message?: string }> {
  const relationship = resolveCallRelationship({
    isFriend: opts.isFriend,
    isMatch: opts.isMatch,
    isMutualFollow: opts.isMutualFollow,
  })
  const ctrl = getDirectCallController()
  const result = await ctrl.startOutgoing({
    localUserId: opts.localUserId,
    peer: {
      userId: opts.peerUserId,
      displayName: opts.peerName,
      photoUrl: opts.peerPhoto,
      conversationId: opts.conversationId,
    },
    kind: opts.kind,
    relationship,
    isBlockedEitherWay: Boolean(opts.isBlocked),
    isMutedPeer: Boolean(opts.isMuted),
  })

  if (!result.ok) {
    return { ok: false, message: result.message || "Unable to start call." }
  }


  return { ok: true }
}
