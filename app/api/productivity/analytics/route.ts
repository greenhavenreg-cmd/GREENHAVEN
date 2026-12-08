import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { getServiceSupabaseConfig, supabaseRest } from "@/lib/server/supabase/rest-client"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const HEADERS = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization", "X-Content-Type-Options": "nosniff" }
export async function GET(request: Request) {
 const auth = await resolveAuthenticatedUser(request.headers)
 if (!auth) return NextResponse.json({ok:false,error:"AUTH_REQUIRED"},{status:401,headers:HEADERS})
 const rate = await checkDurableRateLimit(`productivity-analytics:${auth.userId}`,30,60_000,{onUnavailable:"deny"})
 if (!rate.ok) return NextResponse.json({ok:false,error:durableRateLimitCode(rate)},{status:durableRateLimitStatus(rate),headers:HEADERS})
 if (!await hasPremiumServiceEntitlement(auth.userId,"productivity_workspace")) return NextResponse.json({ok:false,error:"PREMIUM_REQUIRED"},{status:403,headers:HEADERS})
 if (!getServiceSupabaseConfig()) return NextResponse.json({ok:false,error:"PRODUCTIVITY_UNAVAILABLE"},{status:503,headers:HEADERS})
 const [tasks,projects,workflows] = await Promise.all([
  supabaseRest<Array<Record<string,unknown>>>(`gh_productivity_tasks?owner_id=eq.${encodeURIComponent(auth.userId)}&select=id,status,priority,due_at,created_at,updated_at,completed_at,project_label&order=updated_at.desc&limit=1000`,{maxResponseBytes:1024*1024}),
  supabaseRest<Array<Record<string,unknown>>>(`gh_productivity_projects?owner_id=eq.${encodeURIComponent(auth.userId)}&select=id,status,target_at&limit=200`,{maxResponseBytes:128*1024}),
  supabaseRest<Array<Record<string,unknown>>>(`gh_productivity_workflows?owner_id=eq.${encodeURIComponent(auth.userId)}&select=id,status&limit=100`,{maxResponseBytes:64*1024})
 ])
 if (!tasks.ok || !Array.isArray(tasks.data) || !projects.ok || !Array.isArray(projects.data) || !workflows.ok || !Array.isArray(workflows.data)) return NextResponse.json({ok:false,error:"ANALYTICS_UNAVAILABLE"},{status:503,headers:HEADERS})
 const rows=tasks.data, now=Date.now(), active=rows.filter(x=>x.status!=="done"), done=rows.filter(x=>x.status==="done"), overdue=active.filter(x=>x.due_at && Date.parse(String(x.due_at))<now), blocked=rows.filter(x=>x.status==="blocked")
 const last30=rows.filter(x=>Date.parse(String(x.updated_at||x.created_at||0))>=now-30*86400_000)
 const completed30=done.filter(x=>Date.parse(String(x.completed_at||x.updated_at||0))>=now-30*86400_000)
 const priorityCounts=Object.fromEntries(["urgent","high","normal","low"].map(p=>[p,rows.filter(x=>x.priority===p && x.status!=="done").length]))
 const projectGroups=new Map<string,{total:number;done:number;blocked:number}>()
 for(const row of rows){const name=String(row.project_label||"Unassigned");const g=projectGroups.get(name)||{total:0,done:0,blocked:0};g.total++;if(row.status==="done")g.done++;if(row.status==="blocked")g.blocked++;projectGroups.set(name,g)}
 return NextResponse.json({ok:true,generatedAt:new Date().toISOString(),sampledTasks:rows.length,taskLimit:1000,summary:{total:rows.length,open:active.length,completed:done.length,overdue:overdue.length,blocked:blocked.length,updatedLast30Days:last30.length,completedLast30Days:completed30.length,completionRate:rows.length?Math.round(done.length/rows.length*100):0},priorities:priorityCounts,projects:Array.from(projectGroups.entries()).map(([name,v])=>({name,...v,completionRate:v.total?Math.round(v.done/v.total*100):0})).sort((a,b)=>b.total-a.total).slice(0,20),portfolio:{total:projects.data.length,active:projects.data.filter(x=>x.status==="active").length,paused:projects.data.filter(x=>x.status==="paused").length,completed:projects.data.filter(x=>x.status==="completed").length,overdueTargets:projects.data.filter(x=>x.target_at&&Date.parse(String(x.target_at))<now&&x.status!=="completed"&&x.status!=="archived").length},automation:{saved:workflows.data.length,paused:workflows.data.filter(x=>x.status==="paused").length,manualOnly:true}},{headers:HEADERS})
}
