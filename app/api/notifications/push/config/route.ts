import { NextResponse } from "next/server"
import { requireAccountSecurityContext } from "@/lib/server/identity/auth-integrity"
import { checkWebPushWorkerReady, getWebPushConfiguration } from "@/lib/server/notifications/push-architecture"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const access = await requireAccountSecurityContext(request.headers)
  if (!access.ok) return access.response
  const config = getWebPushConfiguration()
  const workerReady = config.ready ? await checkWebPushWorkerReady() : false
  return NextResponse.json({
    ok: true,
    protocol: config.protocol,
    provider: config.provider,
    publicKey: config.publicKey,
    status: workerReady ? "ready" : "sender_configuration_required",
    remoteDeliveryEnabled: workerReady,
  }, { headers: { "Cache-Control": "no-store" } })
}
