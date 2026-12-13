import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
import {supabaseRpc, isRestSuccess} from "@/lib/server/supabase/rest-client"
import { notifyMarketplaceWorkflow } from "@/lib/server/social/marketplace-workflow-notifications"
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" }
export async function PATCH(request: Request, context: { params: Promise<{ offerId: string }> }) {
 const auth = await resolveAuthenticatedUser(request.headers); if (!auth) return NextResponse.json({ok:false,error:"AUTH_REQUIRED"},{status:401,headers})
 const limited = await enforceUserMutationRateLimit(auth.userId,"marketplace/offers:PATCH",10,60_000,{failClosed:true}); if(limited)return limited
 const {offerId}=await context.params; if(!offerId||offerId.length>160)return NextResponse.json({ok:false,error:"INVALID_OFFER_ID"},{status:400,headers})
 const parsed=await readBoundedJson(request,3*1024); if(!parsed.ok)return NextResponse.json({ok:false,error:parsed.error},{status:400,headers})
 const action=String(parsed.value.action||""); const counterText=typeof parsed.value.counterPrice==="string"?parsed.value.counterPrice.trim():String(parsed.value.counterPrice??""); const price=parsed.value.counterPrice===undefined?null:Number(counterText); const counterPrecision=counterText.includes(".")?counterText.split(".")[1]?.length??0:0; const message=typeof parsed.value.message==="string"?parsed.value.message.trim():""
 if(!["accept","reject","counter","withdraw","accept_counter"].includes(action)||message.length>500||/[\u0000-\u001f\u007f]/.test(message)||(action==="counter"&&(!Number.isFinite(price)||Number(price)<=0||/[eE]/.test(counterText)||counterPrecision>8)))return NextResponse.json({ok:false,error:"INVALID_ACTION"},{status:400,headers})
 const r=await supabaseRpc<Record<string,unknown>>("gh_marketplace_offer_respond",{p_offer_id:offerId,p_actor_id:auth.userId,p_action:action,p_price:price,p_message:message},{timeoutMs:10_000})
 if (!isRestSuccess(r)) {
  return NextResponse.json({ ok: false, error: "OFFER_UPDATE_UNAVAILABLE" }, { status: 503, headers })
 }
 const payload = r.data
 if (payload?.ok !== true) {
  const error = String(payload?.error || "OFFER_UPDATE_UNAVAILABLE")
  const status = error === "OFFER_NOT_FOUND" ? 404 : error === "FORBIDDEN_OR_INVALID_STATE" || error === "FORBIDDEN" ? 403 : error === "OFFER_EXPIRED" || error === "INVALID_STATE" ? 409 : error.startsWith("INVALID") ? 400 : 503
  return NextResponse.json({ ok: false, error }, { status, headers })
 }
 const offer = payload.offer && typeof payload.offer === "object" ? payload.offer as Record<string, unknown> : {}
 const notification = await notifyMarketplaceWorkflow({
  kind: "offer_updated",
  recipientUserId: action === "withdraw" || action === "accept_counter" ? offer.seller_id : offer.buyer_id,
  actorUserId: auth.userId, resourceId: offer.id || offerId, action,
 })
 return NextResponse.json({ok:true,durable:true,offer:payload.offer,notification},{headers})
}
