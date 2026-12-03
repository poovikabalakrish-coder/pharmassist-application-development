import { z } from 'zod'

export const roles = ['Doctor', 'Pharmacist', 'Nurse'] as const
export type Role = (typeof roles)[number]

export const prescriptionStatuses = [
  'Draft',
  'Awaiting Verification',
  'Verified',
  'Flagged for Review',
  'Approved for Dispensing',
  'Dispensed',
  'Administration Recorded',
  'Rejected',
] as const
export type PrescriptionStatus = (typeof prescriptionStatuses)[number]

export type Section =
  | 'Dashboard'
  | 'Patients'
  | 'Prescriptions'
  | 'AI Prescription Recognition'
  | 'Medication Verification'
  | 'Smart Dispensing'
  | 'Administration'
  | 'Audit Trail'
  | 'Settings'

export const medicationSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().max(160),
  strength: z.string().max(80),
  dosage: z.string().max(100),
  frequency: z.string().max(120),
  duration: z.string().max(100),
  route: z.string().max(80),
  instructions: z.string().max(500),
})

export const patientSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().min(1).max(160),
  dateOfBirth: z.string().max(40),
  age: z.number().int().min(0).max(125),
  sex: z.string().max(40),
  bloodGroup: z.string().max(8),
  allergies: z.array(z.string().max(120)).max(30),
  currentMedications: z.array(z.string().max(160)).max(50),
  conditions: z.array(z.string().max(160)).max(30),
  lastVisit: z.string().max(60),
})

const resolutionSchema = z.object({
  alertCode: z.string().max(80),
  note: z.string().min(8).max(1000),
  reviewedBy: z.string().max(120),
  role: z.enum(roles),
  reviewedAt: z.string().max(50),
})

const prescriptionSchema = z.object({
  id: z.string().min(1).max(80),
  patientId: z.string().min(1).max(40),
  createdAt: z.string().max(50),
  updatedAt: z.string().max(50),
  prescribedBy: z.string().max(120),
  status: z.enum(prescriptionStatuses),
  medicines: z.array(medicationSchema).min(1).max(20),
  note: z.string().max(1000),
  reviewResolutions: z.array(resolutionSchema).max(30),
  verificationReviewer: z.string().max(120),
  verifiedAt: z.string().max(50),
  rejectedReason: z.string().max(1000),
})

const auditEventSchema = z.object({
  id: z.string().max(80),
  timestamp: z.string().max(50),
  actor: z.string().max(120),
  role: z.enum(roles),
  action: z.string().max(180),
  target: z.string().max(160),
  detail: z.string().max(500),
  tone: z.enum(['success', 'warning', 'critical', 'neutral']),
})

const dispenseRecordSchema = z.object({
  id: z.string().max(80),
  prescriptionId: z.string().max(80),
  patientId: z.string().max(40),
  medicineId: z.string().max(80),
  medicineName: z.string().max(160),
  barcode: z.string().max(80),
  dispensedAt: z.string().max(50),
  dispensedBy: z.string().max(120),
})

const administrationRecordSchema = z.object({
  id: z.string().max(80),
  prescriptionId: z.string().max(80),
  patientId: z.string().max(40),
  medicineId: z.string().max(80),
  medicineName: z.string().max(160),
  barcode: z.string().max(80),
  route: z.string().max(80),
  administeredAt: z.string().max(50),
  administeredBy: z.string().max(120),
})

const cabinetCompartmentSchema = z.object({
  id: z.string().max(40),
  medicineName: z.string().max(160),
  strength: z.string().max(80),
  quantity: z.number().int().min(0).max(10000),
  lowAt: z.number().int().min(0).max(10000),
  location: z.string().max(80),
  barcode: z.string().max(80),
})

export const appStateSchema = z.object({
  patients: z.array(patientSchema).max(300),
  prescriptions: z.array(prescriptionSchema).max(500),
  auditTrail: z.array(auditEventSchema).max(1000),
  dispensingHistory: z.array(dispenseRecordSchema).max(1000),
  administrationHistory: z.array(administrationRecordSchema).max(1000),
  cabinet: z.array(cabinetCompartmentSchema).max(100),
})

export type MedicationOrder = z.infer<typeof medicationSchema>
export type Patient = z.infer<typeof patientSchema>
export type ReviewResolution = z.infer<typeof resolutionSchema>
export type Prescription = z.infer<typeof prescriptionSchema>
export type AuditEvent = z.infer<typeof auditEventSchema>
export type DispenseRecord = z.infer<typeof dispenseRecordSchema>
export type AdministrationRecord = z.infer<typeof administrationRecordSchema>
export type CabinetCompartment = z.infer<typeof cabinetCompartmentSchema>
export type AppState = z.infer<typeof appStateSchema>

export interface VerificationCheck {
  code: string
  label: string
  status: 'pass' | 'warning' | 'critical' | 'resolved'
  detail: string
  canResolve: boolean
}

export interface MedicationCatalogItem {
  name: string
  strength: string
  barcode: string
  maxDailyMg: number
  aliases: string[]
  compartment: string
}
