"use client"

import { confirmDialog } from "@/lib/ui/global-interactions"
/**
 * Full-screen peer profile from Find — premium hero + circular actions
 * (aligned with production discovery products, GH relationship language).
 */

import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  MapPin,
  MessageCircle,
  MoreVertical,
  ShieldCheck,
  UserPlus,
  VolumeX,
  Ban,
  X,
  Crown,
  ImagePlus,
} from "lucide-react"
import type { Candidate } from "@/lib/ghc-types"
import { useState, useEffect } from "react"
import { ActionSheet, ActionSheetItem, closeAllActionSheets } from "./action-sheet"
import { LazyImage } from "./lazy-image"
import { ReportChooser } from "./report-chooser"
import { resolveAvatarUrl } from "@/lib/avatar"
import { buildProfileConnectionContext } from "@/lib/domains/adapters/profile-connection-context"
import { resolveUserIntents } from "@/lib/connection-intents"
import { IdentityService } from "@/lib/identity/identity-service"
import { ProfileContentLibrary } from "./profile-content-library"
import { ProfileProfessionalShowcase } from "./profile-professional-showcase"
import { useDialogA11y } from "@/hooks/use-dialog-a11y"
import { ContentTimestamp, UserPresenceIndicator } from "./user-activity-meta"

export function ProfilePreviewPage({
  candidate,
  userInterests = [],
  onBack,
  onMessage,
  onLike,
  onPass,
  onMute,
  onBlock,
  onReport,
  onFollow,
  publicPosts = [],
  stories = [],
  canMessage = false,
  canFollow = false,
  isFollowing = false,
  isMatched = false,
  viewerIntents,
  viewerCommunityIds,
  viewerFriendIds,
}: {
  candidate: Candidate
  userInterests?: string[]
  onBack: () => void
  onMessage: () => void
  onLike: () => Promise<{ ok?: boolean; durable?: boolean; error?: string }> | void
  onPass: () => void
  onMute?: () => void
  onBlock?: () => void
  onReport?: (reason: string) => void
  onFollow?: () => Promise<unknown> | void
  publicPosts?: Array<{ id: string; content?: string; createdAt?: number; images?: string[]; video?: string | null; pdf?: string | null; pdfName?: string | null; visibility?: "public" | "followers" | "mutuals" | "private" }>
  stories?: Array<{ id: string; text?: string; createdAt?: number }>
  canMessage?: boolean
  canFollow?: boolean
  isFollowing?: boolean
  isMatched?: boolean
  viewerIntents?: string[]
  viewerCommunityIds?: string[]
  viewerFriendIds?: string[]
}) {
  const [showActions, setShowActions] = useState(false)
  const [showContentLibrary, setShowContentLibrary] = useState(false)
  const [liked, setLiked] = useState(false)
  const [likePending, setLikePending] = useState(false)
  const [followPending, setFollowPending] = useState(false)
  const [profilePosts, setProfilePosts] = useState(publicPosts)
  const [postsLoading, setPostsLoading] = useState(false)
  const [postsError, setPostsError] = useState<string | null>(null)
  const closeActions = () => setShowActions(false)
  const handleFollow = () => {
    if (!canFollow || followPending || !onFollow) return
    setFollowPending(true)
    void (async () => {
      try { await onFollow() } catch { /* action owner surfaces the error */ }
      finally { setFollowPending(false) }
    })()
  }
  const handleMessage = () => {
    if (canMessage) onMessage()
  }

  // Load the target member's viewer-authorized timeline when their profile opens.
  // The API enforces both profile visibility and each post's own visibility.
  useEffect(() => {
    const profileId = String(candidate.id || "").trim()
    if (!profileId || candidate.isSample) {
      setProfilePosts([])
      setPostsLoading(false)
      setPostsError(null)
      return
    }
    const controller = new AbortController()
    setProfilePosts([])
    setPostsLoading(true)
    setPostsError(null)
    void fetch(`/api/social/profile/${encodeURIComponent(profileId)}/posts?limit=3&kind=all`, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    }).then(async (response) => {
      const data = await response.json().catch(() => ({})) as {
        ok?: boolean
        posts?: Array<{ id: string; content?: string; createdAt?: number; images?: string[]; video?: string | null; pdf?: string | null; pdfName?: string | null; visibility?: "public" | "followers" | "mutuals" | "private" }>
        error?: string
        message?: string
      }
      if (!response.ok || !data.ok) {
        if (response.status === 403 || response.status === 404) {
          setProfilePosts([])
          return
        }
        throw new Error(data.message || data.error || "Public posts are temporarily unavailable.")
      }
      if (!controller.signal.aborted) setProfilePosts(Array.isArray(data.posts) ? data.posts.slice(0, 3) : [])
    }).catch((error) => {
      if (!controller.signal.aborted) setPostsError(error instanceof Error ? error.message : "Public posts are temporarily unavailable.")
    }).finally(() => {
      if (!controller.signal.aborted) setPostsLoading(false)
    })
    return () => controller.abort()
  }, [candidate.id, candidate.isSample])

  // Dismiss menu + allow host to close full profile on tab change / global reset
  useEffect(() => {
    const onClose = () => {
      setShowActions(false)
    }
    const onCloseProfile = () => {
      setShowActions(false)
      onBack()
    }
    window.addEventListener("ghc:close-action-sheets", onClose)
    window.addEventListener("ghc:close-transient-ui", onCloseProfile)
    window.addEventListener("ghc:navigate-tab", onCloseProfile)
    return () => {
      window.removeEventListener("ghc:close-action-sheets", onClose)
      window.removeEventListener("ghc:close-transient-ui", onCloseProfile)
      window.removeEventListener("ghc:navigate-tab", onCloseProfile)
    }
  }, [onBack])
  const photo = resolveAvatarUrl(candidate.photo, { seed: candidate.id || candidate.name, size: 720 })
  const name = candidate.name?.trim() || "Member"

  const profileConnectionContext = buildProfileConnectionContext({
    viewer: {
      interests: userInterests,
      intents: (viewerIntents as any) || resolveUserIntents(IdentityService.getCurrentUserId(), null),
      communityIds: viewerCommunityIds,
      friendIds: viewerFriendIds,
    },
    subject: {
      id: String(candidate.id || ""),
      interests: candidate.interests,
      intents: (candidate as any).connectionIntents,
      communityIds: (candidate as any).communityIds,
      friendIds: (candidate as any).mutualFriendIds,
    },
  })


  const dialogRef = useDialogA11y<HTMLElement>(true, onBack)
  const followerCount = typeof candidate.followersCount === "number" ? Math.max(0, candidate.followersCount) : null
  const followingCount = typeof candidate.followingCount === "number" ? Math.max(0, candidate.followingCount) : null
  const profileDetails = [
    ["Profession", candidate.profession],
    ["Education", candidate.education],
    ["Hometown", candidate.hometown],
    ["Status", candidate.status],
  ].filter((item): item is [string, string] => typeof item[1] === "string" && item[1].trim().length > 0)

  return (
    <section
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex h-dvh flex-col overflow-hidden bg-background"
      aria-label={`${name}'s profile`}
    >
      {/* Full-bleed hero */}
      <div className="relative min-h-0 flex-1 bg-muted">
        <LazyImage
          src={photo}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80" />

        {profileConnectionContext.reasons.length > 0 ||
        profileConnectionContext.sharedCommunities.length > 0 ? (
          <div className="absolute inset-x-0 bottom-28 z-[1] px-4">
            <div className="rounded-2xl border border-white/20 bg-black/50 p-3 backdrop-blur-md" aria-label="How you may connect">
              <p className="text-[11px] font-semibold text-white">How you may connect</p>
              <p className="mt-1 text-[11px] leading-snug text-white/85">{profileConnectionContext.summary}</p>
              {profileConnectionContext.sharedCommunities.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Shared communities">
                  {profileConnectionContext.sharedCommunities.slice(0, 3).map((c) => (
                    <li key={c}>
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            window.dispatchEvent(
                              new CustomEvent("ghc:open-community", {
                                detail: { groupId: c },
                              })
                            )
                          } catch {
                            /* */
                          }
                        }}
                        className="rounded-full border border-white/30 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                      >
                        Both in {c}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ) : null}


        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 pt-[calc(0.75rem+env(safe-area-inset-top))]">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md"
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (!showActions) closeAllActionSheets()
                setShowActions((o) => !o)
              }}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md"
              aria-label="More options"
              aria-expanded={showActions}
            >
              <MoreVertical size={18} />
            </button>
            <ActionSheet open={showActions} onClose={closeActions} title="Safety & privacy">
              {onMute ? (
              <ActionSheetItem
                onClick={() => {
                  onMute()
                  closeActions()
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <VolumeX size={16} /> Mute
                </span>
              </ActionSheetItem>
            ) : null}
              <ActionSheetItem
                destructive
                onClick={async () => {
                  if (await confirmDialog({ title: "Block this person?", message: "They will no longer be able to interact with you.", confirmLabel: "Block", danger: true })) onBlock?.()
                  closeActions()
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <Ban size={16} /> Block
                </span>
              </ActionSheetItem>
              <div className="border-t border-border px-1 py-2">
                <ReportChooser
                  label="Report"
                  onSubmit={(reason) => {
                    onReport?.(reason)
                    closeActions()
                  }}
                />
              </div>
            </ActionSheet>
          </div>
        </div>

        {/* Identity overlay on photo */}
        <div className="absolute inset-x-0 bottom-28 px-5 text-white">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <UserPresenceIndicator userId={candidate.id} className="rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur" />
            {candidate.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/95 px-2.5 py-0.5 text-[11px] font-bold">
                <ShieldCheck size={12} /> Verified
              </span>
            )}
            {String((candidate as { membershipTier?: string; tier?: string }).membershipTier || (candidate as { tier?: string }).tier || "").toLowerCase().match(/^(vip|vvip)$/) ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/95 px-2.5 py-0.5 text-[11px] font-bold text-white">
                <Crown size={12} /> {String((candidate as { membershipTier?: string; tier?: string }).membershipTier || (candidate as { tier?: string }).tier).toUpperCase()}
              </span>
            ) : null}
          </div>
          <h1 className="text-3xl font-bold tracking-tight drop-shadow-md">
            {name}
            {candidate.age ? <span className="font-semibold text-white/90">, {candidate.age}</span> : null}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-white/90">
            <MapPin size={14} />
            {candidate.location || "Global"}
          </p>
          {followerCount !== null || followingCount !== null ? (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-white/85">
              {followerCount !== null ? <span>{followerCount.toLocaleString()} followers</span> : null}
              {followingCount !== null ? <span>{followingCount.toLocaleString()} following</span> : null}
            </div>
          ) : null}
          {candidate.bio ? (
            <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-white/85">{candidate.bio}</p>
          ) : null}
          {(candidate.interests ?? []).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(candidate.interests ?? []).slice(0, 5).map((interest) => (
                <span
                  key={interest}
                  className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold backdrop-blur"
                >
                  {interest}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Profile action dock */}
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-4 bg-gradient-to-t from-black/70 to-transparent px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-10">
          <button
            type="button"
            onClick={onPass}
            className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white shadow-lg backdrop-blur-md transition active:scale-95"
            aria-label="Pass — not interested for matching"
            title="Pass — skip for matching"
          >
            <X size={26} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            onClick={handleFollow}
            disabled={!canFollow || followPending}
            aria-busy={followPending}
            className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white shadow-lg backdrop-blur-md transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={isFollowing ? "Unfollow" : "Follow"}
            title={!canFollow ? "This member restricts new followers." : isFollowing ? "Unfollow" : "Follow"}
          >
            <UserPlus size={22} />
          </button>
          <button
            type="button"
            onClick={() => {
              if (likePending || liked || isMatched) return
              setLikePending(true)
              void (async () => {
                try {
                  const result = await onLike()
                  if (result && (result.ok === false || result.durable === false)) {
                    throw new Error(result.error || "PROFILE_LIKE_NOT_DURABLE")
                  }
                  setLiked(true)
                } catch {
                  setLiked(false)
                } finally {
                  setLikePending(false)
                }
              })()
            }}
            disabled={likePending || liked || isMatched}
            aria-busy={likePending}
            className={`flex h-16 w-16 items-center justify-center rounded-full shadow-xl transition active:scale-95 ${
              liked || isMatched
                ? "bg-[var(--gh-green)] text-white"
                : "bg-gradient-to-br from-emerald-400 to-teal-600 text-white"
            }`}
            aria-label="Like — interest for matching"
            title="Like — helps matching when mutual"
          >
            <Heart size={28} fill={liked || isMatched ? "currentColor" : "none"} />
          </button>
          <button
            type="button"
            onClick={handleMessage}
            disabled={!canMessage}
            className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white shadow-lg backdrop-blur-md transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={canMessage ? "Message" : "Messaging restricted"}
            title={canMessage ? "Send a direct message" : "This member's privacy settings do not allow a message right now."}
          >
            <MessageCircle size={22} />
          </button>
        </div>
      </div>

      {/* X-style dual primary CTAs — Message | Follow/Connect */}
      <div className="shrink-0 border-t border-border bg-card px-4 pt-3">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleMessage}
            disabled={!canMessage}
            className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-emerald-600 px-3 text-[13px] font-bold text-white shadow-sm transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={canMessage ? "Message" : "Messaging restricted"}
            title={canMessage ? "Send a direct message" : "This member's privacy settings do not allow a message right now."}
          >
            <MessageCircle size={17} />
            {canMessage ? "Message" : "Restricted"}
          </button>
          <button
            type="button"
            onClick={handleFollow}
            disabled={!canFollow || followPending}
            aria-busy={followPending}
            className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-3 text-[13px] font-bold text-foreground shadow-sm transition hover:bg-muted active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={isFollowing ? "Following" : "Follow"}
            title={!canFollow ? "This member restricts new followers." : isFollowing ? "Following" : "Follow"}
          >
            <UserPlus size={17} />
            {isFollowing ? "Following" : "Follow"}
          </button>
        </div>
      </div>

      {/* Scrollable details under hero (optional depth) */}
      <div className="max-h-[38dvh] shrink-0 overflow-y-auto border-t border-border bg-background px-4 py-4 sm:px-5">
        <button type="button" onClick={() => setShowContentLibrary(true)} className="mb-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200/70 bg-emerald-50/60 px-4 text-sm font-bold text-emerald-900 shadow-sm transition hover:bg-emerald-50 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-100" aria-label={`Browse ${name}'s posts and media`}>
          <ImagePlus size={17} /> Browse posts, photos, videos & documents
        </button>
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
          <UserPresenceIndicator userId={candidate.id} />
          {candidate.verified && (
            <span className="ml-1 inline-flex items-center gap-1 text-sky-600">
              <CheckCircle2 size={15} /> Verified
            </span>
          )}
        </div>
        {profileDetails.length > 0 ? (
          <section className="mb-3 rounded-2xl border border-border/80 bg-card p-4 shadow-sm" aria-label="Profile details">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">About {name}</h2>
            <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {profileDetails.map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-xl bg-muted/35 px-3 py-2.5">
                  <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 break-words text-[12px] font-medium text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
        {(candidate.profileMode === "professional" || candidate.profileMode === "business" || candidate.professional || candidate.business || candidate.profession) ? (
          <div className="mb-3">
            <ProfileProfessionalShowcase profile={candidate} readOnly />
          </div>
        ) : null}
        {postsLoading ? (
          <p className="rounded-xl bg-muted/40 p-3 text-center text-xs text-muted-foreground" role="status">Loading public posts…</p>
        ) : null}
        {profilePosts.length > 0 ? (
          <div>
            <h2 className="text-sm font-bold text-foreground">Recent public posts</h2>
            <div className="mt-3 space-y-3">
              {profilePosts.slice(0, 3).map((post) => (
                <article key={post.id} className="rounded-2xl border border-border/80 bg-card p-3.5 text-sm text-muted-foreground shadow-sm">
                  <p>{post.content || (post.video ? "Shared a video" : post.pdf ? "Shared a document" : "Shared a post")}</p>
                  <div className="mt-1"><ContentTimestamp value={post.createdAt} prefix="Posted" /></div>
                  {Array.isArray(post.images) && post.images.length > 0 ? (
                    <p className="mt-1 text-[10px] font-semibold text-muted-foreground">{post.images.length} photo{post.images.length === 1 ? "" : "s"}</p>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        ) : null}
        {postsError ? <p className="mt-2 text-[11px] text-muted-foreground">{postsError}</p> : null}
        {stories.length > 0 && (
          <div className="mt-4 rounded-2xl border border-border/80 bg-card p-3.5">
            <h2 className="text-sm font-bold text-foreground">Stories</h2>
            <div className="mt-2 flex gap-2 overflow-x-auto">
              {stories.map((story) => (
                <article key={story.id} className="min-w-[8rem] rounded-2xl bg-primary/10 p-3 text-xs text-foreground">
                  {story.text || "Shared a story"}
                </article>
              ))}
            </div>
          </div>
        )}
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Follow · Connect · Match mean different things — use the actions above intentionally.
        </p>
      </div>
      <ProfileContentLibrary
        open={showContentLibrary}
        onClose={() => setShowContentLibrary(false)}
        profileId={candidate.id}
        profileName={name}
        profilePhotos={candidate.photos?.length ? candidate.photos : [candidate.photo].filter(Boolean)}
        coverPhoto={candidate.coverPhoto || null}
        profilePhotoHistory={candidate.profilePhotoHistory || []}
        coverPhotoHistory={candidate.coverPhotoHistory || []}
      />
    </section>
  )
}
