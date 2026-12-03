'use server'

import type { AppState } from './types'

export async function loadPharmassistState(): Promise<{ state: AppState; storageReady: boolean }> {
  throw new Error('The legacy shared workspace is disabled until its workflow is protected by server-side authorization.')
}

export async function savePharmassistState(_input: AppState): Promise<void> {
  throw new Error('The legacy snapshot write is disabled until workflow authorization is implemented.')
}
