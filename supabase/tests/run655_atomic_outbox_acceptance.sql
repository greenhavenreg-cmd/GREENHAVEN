-- RUN655 disposable-database acceptance test.
-- Run only after all migrations through RUN655 are applied to a throwaway DB.
-- The outer transaction is rolled back; no fixture rows survive.
BEGIN;
SELECT set_config('run655.disposable_confirmation', :'RUN655_DISPOSABLE_CONFIRM', false);
DO $$
BEGIN
  IF current_setting('run655.disposable_confirmation', true) IS DISTINCT FROM 'YES' THEN
    RAISE EXCEPTION 'RUN655_DISPOSABLE_DATABASE_CONFIRMATION_REQUIRED';
  END IF;
END $$;
DO $$
DECLARE
  v_community text := 'run655-community-fixture';
  v_invitation text := 'ginv_' || replace(gen_random_uuid()::text,'-','');
  v_message_id text := 'run655-message-fixture';
  v_event_id uuid;
  v_duplicate_id uuid;
  v_claim public.gh_domain_outbox%ROWTYPE;
  v_reclaim public.gh_domain_outbox%ROWTYPE;
  v_dead_claim public.gh_domain_outbox%ROWTYPE;
  v_retry text;
  v_types integer;
  v_before bigint;
  v_notification jsonb;
  v_notification_id text;
  v_rollback_invitation text := 'ginv_' || replace(gen_random_uuid()::text,'-','');
