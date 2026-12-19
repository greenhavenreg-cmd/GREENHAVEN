import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const sql = read('supabase/migrations/20261207170000_run648_marketplace_seller_relationships.sql')
const route = read('app/api/marketplace/sellers/follow/route.ts')
const ui = read('components/ghc/marketplace/seller-follow-button.tsx')
const questionsUi = read('components/ghc/marketplace/listing-questions-panel.tsx')
const questionsRoute = read('app/api/marketplace/listings/[listingId]/questions/route.ts')
const answerRoute = read('app/api/marketplace/listings/[listingId]/questions/[questionId]/answer/route.ts')
const screen = read('components/ghc/marketplace-screen.tsx')
const commerceActions = read('lib/marketplace/commerce-actions.ts')
const navigation = read('lib/navigation/navigate.ts')
const pkg = JSON.parse(read('package.json'))
const manifest = read('MIGRATION-SOURCE-MANIFEST.csv')
const checks = [
  ['follows are durable and unique per buyer/seller pair', /PRIMARY KEY \(follower_id, seller_id\)/.test(sql)],
  ['self-follow is rejected at database level', /CHECK \(follower_id <> seller_id\)/.test(sql)],
  ['follows have seller lookup index', /idx_gh_marketplace_seller_follows_seller/.test(sql)],
  ['RLS is enabled and direct client access revoked', /ENABLE ROW LEVEL SECURITY/.test(sql) && /REVOKE ALL ON TABLE public\.gh_marketplace_seller_follows FROM PUBLIC, anon, authenticated/.test(sql)],
  ['no client RLS policy grants row access', /USING \(false\) WITH CHECK \(false\)/.test(sql)],
  ['set operation is idempotent insert/delete rather than blind toggle', /ON CONFLICT DO NOTHING/.test(sql) && /IF p_follow THEN[\s\S]*?DELETE FROM/.test(sql)],
  ['seller must own an active or paused marketplace listing', /seller_id = trim\(p_seller_id\) AND l\.status IN \('active','paused'\)/.test(sql)],
  ['follow mutation serializes buyer/seller pair', /pg_advisory_xact_lock/.test(sql)],
  ['status returns durable following and follower count', /followerCount/.test(sql) && /gh_marketplace_seller_follow_status/.test(sql)],
  ['following list is bounded to 100', /LEAST\(100,GREATEST\(1,COALESCE\(p_limit,50\)\)\)/.test(sql)],
  ['all RPC execute rights are service-role only', (sql.match(/GRANT EXECUTE ON FUNCTION/g) || []).length === 6 && (sql.match(/REVOKE ALL ON FUNCTION/g) || []).length === 6],
  ['API derives follower identity from authenticated session', route.includes('resolveAuthenticatedUser') && route.includes('p_follower_id: auth.userId')],
  ['API supports status, following list, follow and unfollow', route.includes('export async function GET') && route.includes('export async function POST') && route.includes('export async function DELETE')],
  ['API mutation and reads are rate limited fail-closed', (route.match(/enforceUserMutationRateLimit/g) || []).length >= 2 && route.includes('failClosed: true')],
  ['API uses bounded payload and server RPC client', route.includes('readBoundedJson') && route.includes('supabaseRpc')],
  ['API returns private no-store responses', route.includes('private, no-store')],
  ['UI loads durable seller relationship with abort cleanup', ui.includes('AbortController') && ui.includes('cache: "no-store"')],
  ['UI changes relationship through explicit POST/DELETE', ui.includes('method: following ? "DELETE" : "POST"')],
  ['UI withholds unavailable state instead of false unfollow', ui.includes('Follow unavailable') && ui.includes('setAvailable(false)')],
  ['listing detail exposes follow action only to non-owner', screen.includes('<SellerFollowButton sellerId={listing.sellerId} />') && /!isOwner \? <div[\s\S]{0,500}<SellerFollowButton/.test(screen)],
  ['release version is advanced', pkg.version === JSON.parse(read('config/release-parity.json')).productVersion],
  ['migration is held for review, not auto-applied', manifest.includes('20261207170000_run648_marketplace_seller_relationships.sql,REVIEW_REQUIRED')],
  ['listing Q&A is linked to canonical listing', sql.includes('REFERENCES public.gh_marketplace_listings(id) ON DELETE RESTRICT')],
  ['question author and seller cannot be the same account', sql.includes('CHECK (buyer_id <> seller_id)')],
  ['question idempotency is unique per buyer and listing', sql.includes('UNIQUE (buyer_id, listing_id, idempotency_key)')],
  ['question text is bounded by database constraints', sql.includes('length(trim(question)) BETWEEN 8 AND 1000')],
  ['seller answers are one-way and state constrained', sql.includes("status='answered' AND answer IS NOT NULL AND answered_at IS NOT NULL") && sql.includes('ANSWER_ALREADY_SET')],
  ['question creation locks and verifies an active listing', sql.includes('FOR SHARE') && sql.includes("WHERE id=trim(p_listing_id) AND status='active'")],
  ['seller answer is bound to listing and seller identity', sql.includes('v_question.listing_id<>trim(p_listing_id)') && sql.includes('v_question.seller_id<>trim(p_seller_id)')],
  ['question reads exclude hidden records and are bounded', sql.includes("status <> 'hidden'") && sql.includes('LEAST(50,GREATEST(1,COALESCE(p_limit,30)))')],
  ['Q&A table has RLS and client access revoked', sql.includes('gh_marketplace_listing_questions ENABLE ROW LEVEL SECURITY') && sql.includes('REVOKE ALL ON TABLE public.gh_marketplace_listing_questions FROM PUBLIC, anon, authenticated')],
  ['Q&A RPC functions are service-role only', sql.includes('gh_marketplace_listing_question_answer(text,text,text,text) TO service_role') && sql.includes('gh_marketplace_listing_question_create(text,text,text,text,text) TO service_role')],
  ['buyer question API uses session identity and idempotency key', questionsRoute.includes('p_buyer_id: auth.userId') && questionsRoute.includes('Idempotency-Key')],
  ['buyer question API has bounded payload and fail-closed rate limit', questionsRoute.includes('readBoundedJson') && questionsRoute.includes('failClosed: true')],
  ['seller answer API binds listing, question and authenticated seller', answerRoute.includes('p_listing_id: listingId') && answerRoute.includes('p_question_id: questionId') && answerRoute.includes('p_seller_id: auth.userId')],
  ['seller answer endpoint enforces authorization failures', answerRoute.includes('error === "FORBIDDEN"')],
  ['listing Q&A UI supports asking and seller answers', questionsUi.includes('Ask seller') && questionsUi.includes('Publish answer')],
  ['listing Q&A UI refreshes durable state and distinguishes outages', questionsUi.includes('cache: "no-store"') && questionsUi.includes('Retry questions')],
  ['listing detail provides a privacy-aware route to the seller public profile', screen.includes('View seller profile') && screen.includes('ghc:open-profile')],
  ['marketplace seller direct messaging uses the canonical Messages navigation', screen.includes('messageListingSeller({') && commerceActions.includes('openChat(sellerId') && navigation.includes('navigateTo("messages", { userId, userName, userPhoto })')],
  ['listing Q&A is integrated into listing detail', screen.includes('<ListingQuestionsPanel listingId={listing.id} isSeller={isOwner} />')],
]
for (const [name, ok] of checks) { assert.ok(ok, name); console.log(`PASS ${name}`) }
console.log(`RUN648 marketplace relationship checks: ${checks.length}/${checks.length} passed`)
