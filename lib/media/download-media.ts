/**
 * Client-side media download helpers.
 * Resolves private facade URLs → signed URL, then triggers a file download.
 * Fail-soft: never throws to the UI layer; returns a result object.
 */

import { isMediaFacadeUrl, resolveDisplayMediaUrl, toRelativeMediaFacadeUrl } from "@/lib/media/resolve-display-url"

export type DownloadMediaResult =
  | { ok: true; filename: string; via: "anchor" | "open" }
  | { ok: false; error: string }

export type DownloadMediaKind = "image" | "video" | "audio" | "file"

function guessExtension(url: string, kind?: DownloadMediaKind, mimeType?: string): string {
  const mime = String(mimeType || "").toLowerCase().split(";")[0].trim()
  const mimeExtensions: Record<string, string> = {
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif",
    "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
    "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/aac": "aac", "audio/ogg": "ogg", "audio/wav": "wav", "audio/webm": "webm", "audio/flac": "flac",
    "application/pdf": "pdf",
    "application/rtf": "rtf", "text/rtf": "rtf", "text/plain": "txt", "text/csv": "csv",
    "application/json": "json", "application/zip": "zip", "application/x-zip-compressed": "zip",
    "application/msword": "doc", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/vnd.ms-excel": "xls", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "application/vnd.ms-powerpoint": "ppt", "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
    "application/vnd.oasis.opendocument.text": "odt", "application/vnd.oasis.opendocument.spreadsheet": "ods",
    "application/vnd.oasis.opendocument.presentation": "odp", "application/octet-stream": "bin",
  }
  if (mimeExtensions[mime]) return mimeExtensions[mime]
  const lower = url.toLowerCase().split("?")[0]
  const match = lower.match(/\.([a-z0-9]{2,5})$/i)
  if (match) return match[1]
  if (kind === "video") return "mp4"
  if (kind === "audio") return "mp3"
  if (kind === "file") return "bin"
  return "jpg"
}

function filenameFromContentDisposition(header: string | null): string | undefined {
  if (!header) return undefined
  // RFC 5987 filename* takes precedence and may contain UTF-8 characters.
  const extended = header.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)
  if (extended?.[1]) {
    try { return decodeURIComponent(extended[1].trim().replace(/^["']|["']$/g, "")) } catch { /* use regular filename */ }
  }
  const regular = header.match(/filename\s*=\s*(?:"([^"]+)"|'([^']+)'|([^;]+))/i)
  return (regular?.[1] || regular?.[2] || regular?.[3])?.trim()
}

function buildFilename(opts?: { filename?: string; kind?: DownloadMediaKind; url?: string; mimeType?: string }): string {
  const extension = guessExtension(opts?.url || "", opts?.kind, opts?.mimeType)
  if (opts?.filename && opts.filename.trim()) {
    const base = opts.filename.trim().replace(/[^\w.\-]+/g, "_").slice(0, 80)
    if (/\.\w{2,8}$/.test(base)) return base
    return `${base}.${extension}`
  }
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")
  const prefix = opts?.kind === "video" ? "video" : opts?.kind === "audio" ? "audio" : opts?.kind === "file" ? "file" : "photo"
  return `greenhaven-${prefix}-${stamp}.${extension}`
}

function toast(message: string, type: "success" | "error" | "info" = "info") {
  try {
    window.dispatchEvent(new CustomEvent("ghc:toast", { detail: { message, type } }))
  } catch {
    /* */
  }
}

/**
 * Resolve a displayable absolute URL for download (signed if facade).
 */
export async function resolveDownloadableUrl(src: string): Promise<string | null> {
  const raw = String(src || "").trim()
  if (!raw) return null
  if (raw.startsWith("blob:") || raw.startsWith("data:")) return raw
  if (isMediaFacadeUrl(raw)) {
    const signed = await resolveDisplayMediaUrl(raw)
    if (signed) return signed
  }
  if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("/")) return raw
  return null
}

/**
 * Download media to the device. Prefer fetch→blob→object URL so CORS-safe
 * signed URLs still get a proper filename. Falls back to opening the URL.
 */
export async function downloadMedia(
  src: string,
  opts?: { filename?: string; kind?: DownloadMediaKind; mimeType?: string; silent?: boolean },
): Promise<DownloadMediaResult> {
  const resolved = await resolveDownloadableUrl(src)
  if (!resolved) {
    if (!opts?.silent) toast("Could not download — media unavailable", "error")
    return { ok: false, error: "UNAVAILABLE" }
  }

  // Fetch once and reuse the same authorized response for the download.
  // Same-origin media facades need the viewer's session cookies. Signed Storage
  // URLs are cross-origin bearer URLs and must not receive GreenHaven cookies.
  try {
    const requestUrl = new URL(resolved, window.location.href)
    const sameOrigin = requestUrl.origin === window.location.origin
    const response = await fetch(resolved, {
      mode: "cors",
      credentials: sameOrigin ? "include" : "omit",
      cache: "no-store",
    })
    if (!response.ok) {
      if (!opts?.silent) toast("Could not download this media. Check access and try again.", "error")
      return { ok: false, error: `HTTP_${response.status}` }
    }

    const blob = await response.blob()
    const mimeType = blob.type || opts?.mimeType || (
      opts?.kind === "video" ? "video/mp4"
        : opts?.kind === "audio" ? "audio/mpeg"
          : opts?.kind === "file" ? "application/octet-stream"
            : "image/jpeg"
    )
    const serverFilename = filenameFromContentDisposition(response.headers.get("content-disposition"))
    const filename = buildFilename({
      ...opts,
      filename: opts?.filename?.trim() || serverFilename,
      url: resolved,
      mimeType,
    })
    const objectUrl = URL.createObjectURL(blob)
    try {
      const anchor = document.createElement("a")
      anchor.href = objectUrl
      anchor.download = filename
      anchor.rel = "noopener"
      anchor.style.display = "none"
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      if (!opts?.silent) toast("Download started", "success")
      return { ok: true, filename, via: "anchor" }
    } finally {
      // Mobile browsers may begin the download asynchronously; do not revoke
      // the object URL immediately after the synthetic click.
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000)
    }
  } catch {
    // A CORS-limited browser may still open the authorized URL directly below.
  }

  const filename = buildFilename({ ...opts, url: resolved })
  try {
    const anchor = document.createElement("a")
    anchor.href = resolved
    anchor.download = filename
    anchor.target = "_blank"
    anchor.rel = "noopener noreferrer"
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    if (!opts?.silent) toast("Open the file and use your browser’s Save or Download option", "info")
    return { ok: true, filename, via: "open" }
  } catch {
    if (!opts?.silent) toast("Download is not available in this browser", "error")
    return { ok: false, error: "UNSUPPORTED" }
  }
}

/** Share media URL via Web Share API or clipboard. */
export async function shareMediaUrl(src: string, title = "GreenHaven media"): Promise<boolean> {
  const raw = String(src || "").trim()
  const resolved = await resolveDownloadableUrl(raw)
  // Never copy a short-lived signed Storage URL as a bearer credential.
  // Share the stable GreenHaven facade so each recipient is re-authorized.
  const link = isMediaFacadeUrl(raw) ? toRelativeMediaFacadeUrl(raw) : (resolved || raw)
  if (!link) {
    toast("Nothing to share", "error")
    return false
  }
  try {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      await navigator.share({ title, url: link.startsWith("http") ? link : undefined, text: link })
      return true
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return false
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(link)
      toast("Link copied", "success")
      return true
    }
  } catch {
    /* */
  }
  toast("Share is not available", "error")
  return false
}