BEGIN
  INSERT INTO public.gh_communities(id,name,created_by)
  VALUES(v_community,'RUN655 fixture','run655-owner');

  INSERT INTO public.gh_community_invitations(id,community_id,invitee_user_id,invited_by)
  VALUES(v_invitation,v_community,'run655-invitee','run655-owner');

  INSERT INTO public.gh_community_members(community_id,gh_user_id,role,status)
  VALUES(v_community,'run655-member','member','pending');
  UPDATE public.gh_community_members SET status='active'
  WHERE community_id=v_community AND gh_user_id='run655-member';
  UPDATE public.gh_community_members SET status='left'
  WHERE community_id=v_community AND gh_user_id='run655-member';

  INSERT INTO public.gh_conversations(id,kind,title,created_by)
  VALUES('run655-group','group','RUN655 group','run655-owner');
  INSERT INTO public.gh_conversation_members(conversation_id,gh_user_id,role)
  VALUES('run655-group','run655-owner','owner');
  INSERT INTO public.gh_conversation_members(conversation_id,gh_user_id,role)
  VALUES('run655-group','run655-chat-recipient','member');
  INSERT INTO public.gh_messages(id,conversation_id,sender_id,body,status)
  VALUES(v_message_id,'run655-group','run655-owner','fixture message','sending');
  UPDATE public.gh_messages SET status='sent' WHERE id=v_message_id;
  UPDATE public.gh_messages SET status='delivered' WHERE id=v_message_id;
  UPDATE public.gh_messages SET status='read' WHERE id=v_message_id;
  UPDATE public.gh_messages
  SET status='deleted',deleted_at=now(),deleted_by='run655-owner'
  WHERE id=v_message_id;

  INSERT INTO public.ghc_transactions(user_id,kind,amount,status,reason,source_event,reference_id,counterparty_id,posted_at)
  VALUES('run655-wallet-recipient','transfer_in',5,'posted','fixture transfer','WALLET_TRANSFER','run655-transfer-ref','run655-wallet-sender',now());
  INSERT INTO public.ghc_transactions(user_id,kind,amount,status,reason,source_event,reference_id,counterparty_id,posted_at)
  VALUES('run655-wallet-recipient','transfer_in',1,'posted','non-transfer fixture','CURATION_REDISTRIBUTE_V1','run655-non-transfer-ref','run655-wallet-sender',now());
  INSERT INTO public.ghc_transactions(user_id,kind,amount,status,reason,source_event,reference_id,counterparty_id,posted_at)
  VALUES('run655-wallet-recipient','reversed',-5,'reversed','fixture reversal','WALLET_REVERSAL','run655-reversal-ref','run655-wallet-sender',now());
  INSERT INTO public.ghc_transactions(user_id,kind,amount,status,reason,source_event,reference_id,posted_at)
  VALUES('run655-reward-user','earned',2,'posted','fixture reward','DAILY_CLAIM_V12','run655-reward-ref',now());
  INSERT INTO public.ghc_transactions(user_id,kind,amount,status,reason,source_event,reference_id,posted_at)
  VALUES('run655-reward-user','earned',1,'posted','ordinary reward earning','CURATION_REWARD','run655-non-claim-reward-ref',now());

  INSERT INTO public.ghc_membership_entitlements(user_id,tier,active,started_at,expires_at,source,purchase_ref)
  VALUES('run655-member-user','vip',true,now(),now()+interval '30 days','comp','run655-membership-initial');
  UPDATE public.ghc_membership_entitlements
  SET expires_at=expires_at+interval '30 days',purchase_ref='run655-membership-renewal'
  WHERE user_id='run655-member-user';

  INSERT INTO public.ghc_transactions(user_id,kind,amount,status,reason,source_event,reference_id,posted_at)
  VALUES('run655-ghc-member','spent',10,'posted','membership purchase','PREMIUM_PURCHASE','run655-ghc-membership-initial',now());
  INSERT INTO public.ghc_membership_entitlements(user_id,tier,active,started_at,expires_at,source,purchase_ref)
  VALUES('run655-ghc-member','vip',true,now(),now()+interval '30 days','ghc','run655-ghc-membership-initial');
  INSERT INTO public.ghc_transactions(user_id,kind,amount,status,reason,source_event,reference_id,posted_at)
  VALUES('run655-ghc-member','spent',10,'posted','membership renewal','PREMIUM_PURCHASE','run655-ghc-membership-renewal',now());
  UPDATE public.ghc_membership_entitlements
  SET expires_at=expires_at+interval '30 days',purchase_ref='run655-ghc-membership-renewal'
  WHERE user_id='run655-ghc-member';

  INSERT INTO public.ghc_payment_intents(
    id,user_id,provider,provider_payment_id,purpose,amount,currency,status,reference_id,completed_at
  ) VALUES (
    'run655-pi-membership-intent','run655-pi-member','pi','run655-pi-membership-payment','membership',1,'PI','COMPLETED','run655-pi-membership-ref',now()
  );
  INSERT INTO public.ghc_membership_entitlements(user_id,tier,active,started_at,expires_at,source,purchase_ref,payment_intent_id)
  VALUES('run655-pi-member','vip',true,now(),now()+interval '30 days','verified_payment','run655-pi-membership-ref','run655-pi-membership-intent');
  INSERT INTO public.ghc_payment_intents(
    id,user_id,provider,provider_payment_id,purpose,amount,currency,status,reference_id,completed_at
  ) VALUES (
    'run655-pi-membership-renewal-intent','run655-pi-member','pi','run655-pi-membership-renewal-payment','membership',1,'PI','COMPLETED','run655-pi-membership-renewal-ref',now()
  );
  UPDATE public.ghc_membership_entitlements
  SET expires_at=expires_at+interval '30 days',purchase_ref='run655-pi-membership-renewal-ref',payment_intent_id='run655-pi-membership-renewal-intent'
  WHERE user_id='run655-pi-member';

  INSERT INTO public.ghc_payment_intents(
    id,user_id,provider,provider_payment_id,purpose,amount,currency,status,reference_id,completed_at
  ) VALUES (
    'run655-pi-mismatched-intent','run655-different-payer','pi','run655-pi-mismatched-payment','membership',1,'PI','COMPLETED','run655-pi-mismatched-ref',now()
  );
  INSERT INTO public.ghc_membership_entitlements(user_id,tier,active,started_at,expires_at,source,purchase_ref,payment_intent_id)
  VALUES('run655-pi-wrong-owner','vip',true,now(),now()+interval '30 days','verified_payment','run655-pi-wrong-owner-ref','run655-pi-mismatched-intent');
  INSERT INTO public.ghc_membership_entitlements(user_id,tier,active,started_at,expires_at,source,purchase_ref)
  VALUES('run655-unverified-member','vip',true,now(),now()+interval '30 days','external','run655-unverified-membership');

  INSERT INTO public.ghc_payment_intents(
    id,user_id,provider,provider_payment_id,purpose,amount,currency,status,reference_id,completed_at
  ) VALUES (
    'run655-pi-intent','run655-pi-user','pi','run655-provider-payment','test',1,'PI','COMPLETED','run655-pi-reference',now()
  );
  UPDATE public.ghc_payment_intents SET status='REFUNDED',refunded_at=now()
  WHERE id='run655-pi-intent';

  SELECT count(DISTINCT event_type) INTO v_types
  FROM public.gh_domain_outbox
  WHERE idempotency_key LIKE 'social-domain:%'
    AND (
      payload->>'invitationId' = v_invitation
      OR payload->>'communityId' = v_community
      OR payload->>'conversationId' = 'run655-group'
      OR payload->>'referenceId' IN ('run655-transfer-ref','run655-reversal-ref')
      OR payload->>'transactionId' IN (SELECT id::text FROM public.ghc_transactions WHERE reference_id='run655-reward-ref')
      OR payload->>'purchaseReference' IN ('run655-membership-initial','run655-membership-renewal','run655-ghc-membership-initial','run655-ghc-membership-renewal','run655-pi-membership-ref','run655-pi-membership-renewal-ref')
      OR payload->>'paymentIntentId' = 'run655-pi-intent'
    );
  IF v_types <> 13 THEN RAISE EXCEPTION 'RUN655_EXPECTED_13_EVENT_TYPES_GOT_%',v_types; END IF;

  -- The consumer's two Community/Chat notification types must be accepted by
  -- the durable social notification RPC and its table CHECK constraint.
  v_notification := public.gh_social_notification_create(
    'run655-invitee','system:chat','community_invite','none',NULL,
    'Invitation fixture','Fixture notification','run655-community-invite-notification-key','{}'::jsonb);
  IF coalesce((v_notification->>'ok')::boolean,false) IS NOT TRUE THEN
    RAISE EXCEPTION 'RUN655_COMMUNITY_INVITE_NOTIFICATION_TYPE_REJECTED_%',v_notification;
  END IF;
  v_notification_id := v_notification->>'id';
  v_notification := public.gh_social_notification_create(
    'run655-invitee','system:chat','community_invite','none',NULL,
    'Invitation fixture','Fixture notification','run655-community-invite-notification-key','{}'::jsonb);
  IF coalesce((v_notification->>'duplicate')::boolean,false) IS NOT TRUE
     OR v_notification->>'id' IS DISTINCT FROM v_notification_id THEN
    RAISE EXCEPTION 'RUN655_COMMUNITY_INVITE_NOTIFICATION_DEDUPE_FAILED_%',v_notification;
  END IF;
  v_notification := public.gh_social_notification_create(
    'run655-member','system:community','community_join','none',NULL,
    'Membership fixture','Fixture notification','run655-community-join-notification-key','{}'::jsonb);
  IF coalesce((v_notification->>'ok')::boolean,false) IS NOT TRUE THEN
    RAISE EXCEPTION 'RUN655_COMMUNITY_JOIN_NOTIFICATION_TYPE_REJECTED_%',v_notification;
  END IF;
  IF (SELECT count(*) FROM public.gh_domain_outbox WHERE event_type='chat.message.sent' AND aggregate_id=v_message_id) <> 1 THEN
    RAISE EXCEPTION 'RUN655_MESSAGE_SENT_TRANSITION_EMITTED_MORE_THAN_ONCE';
  END IF;
  IF EXISTS (SELECT 1 FROM public.gh_domain_outbox WHERE payload->>'referenceId'='run655-non-transfer-ref')
     OR EXISTS (SELECT 1 FROM public.gh_domain_outbox WHERE payload->>'transactionId' IN (SELECT id::text FROM public.ghc_transactions WHERE reference_id='run655-non-claim-reward-ref'))
     OR EXISTS (SELECT 1 FROM public.gh_domain_outbox WHERE payload->>'purchaseReference' IN ('run655-unverified-membership','run655-pi-wrong-owner-ref')) THEN
    RAISE EXCEPTION 'RUN655_UNVERIFIED_OR_NON_TARGET_DOMAIN_EVENT_EMITTED';
  END IF;

  -- Same idempotency key + same immutable payload returns the original event.
  v_event_id := public.gh_outbox_enqueue('run655_test','run655-dedupe','run655.dedupe.test',
    jsonb_build_object('fixture',true),'run655-dedupe-key',12);
  v_duplicate_id := public.gh_outbox_enqueue('run655_test','run655-dedupe','run655.dedupe.test',
    jsonb_build_object('fixture',true),'run655-dedupe-key',12);
  IF v_event_id <> v_duplicate_id THEN RAISE EXCEPTION 'RUN655_DUPLICATE_EVENT_ID_CHANGED'; END IF;

  -- Domain-row mutation and its trigger-produced event roll back together.
  BEGIN
    INSERT INTO public.gh_community_invitations(id,community_id,invitee_user_id,invited_by)
    VALUES(v_rollback_invitation,v_community,'run655-rollback-invitee','run655-owner');
    RAISE EXCEPTION 'RUN655_DOMAIN_ROLLBACK_SENTINEL';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'RUN655_DOMAIN_ROLLBACK_SENTINEL' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT 1 FROM public.gh_community_invitations WHERE id=v_rollback_invitation)
     OR EXISTS (SELECT 1 FROM public.gh_domain_outbox WHERE payload->>'invitationId'=v_rollback_invitation) THEN
    RAISE EXCEPTION 'RUN655_DOMAIN_AND_EVENT_DID_NOT_ROLL_BACK_TOGETHER';
  END IF;

  -- A failed domain transaction must roll its event back with it.
  SELECT count(*) INTO v_before FROM public.gh_domain_outbox WHERE idempotency_key='run655-rollback-key';
  BEGIN
    PERFORM public.gh_outbox_enqueue('run655_test','run655-rollback','run655.rollback.test',
      jsonb_build_object('fixture',true),'run655-rollback-key',12);
    RAISE EXCEPTION 'RUN655_ROLLBACK_SENTINEL';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'RUN655_ROLLBACK_SENTINEL' THEN RAISE; END IF;
  END;
  IF (SELECT count(*) FROM public.gh_domain_outbox WHERE idempotency_key='run655-rollback-key') <> v_before
    THEN RAISE EXCEPTION 'RUN655_OUTBOX_DID_NOT_ROLL_BACK'; END IF;

  -- Worker crash recovery: expire a lease, reclaim with a new token, fail/retry, then ack.
  v_event_id := public.gh_outbox_enqueue('run655_test','run655-worker-recovery','run655.worker.recovery',
    jsonb_build_object('fixture',true),'run655-worker-recovery-key',12);
  SELECT * INTO v_claim FROM public.gh_outbox_claim(100,30) WHERE event_id=v_event_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'RUN655_INITIAL_CLAIM_MISSING'; END IF;
  UPDATE public.gh_domain_outbox SET lease_expires_at=now()-interval '1 second' WHERE event_id=v_event_id;
  SELECT * INTO v_reclaim FROM public.gh_outbox_claim(100,30) WHERE event_id=v_event_id;
  IF NOT FOUND OR v_reclaim.lease_token=v_claim.lease_token OR v_reclaim.attempts<>2
    THEN RAISE EXCEPTION 'RUN655_EXPIRED_LEASE_NOT_RECOVERED'; END IF;
  v_retry := public.gh_outbox_fail(v_event_id,v_reclaim.lease_token,'RUN655_TEST_RETRY');
  IF v_retry <> 'RETRY' THEN RAISE EXCEPTION 'RUN655_RETRY_RESULT_%',v_retry; END IF;
  UPDATE public.gh_domain_outbox SET available_at=now() WHERE event_id=v_event_id;
  SELECT * INTO v_claim FROM public.gh_outbox_claim(100,30) WHERE event_id=v_event_id;
  IF NOT FOUND OR NOT public.gh_outbox_ack(v_event_id,v_claim.lease_token)
    THEN RAISE EXCEPTION 'RUN655_RETRY_ACK_FAILED'; END IF;

  -- Exhaustion, dead-letter replay and successful recovery preserve event identity.
  v_event_id := public.gh_outbox_enqueue('run655_test','run655-dead-letter','run655.dead.test',
    jsonb_build_object('fixture',true),'run655-dead-letter-key',1);
  SELECT * INTO v_dead_claim FROM public.gh_outbox_claim(100,30) WHERE event_id=v_event_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'RUN655_DEADLETTER_CLAIM_MISSING'; END IF;
  v_retry := public.gh_outbox_fail(v_event_id,v_dead_claim.lease_token,'RUN655_EXPECTED_DEAD');
  IF v_retry <> 'DEAD' THEN RAISE EXCEPTION 'RUN655_DEADLETTER_RESULT_%',v_retry; END IF;
  IF NOT public.gh_outbox_replay(v_event_id,'run655-test-operator','Disposable database recovery test')
    THEN RAISE EXCEPTION 'RUN655_REPLAY_FAILED'; END IF;
  SELECT * INTO v_claim FROM public.gh_outbox_claim(100,30) WHERE event_id=v_event_id;
  IF NOT FOUND OR NOT public.gh_outbox_ack(v_event_id,v_claim.lease_token)
    THEN RAISE EXCEPTION 'RUN655_REPLAY_ACK_FAILED'; END IF;

  RAISE NOTICE 'RUN655 acceptance passed: 13 event types, idempotency, rollback, lease recovery, retry, dead-letter replay and ack';
END $$;
ROLLBACK;
