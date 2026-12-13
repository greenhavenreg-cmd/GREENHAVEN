/**
 * Session-scoped domain service registry.
 *
 * This module intentionally has no imports from domain factories or compatibility
 * adapters. It is the low-level shared state seam that prevents factory/adapter
 * import cycles while keeping the public adapters strongly typed.
 */
let activeServices: unknown = null

export function bindDomainServiceRegistry<T>(services: T | null): void {
  activeServices = services
}

export function getBoundDomainServices<T = unknown>(): T | null {
  return activeServices as T | null
}
