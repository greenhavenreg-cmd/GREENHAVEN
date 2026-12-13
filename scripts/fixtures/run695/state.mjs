export const calls = Object.create(null)
export function hit(name, value) { calls[name] = (calls[name] || 0) + 1; return value }
export function reset() { for (const key of Object.keys(calls)) delete calls[key] }
