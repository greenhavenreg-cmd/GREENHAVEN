# RUN617 — Community & Messages Experience Refinement

Date: 2026-12-04
Base: RUN616 source archive, package version 0.338.236

## User reference review

The supplied screen recording demonstrates:
- WhatsApp group identity and group-information patterns: group name, membership count, voice chat, add/search members, notification controls, media visibility, starred messages, and a focused chat surface.
- Facebook Groups patterns: cover and identity, member count, invite action, content destinations (posts, photos, videos, events), a clear composer, feed ordering, and a consolidated group-management menu.

## External product research

Reviewed official product documentation:
- WhatsApp Communities: topic-based groups under a community, community-wide announcements, and separate focused discussions. https://faq.whatsapp.com/495856382464992
- WhatsApp announcements: a canonical announcements space for all members; members can reply/react and mute notifications. https://faq.whatsapp.com/582420703681043
- Facebook Groups: public/private/hidden visibility, admin/moderator roles, rules, scheduled posts, pinned announcements, and insights. https://business.facebook.com/business/learn/lessons/create-a-group
- Discord: default channels and onboarding questions that tailor roles/channels without overwhelming new members. https://support.discord.com/hc/en-us/articles/11074987197975
- Discord community servers: clear rules/onboarding, discovery, insights, moderation and channel types. https://support.discord.com/hc/en-us/articles/33023827550359
- Telegram groups: topic-based conversations, granular administrator rights, join requests, pinned messages, member tags and privacy options. https://telegram.org/faq
- Slack: channels keep related conversations/resources together, with header tabs for shared files and canvases. https://slack.com/help/articles/1500000019361

## Design decisions implemented

1. Reordered Community destinations to prioritize Posts, Chat and Members, followed by Announcements, Discussion, Events, Resources, About and role-gated Manage.
2. Made Community navigation wrap cleanly on mobile rather than relying on a narrow horizontal strip of small pills.
3. Increased the cover/identity hierarchy and typography, while preserving cover media and existing actions.
4. Removed explanatory UI copy that described the difference between Board and Chat as internal product terminology; destination labels now communicate the function.
5. Replaced directory warnings that exposed internal migration/durability terminology with concise user-facing explanations of limited search coverage and refresh behaviour.
6. Removed development-facing copy such as "not a demo toggle" and "governance durability" from the moderation interface. Replaced technical durability wording with plain status language.
7. Refined Messages inbox hierarchy and filter touch targets; removed an empty offline-banner wrapper that consumed vertical space while online.
8. Preserved existing chat, membership, moderation, attachment, notification and financial boundaries. No new capability is represented as implemented if it is not backed by existing actions.

## Source audit observations

- The active Community directory is `communities-screen.tsx`; the active Community detail experience is `premium-community-hub.tsx`. Together they cover discovery, joined/managed spaces, invitations, posts, announcements, discussion, chat, events, resources, members, About and moderator tools.
- `ChatScreen` is explicitly deprecated and has empty placeholder datasets; it is not the active Messages implementation and must not be used as the Community discovery surface.
- Active Messages is `message-screen.tsx`, with `message-components.tsx` for inbox/thread presentation.
- RUN616's canonical membership decision remains intact: Members-policy chat access follows active Community membership; Approval-policy access remains explicit.
- The RUN616 migration is still present and has not been applied by this source-only pass.

## Verification

- RUN617 visual-system checker: 10/10
- RUN616 chat membership automation checker: 12/12
- Community global-standard contract: 13/13
- RUN543 Community production contracts: 26/26
- RUN544 Community depth contracts: 37/37
- RUN545 messaging production contracts: 37/37
- Phase 5 messages and notifications: 19/19
- Phase 6 messaging inbox: 8/8
- Phase 4 identity/community/messaging: 32/32
- RUN556 profile/Community hardening: 20/20
- RUN557 profile/Community production hardening: 61/61
- RUN553 composer/Community second pass: 55/55
- RUN550 composer/Community hardening: 18/18
- Phase 2 visual cohesion: 13/13
- RUN540 Messages header density: 11/11
- RUN542 Community experience: 14/14
- RUN427 Community directory: 11/11
- RUN547 Discovery/Community second pass: 52/52
- RUN548 Discovery/Community build repair: 8/8
- Prebuild manifest dry-run: 579 checks discovered.

The focused scripts passed on this Node 22 environment except that RUN545 requires Node 24 and initially rejected the shared title class after the UI change. The shared `gh-type-title text-[15px]` token was restored, with responsive `sm:text-lg`; RUN545 then passed 37/37. A full Node 24 build was not run.

## Release boundary

Source-only changes. No GitHub push, Vercel deployment, Testnet migration application, Mainnet mutation, or live runtime certification was performed. Production remains NOT APPROVED pending operator Testnet receipt, migration application, and supported Node 24 runtime build.
