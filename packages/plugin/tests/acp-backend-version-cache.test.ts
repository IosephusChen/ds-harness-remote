import { describe, expect, it, vi } from 'vitest'
import type { CursorAcpLike } from '../src/acp/adapters/cursor-process.js'
import type { SafeLogger } from '../src/logging.js'

const { probeBackendVersionMock } = vi.hoisted(() => ({ probeBackendVersionMock: vi.fn() }))

vi.mock('../src/acp/backend-installer.js', async importOriginal => {
  const actual = await importOriginal<typeof import('../src/acp/backend-installer.js')>()
  return { ...actual, probeBackendVersion: probeBackendVersionMock }
})

import { AcpRemoteGateway } from '../src/acp/gateway.js'

function silentLogger(): SafeLogger {
  return {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  } as unknown as SafeLogger
}

function readyAcp(): CursorAcpLike {
  return {
    start: vi.fn(async () => undefined),
    isReady: () => true,
    call: vi.fn(async () => ({})),
    respond: vi.fn(async () => undefined),
    respondError: vi.fn(async () => undefined),
    onInbound: () => () => undefined,
    onUnavailable: () => () => undefined,
    close: vi.fn(async () => undefined),
  }
}

describe('AcpRemoteGateway backend versions', () => {
  it('reports known versions without waiting for a slow probe', async () => {
    probeBackendVersionMock.mockReset()
    let releaseProbe: ((value: string | undefined) => void) | undefined
    const pending = new Promise<string | undefined>(resolve => { releaseProbe = resolve })
    probeBackendVersionMock.mockReturnValueOnce(pending)
    const gateway = new AcpRemoteGateway({
      enabled: true,
      backends: [{ id: 'claude', enabled: true, command: 'fixture', args: [] }],
    }, silentLogger(), () => readyAcp())
    await gateway.start()
    try {
      expect(await gateway.backendVersions()).toEqual({})
      releaseProbe?.('2.7.0')
      await vi.waitFor(async () => {
        expect(await gateway.backendVersions()).toEqual({ claude: '2.7.0' })
      })
      expect(probeBackendVersionMock).toHaveBeenCalledTimes(1)
    } finally {
      await gateway.close()
    }
  })

  it('retries a failed probe on a later list', async () => {
    probeBackendVersionMock.mockReset()
    probeBackendVersionMock.mockResolvedValueOnce(undefined).mockResolvedValue('2.7.0')
    const gateway = new AcpRemoteGateway({
      enabled: true,
      backends: [{ id: 'claude', enabled: true, command: 'fixture', args: [] }],
    }, silentLogger(), () => readyAcp())
    await gateway.start()
    try {
      await vi.waitFor(async () => {
        expect(await gateway.backendVersions()).toEqual({ claude: '2.7.0' })
      })
      await vi.waitFor(() => expect(probeBackendVersionMock.mock.calls.length).toBeGreaterThanOrEqual(2))
    } finally {
      await gateway.close()
    }
  })

  it('re-probes after reconfigure and after the cached version expires', async () => {
    probeBackendVersionMock.mockReset()
    probeBackendVersionMock.mockResolvedValue('2.7.0')
    const now = vi.spyOn(Date, 'now')
    try {
      now.mockReturnValue(1_000)
      const config = {
        enabled: true,
        backends: [{ id: 'claude', enabled: true, command: 'fixture', args: [] }],
      }
      const gateway = new AcpRemoteGateway(config, silentLogger(), () => readyAcp())
      await gateway.start()
      try {
        await vi.waitFor(async () => {
          expect(await gateway.backendVersions()).toEqual({ claude: '2.7.0' })
        })
        const afterStart = probeBackendVersionMock.mock.calls.length
        now.mockReturnValue(1_000 + 6 * 60_000)
        expect(await gateway.backendVersions()).toEqual({})
        await vi.waitFor(async () => {
          expect(await gateway.backendVersions()).toEqual({ claude: '2.7.0' })
        })
        expect(probeBackendVersionMock.mock.calls.length).toBe(afterStart + 1)

        await gateway.reconfigure({ ...config, backends: [{ ...config.backends[0]!, command: 'next' }] })
        await vi.waitFor(async () => {
          expect(await gateway.backendVersions()).toEqual({ claude: '2.7.0' })
        })
        expect(probeBackendVersionMock.mock.calls.length).toBe(afterStart + 2)
      } finally {
        await gateway.close()
      }
    } finally {
      now.mockRestore()
    }
  })
})
