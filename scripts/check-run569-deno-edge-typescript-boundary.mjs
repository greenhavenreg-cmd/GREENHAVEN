import fs from 'node:fs'
import assert from 'node:assert/strict'

const tsconfig = JSON.parse(fs.readFileSync('tsconfig.json', 'utf8'))
const denoConfig = JSON.parse(fs.readFileSync('supabase/functions/notification-push-worker/deno.json', 'utf8'))
const worker = fs.readFileSync('supabase/functions/notification-push-worker/index.ts', 'utf8')
const checks = [
  [Array.isArray(tsconfig.exclude) && tsconfig.exclude.includes('supabase/functions/notification-push-worker/**'), 'Deno Edge Function is excluded from the Next.js TypeScript project'],
  [denoConfig.imports?.['web-push'] === 'npm:web-push@4.0.0', 'Deno owns the exact pinned web-push npm import mapping'],
  [worker.includes('import webpush from "web-push"'), 'Edge Function continues to use its Deno import-map alias'],
  [worker.includes('webpush.setVapidDetails') && worker.includes('webpush.sendNotification'), 'VAPID setup and standards-based push delivery remain intact'],
  [!JSON.stringify(tsconfig.compilerOptions).includes('noResolve'), 'TypeScript module resolution has not been weakened'],
  [!JSON.stringify(tsconfig.compilerOptions).includes('skipDefaultLibCheck'), 'TypeScript default-library checking has not been weakened'],
]
for (const [ok, label] of checks) assert.ok(ok, label)
console.log(`RUN569 Deno/Next.js TypeScript boundary: ${checks.length}/${checks.length} checks passed`)
