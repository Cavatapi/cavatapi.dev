// Movement has its own short deadline: a lost response must not hold the input
// sender beyond the server's 600 ms stale-input cutoff. Never replay purchases
// or attacks automatically: a failed response may still have applied the action.
export const INPUT_TIMEOUT_MS = 500;

// Rebuild with copy-on-write: motion, audio and rendering retain prior snapshots.
// In particular, never patch an entity in place while interpolation still uses it.
export function applyStatePatch(before, patch) {
  if (patch === null) return before;
  if (!Array.isArray(patch)) throw new Error('Invalid state patch');
  if (patch[0] === 0) return patch[1];
  if (patch[0] === 1) {
    const next = {...before};
    for (const [key, change] of Object.entries(patch[1])) {
      if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error('Invalid state key');
      if (change[0] === 3) delete next[key];
      else next[key] = applyStatePatch(before?.[key], change);
    }
    return next;
  }
  if (patch[0] === 2) {
    const next = (before || []).slice(0, patch[1]);
    next.length = patch[1];
    for (const [index, change] of Object.entries(patch[2])) next[index] = applyStatePatch(before?.[index], change);
    return next;
  }
  throw new Error('Unknown state patch');
}

export class StateStream {
  constructor() { this.sequence = null; this.state = null; this.world = null; this.pending = new Map(); this.gapSince = null; }
  receive(packet, now = performance.now()) {
    // Support an older server during a client/server rollout.
    if (packet.v !== 2) return packet;
    if (this.sequence !== null && packet.seq <= this.sequence) return null;
    if (packet.full) {
      this.world = packet.world;
      this.state = {...packet.full, ...this.world};
      this.sequence = packet.seq;
      for (const [base, pending] of this.pending) if (pending.seq <= this.sequence) this.pending.delete(base);
    } else {
      this.pending.set(packet.base, packet);
    }
    let advanced = !!packet.full;
    while (this.state && this.pending.has(this.sequence)) {
      const next = this.pending.get(this.sequence);
      this.pending.delete(this.sequence);
      this.state = {...applyStatePatch(this.state, next.patch), ...this.world};
      this.sequence = next.seq;
      advanced = true;
    }
    // SSE normally preserves order. A short queue also tolerates delayed delivery
    // callbacks; a truly missing frame still reconnects within a bounded interval.
    if (this.pending.size) {
      if (advanced || this.gapSince === null) this.gapSince = now;
      if (this.pending.size > 32 || now - this.gapSince > 500) throw new Error('Missing state baseline');
    } else this.gapSince = null;
    return advanced ? this.state : null;
  }
}

export async function postJson(path, data = {}, {token, timeout = 6000, fetchImpl = fetch} = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let status;
  try {
    const response = await fetchImpl(`./api/${path}`, {
      method: 'POST', headers: {'Content-Type': 'application/json', ...(token ? {Authorization: `Bearer ${token}`} : {})},
      body: JSON.stringify(data), signal: controller.signal
    });
    status = response.status;
    let result;
    try { result = await response.json(); }
    catch {
      if (response.ok) throw new Error('The game server returned an incomplete response. Please try again.');
    }
    if (!response.ok) {
      const fallback = status === 401 ? 'Your room expired. Plant a new patch.'
        : status === 404 ? 'The game request was not found. Refresh the page to reconnect.'
        : 'The game server could not be reached. Please try again.';
      throw new Error(result?.error || fallback);
    }
    return result;
  } catch (cause) {
    const message = controller.signal.aborted ? 'The connection took too long. Please try again.'
      : status ? cause.message : 'Connection interrupted. Check your connection and try again.';
    const error = new Error(message, {cause});
    error.status = status;
    throw error;
  } finally { clearTimeout(timer); }
}
