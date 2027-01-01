import { describe, expect, it } from 'vitest'
import { ago } from './time'

describe('ago', () => {
  const now = Date.parse('2025-01-01T12:00:00Z')
  it('formats', () => {
    expect(ago(undefined, now)).toBe('never')
    expect(ago('2025-01-01T11:59:50Z', now)).toBe('just now')
    expect(ago('2025-01-01T11:30:00Z', now)).toBe('30m ago')
    expect(ago('2025-01-01T10:15:00Z', now)).toBe('1h 45m ago')
  })
})
