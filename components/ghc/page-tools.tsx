"use client"

import { useEffect, useRef, useState } from "react"
import { ClipboardCopy, Download, FileDown, FileText, Link2, MoreHorizontal, X } from "lucide-react"
import { usePathname } from "next/navigation"
import { copyTextToClipboard } from "@/lib/product/essentials"

function getCurrentPageText(): string {
  const main = document.querySelector("main")
  return (main instanceof HTMLElement ? main.innerText : document.body.innerText)
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function announce(message: string, type: "success" | "error" | "info" = "info") {
  try {
    window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message, type } }))
  } catch {
    // Toast delivery must never block a page utility.
  }
}

/**
 * Global page utilities. Copy uses the user's current selection when present;
 * otherwise it copies readable text from the current main content region.
 * "Download page" opens the browser's native print dialog so users can save
 * the current page as a PDF without uploading page contents to a third party.
 */
export function PageTools() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const rootRef = useRef<HTMLDivElement>(null)
  const selectedTextRef = useRef("")

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  const captureSelection = () => {
    const selected = window.getSelection()?.toString().trim() || ""
    if (selected) selectedTextRef.current = selected
  }

  const copySelectedText = async () => {
    const selected = window.getSelection()?.toString().trim() || selectedTextRef.current
    if (!selected) {
      announce("Select some text first, then use Copy selected text.", "info")
      return
    }
    const ok = await copyTextToClipboard(selected)
    announce(ok ? "Selected text copied" : "Could not copy selected text", ok ? "success" : "error")
    if (ok) {
      selectedTextRef.current = ""
      setOpen(false)
    }
  }

  const copyPageText = async () => {
    const content = getCurrentPageText()
    if (!content) {
      announce("There is no page text to copy.", "info")
      return
    }
    const ok = await copyTextToClipboard(content)
    announce(ok ? "Page text copied" : "Could not copy page text", ok ? "success" : "error")
    if (ok) setOpen(false)
  }

  const downloadPageText = () => {
    const content = getCurrentPageText()
    if (!content) {
      announce("There is no page text to download.", "info")
      return
    }
    const safeTitle = (document.title || "greenhaven-page")
      .replace(/\s*[·|—-]\s*GreenHaven\s*$/i, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "greenhaven-page"
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = `${safeTitle}.txt`
    anchor.rel = "noopener"
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 2_000)
    announce("Page text download started", "success")
    setOpen(false)
  }

  const savePageAsPdf = () => {
    setOpen(false)
    announce("Choose Save as PDF in your browser’s print options.", "info")
    try {
      if (typeof window.print === "function") {
        window.print()
        return
      }
    } catch {
      // Fall back to a portable text export in restricted embedded browsers.
    }
    downloadPageText()
  }

  const copyPageLink = async () => {
    const ok = await copyTextToClipboard(window.location.href)
    announce(ok ? "Page link copied" : "Could not copy page link", ok ? "success" : "error")
    if (ok) setOpen(false)
  }

  return (
    <div ref={rootRef} className="gh-page-tools fixed bottom-[calc(var(--gh-bottom-nav-height,3.5rem)+env(safe-area-inset-bottom,0px)+0.75rem)] left-3 z-[115]">
      {open ? (
        <div
          className="mb-2 w-60 overflow-hidden rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-2xl"
          role="menu"
          aria-label="Page tools"
        >
          <button type="button" role="menuitem" onPointerDown={captureSelection} onClick={() => void copySelectedText()} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-muted">
            <ClipboardCopy size={17} aria-hidden /> Copy selected text
          </button>
          <button type="button" role="menuitem" onClick={() => void copyPageText()} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-muted">
            <FileText size={17} aria-hidden /> Copy page text
          </button>
          <button type="button" role="menuitem" onClick={downloadPageText} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-muted">
            <FileDown size={17} aria-hidden /> Download page text
          </button>
          <button type="button" role="menuitem" onClick={savePageAsPdf} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-muted">
            <Download size={17} aria-hidden /> Save page as PDF
          </button>
          <button type="button" role="menuitem" onClick={() => void copyPageLink()} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-muted">
            <Link2 size={17} aria-hidden /> Copy page link
          </button>
        </div>
      ) : null}
      <button
        type="button"
        aria-label={open ? "Close page tools" : "Open page tools"}
        aria-expanded={open}
        aria-haspopup="menu"
        onPointerDown={captureSelection}
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-lg backdrop-blur hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {open ? <X size={19} aria-hidden /> : <MoreHorizontal size={20} aria-hidden />}
      </button>
    </div>
  )
}
