import { describe, it, expect, beforeEach } from 'vitest'
import {
  getRandomMoniker,
  generateUserId,
  saveIdentity,
  loadIdentity,
  clearIdentity,
} from '../lib/identity'

describe('identity', () => {
  beforeEach(() => clearIdentity())

  it('loadIdentity returns null when nothing is stored', () => {
    expect(loadIdentity()).toBeNull()
  })

  it('saveIdentity and loadIdentity round-trip correctly', () => {
    saveIdentity('user_abc', 'The Dude', 'ABCD12')
    expect(loadIdentity()).toEqual({
      userId: 'user_abc',
      nickname: 'The Dude',
      roomCode: 'ABCD12',
    })
  })

  it('clearIdentity removes stored data', () => {
    saveIdentity('user_abc', 'The Dude', 'ABCD12')
    clearIdentity()
    expect(loadIdentity()).toBeNull()
  })

  it('loadIdentity returns null when only some keys are stored', () => {
    sessionStorage.setItem('cp_userId', 'user_abc')
    expect(loadIdentity()).toBeNull()
  })

  it('getRandomMoniker returns a non-empty string', () => {
    expect(getRandomMoniker().length).toBeGreaterThan(0)
  })

  it('generateUserId returns unique values', () => {
    const ids = new Set(Array.from({ length: 50 }, generateUserId))
    expect(ids.size).toBe(50)
  })

  it('loadIdentity returns identity when nickname is an empty string', () => {
    saveIdentity('user_abc', '', 'ABCD12')
    expect(loadIdentity()).toEqual({ userId: 'user_abc', nickname: '', roomCode: 'ABCD12' })
  })
})
