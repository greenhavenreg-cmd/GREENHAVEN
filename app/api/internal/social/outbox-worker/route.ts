/** Compatibility alias: all consumers share the same claimed outbox pool and handler registry. */
import { GET as runSharedOutboxWorker } from "@/app/api/internal/matching/outbox-worker/route"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 30

export async function GET(request: Request) {
  return runSharedOutboxWorker(request)
}
