/**
 * Multi-object discovery — real sources only.
 * People → session candidates
 * Communities / Events / Activities → community registry (no seed inject in prod)
 * Services → marketplace listings kind=service (session store)
 * Missing source → honest empty + documented seam
 */

import type {
  DiscoveryCandidate,
  DiscoveryCategory,
  DiscoveryQuery,
  CommunityCandidate,
  EventCandidate,
  ActivityCandidate,
  ServiceCandidate,
} from "@/lib/domains/contracts/discovery"
import { buildExplainableReasons, discoveryEmptyState } from "@/lib/domains/contracts/discovery"
import type { DomainResult } from "@/lib/domains/contracts/types"
import { adaptDiscoveryList, type RawDiscoveryCandidate } from "@/lib/domains/adapters/discovery-adapter"
import type { ViewerDiscoveryContext } from "@/lib/domains/adapters/discovery-adapter"
import { loadCommunities, type GHCCommunity, type CommunityEvent } from "@/lib/domains/community-registry"
import { isDemoDataAllowed } from "@/lib/demo-data-policy"

const PERSON_CATEGORIES: DiscoveryCategory[] = [
  "people",
  "friends",
  "professionals",
  "collaborators",
  "mentors",
]

/** Documented seams when a category has no durable backend yet */
export const DISCOVERY_SOURCE_STATUS = {
  people: { source: "session_candidates", ready: true },
  friends: { source: "session_candidates+graph", ready: true },
  professionals: { source: "session_candidates+intents", ready: true },
  collaborators: { source: "session_candidates+intents", ready: true },
  mentors: { source: "session_candidates+intents", ready: true },
  communities: { source: "community_registry", ready: true },
  events: { source: "community_registry.events", ready: true },
  activities: { source: "community_registry.board+events", ready: true },
  services: { source: "marketplace_listings_api_kind_service", ready: true },
} as const

function sharedInterestHit(tags: string[], viewerInterests: string[]): string | undefined {
  const v = viewerInterests.map((x) => safeText(x, 80).toLowerCase()).filter(Boolean)
  for (const rawTag of tags) {
    const t = safeText(rawTag, 80)
    if (t && v.some((i) => i === t.toLowerCase() || t.toLowerCase().includes(i) || i.includes(t.toLowerCase()))) {
      return t
    }
  }
  return undefined
}

function safeText(value: unknown, max = 240): string {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max)
    : ""
}

function safeEpoch(value: unknown): number | null {
  const number = typeof value === "number" ? value : typeof value === "string" ? Date.parse(value) : NaN
  return Number.isFinite(number) && number >= 0 ? number : null
}

function safeObjectId(value: unknown): string {
  const id = safeText(value, 180)
  return /^[a-zA-Z0-9_-]{1,180}$/.test(id) ? id : ""
}

function mapCommunity(
  c: GHCCommunity,
  viewer: ViewerDiscoveryContext,
  category: DiscoveryCategory
): CommunityCandidate {
  const tags = [...(Array.isArray(c.tags) ? c.tags : []), c.category, c.purpose].map((value) => safeText(value, 80)).filter(Boolean)
  const hit = sharedInterestHit(tags, viewer.interests || [])
  const reasons = buildExplainableReasons({
    communityInterestMatch: hit,
    sharedInterests: hit ? [hit] : undefined,
  })
  if (!reasons.length && viewer.locationDiscoveryEnabled === true && c.region && viewer.city) {
    reasons.push({
      code: "community_region",
      label: "Region",
      detail: `Active in ${c.region}`,
    })
  }
  return {
    id: safeObjectId(c.id),
    kind: "community",
    category,
    displayName: safeText(c.name, 100) || "Community",
    subtitle: safeText(c.purpose || c.description, 120) || undefined,
    purpose: safeText(c.purpose, 200) || undefined,
    memberCount: Number.isSafeInteger((c as GHCCommunity & { memberCount?: number }).memberCount) && Number((c as GHCCommunity & { memberCount?: number }).memberCount) >= 0
      ? Number((c as GHCCommunity & { memberCount?: number }).memberCount)
      : Array.isArray(c.members) ? c.members.length : 0,
    privacy: safeText(c.privacy, 24),
    tags: tags.slice(0, 20),
    region: safeText(c.region, 100) || undefined,
    coverImage: typeof c.coverImage === "string" && (c.coverImage.startsWith("https://") || (c.coverImage.startsWith("/") && !c.coverImage.startsWith("//"))) ? c.coverImage.slice(0, 2048) : undefined,
    reasons,
    rankScore:
      (hit ? 12 : 0) +
      (c.members?.length || 0) * 0.02 +
      (String((c as any).lifecycle || "active") === "active" ? 4 : 0) +
      (String((c as any).lifecycle || "") === "quiet" ? -2 : 0) +
      (Array.isArray((c as any).events) && (c as any).events.length ? 3 : 0),
  }
}

