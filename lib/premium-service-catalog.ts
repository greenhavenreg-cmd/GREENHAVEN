/** GreenHaven Premium is an additive service pass, not a membership tier. */
export const PREMIUM_SERVICE_KEY = "greenhaven_premium" as const
export const PREMIUM_SERVICE_CATALOG = Object.freeze({
  marketplace_pro_dashboard: { area: "marketplace", label: "Marketplace Pro dashboard" },
  marketplace_bulk_tools: { area: "marketplace", label: "Bulk listing tools" },
  marketplace_inventory_intelligence: { area: "marketplace", label: "Inventory intelligence" },
  curation_studio: { area: "curation", label: "Curation Studio" },
  curation_collections: { area: "curation", label: "Curated collections" },
  curation_analytics: { area: "curation", label: "Curation analytics" },
  creator_analytics: { area: "creator", label: "Creator performance analytics" },
  creator_content_export: { area: "creator", label: "Creator content export" },
  research_report_export: { area: "research", label: "Research report export" },
  openmind_ai_assistant: { area: "openmind", label: "OpenMind AI Premium assistant" },
  productivity_workspace: { area: "productivity", label: "Productivity Pro workspace" },
} as const)
export type PremiumServiceEntitlement = keyof typeof PREMIUM_SERVICE_CATALOG
export type PremiumServiceAccess = {
  active: boolean
  status: "active" | "trialing" | "inactive" | "expired" | "unavailable"
  periodEnd: string | null
  entitlements: PremiumServiceEntitlement[]
}
export const PREMIUM_SERVICE_ENTITLEMENTS = Object.freeze(Object.keys(PREMIUM_SERVICE_CATALOG) as PremiumServiceEntitlement[])
