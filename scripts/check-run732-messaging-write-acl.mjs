import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const migrationPath = path.join(root, 'supabase/migrations/20261213170000_run732_messaging_server_write_acl.sql')
const migration = fs.readFileSync(migrationPath, 'utf8')
const base = fs.readFileSync(path.join(root, 'supabase/migrations/20261022010027_gh_messaging_durable.sql'), 'utf8')
const run518 = fs.readFileSync(path.join(root, 'supabase/migrations/20261129100001_run518_service_role_select_grants.sql'), 'utf8')
const run384 = fs.readFileSync(path.join(root, 'supabase/migrations/20261124120000_run384_server_rest_table_grants.sql'), 'utf8')
const store = fs.readFileSync(path.join(root, 'lib/server/messaging/message-store.ts'), 'utf8')

assert.match(migration, /GRANT\s+INSERT\s*,\s*UPDATE\s+ON\s+TABLE\s+public\.gh_conversations\s+TO\s+service_role/i)
assert.match(migration, /GRANT\s+INSERT\s+ON\s+TABLE\s+public\.gh_messages\s+TO\s+service_role/i)
assert.match(migration, /has_table_privilege\('anon',[\s\S]*?gh_conversations[\s\S]*?INSERT,UPDATE/i)
assert.match(migration, /has_table_privilege\('authenticated',[\s\S]*?gh_messages[\s\S]*?INSERT/i)
assert.match(migration, /relrowsecurity/)
assert.match(migration, /BEGIN;[\s\S]*COMMIT;/)
assert.match(base, /CREATE POLICY gh_conversations_no_client[\s\S]*?FOR ALL USING \(false\) WITH CHECK \(false\)/)
assert.match(base, /CREATE POLICY gh_messages_no_client[\s\S]*?FOR ALL USING \(false\) WITH CHECK \(false\)/)
assert.match(run518, /GRANT SELECT ON TABLE[\s\S]*?public\.gh_conversations[\s\S]*?public\.gh_messages[\s\S]*?TO service_role/i)
assert.match(run384, /GRANT SELECT, INSERT, UPDATE ON TABLE public\.gh_conversation_members TO service_role/i)
assert.match(store, /rest\("gh_conversations",\s*\{\s*method:\s*"POST"[\s\S]*?resolution=merge-duplicates/)
assert.match(store, /rest<Array<Record<string, unknown>>>\("gh_messages",\s*\{\s*method:\s*"POST"/)
assert.match(store, /`gh_conversations\?id=eq\./)

console.log('RUN732 messaging write ACL: PASS (minimum server grants, client write denial, RLS preservation, source call-site alignment)')
