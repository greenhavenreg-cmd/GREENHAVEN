import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit } from "@/lib/server/security/control-plane"
import { getServiceSupabaseConfig, supabaseRest } from "@/lib/server/supabase/rest-client"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const safe=(v:unknown)=>{const s=String(v??"").replace(/[\u0000-\u001f]/g," ");return /^[=+\-@\t\r]/.test(s)?`'${s}`:s}
export async function GET(request:Request){
 const auth=await resolveAuthenticatedUser(request.headers);if(!auth)return new Response("AUTH_REQUIRED",{status:401})
 const rate=await checkDurableRateLimit(`productivity-export:${auth.userId}`,8,60_000,{onUnavailable:"deny"});if(!rate.ok)return new Response("RATE_LIMITED",{status:429})
 if(!await hasPremiumServiceEntitlement(auth.userId,"productivity_workspace"))return new Response("PREMIUM_REQUIRED",{status:403})
 if(!getServiceSupabaseConfig())return new Response("PRODUCTIVITY_UNAVAILABLE",{status:503})
 const rows=await supabaseRest<Array<Record<string,unknown>>>(`gh_productivity_tasks?owner_id=eq.${encodeURIComponent(auth.userId)}&select=id,title,description,status,priority,due_at,project_label,created_at,updated_at,completed_at&order=updated_at.desc&limit=1000`,{maxResponseBytes:2*1024*1024})
 if(!rows.ok||!Array.isArray(rows.data))return new Response("EXPORT_UNAVAILABLE",{status:503})
 const columns=["id","title","description","status","priority","due_at","project_label","created_at","updated_at","completed_at"]
 const csv=[columns.join(","),...rows.data.map(row=>columns.map(key=>`"${safe(row[key]).replace(/"/g,'""')}"`).join(","))].join("\r\n")
 return new Response(csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=greenhaven-productivity-tasks.csv","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
}
