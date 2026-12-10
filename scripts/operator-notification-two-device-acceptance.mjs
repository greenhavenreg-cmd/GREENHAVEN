/**
 * Live acceptance for two authenticated devices and account isolation.
 * Supply a dedicated test notification ID that is safe to mark read.
 */
const baseUrl = String(process.env.NOTIFICATION_E2E_BASE_URL || '').replace(/\/$/, '')
const cookieA = process.env.NOTIFICATION_DEVICE_A_COOKIE || ''
const cookieB = process.env.NOTIFICATION_DEVICE_B_COOKIE || ''
const otherCookie = process.env.NOTIFICATION_OTHER_ACCOUNT_COOKIE || ''
const notificationId = process.env.NOTIFICATION_E2E_NOTIFICATION_ID || ''
if (!baseUrl || !cookieA || !cookieB || !otherCookie || !notificationId) {
  throw new Error('Set NOTIFICATION_E2E_BASE_URL, NOTIFICATION_DEVICE_A_COOKIE, NOTIFICATION_DEVICE_B_COOKIE, NOTIFICATION_OTHER_ACCOUNT_COOKIE and NOTIFICATION_E2E_NOTIFICATION_ID')
}
const headers = (cookie) => ({ Cookie: cookie, Accept: 'application/json', 'Content-Type': 'application/json' })
async function request(path, cookie, init = {}) {
  const response = await fetch(`${baseUrl}${path}`, { ...init, headers: { ...headers(cookie), ...(init.headers || {}) }, cache: 'no-store' })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(`${path} returned ${response.status}: ${data?.error || 'request failed'}`)
  return data
}
const [a, b, other] = await Promise.all([
  request('/api/notifications?limit=100', cookieA),
  request('/api/notifications?limit=100', cookieB),
  request('/api/notifications?limit=100', otherCookie),
])
const rowA = (a.notifications || []).find((row) => row.id === notificationId)
const rowB = (b.notifications || []).find((row) => row.id === notificationId)
if (!rowA || !rowB) throw new Error('Test notification must be visible to both sessions for the same account')
if ((other.notifications || []).some((row) => row.id === notificationId)) throw new Error('Cross-account notification isolation failed')
const marked = await request('/api/notifications', cookieA, { method: 'POST', body: JSON.stringify({ ids: [notificationId] }) })
if (marked.ok !== true || marked.durable !== true) throw new Error('Device A could not persist read state')
const after = await request('/api/notifications?limit=100', cookieB)
const rowAfter = (after.notifications || []).find((row) => row.id === notificationId)
if (!rowAfter || !rowAfter.readAt) throw new Error('Device B did not observe the durable read state written by device A')
console.log(JSON.stringify({ ok: true, checks: ['same-account-device-visibility', 'cross-account-isolation', 'device-a-read-write', 'device-b-read-state-sync'], notificationId }, null, 2))
