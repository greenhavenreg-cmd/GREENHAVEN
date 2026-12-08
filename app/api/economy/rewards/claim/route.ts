/**
 * POST /api/economy/rewards/claim — claim pending GHC to available balance.
 * Body: { holdId: string }
 * Server is authoritative when DB or memory server is configured.
 */
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { rpcClaimPending, rpcWalletSnapshot } from "@/lib/server/economy/db"
import {
  allowMemoryServer,
  isDatabaseConfigured,
  jsonErr,
  jsonOk,
} from "@/lib/server/economy/http"
import {
  executeAuthoritativeClaimPending,
  getProcessGhcStore,
} from "@/lib/server/economy/store"
import { checkDurableRateLimit, durableRateLimitStatus, durableRateLimitCode } from "@/lib/server/security/control-plane"
import { readBoundedText } from "@/lib/server/http/read-bounded-text"
import { recordGhcNotification } from "@/lib/server/economy/notifications"

const MAX_REWARD_CLAIM_BODY_BYTES = 4_096

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return jsonErr("AUTH_REQUIRED", "Authentication required", 401)

  const rl = await checkDurableRateLimit(`pending_claim:${auth.userId}`, 30, 60_000, { onUnavailable: "deny" })
  if (!rl.ok) {
    return jsonErr(durableRateLimitCode(rl), rl.unavailable ? "Reward protection is temporarily unavailable" : `Too many claim attempts; retry in ${rl.retryAfterSec}s`, durableRateLimitStatus(rl))
  }

  const declaredLength = Number(request.headers.get("content-length") || 0)
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REWARD_CLAIM_BODY_BYTES) {
    return jsonErr("REQUEST_TOO_LARGE", "Reward claim request body is too large", 413)
  }
  const boundedBody = await readBoundedText(request, MAX_REWARD_CLAIM_BODY_BYTES)
  if (!boundedBody.ok) {
    return boundedBody.error === "REQUEST_TOO_LARGE"
      ? jsonErr("REQUEST_TOO_LARGE", "Reward claim request body is too large", 413)
      : jsonErr("INVALID_BODY", "Reward claim request body is invalid", 400)
  }
  const rawBody = boundedBody.text
  if (Buffer.byteLength(rawBody, "utf8") > MAX_REWARD_CLAIM_BODY_BYTES) {
    return jsonErr("REQUEST_TOO_LARGE", "Reward claim request body is too large", 413)
  }
  let body: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(rawBody)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonErr("INVALID_INPUT", "Reward claim request must be a JSON object", 400)
    }
    body = parsed as Record<string, unknown>
  } catch {
    return jsonErr("INVALID_INPUT", "Invalid JSON body", 400)
  }
  // Claim amount and user are server-derived from hold ownership
  void body.amount
  void body.userId
  void body.balance
  const holdId = String(body.holdId || body.rewardId || "").trim()
  if (!holdId) return jsonErr("INVALID_INPUT", "holdId required", 400)
  if (holdId.length > 160 || /[\r\n]/.test(holdId)) return jsonErr("INVALID_INPUT", "holdId is invalid", 400)

  if (isDatabaseConfigured()) {
    const result = await rpcClaimPending(auth.userId, holdId)
    if (!result.ok) {
      const code = result.error || "NOT_CLAIMABLE"
      const status =
        code === "UNDER_REVIEW" ? 403 : code === "NOT_CLAIMABLE" ? 404 : code === "NOT_YET_REDEEMABLE" ? 409 : 400
      return jsonErr(
        code,
        code === "UNDER_REVIEW"
          ? "This credit is under review"
          : code === "NOT_YET_REDEEMABLE"
            ? `This daily claim becomes redeemable at ${result.redeemableAt || "the end of its 48-hour lock"}`
            : "Not claimable",
        status
      )
    }
    const wallet = await rpcWalletSnapshot(auth.userId)
    // This event is emitted only after the authoritative claim RPC returns a
    // transaction reference. Stable dedupe lets a retry repair a missed notice.
    const notification = result.transactionId
      ? await recordGhcNotification({
          userId: auth.userId,
          eventType: "GHC_REWARD_CLAIMED",
          title: "Reward claimed",
          body: `Your reward credit of ${result.amount} GHC is now available.`,
          referenceId: String(result.transactionId),
          dedupeKey: `reward-claim:${String(result.transactionId)}:${auth.userId}`,
          metadata: { amount: result.amount, currency: "GHC", holdId, transactionId: result.transactionId, kind: "reward_claim" },
        }).catch(() => ({ ok: false }))
      : { ok: false }
    return jsonOk({
      ok: true,
      alreadyClaimed: result.alreadyClaimed,
      transactionId: result.transactionId,
      amount: result.amount,
      redeemableAt: result.redeemableAt,
      notification: notification.ok ? "delivered" : "unavailable",
      wallet,
    })
  }

  if (allowMemoryServer()) {
    const result = await executeAuthoritativeClaimPending(getProcessGhcStore(), {
      userId: auth.userId,
      holdId,
    })
    if (!result.ok) {
      const status = result.error === "NOT_YET_REDEEMABLE" ? 409 : result.error === "SOURCE_NOT_REDEEMABLE" ? 403 : 404
      return jsonErr(result.error, result.error === "NOT_YET_REDEEMABLE" ? "This daily claim is locked for 48 hours after claiming" : result.error, status)
    }
    const notification = await recordGhcNotification({
      userId: auth.userId,
      eventType: "GHC_REWARD_CLAIMED",
      title: "Reward claimed",
      body: `Your reward credit of ${result.amount} GHC is now available.`,
      referenceId: String(result.tx.id),
      dedupeKey: `reward-claim:${String(result.tx.id)}:${auth.userId}`,
      metadata: { amount: result.amount, currency: "GHC", holdId, transactionId: result.tx.id, kind: "reward_claim" },
    }).catch(() => ({ ok: false }))
    return jsonOk({
      ok: true,
      alreadyClaimed: result.alreadyClaimed,
      transactionId: result.tx.id,
      notification: notification.ok ? "delivered" : "unavailable",
      amount: result.amount,
      transaction: result.tx,
      mode: "memory",
    })
  }

  return jsonErr("SERVER_UNAVAILABLE", "Database not configured", 503)
}
