import fs from "node:fs"
import assert from "node:assert/strict"

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8")
const unified = read("../components/ghc/unified-compose.tsx")
const community = read("../components/ghc/premium-community-hub.tsx")
const viewer = read("../components/ghc/media-lightbox.tsx")
const postCard = read("../components/ghc/enhanced-post-card.tsx")
const share = read("../components/ghc/share-sheet.tsx")
const validation = read("../lib/media-validation.ts")
const mainMigration = read("../supabase/migrations/20261214180000_mainnet_community_media_directory_contract.sql")
const testnetMigration = read("../supabase/migrations/20261214193426_run733_testnet_community_rpc_restore.sql")

assert.match(unified, /uploadDurableMedia/)
assert.match(unified, /communityId\?: string; communityName\?: string/)
assert.match(unified, /setRequestedCommunityOption/)
assert.ok((community.match(/Add media & open full composer/g) || []).length >= 2)
assert.match(viewer, /kind\?: "image" \| "video" \| "audio" \| "file"/)
assert.match(viewer, /<audio[^>]+controls/)
assert.match(viewer, /<iframe[^>]+title=/)
assert.match(postCard, /post\.pdf/)
assert.match(postCard, /downloadMedia\(post\.pdf/)
assert.match(share, /navigator\.clipboard\?\.writeText/)
assert.match(share, /Copying a link is not an external share/)
assert.doesNotMatch(share, /shareFile|canShareFile/)
assert.match(validation, /audio\/flac/)
assert.match(mainMigration, /gh_community_member_directory/)
assert.match(mainMigration, /public = false/)
for (const rpc of ["gh_community_member_directory", "gh_community_announcement_mutate", "gh_community_event_mutate", "gh_community_resource_mutate"]) {
  assert.match(testnetMigration, new RegExp(rpc))
}
assert.match(testnetMigration, /REVOKE ALL ON FUNCTION/)
assert.match(testnetMigration, /GRANT EXECUTE ON FUNCTION .* TO service_role/)

console.log("RUN733 Community repair contract: 16/16 passed")
