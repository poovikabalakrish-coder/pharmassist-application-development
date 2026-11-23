'use server'

import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { pharmassistState } from '@/lib/db/schema'
import { createDemoState } from './seed'
import { appStateSchema, type AppState } from './types'

const DEMO_STATE_ID = 'pharmassist-demo-clinical-state'
const DEMO_USER_ID = 'pharmassist-demo-workspace'

export async function loadPharmassistState(): Promise<{ state: AppState; storageReady: boolean }> {
  try {
    const [existing] = await db
      .select({ payload: pharmassistState.payload })
      .from(pharmassistState)
      .where(and(eq(pharmassistState.id, DEMO_STATE_ID), eq(pharmassistState.userId, DEMO_USER_ID)))
      .limit(1)

    if (existing) return { state: existing.payload, storageReady: true }

    const initialState = createDemoState()
    await db.insert(pharmassistState).values({
      id: DEMO_STATE_ID,
      userId: DEMO_USER_ID,
      payload: initialState,
    }).onConflictDoNothing({ target: pharmassistState.id })

    const [created] = await db
      .select({ payload: pharmassistState.payload })
      .from(pharmassistState)
      .where(and(eq(pharmassistState.id, DEMO_STATE_ID), eq(pharmassistState.userId, DEMO_USER_ID)))
      .limit(1)

    return { state: created?.payload ?? initialState, storageReady: Boolean(created) }
  } catch {
    return { state: createDemoState(), storageReady: false }
  }
}

export async function savePharmassistState(input: AppState) {
  const parsed = appStateSchema.safeParse(input)
  if (!parsed.success) throw new Error('The submitted demo state did not pass validation.')

  await db.insert(pharmassistState).values({
    id: DEMO_STATE_ID,
    userId: DEMO_USER_ID,
    payload: parsed.data,
  }).onConflictDoUpdate({
    target: pharmassistState.id,
    set: { payload: parsed.data, updatedAt: new Date() },
    where: eq(pharmassistState.userId, DEMO_USER_ID),
  })
}
