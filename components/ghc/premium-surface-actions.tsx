"use client"

/**
 * Shared header actions for Cart + Discovery, with the notification centre enabled on Feed.
 * Compact inline chrome keeps the app header thin and gives content the full width.
 */
import { lazy, Suspense, useCallback, useEffect, useState } from "react"
import { Compass, ShoppingCart } from "lucide-react"
import { getMarketplaceCart } from "@/lib/marketplace/cart"
import { IdentityService } from "@/lib/identity/identity-service"

const NotificationBell = lazy(() => import("./notification-bell"))


export function PremiumSurfaceActions({
  className = "",
  showLabels = false,
  showNotifications = false,
}: {
  className?: string
  showLabels?: boolean
  /** Notifications are surfaced on the Feed header, not duplicated on secondary screens. */
  showNotifications?: boolean
}) {
  const [cartCount, setCartCount] = useState(0)
  const syncCartCount = useCallback(() => {
    try {
      const items = getMarketplaceCart()
      setCartCount(Array.isArray(items) ? items.reduce((total, item) => total + Math.max(0, Number(item.quantity) || 0), 0) : 0)
    } catch {
      setCartCount(0)
    }
  }, [])

  // Identity transitions change the cart namespace. Clear the previous badge
  // before reading the newly active account's local cart snapshot.
  const handleIdentityChange = useCallback(() => {
    setCartCount(0)
    syncCartCount()
  }, [syncCartCount])

  useEffect(() => {
    syncCartCount()
    window.addEventListener("ghc:marketplace-cart-changed", syncCartCount)
    window.addEventListener("focus", syncCartCount)
    const unsubscribeIdentity = IdentityService.subscribe(handleIdentityChange)
    return () => {
      window.removeEventListener("ghc:marketplace-cart-changed", syncCartCount)
      window.removeEventListener("focus", syncCartCount)
      unsubscribeIdentity()
    }
  }, [syncCartCount, handleIdentityChange])

  const openDiscovery = () => {
    try { window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: "discover" })) } catch { /* */ }
  }
  const openCart = () => {
    try {
      window.dispatchEvent(new CustomEvent("ghc:open-marketplace", { detail: { bucket: "cart", source: "header-cart" } }))
    } catch { /* */ }
  }

  const btn =
    "inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-full px-2 text-foreground/80 transition hover:bg-emerald-50/80 hover:text-emerald-900 active:scale-95 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"

  return (
    <div className={`flex items-center gap-0 ${className}`} role="group" aria-label="GreenHaven header actions">
      <button type="button" onClick={openCart} className={btn} aria-label={cartCount > 0 ? `Open Cart, ${cartCount} items` : "Open Cart"} title="Cart">
        <span className="relative inline-flex">
          <ShoppingCart size={17} aria-hidden />
          {cartCount > 0 ? (
            <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-background">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          ) : null}
        </span>
        {showLabels ? <span className="text-[11px] font-bold">Cart</span> : null}
      </button>
      <button type="button" onClick={openDiscovery} className={btn} aria-label="Open Discovery" title="Discovery">
        <Compass size={17} aria-hidden />
        {showLabels ? <span className="text-[11px] font-bold">Discover</span> : null}
      </button>
      {showNotifications ? (
        <Suspense fallback={<span className="h-10 w-10 shrink-0" aria-hidden="true" />}>
          <NotificationBell />
        </Suspense>
      ) : null}
    </div>
  )
}
