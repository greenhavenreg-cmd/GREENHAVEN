/**
 * Operational ownership and support contract for every ecosystem service.
 * This is metadata only: it never changes service activation status.
 */
import { ECOSYSTEM_SERVICES } from "@/lib/navigation/service-registry"

export type ServiceReadiness = {
  serviceId: string
  accountableTeam: string
  supportQueue: string
  readinessOwner: string
  activationEvidence: readonly string[]
  supportSla: "standard" | "priority" | "financial"
}

const teamByCategory: Record<string, string> = {
  social: "Community Operations",
  commerce: "Marketplace Operations",
  education: "Learning Operations",
  research: "Research Operations",
  transport: "Mobility Operations",
  hospitality: "Hospitality Operations",
  finance: "Finance Operations",
  charity: "Impact Operations",
  media: "Creator Operations",
  ai: "AI Product Operations",
}
const slaByCategory: Record<string, ServiceReadiness["supportSla"]> = {
  finance: "financial", commerce: "priority", social: "priority",
}

export const SERVICE_READINESS: readonly ServiceReadiness[] = ECOSYSTEM_SERVICES.map(service => {
  const team = teamByCategory[service.category] || "Platform Operations"
  return {
    serviceId: service.id,
    accountableTeam: team,
    supportQueue: `support/${service.category}`,
    readinessOwner: `${team} service owner`,
    activationEvidence: [
      "Server authorization and ownership boundary verified",
      "Data lifecycle, privacy and retention controls verified",
      "Operational health, alerting and incident runbook verified",
      "Support escalation and user-facing help path verified",
      "Accessibility, performance and recovery acceptance recorded",
    ],
    supportSla: slaByCategory[service.category] || "standard",
  }
})

export function getServiceReadiness(serviceId: string): ServiceReadiness | null {
  return SERVICE_READINESS.find(item => item.serviceId === serviceId) || null
}

export function validateServiceReadinessCoverage(): { ok: boolean; missing: string[]; duplicate: string[] } {
  const ids = SERVICE_READINESS.map(item => item.serviceId)
  const duplicate = ids.filter((id, index) => ids.indexOf(id) !== index)
  const missing = ECOSYSTEM_SERVICES.map(item => item.id).filter(id => !ids.includes(id))
  return { ok: missing.length === 0 && duplicate.length === 0, missing, duplicate }
}
