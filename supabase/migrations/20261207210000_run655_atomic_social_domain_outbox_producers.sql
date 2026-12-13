-- RUN655: atomic producer coverage for the 13 social / financial domain events.
-- REVIEW_REQUIRED: apply only after disposable PostgreSQL concurrency acceptance.
-- Every producer below is an AFTER trigger on the authoritative row. PostgreSQL
-- executes trigger work in the same transaction as the row mutation: rollback
-- removes both the domain change and its outbox event.

DO $$
BEGIN
  IF to_regclass('public.gh_domain_outbox') IS NULL
     OR to_regprocedure('public.gh_outbox_enqueue(text,text,text,jsonb,text,integer)') IS NULL THEN
    RAISE EXCEPTION 'RUN655_REQUIRES_RUN598_OUTBOX_PRIMITIVES';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.gh_social_outbox_emit(
  p_aggregate_type text,
  p_aggregate_id text,
  p_event_type text,
  p_recipient_id text,
  p_actor_id text,
  p_resource_field text,
  p_resource_id text,
  p_extra jsonb DEFAULT '{}'::jsonb
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE v_payload jsonb;
BEGIN
  IF NOT (
    (p_event_type='community.invitation.created' AND p_aggregate_type='community_invitation') OR
    (p_event_type IN ('community.membership.approved','community.membership.removed') AND p_aggregate_type='community_membership') OR
    (p_event_type IN ('chat.message.sent','chat.message.recalled') AND p_aggregate_type='conversation_message') OR
    (p_event_type='chat.group.invited' AND p_aggregate_type='conversation') OR
    (p_event_type IN ('wallet.ghc.transfer.completed','wallet.ghc.transfer.reversed') AND p_aggregate_type='ghc_transfer') OR
    (p_event_type='rewards.claim.completed' AND p_aggregate_type='reward_claim') OR
    (p_event_type IN ('membership.entitlement.activated','membership.entitlement.renewed') AND p_aggregate_type='membership_entitlement') OR
    (p_event_type IN ('payments.pi.intent.completed','payments.pi.intent.refunded') AND p_aggregate_type='pi_payment_intent')
  ) THEN
    RAISE EXCEPTION 'SOCIAL_OUTBOX_EVENT_NOT_ALLOWLISTED' USING ERRCODE='22023';
  END IF;
  IF nullif(btrim(p_aggregate_type),'') IS NULL
     OR nullif(btrim(p_aggregate_id),'') IS NULL
     OR nullif(btrim(p_event_type),'') IS NULL
     OR nullif(btrim(p_recipient_id),'') IS NULL
     OR nullif(btrim(p_actor_id),'') IS NULL
     OR nullif(btrim(p_resource_field),'') IS NULL
     OR nullif(btrim(p_resource_id),'') IS NULL
     OR jsonb_typeof(coalesce(p_extra, '{}'::jsonb)) <> 'object'
     OR length(btrim(p_aggregate_id)) > 160
     OR length(btrim(p_recipient_id)) > 256
     OR length(btrim(p_actor_id)) > 256
     OR length(btrim(p_resource_id)) > 160
     OR p_recipient_id = p_actor_id THEN
    RETURN;
  END IF;
  v_payload := jsonb_build_object(
    'recipientUserId', btrim(p_recipient_id),
    'actorUserId', btrim(p_actor_id),
    p_resource_field, btrim(p_resource_id)
  ) || coalesce(p_extra, '{}'::jsonb);
  PERFORM public.gh_outbox_enqueue(
    p_aggregate_type,
    btrim(p_aggregate_id),
    p_event_type,
    v_payload,
    'social-domain:' || p_event_type || ':' || md5(btrim(p_aggregate_id) || ':' || btrim(p_recipient_id)),
    12
  );
END;
$$;
REVOKE ALL ON FUNCTION public.gh_social_outbox_emit(text,text,text,text,text,text,text,jsonb) FROM PUBLIC, anon, authenticated, service_role;

-- 1. Community invitations: the invitation row itself is canonical for actor and recipient.
CREATE OR REPLACE FUNCTION public.gh_outbox_on_community_invitation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
BEGIN
  IF NEW.status = 'pending' THEN
    PERFORM public.gh_social_outbox_emit(
      'community_invitation', NEW.id, 'community.invitation.created',
      NEW.invitee_user_id, NEW.invited_by, 'invitationId', NEW.id,
      jsonb_build_object('communityId', NEW.community_id)
    );
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_run655_community_invitation_outbox ON public.gh_community_invitations;
CREATE TRIGGER trg_run655_community_invitation_outbox
AFTER INSERT ON public.gh_community_invitations
FOR EACH ROW EXECUTE FUNCTION public.gh_outbox_on_community_invitation();

-- 2-3. Community membership transitions. Actor is the transaction-local actor
-- set by a trusted RPC when available; otherwise use a system principal rather
-- than inventing a human approver.
CREATE OR REPLACE FUNCTION public.gh_outbox_on_community_membership()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE v_actor text; v_event text;
BEGIN
  v_actor := coalesce(nullif(current_setting('gh.actor_user_id', true), ''), 'system:community');
  IF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'pending' AND NEW.status = 'active' THEN
      v_event := 'community.membership.approved';
    ELSIF OLD.status = 'active' AND NEW.status IN ('left','banned') THEN
      v_event := 'community.membership.removed';
    END IF;
  END IF;
  IF v_event IS NOT NULL THEN
    PERFORM public.gh_social_outbox_emit(
      'community_membership', 'community_membership:' || md5(NEW.community_id || ':' || NEW.gh_user_id || ':' || txid_current()::text),
      v_event, NEW.gh_user_id, v_actor, 'membershipId',
      'membership:' || md5(NEW.community_id || ':' || NEW.gh_user_id),
      jsonb_build_object('communityId', NEW.community_id, 'membershipStatus', NEW.status)
    );
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_run655_community_membership_outbox ON public.gh_community_members;
CREATE TRIGGER trg_run655_community_membership_outbox
AFTER INSERT OR UPDATE ON public.gh_community_members
FOR EACH ROW EXECUTE FUNCTION public.gh_outbox_on_community_membership();

-- 4. GH Chat message sent: fan out one immutable event per other active member.
CREATE OR REPLACE FUNCTION public.gh_outbox_on_chat_message_sent()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE v_member record; v_emit boolean := false;
BEGIN
  IF NEW.status IN ('sent','delivered','read') AND NEW.deleted_at IS NULL THEN
    IF TG_OP = 'INSERT' THEN
      v_emit := true;
    ELSIF OLD.status NOT IN ('sent','delivered','read') THEN
      v_emit := true;
    END IF;
  END IF;
  IF v_emit THEN
    FOR v_member IN
      SELECT cm.gh_user_id
      FROM public.gh_conversation_members cm
      WHERE cm.conversation_id = NEW.conversation_id
        AND cm.left_at IS NULL AND cm.gh_user_id <> NEW.sender_id
    LOOP
      PERFORM public.gh_social_outbox_emit(
        'conversation_message', NEW.id, 'chat.message.sent',
        v_member.gh_user_id, NEW.sender_id, 'messageId', NEW.id,
        jsonb_build_object('conversationId', NEW.conversation_id)
      );
    END LOOP;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_run655_chat_message_sent_outbox ON public.gh_messages;
CREATE TRIGGER trg_run655_chat_message_sent_outbox
AFTER INSERT OR UPDATE ON public.gh_messages
FOR EACH ROW EXECUTE FUNCTION public.gh_outbox_on_chat_message_sent();

-- 5. Group invitations: a newly active member in a group conversation is the
-- invitee. Actor identity uses trusted transaction context or an explicit system principal.
CREATE OR REPLACE FUNCTION public.gh_outbox_on_group_member_added()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE v_conversation public.gh_conversations%ROWTYPE;
BEGIN
  IF NEW.left_at IS NOT NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN
    IF OLD.left_at IS NULL THEN RETURN NEW; END IF;
  END IF;
  SELECT * INTO v_conversation FROM public.gh_conversations
  WHERE id = NEW.conversation_id;
  IF FOUND AND v_conversation.kind = 'group'
     AND NEW.gh_user_id <> v_conversation.created_by THEN
    PERFORM public.gh_social_outbox_emit(
      'conversation', 'conversation_membership:' || md5(v_conversation.id || ':' || NEW.gh_user_id || ':' || txid_current()::text), 'chat.group.invited',
      NEW.gh_user_id, coalesce(nullif(current_setting('gh.actor_user_id', true), ''), 'system:chat'), 'conversationId', v_conversation.id,
      jsonb_build_object('conversationKind', v_conversation.kind)
    );
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_run655_group_member_added_outbox ON public.gh_conversation_members;
CREATE TRIGGER trg_run655_group_member_added_outbox
AFTER INSERT OR UPDATE ON public.gh_conversation_members
FOR EACH ROW EXECUTE FUNCTION public.gh_outbox_on_group_member_added();

-- 6. Message recall: deleted_by is the authoritative actor. Expiry/system
-- deletions are not surfaced as user-initiated recalls.
CREATE OR REPLACE FUNCTION public.gh_outbox_on_chat_message_recalled()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE v_member record;
BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL
     AND coalesce(NEW.deleted_by,'') <> 'system:expiry'
     AND coalesce(NEW.deleted_by,'') <> '' THEN
    FOR v_member IN
      SELECT cm.gh_user_id FROM public.gh_conversation_members cm
      WHERE cm.conversation_id = NEW.conversation_id
        AND cm.left_at IS NULL AND cm.gh_user_id <> NEW.deleted_by
    LOOP
      PERFORM public.gh_social_outbox_emit(
        'conversation_message', NEW.id, 'chat.message.recalled',
        v_member.gh_user_id, NEW.deleted_by, 'messageId', NEW.id,
        jsonb_build_object('conversationId', NEW.conversation_id)
      );
    END LOOP;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_run655_chat_message_recalled_outbox ON public.gh_messages;
CREATE TRIGGER trg_run655_chat_message_recalled_outbox
AFTER UPDATE OF deleted_at, deleted_by ON public.gh_messages
FOR EACH ROW EXECUTE FUNCTION public.gh_outbox_on_chat_message_recalled();

-- 7-8. GHC transfer completion/reversal: ledger rows are the only proof source.
CREATE OR REPLACE FUNCTION public.gh_outbox_on_ghc_ledger_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE v_event text; v_actor text; v_reference text;
BEGIN
  v_reference := NEW.reference_id;
  IF NEW.kind = 'transfer_in' AND NEW.status = 'posted' AND v_reference IS NOT NULL
     AND NEW.counterparty_id IS NOT NULL
     AND NEW.source_event IN ('WALLET_TRANSFER','WALLET_TRANSFER_ORPHAN_COMPLETE') THEN
    PERFORM public.gh_social_outbox_emit(
      'ghc_transfer', v_reference, 'wallet.ghc.transfer.completed',
      NEW.user_id, NEW.counterparty_id, 'referenceId', v_reference,
      jsonb_build_object('asset','GHC','ledgerStatus','committed',
        'verifiedTransactionId',NEW.id::text,'referenceId',v_reference)
    );
  ELSIF NEW.kind = 'reversed' AND NEW.status IN ('posted','reversed') AND v_reference IS NOT NULL
     AND NEW.counterparty_id IS NOT NULL
     AND NEW.source_event IN ('WALLET_REVERSAL','WALLET_TRANSFER_REVERSAL') THEN
    v_actor := 'system:ledger';
    PERFORM public.gh_social_outbox_emit(
      'ghc_transfer', v_reference, 'wallet.ghc.transfer.reversed',
      NEW.user_id, v_actor, 'referenceId', v_reference,
      jsonb_build_object('asset','GHC','ledgerStatus','committed',
        'verifiedTransactionId',NEW.id::text,'referenceId',v_reference)
    );
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_run655_ghc_ledger_outbox ON public.ghc_transactions;
CREATE TRIGGER trg_run655_ghc_ledger_outbox
AFTER INSERT OR UPDATE ON public.ghc_transactions
FOR EACH ROW EXECUTE FUNCTION public.gh_outbox_on_ghc_ledger_event();

-- 9. Reward claims: only posted reward/claim ledger rows emit. Pending daily
-- claims do not notify until the redemption transaction is actually committed.
CREATE OR REPLACE FUNCTION public.gh_outbox_on_reward_claim()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE v_source text;
BEGIN
  v_source := upper(coalesce(NEW.source_event,''));
  IF NEW.kind = 'earned' AND NEW.status = 'posted'
     AND (v_source LIKE '%CLAIM%' OR upper(coalesce(NEW.metadata->>'claimKind','')) LIKE '%CLAIM%') THEN
    PERFORM public.gh_social_outbox_emit(
      'reward_claim', NEW.id::text, 'rewards.claim.completed',
      NEW.user_id, 'system:rewards', 'transactionId', NEW.id::text,
      jsonb_build_object('ledgerStatus','committed','verifiedTransactionId',NEW.id::text,
        'transactionId',NEW.id::text,'asset','GHC')
    );
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_run655_reward_claim_outbox ON public.ghc_transactions;
CREATE TRIGGER trg_run655_reward_claim_outbox
AFTER INSERT OR UPDATE ON public.ghc_transactions
FOR EACH ROW EXECUTE FUNCTION public.gh_outbox_on_reward_claim();

-- 10-11. Membership lifecycle: active entitlement changes only. Financial proof
-- is joined from the verified Pi intent or committed GHC purchase ledger row.
CREATE OR REPLACE FUNCTION public.gh_outbox_on_membership_entitlement()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE v_event text; v_provider text; v_payment_status text; v_provider_id text;
        v_ledger_id text; v_entitlement_id text; v_purchase_ref text;
BEGIN
  IF NEW.active IS NOT TRUE OR NEW.tier NOT IN ('vip','vvip')
     OR (NEW.expires_at IS NOT NULL AND NEW.expires_at <= now()) THEN RETURN NEW; END IF;
  IF TG_OP='INSERT' THEN
    v_event := 'membership.entitlement.activated';
  ELSIF OLD.active IS DISTINCT FROM NEW.active AND NEW.active THEN
    v_event := 'membership.entitlement.activated';
  ELSIF NEW.expires_at IS DISTINCT FROM OLD.expires_at
        AND NEW.expires_at > coalesce(OLD.expires_at,'-infinity'::timestamptz) THEN
    v_event := 'membership.entitlement.renewed';
  ELSE
    RETURN NEW;
  END IF;
  v_entitlement_id := 'membership:' || md5(NEW.user_id);
  v_purchase_ref := coalesce(NEW.purchase_ref, NEW.payment_intent_id, v_entitlement_id);
  v_provider := CASE
    WHEN NEW.payment_intent_id IS NOT NULL OR lower(coalesce(NEW.source,'')) IN ('pi','pi_payment','pi_membership') THEN 'pi'
    WHEN lower(coalesce(NEW.source,'')) = 'ghc' THEN 'ghc'
    WHEN lower(coalesce(NEW.source,'')) IN ('comp','admin') THEN 'comp'
    ELSE NULL END;
  IF v_provider IS NULL THEN RETURN NEW; END IF;
  IF v_provider='pi' THEN
    SELECT CASE WHEN i.status IN ('COMPLETED','FULFILLED') THEN 'completed' ELSE lower(i.status) END,
           coalesce(i.provider_payment_id,i.txid)
      INTO v_payment_status,v_provider_id
    FROM public.ghc_payment_intents i
    WHERE i.id=NEW.payment_intent_id AND i.user_id=NEW.user_id
      AND lower(i.provider)='pi' AND upper(i.currency)='PI'
      AND i.status IN ('COMPLETED','FULFILLED')
      AND coalesce(i.completed_at,i.fulfilled_at) IS NOT NULL;
    IF v_payment_status IS DISTINCT FROM 'completed' OR nullif(v_provider_id,'') IS NULL THEN RETURN NEW; END IF;
  ELSIF v_provider='ghc' THEN
    SELECT t.id::text INTO v_ledger_id
    FROM public.ghc_transactions t
    WHERE t.reference_id=v_purchase_ref AND t.user_id=NEW.user_id
      AND t.status='posted' AND t.kind IN ('purchased','spent')
      AND t.source_event='PREMIUM_PURCHASE'
    ORDER BY t.created_at DESC LIMIT 1;
    IF v_ledger_id IS NULL THEN RETURN NEW; END IF;
  END IF;
  PERFORM public.gh_social_outbox_emit(
    'membership_entitlement', 'membership_entitlement:' || md5(v_entitlement_id || ':' || coalesce(NEW.purchase_ref, NEW.payment_intent_id, NEW.expires_at::text, 'initial') || ':' || txid_current()::text), v_event,
    NEW.user_id, 'system:membership', 'entitlementId', v_entitlement_id,
    jsonb_build_object('entitlementStatus','active','purchaseReference',v_purchase_ref,
      'paymentProvider',v_provider,
      'paymentStatus',CASE WHEN v_provider='pi' THEN 'completed' ELSE NULL END,
      'providerVerificationId',v_provider_id,
      'ledgerStatus',CASE WHEN v_provider='ghc' THEN 'committed' ELSE NULL END,
      'verifiedTransactionId',v_ledger_id)
  );
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_run655_membership_entitlement_outbox ON public.ghc_membership_entitlements;
CREATE TRIGGER trg_run655_membership_entitlement_outbox
AFTER INSERT OR UPDATE
ON public.ghc_membership_entitlements
FOR EACH ROW EXECUTE FUNCTION public.gh_outbox_on_membership_entitlement();

-- 12-13. Pi payment lifecycle: emit only on a state transition backed by the
-- canonical Pi provider payment ID (or transaction ID) on the durable intent.
CREATE OR REPLACE FUNCTION public.gh_outbox_on_pi_payment_intent()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE v_event text; v_status text; v_verification text;
BEGIN
  IF lower(coalesce(NEW.provider,'')) <> 'pi' OR upper(coalesce(NEW.currency,'')) <> 'PI' THEN RETURN NEW; END IF;
  IF TG_OP='INSERT' THEN
    IF NEW.status IN ('COMPLETED','FULFILLED') THEN v_event := 'payments.pi.intent.completed';
    ELSIF NEW.status='REFUNDED' THEN v_event := 'payments.pi.intent.refunded'; END IF;
  ELSE
    IF NEW.status IN ('COMPLETED','FULFILLED') AND (OLD.status IS DISTINCT FROM NEW.status OR OLD.provider IS DISTINCT FROM NEW.provider OR OLD.currency IS DISTINCT FROM NEW.currency OR OLD.provider_payment_id IS DISTINCT FROM NEW.provider_payment_id OR OLD.txid IS DISTINCT FROM NEW.txid OR OLD.completed_at IS DISTINCT FROM NEW.completed_at OR OLD.fulfilled_at IS DISTINCT FROM NEW.fulfilled_at) THEN v_event := 'payments.pi.intent.completed';
    ELSIF NEW.status='REFUNDED' AND (OLD.status IS DISTINCT FROM NEW.status OR OLD.provider IS DISTINCT FROM NEW.provider OR OLD.currency IS DISTINCT FROM NEW.currency OR OLD.provider_payment_id IS DISTINCT FROM NEW.provider_payment_id OR OLD.txid IS DISTINCT FROM NEW.txid OR OLD.refunded_at IS DISTINCT FROM NEW.refunded_at) THEN v_event := 'payments.pi.intent.refunded'; END IF;
  END IF;
  IF v_event IS NULL THEN RETURN NEW; END IF;
  v_status := CASE WHEN v_event='payments.pi.intent.refunded' THEN 'refunded' ELSE 'completed' END;
  v_verification := coalesce(nullif(NEW.provider_payment_id,''),nullif(NEW.txid,''));
  IF v_verification IS NULL THEN RETURN NEW; END IF;
  IF v_event='payments.pi.intent.completed' AND coalesce(NEW.completed_at,NEW.fulfilled_at) IS NULL THEN RETURN NEW; END IF;
  IF v_event='payments.pi.intent.refunded' AND NEW.refunded_at IS NULL THEN RETURN NEW; END IF;
  PERFORM public.gh_social_outbox_emit(
    'pi_payment_intent', NEW.id, v_event,
    NEW.user_id, 'system:pi', 'paymentIntentId', NEW.id,
    jsonb_build_object('paymentStatus',v_status,'providerVerificationId',v_verification,
      'paymentIntentId',NEW.id,'provider','pi','currency','PI')
  );
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_run655_pi_payment_intent_outbox ON public.ghc_payment_intents;
CREATE TRIGGER trg_run655_pi_payment_intent_outbox
AFTER INSERT OR UPDATE ON public.ghc_payment_intents
FOR EACH ROW EXECUTE FUNCTION public.gh_outbox_on_pi_payment_intent();

-- The social-notification RPC and table constraint predate Community/Chat invite
-- event families. Extend both atomically so the shared outbox consumer can persist
-- these types instead of retrying/dead-lettering otherwise-valid events.
ALTER TABLE public.gh_social_notifications
  DROP CONSTRAINT IF EXISTS gh_social_notifications_notification_type_check;
ALTER TABLE public.gh_social_notifications
  ADD CONSTRAINT gh_social_notifications_notification_type_check
  CHECK (notification_type IN (
    'follow','post_created','post_like','post_comment','comment_reply',
    'curation','mention','share','reputation_level_up','system',
    'community_invite','community_join'
  ));

CREATE OR REPLACE FUNCTION public.gh_social_notification_create(
  p_recipient_id text,
  p_actor_id text,
  p_type text,
  p_entity_type text,
  p_entity_id text,
  p_title text,
  p_body text,
  p_dedupe_key text,
  p_metadata jsonb DEFAULT '{}'::jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE
  v_id text;
  v_type text := lower(trim(coalesce(p_type,'')));
  v_entity text := lower(trim(coalesce(p_entity_type,'none')));
  v_recipient text := trim(coalesce(p_recipient_id,''));
  v_actor text := nullif(trim(coalesce(p_actor_id,'')),'');
  v_dedupe text := trim(coalesce(p_dedupe_key,''));
  v_existing text;
BEGIN
  IF v_recipient='' OR v_dedupe='' THEN
    RETURN jsonb_build_object('ok',false,'error','REQUIRED');
  END IF;
  IF v_actor IS NOT NULL AND v_actor=v_recipient
     AND v_type NOT IN ('reputation_level_up','system') THEN
    RETURN jsonb_build_object('ok',true,'skipped',true,'reason','SELF');
  END IF;
  IF v_type NOT IN (
    'follow','post_created','post_like','post_comment','comment_reply',
    'curation','mention','share','reputation_level_up','system',
    'community_invite','community_join'
  ) THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_TYPE');
  END IF;
  IF v_entity NOT IN ('none','user','post','comment') THEN v_entity:='none'; END IF;
  IF v_actor IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.ghc_user_blocks b
    WHERE (b.blocker_id=v_recipient AND b.blocked_id=v_actor)
       OR (b.blocker_id=v_actor AND b.blocked_id=v_recipient)
  ) THEN
    RETURN jsonb_build_object('ok',true,'skipped',true,'reason','BLOCKED');
  END IF;
  SELECT id INTO v_existing FROM public.gh_social_notifications
  WHERE recipient_user_id=v_recipient AND dedupe_key=v_dedupe LIMIT 1;
  IF v_existing IS NOT NULL THEN
    RETURN jsonb_build_object('ok',true,'duplicate',true,'id',v_existing);
  END IF;
  v_id:='snotif_' || replace(gen_random_uuid()::text,'-','');
  INSERT INTO public.gh_social_notifications(
    id,recipient_user_id,actor_user_id,notification_type,
    entity_type,entity_id,title,body,metadata,dedupe_key
  ) VALUES (
    v_id,v_recipient,v_actor,v_type,v_entity,
    nullif(trim(coalesce(p_entity_id,'')),''),
    coalesce(left(trim(coalesce(p_title,'')),200),''),
    coalesce(left(trim(coalesce(p_body,'')),500),''),
    coalesce(p_metadata,'{}'::jsonb),v_dedupe
  ) ON CONFLICT (recipient_user_id,dedupe_key) DO NOTHING
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN
    SELECT id INTO v_existing FROM public.gh_social_notifications
    WHERE recipient_user_id=v_recipient AND dedupe_key=v_dedupe LIMIT 1;
    RETURN jsonb_build_object('ok',true,'duplicate',true,'id',v_existing);
  END IF;
  RETURN jsonb_build_object('ok',true,'id',v_id,'duplicate',false);
END; $$;
REVOKE ALL ON FUNCTION public.gh_social_notification_create(text,text,text,text,text,text,text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_social_notification_create(text,text,text,text,text,text,text,text,jsonb) TO service_role;

-- All trigger entrypoints are internal. The trigger functions run as their owner;
-- callers cannot invoke them directly through PostgREST.
REVOKE ALL ON FUNCTION public.gh_outbox_on_community_invitation() FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.gh_outbox_on_community_membership() FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.gh_outbox_on_chat_message_sent() FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.gh_outbox_on_group_member_added() FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.gh_outbox_on_chat_message_recalled() FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.gh_outbox_on_ghc_ledger_event() FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.gh_outbox_on_reward_claim() FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.gh_outbox_on_membership_entitlement() FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.gh_outbox_on_pi_payment_intent() FROM PUBLIC,anon,authenticated,service_role;

COMMENT ON FUNCTION public.gh_social_outbox_emit(text,text,text,text,text,text,text,jsonb)
IS 'RUN655 internal event emitter. Called only from same-transaction domain triggers; payloads carry IDs and verification evidence, never financial amounts.';

-- Trusted Community RPCs propagate their authenticated actor into the trigger
-- transaction so approval/removal notifications retain the actual moderator.
CREATE OR REPLACE FUNCTION public.gh_community_join_decide(
  p_community_id text, p_actor_id text, p_applicant_id text, p_approve boolean
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE v_community public.gh_communities%ROWTYPE; v_actor_role text; v_actor_status text; v_applicant_status text;
BEGIN
  IF p_actor_id = p_applicant_id THEN RETURN jsonb_build_object('ok',false,'error','SELF_DECIDE'); END IF;
  -- Preserve the canonical Community -> membership lock order.
  SELECT * INTO v_community FROM public.gh_communities
  WHERE id=trim(p_community_id) AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  SELECT role,status INTO v_actor_role,v_actor_status FROM public.gh_community_members
  WHERE community_id=v_community.id AND gh_user_id=trim(p_actor_id) FOR UPDATE;
  IF NOT FOUND OR v_actor_status<>'active' OR v_actor_role NOT IN ('owner','admin','moderator') THEN
    RETURN jsonb_build_object('ok',false,'error','FORBIDDEN');
  END IF;
  SELECT status INTO v_applicant_status FROM public.gh_community_members
  WHERE community_id=v_community.id AND gh_user_id=trim(p_applicant_id) FOR UPDATE;
  IF NOT FOUND OR v_applicant_status<>'pending' THEN
    RETURN jsonb_build_object('ok',false,'error','NO_PENDING');
  END IF;
  IF p_approve THEN
    PERFORM set_config('gh.actor_user_id',trim(p_actor_id),true);
    UPDATE public.gh_community_members SET status='active',role='member'
    WHERE community_id=v_community.id AND gh_user_id=trim(p_applicant_id);
    UPDATE public.gh_communities SET member_count=(SELECT count(*) FROM public.gh_community_members
      WHERE community_id=v_community.id AND status='active'),updated_at=now() WHERE id=v_community.id;
    RETURN jsonb_build_object('ok',true,'status','active');
  END IF;
  UPDATE public.gh_community_members SET status='left'
  WHERE community_id=v_community.id AND gh_user_id=trim(p_applicant_id) AND status='pending';
  RETURN jsonb_build_object('ok',true,'status','rejected');
END; $$;

CREATE OR REPLACE FUNCTION public.gh_community_member_remove(
  p_community_id text,p_actor_id text,p_target_id text,p_ban boolean DEFAULT false
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE v_community public.gh_communities%ROWTYPE; v_actor_role text; v_actor_status text; v_target_role text;
BEGIN
  SELECT * INTO v_community FROM public.gh_communities
  WHERE id=trim(p_community_id) AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  SELECT role,status INTO v_actor_role,v_actor_status FROM public.gh_community_members
  WHERE community_id=v_community.id AND gh_user_id=trim(p_actor_id) FOR UPDATE;
  IF NOT FOUND OR v_actor_status<>'active' OR v_actor_role NOT IN ('owner','admin','moderator') THEN
    RETURN jsonb_build_object('ok',false,'error','FORBIDDEN');
  END IF;
  SELECT role INTO v_target_role FROM public.gh_community_members
  WHERE community_id=v_community.id AND gh_user_id=trim(p_target_id) FOR UPDATE;
  IF v_target_role IS NULL THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  IF v_target_role='owner' OR trim(p_target_id)=trim(p_actor_id) THEN RETURN jsonb_build_object('ok',false,'error','CANNOT_REMOVE'); END IF;
  IF v_actor_role='moderator' AND v_target_role IN ('admin','moderator') THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  PERFORM set_config('gh.actor_user_id',trim(p_actor_id),true);
  UPDATE public.gh_community_members SET status=CASE WHEN p_ban THEN 'banned' ELSE 'left' END
  WHERE community_id=v_community.id AND gh_user_id=trim(p_target_id);
  -- Keep the established separate conversation-grant revocation in this transaction.
  UPDATE public.gh_conversation_members SET left_at=coalesce(left_at,now())
  WHERE conversation_id=v_community.id AND gh_user_id=trim(p_target_id) AND left_at IS NULL;
  UPDATE public.gh_community_chat_requests SET status='declined',decided_at=now(),decided_by=trim(p_actor_id)
  WHERE community_id=v_community.id AND gh_user_id=trim(p_target_id) AND status IN ('pending','approved');
  UPDATE public.gh_communities SET member_count=(SELECT count(*) FROM public.gh_community_members
    WHERE community_id=v_community.id AND status='active'),updated_at=now() WHERE id=v_community.id;
  INSERT INTO public.gh_community_moderation_log(id,community_id,actor_id,action,target_type,target_id,metadata)
  VALUES('mlog_'||replace(gen_random_uuid()::text,'-',''),v_community.id,trim(p_actor_id),
    CASE WHEN p_ban THEN 'ban_member' ELSE 'remove_member' END,'member',trim(p_target_id),
    jsonb_build_object('chatAccessRevoked',true));
  RETURN jsonb_build_object('ok',true,'status',CASE WHEN p_ban THEN 'banned' ELSE 'left' END,'chatAccessRevoked',true);
END; $$;

CREATE OR REPLACE FUNCTION public.gh_community_leave(p_community_id text,p_user_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE v_community public.gh_communities%ROWTYPE; v_role text;
BEGIN
  SELECT * INTO v_community FROM public.gh_communities
  WHERE id=trim(p_community_id) AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  PERFORM set_config('gh.actor_user_id',trim(p_user_id),true);
  UPDATE public.gh_community_members SET status='left'
  WHERE community_id=v_community.id AND gh_user_id=trim(p_user_id)
    AND role<>'owner' AND status IN ('active','pending') RETURNING role INTO v_role;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','NOT_MEMBER_OR_OWNER'); END IF;
  UPDATE public.gh_conversation_members SET left_at=coalesce(left_at,now())
  WHERE conversation_id=v_community.id AND gh_user_id=trim(p_user_id) AND left_at IS NULL;
  UPDATE public.gh_community_chat_requests SET status='cancelled',decided_at=now(),decided_by=trim(p_user_id)
  WHERE community_id=v_community.id AND gh_user_id=trim(p_user_id) AND status IN ('pending','approved');
  UPDATE public.gh_communities SET member_count=(SELECT count(*) FROM public.gh_community_members
    WHERE community_id=v_community.id AND status='active'),updated_at=now() WHERE id=v_community.id;
  RETURN jsonb_build_object('ok',true,'chatAccessRevoked',true);
END; $$;

REVOKE ALL ON FUNCTION public.gh_community_join_decide(text,text,text,boolean) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_community_member_remove(text,text,text,boolean) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_community_leave(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_community_join_decide(text,text,text,boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_community_member_remove(text,text,text,boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_community_leave(text,text) TO service_role;
