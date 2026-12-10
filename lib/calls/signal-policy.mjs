/** Strict WebRTC signaling envelope validation before durable RPC persistence. */
const MAX_SDP_LENGTH = 12_000
const MAX_CANDIDATE_LENGTH = 4_096
const MAX_MID_LENGTH = 256

function isRecord(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function nullableBoundedString(value, max) {
  return value === null || value === undefined || (typeof value === 'string' && value.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value))
}

export function validateCallSignalPayload(kind, payload) {
  if (!isRecord(payload)) return { ok: false, error: 'INVALID_SIGNAL_PAYLOAD' }
  const keys = Object.keys(payload)
  if (kind === 'offer' || kind === 'answer') {
    if (keys.some((key) => key !== 'type' && key !== 'sdp')) return { ok: false, error: 'INVALID_SIGNAL_PAYLOAD' }
    if (payload.type !== kind || typeof payload.sdp !== 'string' || payload.sdp.length < 1 || payload.sdp.length > MAX_SDP_LENGTH || /[\u0000]/.test(payload.sdp)) {
      return { ok: false, error: 'INVALID_SESSION_DESCRIPTION' }
    }
    return { ok: true, payload: { type: kind, sdp: payload.sdp } }
  }
  if (kind === 'ice_candidate') {
    if (keys.length !== 1 || keys[0] !== 'candidate' || !isRecord(payload.candidate)) return { ok: false, error: 'INVALID_ICE_CANDIDATE' }
    const candidate = payload.candidate
    const candidateKeys = Object.keys(candidate)
    const allowed = new Set(['candidate', 'sdpMid', 'sdpMLineIndex', 'usernameFragment'])
    if (candidateKeys.some((key) => !allowed.has(key))) return { ok: false, error: 'INVALID_ICE_CANDIDATE' }
    if (typeof candidate.candidate !== 'string' || candidate.candidate.length < 1 || candidate.candidate.length > MAX_CANDIDATE_LENGTH || /[\u0000]/.test(candidate.candidate)) return { ok: false, error: 'INVALID_ICE_CANDIDATE' }
    if (!nullableBoundedString(candidate.sdpMid, MAX_MID_LENGTH) || !nullableBoundedString(candidate.usernameFragment, MAX_MID_LENGTH)) return { ok: false, error: 'INVALID_ICE_CANDIDATE' }
    if (candidate.sdpMLineIndex !== null && candidate.sdpMLineIndex !== undefined && (!Number.isSafeInteger(candidate.sdpMLineIndex) || candidate.sdpMLineIndex < 0 || candidate.sdpMLineIndex > 65535)) return { ok: false, error: 'INVALID_ICE_CANDIDATE' }
    return { ok: true, payload: { candidate: {
      candidate: candidate.candidate,
      ...(candidate.sdpMid !== undefined ? { sdpMid: candidate.sdpMid } : {}),
      ...(candidate.sdpMLineIndex !== undefined ? { sdpMLineIndex: candidate.sdpMLineIndex } : {}),
      ...(candidate.usernameFragment !== undefined ? { usernameFragment: candidate.usernameFragment } : {}),
    } } }
  }
  return { ok: false, error: 'INVALID_SIGNAL_KIND' }
}
