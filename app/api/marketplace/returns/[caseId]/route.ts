import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
import {supabaseRpc, isRestSuccess} from "@/lib/server/supabase/rest-client"
import { notifyMarketplaceWorkflow } from "@/lib/server/social/marketplace-workflow-notifications"
export const runtime="nodejs";export const dynamic="force-dynamic"
export async function PATCH(request:Request,context:{params:Promise<{caseId:string}>}){const auth=await resolveAuthenticatedUser(request.headers);if(!auth)return NextResponse.json({ok:false,error:"AUTH_REQUIRED"},{status:401});const limited=await enforceUserMutationRateLimit(auth.userId,"marketplace/returns:PATCH",6,60_000,{failClosed:true});if(limited)return limited;const {caseId}=await context.params;if(!caseId||caseId.length>160)return NextResponse.json({ok:false,error:"INVALID_CASE_ID"},{status:400});const p=await readBoundedJson(request,3*1024);if(!p.ok)return NextResponse.json({ok:false,error:p.error},{status:400});const action=String(p.value.action||"");const response=typeof p.value.response==="string"?p.value.response.trim():"";if(!["approve","reject"].includes(action)||response.length<3||response.length>1000||/[\u0000-\u001f\u007f]/.test(response))return NextResponse.json({ok:false,error:"INVALID_ACTION"},{status:400});const r=await supabaseRpc<Record<string,unknown>>("gh_marketplace_return_respond",{p_case_id:caseId,p_seller_id:auth.userId,p_action:action,p_response:response},{timeoutMs:10000});if(!isRestSuccess(r) ||r.data?.ok!==true){const error=String(r.data?.error||"RETURN_UPDATE_FAILED");const status=error==="CASE_NOT_FOUND"?404:error==="FORBIDDEN"?403:error==="INVALID_STATE"?409:error==="INVALID_INPUT"?400:503;return NextResponse.json({ok:false,error},{status})}const returnCase = r.data.case && typeof r.data.case === "object" ? r.data.case as Record<string, unknown> : {}
const notification = await notifyMarketplaceWorkflow({
 kind: "return_resolved", recipientUserId: returnCase.buyer_id, actorUserId: auth.userId, resourceId: returnCase.id,
})
return NextResponse.json({ok:true,durable:true,case:r.data.case,notification},{headers:{"Cache-Control":"private, no-store"}})}
