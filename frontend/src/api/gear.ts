import { getJson, postJson } from './client'

export type GearItem = {
  id: number
  ownerId: number
  name: string
  category: string
}

export function getGear(signal: AbortSignal): Promise<GearItem[]> {
  return getJson<GearItem[]>('/api/gear', signal)
}

export function createGear(gear: Omit<GearItem, 'id'>): Promise<GearItem> {
  return postJson<GearItem>('/api/gear', gear)
}
