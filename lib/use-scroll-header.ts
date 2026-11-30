"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export interface ScrollHeaderState {
  /** True after the scroll position crosses the compact threshold. */
  compact: boolean
  /** Kept for shared header compatibility; the expanded header is not directionally hidden. */
  hidden: boolean
  onScroll: (e: React.UIEvent<HTMLElement>) => void
  scrollRef: React.RefObject<HTMLDivElement | null>
}

/**
 * Stable scroll-linked header behaviour.
 * Uses a small enter/exit hysteresis band to avoid toggling at a single pixel
 * boundary during touch momentum, browser viewport changes and rubber-banding.
 * Navigation visibility is intentionally not controlled from this hook.
 */
export function useScrollHeader(options?: {
  threshold?: number
}): ScrollHeaderState {
  const threshold = Math.max(24, options?.threshold ?? 48)
  const [compact, setCompact] = useState(false)
  const compactRef = useRef(false)
  const frameRef = useRef<number | null>(null)
  const pendingTargetRef = useRef<HTMLElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  const onScroll = useCallback((e: React.UIEvent<HTMLElement>) => {
    pendingTargetRef.current = e.currentTarget
    if (frameRef.current !== null) return
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = null
      const target = pendingTargetRef.current
      if (!target) return
      const currentY = Math.max(0, target.scrollTop)
      const enterCompactAt = threshold
      const leaveCompactAt = Math.max(0, threshold - 20)
      const nextCompact = compactRef.current
        ? currentY > leaveCompactAt
        : currentY >= enterCompactAt

      if (nextCompact !== compactRef.current) {
        compactRef.current = nextCompact
        setCompact(nextCompact)
      }

    })
  }, [threshold])

  useEffect(() => () => {
    if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current)
    frameRef.current = null
    pendingTargetRef.current = null
  }, [])

  return { compact, hidden: false, onScroll, scrollRef }
}
