export type CallSignalKind = 'offer' | 'answer' | 'ice_candidate'
export type CallSignalValidation =
  | { ok: true; payload: Record<string, unknown> }
  | { ok: false; error: string }
export function validateCallSignalPayload(kind: string, payload: unknown): CallSignalValidation
