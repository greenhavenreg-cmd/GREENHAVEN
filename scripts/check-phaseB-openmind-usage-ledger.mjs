#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const catalog=read("lib/premium-service-catalog.ts"), migration=read("supabase/migrations/20261205120000_phaseB_creator_research_premium_entitlements.sql"), proposal=read("supabase/proposals/20261205_openmind_ai_usage_ledger_proposal.sql"), helper=read("lib/server/openmind/usage-ledger.ts"), route=read("app/api/openmind/usage/route.ts")
const checks=[
 ["OpenMind AI is a distinct Premium entitlement",catalog.includes("openmind_ai_assistant")],
 ["Phase B subscription migration adds OpenMind only to verified active service-573 subscriptions",migration.includes("openmind_ai_assistant")&&migration.includes("verified_at is not null")&&migration.includes("provider_service_id = '573'")],
 ["Ledger proposal has owner/idempotency uniqueness",proposal.includes("unique (user_id, idempotency_key)")],
 ["Ledger proposal enforces RLS and denies client roles",proposal.includes("enable row level security")&&proposal.includes("revoke all on public.gh_openmind_ai_usage_ledger from anon, authenticated")],
 ["Reservation is serialized per user/month",proposal.includes("pg_advisory_xact_lock(hashtextextended")],
 ["Reservation enforces monthly request and token caps",proposal.includes("v_requests >= 100")&&proposal.includes("v_tokens + p_reserved_tokens > 100000")],
 ["Reservation verifies active Premium entitlement in the database",proposal.includes("'openmind_ai_assistant' = any")&&proposal.includes("verified_at is not null")],
 ["Settlement rejects actual usage above reserved tokens",proposal.includes("actual_exceeds_reserved")],
 ["Settlement and release are idempotent and owner-scoped",proposal.includes("where id=p_reservation_id and user_id=p_user_id for update")&&proposal.includes("status='reserved'")],
 ["All ledger RPCs are service-role-only",(proposal.match(/grant execute on function public\.gh_openmind_ai_/g)||[]).length===4&&proposal.includes("from public, anon, authenticated")],
 ["Server helper checks entitlement before reservation",helper.includes('hasPremiumServiceEntitlement(input.userId, "openmind_ai_assistant")')],
 ["Usage endpoint authenticates, rate-limits and does not enable generation",route.includes("resolveAuthenticatedUser")&&route.includes('onUnavailable: "deny"')&&route.includes("generationEnabled: false")],
 ["Usage endpoint fails closed if ledger is unavailable",route.includes("OPENMIND_USAGE_LEDGER_UNAVAILABLE")&&route.includes("PREMIUM_REQUIRED")],
 ["AI provider is not fabricated or invoked",!helper.includes("generateText")&&!helper.includes("streamText")&&!route.includes("generateText")],
 ["Ledger SQL is clearly marked proposal-only",proposal.includes("PROPOSAL ONLY")&&proposal.includes("Do not apply")],
]
let failed=0; for(const [name,ok] of checks){console.log(`${ok?"PASS":"FAIL"} ${name}`);if(!ok)failed++}
console.log(`OpenMind usage-ledger checks: ${checks.length-failed}/${checks.length}`);if(failed)process.exit(1)
