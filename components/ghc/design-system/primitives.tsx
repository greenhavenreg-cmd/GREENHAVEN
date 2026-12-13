import type { ReactNode } from "react"

type BaseProps = { className?: string; children?: ReactNode }

function classes(...values: Array<string | undefined>) {
  return values.filter(Boolean).join(" ")
}

/** Opt-in page frame for reconstructed screens; does not own routing or data. */
export function FoundationPage({ className, children }: BaseProps) {
  return <div data-gh-foundation className={classes("gh-ds-page gh-ds-stack", className)}>{children}</div>
}

/** Consistent section heading with optional supporting copy and action slot. */
export function FoundationSectionHeading({
  title,
  description,
  action,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <header className={classes("gh-ds-section-heading", className)}>
      <div className="min-w-0">
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  )
}

/** Semantic surface wrapper. Domain actions remain owned by its children. */
export function FoundationSurface({ className, children }: BaseProps) {
  return <section className={classes("gh-ds-surface", className)}>{children}</section>
}

/** Metric presentation only; callers must provide authoritative values. */
export function FoundationMetric({
  label,
  value,
  detail,
  className,
}: {
  label: string
  value: ReactNode
  detail?: ReactNode
  className?: string
}) {
  return (
    <section className={classes("gh-ds-surface gh-ds-metric", className)} aria-label={label}>
      <span className="gh-ds-metric-label">{label}</span>
      <strong className="gh-ds-metric-value">{value}</strong>
      {detail ? <span className="text-sm text-muted-foreground">{detail}</span> : null}
    </section>
  )
}

/** Explicit content-state primitive; caller chooses the correct state semantics. */
export function FoundationState({
  title,
  description,
  action,
  className,
  role = "status",
}: {
  title: string
  description?: string
  action?: ReactNode
  className?: string
  role?: "status" | "alert"
}) {
  return (
    <div className={classes("gh-ds-surface gh-ds-state", className)} role={role}>
      <div data-state-title>{title}</div>
      {description ? <p data-state-description>{description}</p> : null}
      {action}
    </div>
  )
}


/** Responsive page title frame. The caller owns breadcrumbs and actions. */
export function FoundationPageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: {
  title: string
  description?: string
  eyebrow?: string
  actions?: ReactNode
  className?: string
}) {
  return (
    <header className={classes("gh-ds-page-header", className)}>
      <div className="min-w-0">
        {eyebrow ? <p className="mb-2 text-xs font-semibold uppercase tracking-[.12em] text-muted-foreground">{eyebrow}</p> : null}
        <h1 className="gh-ds-page-title">{title}</h1>
        {description ? <p className="gh-ds-page-description">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}

/** Context-neutral card frame; avoid using it for every information shape. */
export function FoundationCard({
  children,
  className,
  as = "section",
  label,
}: BaseProps & {
  as?: "section" | "article" | "div"
  label?: string
}) {
  const shared = { className: classes("gh-ds-card", className), ...(label ? { "aria-label": label } : {}) }
  if (as === "article") return <article {...shared}>{children}</article>
  if (as === "div") return <div {...shared}>{children}</div>
  return <section {...shared}>{children}</section>
}

/** Row primitive for settings, activity and compact metadata lists. */
export function FoundationListRow({
  children,
  className,
  as = "div",
}: BaseProps & { as?: "div" | "li" }) {
  const classNames = classes("gh-ds-list-row", className)
  return as === "li" ? <li className={classNames}>{children}</li> : <div className={classNames}>{children}</div>
}

export function FoundationDivider({ className }: { className?: string }) {
  return <hr className={classes("gh-ds-divider", className)} />
}

/** Decorative loading block; parent should expose an appropriate live status. */
export function FoundationSkeleton({
  className,
  width,
  height,
}: {
  className?: string
  width?: string
  height?: string
}) {
  return <span aria-hidden="true" className={classes("gh-ds-skeleton", className)} style={{ width, height }} />
}
