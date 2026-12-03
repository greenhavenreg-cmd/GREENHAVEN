import fs from "node:fs"
import assert from "node:assert/strict"
const read = (path) => fs.readFileSync(path, "utf8")
const smart = read("lib/smart-notifications.ts")
const notifications = read("lib/notifications.ts")
const worker = read("public/sw.js")
const settings = read("components/ghc/settings.tsx")
const capabilities = read("lib/notification-delivery.ts")
const packageJson = JSON.parse(read("package.json"))
const checks = [
  ["delivery capability contract explicitly separates three channels", capabilities.includes('"in_app" | "browser_alert" | "remote_web_push"')],
  ["in-app inbox is identified as server-backed API delivery", capabilities.includes('inAppInbox: "server_backed_api"')],
  ["browser alert delivery is explicitly local-only", capabilities.includes('delivery: "local_only"')],
  ["remote push source is implemented but activation remains gated", capabilities.includes('status: "activation_required"') && capabilities.includes('configured: false') && capabilities.includes('providerSenderPresent: true')],
  ["service worker receiver and provider sender are separately represented", worker.includes("Receiver only") && capabilities.includes("receiverPresent: true") && capabilities.includes("providerSenderPresent: true")],
  ["legacy smart queue is named as browser alerts, not push delivery", smart.includes("browserAlertQueue") && smart.includes("flushBrowserAlertQueue") && !smart.includes("pushQueue")],
  ["smart notification local display does not require PushManager", !smart.includes('"PushManager" in window')],
  ["smart notifications preserve push-only category preference while preventing duplicate local alerts", smart.includes("pushEnabled: false") && smart.includes("smartNotifications.scheduleNotification(notification)")],
  ["local browser alerts check the browser permission state", smart.includes("Notification.permission === \"granted\"")],
  ["canonical notification system labels browser alerts separately from remote push", notifications.includes("Browser alerts are local UI delivery only") && notifications.includes("remote Web Push requires a server-managed subscription")],
  ["settings explain remote push requires a deployed healthy sender", settings.includes("sender is deployed, configured and healthy") && settings.includes("Enable remote push on this device")],
  ["worker notification click accepts same-origin navigation only", worker.includes("candidate.origin === self.location.origin") && worker.includes("candidate.protocol === self.location.protocol")],
  ["worker uses generic privacy-safe push display content", worker.includes('const title = "GreenHaven"') && worker.includes('body: "You have a new notification"') && worker.includes('data: { url: "/" }')],
  ["authenticated push subscription API is present", fs.existsSync("app/api/notifications/push/subscriptions/route.ts")],
  ["provider sender uses a pinned Edge Function npm import", fs.existsSync("supabase/functions/notification-push-worker/index.ts") && read("supabase/functions/notification-push-worker/deno.json").includes("npm:web-push@4.0.0")],
]
for (const [name, ok] of checks) { assert.ok(ok, name); console.log(`PASS ${name}`) }
console.log(`Phase 11.2.2 delivery architecture: ${checks.length}/${checks.length} passed`)
