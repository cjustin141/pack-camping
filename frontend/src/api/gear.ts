import { deleteResource, getJson, postJson, putJson } from './client'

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

export function updateGear(gear: GearItem): Promise<void> {
  return putJson(`/api/gear/${gear.id}`, gear)
}

export function deleteGear(id: number): Promise<void> {
  return deleteResource(`/api/gear/${id}`)
}
