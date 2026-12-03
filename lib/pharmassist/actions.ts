'use server'

import { randomUUID } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { pharmassistAccess, pharmassistState } from '@/lib/db/schema'
import { getAccess, requireApprovedRole } from './access'
import { canApproveVerification, evaluatePrescription, findCatalogMedicine } from './rules'
import { appStateSchema, medicationSchema, patientSchema, type AppState, type AuditEvent, type Prescription, type Role } from './types'

const workspaceFilter = and(eq(pharmassistState.id, 'pharmassist-demo-clinical-state'), eq(pharmassistState.userId, 'pharmassist-demo-workspace'))
const id = z.string().trim().min(1).max(80)
const medicines = z.array(medicationSchema).min(1).max(20).refine((items) => new Set(items.map((item) => item.id)).size === items.length, 'Medicine IDs must be unique.')
const operationSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('createPrescription'), patientId: id, medicines, note: z.string().max(1000), status: z.enum(['Draft', 'Awaiting Verification']) }),
  z.object({ type: z.literal('addPatient'), patient: patientSchema.omit({ id: true, lastVisit: true }) }),
  z.object({ type: z.literal('updateMedicines'), prescriptionId: id, medicines }),
  z.object({ type: z.literal('resolveAlert'), prescriptionId: id, alertCode: id, note: z.string().trim().min(8).max(1000) }),
  z.object({ type: z.literal('verify'), prescriptionId: id }),
  z.object({ type: z.literal('approve'), prescriptionId: id }),
  z.object({ type: z.literal('flag'), prescriptionId: id }),
  z.object({ type: z.literal('reject'), prescriptionId: id }),
  z.object({ type: z.literal('dispense'), prescriptionId: id, medicineId: id, barcode: id }),
  z.object({ type: z.literal('administer'), prescriptionId: id, medicineId: id, barcode: id, patientCode: id }),
])
type Operation = z.infer<typeof operationSchema>

const allowedRoles: Record<Operation['type'], Role[]> = {
  createPrescription: ['Doctor'], addPatient: ['Doctor'], updateMedicines: ['Doctor'],
  resolveAlert: ['Doctor', 'Pharmacist'], verify: ['Doctor', 'Pharmacist'], approve: ['Doctor', 'Pharmacist'],
  flag: ['Doctor', 'Pharmacist'], reject: ['Doctor', 'Pharmacist'], dispense: ['Pharmacist'], administer: ['Nurse'],
}

class WorkflowError extends Error {}
function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw new WorkflowError(message)
}
function makeId(prefix: string) { return `${prefix}-${randomUUID()}` }

export async function loadStaffState(): Promise<AppState> {
  await requireApprovedRole(['Doctor', 'Pharmacist', 'Nurse'])
  const [row] = await db.select({ payload: pharmassistState.payload }).from(pharmassistState).where(workspaceFilter).limit(1)
  if (!row) throw new Error('The demo workspace is unavailable.')
  return appStateSchema.parse(row.payload)
}

