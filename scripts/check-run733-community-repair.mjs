import fs from "node:fs"
import assert from "node:assert/strict"

const path = (value) => new URL(value, import.meta.url)
const read = (value) => fs.readFileSync(path(value), "utf8")
const unified = read("../components/ghc/unified-compose.tsx")
const community = read("../components/ghc/premium-community-hub.tsx")
const viewer = read("../components/ghc/media-lightbox.tsx")
const postCard = read("../components/ghc/enhanced-post-card.tsx")
const share = read("../components/ghc/share-sheet.tsx")
const validation = read("../lib/media-validation.ts")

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
const copyBlock = share.slice(share.indexOf("if (tab === \"link\" && result.link)"), share.indexOf("// A local share intent"))
assert.doesNotMatch(copyBlock, /onComplete|socialSharePost|kind: \"share\"/)
assert.doesNotMatch(share, /shareFile|canShareFile/)
assert.match(validation, /audio\/flac/)

const mainMigrationPath = "../supabase/migrations-mainnet/20261214194142_run733_mainnet_community_media_directory_contract.sql"
const testnetMigrationPath = "../supabase/migrations/20261214193426_run733_testnet_community_rpc_restore.sql"
const hasMainMigration = fs.existsSync(path(mainMigrationPath))
const hasTestnetMigration = fs.existsSync(path(testnetMigrationPath))
assert.ok(hasMainMigration || hasTestnetMigration, "an environment-specific Community migration must be present")

if (hasMainMigration) {
  const sql = read(mainMigrationPath)
  assert.match(sql, /gh_community_member_directory/)
  assert.match(sql, /public = false/)
}
if (hasTestnetMigration) {
  const sql = read(testnetMigrationPath)
  for (const rpc of ["gh_community_member_directory", "gh_community_announcement_mutate", "gh_community_event_mutate", "gh_community_resource_mutate"]) {
    assert.match(sql, new RegExp(rpc))
  }
  assert.match(sql, /REVOKE ALL ON FUNCTION/)
  assert.match(sql, /GRANT EXECUTE ON FUNCTION .* TO service_role/)
}

console.log("RUN733 Community repair contract passed")
