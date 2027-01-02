import type { RemoteMessage } from '@ds-harness-remote/protocol'

const BASE = 1024 * 1024
const MAX = 3 * BASE

/** One sample per serialized chunk. Include time waiting for the next read,
 * not just local socket writes. Interleaved transfers restart conservatively. */
export class RelayDownloadRate {
  private last?: { id: string; index: number; started: number; bytes: number }
  private rate = BASE
  private steady = 0

  get bytesPerSecond() { return this.rate }

  begin(message: RemoteMessage, now = performance.now()): this | undefined {
    if (message.type !== 'rpc.response') return
    const result = (message.payload as { result?: { kind?: string; transferId?: string; index?: number; data?: unknown } })?.result
    if (result?.kind !== 'workspace.binary.chunk' || !(result.data instanceof Uint8Array)
      || typeof result.transferId !== 'string' || typeof result.index !== 'number') return
    const previous = this.last
    this.last = { id: result.transferId, index: result.index, started: now, bytes: result.data.byteLength }
    if (!previous || previous.id !== result.transferId || previous.index + 1 !== result.index
      || now - previous.started >= 5000) {
      this.rate = BASE
      this.steady = 0
    } else {
      // Compare elapsed time against the paced cost of the Base64 wire payload.
      const budget = previous.bytes * 4 / 3 * 1000 / this.rate
      if (now - previous.started > budget * 1.5) this.backoff()
      else if (++this.steady >= 2) {
        this.rate = Math.min(MAX, this.rate + BASE / 2)
        this.steady = 0
      }
    }
    return this
  }

  backoff() {
    this.steady = 0
    this.rate = Math.max(BASE, this.rate / 2)
  }
}
