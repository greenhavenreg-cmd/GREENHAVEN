"use client"

import { useId, useState } from "react"
import { Eye, EyeOff } from "lucide-react"

type Props = {
  id?: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete?: "current-password" | "new-password" | "off"
  disabled?: boolean
  className?: string
  hint?: string
}

/** Six-digit transaction PIN field: concealed by default with an explicit, accessible reveal control. */
export function SecurePinInput({ id, label, value, onChange, autoComplete = "off", disabled = false, className = "", hint }: Props) {
  const generatedId = useId()
  const inputId = id || generatedId
  const hintId = `${inputId}-hint`
  const [visible, setVisible] = useState(false)

  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={inputId} className="block text-[10px] font-bold text-muted-foreground">{label}</label>
      <div className="relative">
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          inputMode="numeric"
          pattern="[0-9]*"
          enterKeyHint="done"
          autoComplete={autoComplete}
          autoCapitalize="off"
          spellCheck={false}
          maxLength={6}
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
          disabled={disabled}
          className={`w-full rounded-xl border border-border/70 bg-background py-3 pl-3.5 pr-12 text-sm font-semibold tracking-[0.28em] text-foreground outline-none focus:border-emerald-600 focus-visible:ring-2 focus-visible:ring-emerald-600/30 disabled:opacity-60 ${className}`}
          placeholder="••••••"
          aria-describedby={hint ? hintId : undefined}
          aria-label={label}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          disabled={disabled}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-1 flex min-w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
        >
          {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
      </div>
      {hint ? <p id={hintId} className="text-[10px] leading-relaxed text-muted-foreground">{hint}</p> : null}
      <p className="text-[10px] text-muted-foreground">Exactly 6 digits · hidden while typing</p>
    </div>
  )
}
