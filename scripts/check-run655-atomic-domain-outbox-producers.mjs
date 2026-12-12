import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (p) => fs.readFileSync(p, 'utf8')
const sql = read('supabase/migrations/20261207210000_run655_atomic_social_domain_outbox_producers.sql')
const domain = read('lib/server/outbox/social-domain-events.ts')
const worker = read('app/api/internal/matching/outbox-worker/route.ts')
const acceptance = read('supabase/tests/run655_atomic_outbox_acceptance.sql')
const concurrency = read('scripts/test-run655-outbox-concurrency.sh')
const enqueueBench = read('supabase/tests/run655_pgbench_enqueue_concurrently.sql')
const pkg = JSON.parse(read('package.json'))
const migrationNames = [
  'community.invitation.created','community.membership.approved','community.membership.removed',
  'chat.message.sent','chat.group.invited','chat.message.recalled',
  'wallet.ghc.transfer.completed','wallet.ghc.transfer.reversed','rewards.claim.completed',
  'membership.entitlement.activated','membership.entitlement.renewed',
  'payments.pi.intent.completed','payments.pi.intent.refunded',
]
const checks = [
  ['migration explicitly depends on RUN598 outbox primitives', sql.includes('RUN655_REQUIRES_RUN598_OUTBOX_PRIMITIVES') && sql.includes('gh_outbox_enqueue(text,text,text,jsonb,text,integer)')],
  ['producer helper enqueues in a SECURITY DEFINER database trigger transaction', /FUNCTION public\.gh_social_outbox_emit[\s\S]*?SECURITY DEFINER[\s\S]*?gh_outbox_enqueue\(/.test(sql)],
  ['producer helper builds trusted actor and recipient fields from row data', sql.includes("'recipientUserId', btrim(p_recipient_id)") && sql.includes("'actorUserId', btrim(p_actor_id)")],
  ['producer idempotency is stable per event, aggregate and recipient', sql.includes("'social-domain:' || p_event_type || ':' || md5(btrim(p_aggregate_id) || ':' || btrim(p_recipient_id))")],
  ['community invitation trigger is attached to authoritative invitation insert', sql.includes('AFTER INSERT ON public.gh_community_invitations') && sql.includes('NEW.invitee_user_id, NEW.invited_by')],
  ['community membership approval and removal derive from authoritative status transitions', sql.includes('AFTER INSERT OR UPDATE ON public.gh_community_members') && sql.includes("OLD.status = 'pending' AND NEW.status = 'active'") && sql.includes("OLD.status = 'active' AND NEW.status IN ('left','banned')")],
  ['community membership resource and event IDs are bounded and transaction-distinct', sql.includes("'community_membership:' || md5(NEW.community_id || ':' || NEW.gh_user_id || ':' || txid_current()::text)") && sql.includes("'membership:' || md5(NEW.community_id || ':' || NEW.gh_user_id)")],
  ['membership actor fallback is an explicit system principal, not a fabricated user', sql.includes("'system:community'")],
  ['trusted Community approval/removal/leave RPCs set transaction-local actor identity', ['gh_community_join_decide','gh_community_member_remove','gh_community_leave'].every((fn) => sql.includes(`FUNCTION public.${fn}`)) && (sql.match(/set_config\('gh\.actor_user_id'/g) || []).length >= 3],
  ['Community moderation retains community/member row locks, chat-grant revocation and moderation audit', sql.includes('FOR UPDATE;') && sql.includes('UPDATE public.gh_conversation_members SET left_at=coalesce(left_at,now())') && sql.includes('UPDATE public.gh_community_chat_requests') && sql.includes('INSERT INTO public.gh_community_moderation_log') && sql.includes('WHERE community_id=v_community.id AND gh_user_id=trim(p_actor_id) FOR UPDATE')],
  ['chat message event fans out only after sent state to active conversation members other than sender', sql.includes('AFTER INSERT OR UPDATE ON public.gh_messages') && sql.includes("NEW.status IN ('sent','delivered','read')") && sql.includes('cm.left_at IS NULL AND cm.gh_user_id <> NEW.sender_id')],
  ['chat group invite is emitted only for a new membership or reactivation', sql.includes("IF TG_OP = 'UPDATE' THEN") && sql.includes('IF OLD.left_at IS NULL THEN RETURN NEW; END IF;') && sql.includes('txid_current()::text')],
  ['group invitation producer is limited to group conversations', sql.includes("v_conversation.kind = 'group'") && sql.includes('trg_run655_group_member_added_outbox')],
  ['group invitation actor uses transaction context or system principal', sql.includes("'system:chat'") && sql.includes("current_setting('gh.actor_user_id', true)")],
  ['message recall emits only on transition to deleted and excludes expiry sweeps', sql.includes('OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL') && sql.includes("NEW.deleted_by,'') <> 'system:expiry'")],
  ['GHC transfer completion is derived only from posted wallet transfer-in ledger rows', sql.includes("NEW.kind = 'transfer_in' AND NEW.status = 'posted'") && sql.includes("NEW.source_event IN ('WALLET_TRANSFER','WALLET_TRANSFER_ORPHAN_COMPLETE')") && sql.includes("'wallet.ghc.transfer.completed'")],
  ['GHC transfer event carries committed ledger evidence and explicit GHC asset', sql.includes("'asset','GHC','ledgerStatus','committed'") && sql.includes("'verifiedTransactionId',NEW.id::text")],
  ['GHC reversal event requires a wallet transfer reversal ledger row with counterparty', sql.includes("NEW.kind = 'reversed' AND NEW.status IN ('posted','reversed')") && sql.includes("NEW.source_event IN ('WALLET_REVERSAL','WALLET_TRANSFER_REVERSAL')") && sql.includes("'wallet.ghc.transfer.reversed'")],
  ['reward claims emit only from posted earned claim ledger rows, not every reward earning', sql.includes("NEW.kind = 'earned' AND NEW.status = 'posted'") && sql.includes("v_source LIKE '%CLAIM%' OR upper(coalesce(NEW.metadata->>'claimKind','')) LIKE '%CLAIM%'") && !sql.includes("v_source LIKE '%REWARD%'")],
  ['reward claim payload carries committed ledger proof and GHC asset', sql.includes("'ledgerStatus','committed'") && sql.includes("'transactionId',NEW.id::text,'asset','GHC'")],
  ['membership activation requires active non-free unexpired entitlement', sql.includes("NEW.active IS NOT TRUE OR NEW.tier NOT IN ('vip','vvip')") && sql.includes('NEW.expires_at <= now()')],
  ['membership renewal is emitted only when expiry increases', sql.includes('NEW.expires_at > coalesce(OLD.expires_at')],
  ['Pi membership evidence is joined to the same-user completed provider-backed PI intent', sql.includes("i.status IN ('COMPLETED','FULFILLED')") && sql.includes("i.user_id=NEW.user_id") && sql.includes("lower(i.provider)='pi' AND upper(i.currency)='PI'")],
  ['GHC membership evidence is joined to the committed PREMIUM_PURCHASE ledger row', sql.includes("t.status='posted' AND t.kind IN ('purchased','spent')") && sql.includes("t.source_event='PREMIUM_PURCHASE'")],
  ['unknown membership sources are not silently classified as complimentary', sql.includes("WHEN lower(coalesce(NEW.source,'')) IN ('comp','admin') THEN 'comp'") && sql.includes('IF v_provider IS NULL THEN RETURN NEW; END IF;')],
  ['membership events do not grant entitlements or move funds', !/UPDATE public\.ghc_membership_entitlements|INSERT INTO public\.ghc_transactions/.test(sql)],
  ['Pi payment producer emits only completed/refunded state transitions', sql.includes("NEW.status IN ('COMPLETED','FULFILLED')") && sql.includes("NEW.status='REFUNDED'") && sql.includes('OLD.status IS DISTINCT FROM NEW.status')],
  ['Pi payment event requires PI provider, currency, provider verification ID and durable completion/refund timestamps', sql.includes("lower(coalesce(NEW.provider,'')) <> 'pi' OR upper(coalesce(NEW.currency,'')) <> 'PI'") && sql.includes('coalesce(nullif(NEW.provider_payment_id') && sql.includes('NEW.refunded_at IS NULL') && sql.includes('coalesce(NEW.completed_at,NEW.fulfilled_at) IS NULL')],
  ['no client-supplied amount is copied into event payload', !/jsonb_build_object\([^)]*amount/i.test(sql)],
  ['all 13 producer event names are consumed by the strict allowlist', migrationNames.every((name) => sql.includes(name) && domain.includes(`"${name}"`))],
  ['all producer trigger entrypoints are revoked from client roles', (sql.match(/REVOKE ALL ON FUNCTION public\.gh_outbox_on_/g) || []).length === 9],
  ['one shared worker registry continues to handle social and matching events', worker.includes('matching.signal.recorded') && worker.includes('community.invitation.created') && worker.includes('payments.pi.intent.refunded')],
  ['notification persistence RPC and table constraint accept community_invite and community_join', sql.includes("'community_invite','community_join'") && sql.includes("v_type NOT IN (") && sql.includes('GRANT EXECUTE ON FUNCTION public.gh_social_notification_create') && sql.includes('ON CONFLICT (recipient_user_id,dedupe_key) DO NOTHING')],
  ['outbox invitation and group-invite notifications reuse legacy dedupe keys', domain.includes('community-invite:${normalized.resourceId}:${normalized.recipientUserId}') && domain.includes('messaging-group-invite:${normalized.resourceId}:${normalized.recipientUserId}')],
  ['database acceptance and concurrency harnesses require explicit disposable-database confirmation', acceptance.includes('RUN655_DISPOSABLE_CONFIRM') && concurrency.includes('RUN655_DISPOSABLE_CONFIRM=YES') && concurrency.includes('RUN655_TEST_DATABASE_URL')],
  ['RUN547 remains documented as accepted baseline', read('docs/SOURCE_OF_TRUTH.md').includes('RUN547')],
  ['release version is advanced to RUN656', pkg.version === JSON.parse(read('config/release-parity.json')).productVersion && JSON.parse(read('package-lock.json')).version === pkg.version && read('lib/app-release.ts').includes(`APP_RELEASE_VERSION = \"${pkg.version}\"` )],
  ['new producer check is wired into prebuild and pretypecheck', pkg.scripts['prebuild:checks'].includes('check-run655-atomic-domain-outbox-producers.mjs') && pkg.scripts.pretypecheck.includes('check-run655-atomic-domain-outbox-producers.mjs')],
  ['new producer check is wired into static verification', pkg.scripts['verify:static'].includes('check-run655-atomic-domain-outbox-producers.mjs')],
  ['database acceptance covers all 13 event types and domain-trigger rollback', acceptance.includes('IF v_types <> 13') && acceptance.includes('RUN655_DOMAIN_AND_EVENT_DID_NOT_ROLL_BACK_TOGETHER') && acceptance.includes('RUN655_COMMUNITY_INVITE_NOTIFICATION_TYPE_REJECTED') && acceptance.includes('RUN655_COMMUNITY_JOIN_NOTIFICATION_TYPE_REJECTED') && acceptance.includes('RUN655_COMMUNITY_INVITE_NOTIFICATION_DEDUPE_FAILED')],
  ['database fixtures cover GHC and PI membership proof plus wrong-owner and unverified rejection', acceptance.includes('PREMIUM_PURCHASE') && acceptance.includes('run655-pi-membership-intent') && acceptance.includes('run655-pi-wrong-owner-ref') && acceptance.includes('run655-unverified-membership')],
  ['database fixtures verify sending-to-sent and duplicate delivery-state transitions enqueue once', acceptance.includes("'sending'") && acceptance.includes("SET status='delivered'") && acceptance.includes('RUN655_MESSAGE_SENT_TRANSITION_EMITTED_MORE_THAN_ONCE')],
  ['database fixtures reject non-wallet transfers and non-claim reward credits', acceptance.includes('run655-non-transfer-ref') && acceptance.includes('run655-non-claim-reward-ref')],
  ['database acceptance exercises lease reclaim, retry, dead-letter replay and acknowledgement', ['RUN655_EXPIRED_LEASE_NOT_RECOVERED','RUN655_RETRY_ACK_FAILED','RUN655_DEADLETTER_RESULT_','RUN655_REPLAY_ACK_FAILED'].every((token) => acceptance.includes(token))],
  ['concurrent enqueue harness verifies 64 concurrent calls dedupe to one event', enqueueBench.includes('gh_outbox_enqueue') && enqueueBench.includes('gh_social_notification_create') && concurrency.includes('64:1') && concurrency.includes('NOTIFICATION_DEDUPE')],
  ['concurrent notification RPC calls converge on one durable notification ID', enqueueBench.includes("'community_invite'") && enqueueBench.includes('gh_social_notification_create') && concurrency.includes('notification_results') && concurrency.includes('64 notification RPC calls -> 1 notification')],
  ['concurrent worker harness verifies 500 unique claims without duplicate leases', concurrency.includes('500:0') && concurrency.includes('pgbench')],
  ['concurrency harness requires explicit disposable database confirmation', concurrency.includes('RUN655_TEST_DISPOSABLE_DB') && concurrency.includes('RUN655_DISPOSABLE_CONFIRM')],
]
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); assert.ok(ok, name) }
console.log(`RUN655 atomic domain outbox checks: ${checks.length}/${checks.length} passed`)