function mapEventSafe(
  e: CommunityEvent,
  community: GHCCommunity,
  viewer: ViewerDiscoveryContext
): EventCandidate | null {
  const eventId = safeObjectId(e?.id)
  const title = safeText(e?.title, 120)
  const startsAtMs = safeEpoch(e?.startsAt)
  const endsAtMs = safeEpoch(e?.endsAt)
  if (!eventId || !title || startsAtMs == null) return null
  const organizerId = safeObjectId(e.createdBy)
  if (organizerId && [...(viewer.blockedUserIds || []), ...(viewer.mutedUserIds || [])].includes(organizerId)) return null
  if (endsAtMs != null && endsAtMs <= startsAtMs) return null
  // Discovery is for upcoming or currently-running events, never stale past events.
  if ((endsAtMs ?? startsAtMs) < Date.now()) return null
  const tags = [...(Array.isArray(community.tags) ? community.tags : []), community.category, title].map((value) => safeText(value, 80)).filter(Boolean)
  const hit = sharedInterestHit(tags, viewer.interests || [])
  const location = safeText(e.location, 120)
  const inArea = Boolean(viewer.locationDiscoveryEnabled === true && viewer.city && location && location.toLowerCase().includes(String(viewer.city).toLowerCase()))
  const reasons = buildExplainableReasons({ eventTopicMatch: hit, eventInArea: inArea || undefined })
  return {
    id: `${safeObjectId(community.id)}_${eventId}`,
    kind: "event",
    category: "events",
    displayName: title,
    subtitle: safeText(e.description, 120) || safeText(community.name, 100),
    startsAt: new Date(startsAtMs).toISOString(),
    endsAt: endsAtMs == null ? undefined : new Date(endsAtMs).toISOString(),
    locationLabel: location || (e.isOnline === true ? "Online" : safeText(community.region, 100)) || null,
    isOnline: e.isOnline === true,
    communityId: safeObjectId(community.id),
    communityName: safeText(community.name, 100),
    organizerId: organizerId || undefined,
    reasons,
    rankScore: (hit ? 8 : 0) + (inArea ? 5 : 0),
  }
}

function mapActivityFromBoard(
  community: GHCCommunity,
  viewer: ViewerDiscoveryContext
): ActivityCandidate[] {
  const out: ActivityCandidate[] = []
  const communityId = safeObjectId(community.id)
  if (!communityId || !Array.isArray(community.boardPosts)) return out
  const seenPostIds = new Set<string>()
  for (const post of community.boardPosts) {
    if (!post || (post as any).hidden === true || (post as any).deleted === true || (post as any).status === "deleted") continue
    if (post.kind !== "question" && post.kind !== "resource" && post.kind !== "poll") continue
    const postId = safeObjectId(post.id)
    const body = safeText(post.body, 500)
    const authorId = safeObjectId(post.authorId)
    if (authorId && [...(viewer.blockedUserIds || []), ...(viewer.mutedUserIds || [])].includes(authorId)) continue
    if (!postId || seenPostIds.has(postId) || !body) continue
    seenPostIds.add(postId)
    const hit = sharedInterestHit(
      [body, community.category, ...(Array.isArray(community.tags) ? community.tags : [])].map(String),
      viewer.interests || []
    )
    const reasons = buildExplainableReasons({
      activityInterest: hit || (post.kind === "poll" ? "a community poll" : undefined),
    })
    out.push({
      id: `${communityId}_${postId}`,
      kind: "activity",
      category: "activities",
      displayName: body.slice(0, 80) || `${post.kind} in ${safeText(community.name, 100)}`,
      subtitle: safeText(community.name, 100),
      activityType: post.kind,
      status: post.pinned ? "pinned" : "open",
      communityId,
      communityName: safeText(community.name, 100),
      organizerId: authorId || undefined,
      organizerName: safeText(post.authorName, 100) || undefined,
      reasons,
      rankScore: hit ? 6 : 2,
    })
  }
  return out
}

/** Marketplace service listings — read-only; no payment from discovery */
export function loadServiceListingsSafe(): Array<Record<string, unknown>> {
  try {
    if (typeof localStorage === "undefined") return []
    const raw = localStorage.getItem("ghc_marketplace_listings_v1")
    if (!raw || raw.length > 2_000_000) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((l) => {
      if (!l || typeof l !== "object" || Array.isArray(l)) return false
      const id = safeObjectId(l.id)
      const title = safeText(l.title, 120)
      const sellerId = safeObjectId(l.sellerId)
      const price = l.price == null ? null : Number(l.price)
      return Boolean(
        id && title && sellerId &&
        (l.kind === "service" || l.kind === "opportunity") &&
        l.status === "active" && l.deletedAt == null &&
        (price == null || (Number.isFinite(price) && price >= 0)) &&
        (!id.startsWith("demo-") || isDemoDataAllowed())
      )
    }).slice(0, 1000)
  } catch {
    return []
  }
}

