#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const migration = read('supabase/migrations/20261204120000_run616_community_chat_membership_automation.sql')
const hub = read('components/ghc/premium-community-hub.tsx')
const api = read('app/api/communities/[id]/chat/route.ts')
const store = read('lib/server/messaging/message-store.ts')
const checks = [
 ['membership sync is SECURITY DEFINER with pinned search_path', /SECURITY DEFINER SET search_path = pg_catalog, public/.test(migration)],
 ['trigger is installed for membership inserts and updates', /AFTER INSERT OR UPDATE ON public\.gh_community_members/.test(migration)],
 ['Members policy automatically grants active members chat', /v_community\.chat_privacy = 'members'/.test(migration) && /INSERT INTO public\.gh_conversation_members/.test(migration)],
 ['Approval policy preserves explicit opt-in for ordinary members', /v_community\.chat_privacy = 'members' OR v_community\.created_by = v_uid/.test(migration)],
 ['new Members-policy chats backfill existing active members', /IF v_priv = 'members' THEN[\s\S]*?m\.status = 'active'/.test(migration)],
 ['existing Members-policy chats are backfilled by migration', /Backfill current active members/.test(migration)],
 ['inactive membership revokes conversation access', /ELSIF NEW\.status <> 'active' THEN[\s\S]*?left_at = COALESCE/.test(migration)],
 ['owner is always enrolled in created Community Chat', /VALUES\(c\.id, trim\(p_owner_id\), 'owner', NULL\)/.test(migration)],
 ['client cannot provision arbitrary conversation membership', !/apiEnsureConversationMember/.test(hub) && !/ensure-member/.test(api)],
 ['message writes remain membership-checked and cannot self-enroll', /isMember\(cid, uid\)/.test(store) && !/INSERT INTO public\.gh_conversation_members/.test(store)],
 ['Members-policy UI no longer asks for a second chat join', !/Join community chat/.test(hub) && !/>Join chat</.test(hub)],
 ['Approval-policy UI retains request and owner review path', /Request chat access/.test(hub) && /gh_community_chat_join/.test(api)],
]
for (const [label, ok] of checks) { assert.ok(ok, label); console.log(`PASS ${label}`) }
console.log(`RUN616 Community Chat membership automation: ${checks.length}/${checks.length} passed`)
