/**
 * GreenHaven canonical design-token contract (RUN578 / Phase 1).
 * CSS custom properties in app/gh-design-system.css are the runtime authority.
 * Keep legacy exports in lib/design-system.ts stable while consumers migrate.
 */
export const designTokens = {
  color: {
    canvas: "var(--gh-ds-color-canvas)",
    surface: "var(--gh-ds-color-surface)",
    surfaceRaised: "var(--gh-ds-color-surface-raised)",
    text: "var(--gh-ds-color-text)",
    textMuted: "var(--gh-ds-color-text-muted)",
    border: "var(--gh-ds-color-border)",
    accent: "var(--gh-ds-color-accent)",
    accentSoft: "var(--gh-ds-color-accent-soft)",
    success: "var(--gh-ds-color-success)",
    warning: "var(--gh-ds-color-warning)",
    danger: "var(--gh-ds-color-danger)",
    info: "var(--gh-ds-color-info)",
    mutedSurface: "var(--gh-ds-color-muted-surface)",
    input: "var(--gh-ds-color-input)",
    onAccent: "var(--gh-ds-color-on-accent)",
    overlay: "var(--gh-ds-color-overlay)",
    focus: "var(--gh-ds-color-focus)",
  },
  space: {
    1: "var(--gh-ds-space-1)", 2: "var(--gh-ds-space-2)", 3: "var(--gh-ds-space-3)",
    4: "var(--gh-ds-space-4)", 5: "var(--gh-ds-space-5)", 6: "var(--gh-ds-space-6)",
    7: "var(--gh-ds-space-7)", 8: "var(--gh-ds-space-8)",
  },
  radius: {
    sm: "var(--gh-ds-radius-sm)", md: "var(--gh-ds-radius-md)",
    lg: "var(--gh-ds-radius-lg)", xl: "var(--gh-ds-radius-xl)", pill: "9999px",
  },
  type: {
    display: "var(--gh-ds-type-display)", title: "var(--gh-ds-type-title)",
    heading: "var(--gh-ds-type-heading)", body: "var(--gh-ds-type-body)",
    meta: "var(--gh-ds-type-meta)",
  },
  elevation: {
    flat: "var(--gh-ds-elevation-flat)",
    low: "var(--gh-ds-elevation-low)",
    raised: "var(--gh-ds-elevation-raised)",
    overlay: "var(--gh-ds-elevation-overlay)",
  },
  density: {
    compact: "var(--gh-ds-density-compact)",
    comfortable: "var(--gh-ds-density-comfortable)",
    spacious: "var(--gh-ds-density-spacious)",
  },
  border: {
    subtle: "var(--gh-ds-border-subtle)",
    standard: "var(--gh-ds-border-standard)",
    strong: "var(--gh-ds-border-strong)",
  },
  breakpoint: {
    sm: "var(--gh-ds-breakpoint-sm)",
    md: "var(--gh-ds-breakpoint-md)",
    lg: "var(--gh-ds-breakpoint-lg)",
    xl: "var(--gh-ds-breakpoint-xl)",
  },
  motion: {
    fast: "var(--gh-ds-motion-fast)", standard: "var(--gh-ds-motion-standard)",
    slow: "var(--gh-ds-motion-slow)", easing: "var(--gh-ds-easing-standard)",
  },
  typography: {
    weightRegular: "var(--gh-ds-weight-regular)",
    weightMedium: "var(--gh-ds-weight-medium)",
    weightSemibold: "var(--gh-ds-weight-semibold)",
    weightBold: "var(--gh-ds-weight-bold)",
    lineHeightTight: "var(--gh-ds-line-height-tight)",
    lineHeightBody: "var(--gh-ds-line-height-body)",
    lineHeightRelaxed: "var(--gh-ds-line-height-relaxed)",
  },
  layer: {
    base: "var(--gh-ds-z-base)",
    sticky: "var(--gh-ds-z-sticky)",
    dropdown: "var(--gh-ds-z-dropdown)",
    overlay: "var(--gh-ds-z-overlay)",
    modal: "var(--gh-ds-z-modal)",
    toast: "var(--gh-ds-z-toast)",
  },
  layout: {
    pageGutter: "var(--gh-ds-page-gutter)", contentMax: "var(--gh-ds-content-max)",
    controlMinHeight: "var(--gh-ds-control-min-height)",
  },
} as const

export type DesignTokenPath = keyof typeof designTokens
