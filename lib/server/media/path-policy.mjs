/** Shared media storage path and metadata policy. Server-only callers use session-derived owner IDs. */
export const MEDIA_CATEGORIES = Object.freeze(["audio", "documents", "avatars", "images", "videos"])
export const MAX_MEDIA_BYTES = 50 * 1024 * 1024
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024
export const MEDIA_ALLOWED_MIME_TYPES = Object.freeze([
  "application/pdf",
  "audio/aac",
  "audio/flac",
  "audio/mp4",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/webm",
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
  "video/webm",
])
export const MEDIA_BUCKET_POLICY = Object.freeze({
  public: false,
  fileSizeLimit: MAX_MEDIA_BYTES,
  allowedMimeTypes: MEDIA_ALLOWED_MIME_TYPES,
})

/** Identify actual media format from a bounded file prefix, never from client MIME metadata. */
export function sniffMediaMime(value) {
  const buf = value instanceof Uint8Array ? value : new Uint8Array()
  if (buf.length < 12) return null
  const ascii = (start, end) => String.fromCharCode(...buf.subarray(start, end))
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg"
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png"
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return "image/gif"
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp"
  if (ascii(0, 4) === "%PDF") return "application/pdf"
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12).toLowerCase()
    if (brand.startsWith("qt")) return "video/quicktime"
    if (brand === "avif" || brand === "avis") return "image/avif"
    if (["isom", "iso2", "iso3", "iso4", "iso5", "iso6", "mp41", "mp42", "avc1", "dash", "m4v ", "msnv"].includes(brand) || brand.startsWith("3gp")) return "video/mp4"
    if (brand === "m4a " || brand === "mp4a") return "audio/mp4"
    return null
  }
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return "video/webm"
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE") return "audio/wav"
  if (ascii(0, 4) === "fLaC") return "audio/flac"
  if (ascii(0, 4) === "OggS") return "audio/ogg"
  if (buf[0] === 0xff && (buf[1] & 0xf6) === 0xf0) return "audio/aac"
  if (ascii(0, 3) === "ID3" || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return "audio/mpeg"
  return null
}

/** WebM is a shared container; audio/webm is valid for its WebM signature. */
export function mediaMimeMatchesSignature(mimeType, signatureMime) {
  return mimeType === signatureMime || (mimeType === "audio/webm" && signatureMime === "video/webm")
}
/** Compare Storage API/catalog bucket metadata with the canonical private policy. */
export function matchesMediaBucketPolicy(value) {
  if (!value || typeof value !== "object") return false
  const allowed = Array.isArray(value.allowed_mime_types)
    ? value.allowed_mime_types.filter((item) => typeof item === "string").sort()
    : null
  const expected = [...MEDIA_BUCKET_POLICY.allowedMimeTypes].sort()
  return value.public === MEDIA_BUCKET_POLICY.public
    && Number(value.file_size_limit) === MEDIA_BUCKET_POLICY.fileSizeLimit
    && Boolean(allowed)
    && allowed.length === expected.length
    && allowed.every((mime, index) => mime === expected[index])
}

/** Single source of truth for ingress and finalization byte limits. */
export function maxMediaBytesForMime(mimeType) {
  const mime = typeof mimeType === "string" ? mimeType.toLowerCase() : ""
  if (MIME_KIND.video.has(mime)) return MAX_VIDEO_BYTES
  if (MIME_KIND.image.has(mime) || MIME_KIND.file.has(mime)) return MAX_MEDIA_BYTES
  return 0
}

const MIME_EXTENSIONS = Object.freeze({
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/gif": ["gif"],
  "image/avif": ["avif"],
  "video/mp4": ["mp4"],
  "video/webm": ["webm"],
  "video/quicktime": ["mov"],
  "application/pdf": ["pdf"],
  "audio/mpeg": ["mp3"],
  "audio/mp4": ["m4a"],
  "audio/aac": ["aac"],
  "audio/ogg": ["ogg"],
  "audio/wav": ["wav"],
  "audio/webm": ["webm"],
  "audio/flac": ["flac"],
})
const MIME_KIND = Object.freeze({
  image: new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]),
  video: new Set(["video/mp4", "video/webm", "video/quicktime"]),
  file: new Set(["application/pdf", "audio/mpeg", "audio/mp4", "audio/aac", "audio/ogg", "audio/wav", "audio/webm", "audio/flac"]),
})

