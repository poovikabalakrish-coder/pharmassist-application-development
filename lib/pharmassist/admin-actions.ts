'use server'

import { eq, sql } from 'drizzle-orm'
import { pgTable, text } from 'drizzle-orm/pg-core'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/db'
import { pharmassistAccess, pharmassistState } from '@/lib/db/schema'
import { requireApprovedRole } from './access'

const users = pgTable('user', { id: text('id').primaryKey(), name: text('name').notNull(), email: text('email').notNull() })

export async function listAccessRequests() {
  await requireApprovedRole(['Admin'])
  return db.select({ userId: pharmassistAccess.userId, name: users.name, email: users.email, status: pharmassistAccess.status, role: pharmassistAccess.role, patientId: pharmassistAccess.patientId }).from(pharmassistAccess).innerJoin(users, eq(users.id, pharmassistAccess.userId)).orderBy(pharmassistAccess.createdAt)
}

export async function updateAccess(formData: FormData) {
  const current = await requireApprovedRole(['Admin'])
  const parsed = z.object({ userId: z.string().min(1).max(200), role: z.enum(['Patient', 'Doctor', 'Pharmacist', 'Nurse', 'Admin']), status: z.enum(['pending', 'approved', 'rejected']), patientId: z.string().max(40) }).parse(Object.fromEntries(formData))
  if (parsed.userId === current.user.id) throw new Error('You cannot change your own access.')
  const patientId = parsed.role === 'Patient' ? parsed.patientId.trim() : ''
  await db.transaction(async (tx) => {
    // Serialize assignments so concurrent approvals cannot link one patient to two accounts.
    await tx.execute(sql`select pg_advisory_xact_lock(78439210)`)
    const [admin] = await tx.select().from(pharmassistAccess).where(eq(pharmassistAccess.userId, current.user.id)).limit(1)
    if (!admin || admin.status !== 'approved' || admin.role !== 'Admin') throw new Error('Not authorized')
    if (parsed.status === 'approved' && parsed.role === 'Patient') {
      if (!patientId) throw new Error('An approved patient requires an assigned record.')
      const [state] = await tx.select({ payload: pharmassistState.payload }).from(pharmassistState).where(eq(pharmassistState.id, 'pharmassist-demo-clinical-state')).limit(1)
      if (!state?.payload.patients.some((patient) => patient.id === patientId)) throw new Error('Patient record not found.')
      const [existing] = await tx.select({ userId: pharmassistAccess.userId }).from(pharmassistAccess).where(sql`${pharmassistAccess.patientId} = ${patientId} AND ${pharmassistAccess.status} = 'approved' AND ${pharmassistAccess.userId} <> ${parsed.userId}`).limit(1)
      if (existing) throw new Error('Patient record is already assigned.')
    }
    await tx.update(pharmassistAccess).set({ role: parsed.role, status: parsed.status, patientId: patientId || null, updatedAt: new Date() }).where(eq(pharmassistAccess.userId, parsed.userId))
  })
  revalidatePath('/')
}