function mapService(raw: Record<string, unknown>, viewer: ViewerDiscoveryContext): ServiceCandidate | null {
  const sellerId = safeObjectId(raw.sellerId)
  if (!sellerId || [...(viewer.blockedUserIds || []), ...(viewer.mutedUserIds || [])].includes(sellerId)) return null
  const tags = [...(Array.isArray(raw.tags) ? raw.tags : []), safeText(raw.category, 80)].map((value) => safeText(value, 80)).filter(Boolean).slice(0, 30)
  const hit = sharedInterestHit(tags, viewer.interests || [])
  const title = safeText(raw.title, 120) || "Service"
  const reasons = buildExplainableReasons({
    serviceCapability: hit || title,
  })
  const numericPrice = raw.price == null ? null : Number(raw.price)
  const price = numericPrice != null && Number.isFinite(numericPrice) && numericPrice >= 0
    ? `${numericPrice} ${safeText(raw.currency, 8) || "GHC"}`
    : undefined
  return {
    id: safeObjectId(raw.id),
    kind: "service",
    category: "services",
    displayName: title,
    subtitle: safeText(raw.description, 120) || undefined,
    providerId: sellerId,
    serviceCategory: safeText(raw.category, 80),
    tags: tags.filter(Boolean),
    locationLabel: safeText(raw.location, 100) || null,
    priceLabel: price,
    reasons,
    rankScore: hit ? 7 : 1,
  }
}

export function searchDiscoveryObjects(
  query: DiscoveryQuery,
  viewer: ViewerDiscoveryContext,
  peopleRaw: RawDiscoveryCandidate[] = [],
  serviceListings?: Array<Record<string, unknown>>
): DomainResult<DiscoveryCandidate[]> {
  const requestedLimit = Number(query.limit ?? 36)
  const limit = Number.isFinite(requestedLimit) ? Math.min(100, Math.max(1, Math.floor(requestedLimit))) : 36
  const category = query.category

  if (PERSON_CATEGORIES.includes(category)) {
    return adaptDiscoveryList(peopleRaw, viewer, query)
  }

  const communities = loadCommunities().filter((c) => {
    if (isDemoDataAllowed()) return true
    return !String(c.id).startsWith("demo-community-")
  })
  const discoverableCommunities = communities.filter((c) => {
    const priv = String(c.privacy || "").toLowerCase()
    const life = String((c as any).lifecycle || "active").toLowerCase()
    // Fail closed: only explicitly public, active/quiet Communities can contribute
    // directory cards, events or board activities to public Discovery.
    return safeObjectId(c.id).length > 0 && priv === "public" && (life === "active" || life === "quiet")
  })

  if (category === "communities") {
    const list = discoverableCommunities
      .map((c) => mapCommunity(c, viewer, category))
      .sort((a, b) => (b.rankScore || 0) - (a.rankScore || 0))
      .slice(0, limit)
    return list.length
      ? { ok: true, data: list, source: "session" }
      : { ok: true, data: [], source: "empty" }
  }

  if (category === "events") {
    const list: EventCandidate[] = []
    for (const c of discoverableCommunities) {
      for (const e of c.events || []) {
        const mapped = mapEventSafe(e, c, viewer)
        if (mapped) list.push(mapped)
      }
    }
    list.sort((a, b) => (Date.parse(a.startsAt || "") - Date.parse(b.startsAt || "")) || ((b.rankScore || 0) - (a.rankScore || 0)))
    const sliced = list.slice(0, limit)
    return sliced.length
      ? { ok: true, data: sliced, source: "session" }
      : { ok: true, data: [], source: "empty" }
  }

  if (category === "activities") {
    const list: ActivityCandidate[] = []
    for (const c of discoverableCommunities) {
      list.push(...mapActivityFromBoard(c, viewer))
    }
    list.sort((a, b) => (b.rankScore || 0) - (a.rankScore || 0))
    const sliced = list.slice(0, limit)
    return sliced.length
      ? { ok: true, data: sliced, source: "session" }
      : { ok: true, data: [], source: "empty" }
  }

  if (category === "services") {
    const sourceListings = Array.isArray(serviceListings) ? serviceListings : loadServiceListingsSafe()
    const list = sourceListings
      .filter((listing) => listing && typeof listing === "object" && !Array.isArray(listing) && listing.kind === "service" && listing.status === "active")
      .map((l) => mapService(l, viewer))
      .filter((item): item is ServiceCandidate => Boolean(item))
      .sort((a, b) => (b.rankScore || 0) - (a.rankScore || 0))
      .slice(0, limit)
    return list.length
      ? { ok: true, data: list, source: Array.isArray(serviceListings) ? "server" : "session" }
      : { ok: true, data: [], source: "empty" }
  }

  return { ok: true, data: [], source: "empty" }
}

export { discoveryEmptyState }
