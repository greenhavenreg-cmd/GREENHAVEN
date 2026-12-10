"use client"

import { forwardRef, type ComponentPropsWithoutRef } from "react"

/**
 * Canonical search input contract for released GreenHaven surfaces.
 * Keeps native search semantics, bounded input, predictable mobile keyboard,
 * and accessible defaults without owning query state or changing domain logic.
 */
export const GHCSearchField = forwardRef<
  HTMLInputElement,
  ComponentPropsWithoutRef<"input">
>(function GHCSearchField({
  type: _type,
  maxLength,
  autoComplete,
  enterKeyHint,
  spellCheck,
  "aria-label": ariaLabel,
  ...props
}, ref) {
  return (
    <input
      {...props}
      ref={ref}
      type="search"
      maxLength={maxLength ?? 120}
      autoComplete={autoComplete ?? "off"}
      enterKeyHint={enterKeyHint ?? "search"}
      spellCheck={spellCheck ?? false}
      aria-label={ariaLabel || props.placeholder || "Search"}
      data-gh-search-field="true"
    />
  )
})

GHCSearchField.displayName = "GHCSearchField"