export async function performStaffOperation(input: unknown): Promise<{ ok: true; state: AppState } | { ok: false; error: string }> {
  try {
    const parsed = operationSchema.safeParse(input)
    ensure(parsed.success, 'Invalid workflow details. Check the fields and try again.')
    const operation = parsed.data
    const current = await getAccess()
    ensure(current, 'Your session has expired. Please sign in again.')
    const result = await db.transaction(async (tx) => {
      const [access] = await tx.select().from(pharmassistAccess).where(eq(pharmassistAccess.userId, current.user.id)).for('update')
      ensure(access?.status === 'approved' && allowedRoles[operation.type].includes(access.role as Role), 'You are not authorized for this action.')
      const role = access.role as Role
      const actor = current.user.name.trim().slice(0, 120) || 'Staff member'
      const [row] = await tx.select().from(pharmassistState).where(workspaceFilter).for('update')
      ensure(row, 'The demo workspace is unavailable.')
      const state = appStateSchema.parse(row.payload)
      const now = new Date().toISOString()
      let action = ''
      let target = ''
      let detail = ''
      let tone: AuditEvent['tone'] = 'neutral'

      if (operation.type === 'addPatient') {
        ensure(state.patients.length < 300, 'Patient record limit reached.')
        const birthDate = operation.patient.dateOfBirth
        const parsedBirthDate = new Date(`${birthDate}T00:00:00.000Z`)
        ensure(operation.patient.name.trim().length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(birthDate) && !Number.isNaN(parsedBirthDate.valueOf()) && parsedBirthDate.toISOString().slice(0, 10) === birthDate && parsedBirthDate <= new Date(), 'Enter a name and valid date of birth.')
        const patient = patientSchema.parse({ ...operation.patient, name: operation.patient.name.trim(), id: makeId('PT'), lastVisit: 'Today' })
        state.patients.unshift(patient)
        action = 'Synthetic patient registered'; target = patient.id; detail = 'Synthetic demo record created.'
      } else if (operation.type === 'createPrescription') {
        ensure(state.patients.some((patient) => patient.id === operation.patientId), 'Patient record not found.')
        ensure(state.prescriptions.length < 500, 'Prescription record limit reached.')
        const prescription: Prescription = { id: makeId('PA'), patientId: operation.patientId, createdAt: now, updatedAt: now, prescribedBy: actor, status: operation.status, medicines: operation.medicines.map((medicine) => ({ ...medicine, id: makeId('MED') })), note: operation.note.trim(), reviewResolutions: [], verificationReviewer: '', verifiedAt: '', rejectedReason: '' }
        if (operation.status === 'Awaiting Verification') ensure(prescription.medicines.every((m) => [m.name, m.strength, m.dosage, m.frequency, m.duration, m.route].every((value) => value.trim())), 'Complete all required medicine fields before submitting.')
        state.prescriptions.unshift(prescription)
        action = operation.status === 'Draft' ? 'Prescription draft saved' : 'Prescription submitted'; target = prescription.id; detail = `${prescription.medicines.length} medicine(s) · ${prescription.patientId}`; tone = 'warning'
      } else {
        const prescription = state.prescriptions.find((item) => item.id === operation.prescriptionId)
        ensure(prescription, 'Prescription not found. Refresh and try again.')
        const patient = state.patients.find((item) => item.id === prescription.patientId)
        ensure(patient, 'Patient record not found.')
        target = prescription.id
        if (operation.type === 'updateMedicines') {
          ensure(['Awaiting Verification', 'Flagged for Review', 'Verified'].includes(prescription.status), 'This order can no longer be corrected.')
          ensure(operation.medicines.length === prescription.medicines.length && operation.medicines.every((item) => prescription.medicines.some((existing) => existing.id === item.id)), 'Order lines changed. Refresh before correcting them.')
          prescription.medicines = operation.medicines
          prescription.status = 'Awaiting Verification'; prescription.reviewResolutions = []; prescription.verificationReviewer = ''; prescription.verifiedAt = ''
          action = 'Prescription details corrected'; detail = 'Order returned to verification.'
        } else if (operation.type === 'resolveAlert') {
          ensure(['Awaiting Verification', 'Flagged for Review'].includes(prescription.status), 'This order is not awaiting review.')
          const check = evaluatePrescription(prescription, patient).find((item) => item.code === operation.alertCode)
          ensure(check?.canResolve && (check.status === 'critical' || check.status === 'warning'), 'This alert cannot be resolved or was already reviewed.')
          prescription.reviewResolutions.push({ alertCode: operation.alertCode, note: operation.note, reviewedBy: actor, role, reviewedAt: now })
          action = 'Safety alert reviewed'; detail = `${check.label} · professional review recorded`; tone = 'warning'
        } else if (operation.type === 'verify' || operation.type === 'approve') {
          ensure(operation.type === 'verify' ? ['Awaiting Verification', 'Flagged for Review'].includes(prescription.status) : prescription.status === 'Verified', 'The order is not in the required state. Refresh and try again.')
          ensure(canApproveVerification(evaluatePrescription(prescription, patient)), 'Resolve all alerts and required fields before proceeding.')
          prescription.status = operation.type === 'verify' ? 'Verified' : 'Approved for Dispensing'
          if (operation.type === 'verify') { prescription.verificationReviewer = actor; prescription.verifiedAt = now }
          action = operation.type === 'verify' ? 'Prescription verified' : 'Approved for dispensing'; detail = 'Configured demo checks completed, including documented reviews where applicable.'; tone = 'success'
        } else if (operation.type === 'flag' || operation.type === 'reject') {
          ensure(['Awaiting Verification', 'Flagged for Review', 'Verified'].includes(prescription.status), 'This order is not eligible for review.')
          ensure(operation.type !== 'flag' || prescription.status !== 'Flagged for Review', 'This order is already flagged.')
          prescription.status = operation.type === 'flag' ? 'Flagged for Review' : 'Rejected'
          prescription.verificationReviewer = ''; prescription.verifiedAt = ''
          if (operation.type === 'reject') prescription.rejectedReason = 'Rejected during professional review.'
          action = operation.type === 'flag' ? 'Prescription flagged for review' : 'Prescription rejected'; detail = 'Professional review recorded.'; tone = operation.type === 'flag' ? 'warning' : 'critical'
        } else if (operation.type === 'dispense' || operation.type === 'administer') {
          const medicine = prescription.medicines.find((item) => item.id === operation.medicineId)
          ensure(medicine, 'Medicine line not found.')
          const catalog = findCatalogMedicine(medicine.name)
          ensure(catalog && catalog.barcode === operation.barcode && catalog.strength.toLowerCase().replace(/\s/g, '') === medicine.strength.toLowerCase().replace(/\s/g, ''), 'Medicine, strength, or barcode does not match the demo catalog.')
          if (operation.type === 'dispense') {
            ensure(prescription.status === 'Approved for Dispensing', 'This order is not approved for dispensing.')
            ensure(!state.dispensingHistory.some((record) => record.prescriptionId === prescription.id && record.medicineId === medicine.id), 'This medicine line was already dispensed.')
            ensure(state.dispensingHistory.length < 1000, 'Dispensing history limit reached.')
            const cabinet = state.cabinet.find((item) => item.barcode === operation.barcode && item.strength.toLowerCase().replace(/\s/g, '') === medicine.strength.toLowerCase().replace(/\s/g, ''))
            ensure(cabinet && cabinet.quantity > 0, 'Matching cabinet stock is unavailable.')
            cabinet.quantity -= 1
            state.dispensingHistory.unshift({ id: makeId('DSP'), prescriptionId: prescription.id, patientId: patient.id, medicineId: medicine.id, medicineName: medicine.name, barcode: operation.barcode, dispensedAt: now, dispensedBy: actor })
            if (prescription.medicines.every((item) => state.dispensingHistory.some((record) => record.prescriptionId === prescription.id && record.medicineId === item.id))) prescription.status = 'Dispensed'
            action = 'Medication dispensed'; detail = `${medicine.name} · simulated barcode matched · cabinet ${cabinet.location}`
          } else {
            ensure(prescription.status === 'Dispensed' && patient.id.toUpperCase() === operation.patientCode.toUpperCase(), 'Patient or dispensing status did not match.')
            ensure(state.dispensingHistory.some((record) => record.prescriptionId === prescription.id && record.medicineId === medicine.id), 'Medicine has not been dispensed.')
            ensure(!state.administrationHistory.some((record) => record.prescriptionId === prescription.id && record.medicineId === medicine.id), 'This medicine line was already administered.')
            ensure(state.administrationHistory.length < 1000, 'Administration history limit reached.')
            state.administrationHistory.unshift({ id: makeId('ADM'), prescriptionId: prescription.id, patientId: patient.id, medicineId: medicine.id, medicineName: medicine.name, barcode: operation.barcode, route: medicine.route, administeredAt: now, administeredBy: actor })
            if (prescription.medicines.every((item) => state.administrationHistory.some((record) => record.prescriptionId === prescription.id && record.medicineId === item.id))) prescription.status = 'Administration Recorded'
            action = 'Administration recorded'; detail = `${medicine.name} · ${patient.id} · simulated checks`
          }
          tone = 'success'
        }
        prescription.updatedAt = now
      }
      state.auditTrail.unshift({ id: makeId('AUD'), timestamp: now, actor, role, action, target, detail: `${detail} · account ${current.user.id}`.slice(0, 500), tone })
      state.auditTrail = state.auditTrail.slice(0, 1000)
      const validated = appStateSchema.parse(state)
      await tx.update(pharmassistState).set({ payload: validated, updatedAt: new Date() }).where(workspaceFilter)
      return validated
    })
    return { ok: true, state: result }
  } catch (error) {
    if (error instanceof WorkflowError) return { ok: false, error: error.message }
    console.error('Staff workflow operation failed', error)
    return { ok: false, error: 'The change could not be saved. Refresh and try again.' }
  }
}
