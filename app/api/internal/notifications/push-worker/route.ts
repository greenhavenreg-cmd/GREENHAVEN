import { NextResponse } from "next/server"
import { timingSafeEqual } from "node:crypto"
import { readGhcServerEnv } from "@/lib/server/economy/env"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 30

const noStore = { "Cache-Control": "private, no-store" }

function safeBearerEqual(header: string | null, secret: string): boolean {
  const supplied = (header || "").replace(/^Bearer\s+/i, "")
  const a = Buffer.from(supplied)
  const b = Buffer.from(secret)
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b)
}

/** Vercel Cron entry point. The Supabase Edge Function owns claiming and delivery. */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET || ""
  const workerSecret = process.env.NOTIFICATION_PUSH_WORKER_SECRET || ""
  if (cronSecret.length < 32 || !safeBearerEqual(request.headers.get("authorization"), cronSecret)) {
    return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401, headers: noStore })
  }
  const env = readGhcServerEnv()
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey || workerSecret.length < 32) {
    return NextResponse.json({ ok: false, error: "PUSH_WORKER_CONFIGURATION_INCOMPLETE" }, { status: 503, headers: noStore })
  }
  const endpoint = `${env.supabaseUrl.replace(/\/$/, "")}/functions/v1/notification-push-worker`
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: env.supabaseServiceRoleKey,
        Authorization: `Bearer ${workerSecret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ limit: 5 }),
      cache: "no-store",
      signal: AbortSignal.timeout(24_000),
    })
    const payload = await response.json().catch(() => null)
    if (!response.ok || !payload || payload.ok !== true) {
      return NextResponse.json({ ok: false, error: "PUSH_WORKER_FAILED", workerStatus: response.status }, { status: 503, headers: noStore })
    }
    return NextResponse.json(payload, { headers: noStore })
  } catch {
    return NextResponse.json({ ok: false, error: "PUSH_WORKER_UNREACHABLE" }, { status: 503, headers: noStore })
  }
}
