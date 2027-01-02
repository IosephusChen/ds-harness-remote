import { expect, it } from 'vitest'
import { createRpcResponse } from '@ds-harness-remote/protocol'
import { RelayDownloadRate } from '../src/relay-download-rate.js'

it('ramps continuous downloads only, backs off on stalls and resets on transfer changes', () => {
  const rate = new RelayDownloadRate()
  const mib = 1024 * 1024
  const data = new Uint8Array(mib)
  const sample = (index: number, time: number, transferId = 'a') => rate.begin(
    createRpcResponse('r', { kind: 'workspace.binary.chunk', data, transferId, index }), time,
  )?.bytesPerSecond
  expect(rate.begin(createRpcResponse('r', { data }), 0)).toBeUndefined()
  expect(sample(0, 0)).toBe(mib)
  expect(sample(1, 1334)).toBe(mib)
  expect(sample(2, 2668)).toBe(1.5 * mib)
  for (let i = 3; i <= 10; i++) sample(i, 2668 + (i - 2) * 500)
  expect(rate.bytesPerSecond).toBe(3 * mib)
  rate.backoff()
  expect(rate.bytesPerSecond).toBe(1.5 * mib)
  expect(sample(11, 9000)).toBe(mib)
  expect(sample(12, 10334)).toBe(mib)
  expect(sample(13, 11668)).toBe(1.5 * mib)
  expect(sample(14, 12000, 'b')).toBe(mib)
})
