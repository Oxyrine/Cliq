import { describe, it, expect } from 'vitest'
import { generateRoomCode } from '../lib/roomCode'

describe('generateRoomCode', () => {
  it('generates a 6-character string', () => {
    expect(generateRoomCode()).toHaveLength(6)
  })

  it('uses only uppercase letters and digits', () => {
    const code = generateRoomCode()
    expect(code).toMatch(/^[A-Z0-9]{6}$/)
  })

  it('generates different codes across many calls', () => {
    const codes = new Set(Array.from({ length: 100 }, generateRoomCode))
    expect(codes.size).toBeGreaterThan(90)
  })
})