const UUID_FILENAME = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.([a-z0-9]{2,5})$/i

export function isSafeMediaBucket(bucket) {
  return typeof bucket === "string" && /^[a-z0-9][a-z0-9_-]{1,61}[a-z0-9]$/.test(bucket)
}

export function isSafeMediaOwnerId(ownerId) {
  return typeof ownerId === "string" && ownerId.length > 0 && ownerId.length <= 256 &&
    !/[\\/\u0000-\u001f\u007f]/.test(ownerId) && ownerId !== "." && ownerId !== ".."
}

export function buildOwnedMediaPath(ownerId, category, fileName) {
  if (!isSafeMediaOwnerId(ownerId) || !MEDIA_CATEGORIES.includes(category)) return null
  const parsed = typeof fileName === "string" ? UUID_FILENAME.exec(fileName) : null
  if (!parsed || !Object.values(MIME_EXTENSIONS).some((extensions) => extensions.includes(parsed[1].toLowerCase()))) return null
  return `${ownerId}/${category}/${fileName}`
}

export function parseOwnedMediaPath(ownerId, storagePath) {
  if (!isSafeMediaOwnerId(ownerId) || typeof storagePath !== "string" || storagePath.length > 1024) return null
  if (storagePath.startsWith("/") || storagePath.includes("\\") || /[\u0000-\u001f\u007f]/.test(storagePath)) return null
  const parts = storagePath.split("/")
  if (parts.length !== 3 || parts[0] !== ownerId || !MEDIA_CATEGORIES.includes(parts[1])) return null
  if (parts.some((part) => !part || part === "." || part === "..")) return null
  const match = UUID_FILENAME.exec(parts[2])
  if (!match || !Object.values(MIME_EXTENSIONS).some((extensions) => extensions.includes(match[1].toLowerCase()))) return null
  return { ownerId: parts[0], category: parts[1], fileName: parts[2], extension: match[1].toLowerCase() }
}


export function mediaCategoryMatches(category, mediaKind, mimeType) {
  const mime = typeof mimeType === "string" ? mimeType.toLowerCase() : ""
  if (mediaKind === "image") return category === "images" || category === "avatars"
  if (mediaKind === "video") return category === "videos"
  if (mediaKind === "file") return mime === "application/pdf" ? category === "documents" : category === "audio"
  return false
}

export function validateMediaMetadata(input) {
  const { mediaKind, mimeType, byteSize, width = null, height = null, durationMs = null } = input || {}
  const mime = typeof mimeType === "string" ? mimeType.toLowerCase() : ""
  if (!MIME_KIND[mediaKind]?.has(mime)) return "MIME_KIND_MISMATCH"
  const maximumBytes = maxMediaBytesForMime(mime)
  if (!Number.isSafeInteger(byteSize) || byteSize <= 0 || byteSize > maximumBytes) return "INVALID_BYTE_SIZE"
  const widthMax = 20_000
  const durationMax = 12 * 60 * 60 * 1000
  for (const [name, value, max] of [["width", width, widthMax], ["height", height, widthMax], ["durationMs", durationMs, durationMax]]) {
    if (value != null && (!Number.isSafeInteger(value) || value < 0 || value > max)) return `INVALID_${name.toUpperCase()}`
  }
  return null
}

export function mediaExtensionMatchesMime(fileName, mimeType) {
  const match = typeof fileName === "string" ? UUID_FILENAME.exec(fileName) : null
  const mime = typeof mimeType === "string" ? mimeType.toLowerCase() : ""
  return Boolean(match && MIME_EXTENSIONS[mime]?.includes(match[1].toLowerCase()))
}
