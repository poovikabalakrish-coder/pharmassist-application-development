import 'server-only'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { pharmassistState } from '@/lib/db/schema'
import { requireApprovedRole } from './access'

export async function getPatientData() {
  const { access } = await requireApprovedRole(['Patient'])
  if (!access.patientId) return null
  const [row] = await db.select({ payload: pharmassistState.payload }).from(pharmassistState).where(and(eq(pharmassistState.id, 'pharmassist-demo-clinical-state'), eq(pharmassistState.userId, 'pharmassist-demo-workspace'))).limit(1)
  const patient = row?.payload.patients.find((record) => record.id === access.patientId)
  if (!patient || !row) return null
  return {
    patient,
    prescriptions: row.payload.prescriptions.filter((order) => order.patientId === patient.id && ['Approved for Dispensing', 'Dispensed', 'Administration Recorded'].includes(order.status)).map(({ id, status, medicines, prescribedBy, createdAt }) => ({ id, status, medicines, prescribedBy, createdAt })),
  }
}
