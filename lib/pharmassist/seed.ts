import type { AppState } from './types'

const now = new Date().toISOString()
const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

export function createDemoState(): AppState {
  return {
    patients: [
      {
        id: 'PT-2018', name: 'Lila Thompson', dateOfBirth: '1988-04-10', age: 38, sex: 'Female', bloodGroup: 'O+',
        allergies: ['Penicillin'], currentMedications: ['Metformin 500 mg'], conditions: ['Type 2 diabetes'], lastVisit: 'Today, 09:12',
      },
      {
        id: 'PT-2042', name: 'Jordan Lee', dateOfBirth: '1964-08-21', age: 62, sex: 'Male', bloodGroup: 'A+',
        allergies: [], currentMedications: ['Amlodipine 5 mg'], conditions: ['Hypertension'], lastVisit: 'Today, 08:45',
      },
      {
        id: 'PT-2091', name: 'Priya Nair', dateOfBirth: '1979-02-14', age: 47, sex: 'Female', bloodGroup: 'B+',
        allergies: ['Sulfa drugs'], currentMedications: ['Warfarin 5 mg'], conditions: ['Atrial fibrillation'], lastVisit: 'Yesterday, 16:20',
      },
      {
        id: 'PT-2130', name: 'Mateo Garcia', dateOfBirth: '1975-11-03', age: 51, sex: 'Male', bloodGroup: 'AB+',
        allergies: [], currentMedications: ['Amlodipine 5 mg'], conditions: ['Hypertension'], lastVisit: 'Yesterday, 13:05',
      },
      {
        id: 'PT-2188', name: 'Evelyn Carter', dateOfBirth: '1953-06-28', age: 73, sex: 'Female', bloodGroup: 'O-',
        allergies: ['Aspirin'], currentMedications: ['Clopidogrel 75 mg'], conditions: ['Coronary artery disease'], lastVisit: 'Nov 19, 2026',
      },
    ],
    prescriptions: [
      {
        id: 'PA-2026-0901', patientId: 'PT-2018', createdAt: now, updatedAt: now, prescribedBy: 'Dr. Amina Patel',
        status: 'Awaiting Verification', note: 'Demo scenario: recorded penicillin allergy.', reviewResolutions: [], verificationReviewer: '', verifiedAt: '', rejectedReason: '',
        medicines: [{ id: 'MED-0901-1', name: 'Amoxicillin', strength: '500 mg', dosage: '1 capsule', frequency: 'Three times daily', duration: '7 days', route: 'Oral', instructions: 'Take with food.' }],
      },
      {
        id: 'PA-2026-0902', patientId: 'PT-2042', createdAt: now, updatedAt: now, prescribedBy: 'Dr. Amina Patel',
        status: 'Awaiting Verification', note: 'Complete demo order for a successful verification path.', reviewResolutions: [], verificationReviewer: '', verifiedAt: '', rejectedReason: '',
        medicines: [{ id: 'MED-0902-1', name: 'Lisinopril', strength: '10 mg', dosage: '1 tablet', frequency: 'Once daily', duration: '30 days', route: 'Oral', instructions: 'Take at the same time each day.' }],
      },
      {
        id: 'PA-2026-0903', patientId: 'PT-2091', createdAt: yesterday, updatedAt: yesterday, prescribedBy: 'Dr. Amina Patel',
        status: 'Awaiting Verification', note: 'Demo scenario: missing frequency requires correction.', reviewResolutions: [], verificationReviewer: '', verifiedAt: '', rejectedReason: '',
        medicines: [{ id: 'MED-0903-1', name: 'Atorvastatin', strength: '20 mg', dosage: '1 tablet', frequency: '', duration: '30 days', route: 'Oral', instructions: 'Take in the evening.' }],
      },
      {
        id: 'PA-2026-0904', patientId: 'PT-2130', createdAt: yesterday, updatedAt: yesterday, prescribedBy: 'Dr. Amina Patel',
        status: 'Approved for Dispensing', note: 'Ready for the pharmacist demonstration.', reviewResolutions: [], verificationReviewer: 'Noah Williams', verifiedAt: yesterday, rejectedReason: '',
        medicines: [{ id: 'MED-0904-1', name: 'Metformin', strength: '500 mg', dosage: '1 tablet', frequency: 'Twice daily', duration: '30 days', route: 'Oral', instructions: 'Take with meals.' }],
      },
      {
        id: 'PA-2026-0905', patientId: 'PT-2042', createdAt: yesterday, updatedAt: now, prescribedBy: 'Dr. Amina Patel',
        status: 'Dispensed', note: 'Ready for the nurse administration demonstration.', reviewResolutions: [], verificationReviewer: 'Noah Williams', verifiedAt: yesterday, rejectedReason: '',
        medicines: [{ id: 'MED-0905-1', name: 'Lisinopril', strength: '10 mg', dosage: '1 tablet', frequency: 'Once daily', duration: '30 days', route: 'Oral', instructions: 'Take at the same time each day.' }],
      },
      {
        id: 'PA-2026-0906', patientId: 'PT-2091', createdAt: now, updatedAt: now, prescribedBy: 'Dr. Amina Patel',
        status: 'Awaiting Verification', note: 'Demo scenario: configured interaction with current warfarin.', reviewResolutions: [], verificationReviewer: '', verifiedAt: '', rejectedReason: '',
        medicines: [{ id: 'MED-0906-1', name: 'Aspirin', strength: '81 mg', dosage: '1 tablet', frequency: 'Once daily', duration: '14 days', route: 'Oral', instructions: 'Take with food.' }],
      },
    ],
    auditTrail: [
      { id: 'AUD-1001', timestamp: now, actor: 'Dr. Amina Patel', role: 'Doctor', action: 'Prescription submitted', target: 'PA-2026-0901', detail: 'Amoxicillin 500 mg · PT-2018', tone: 'warning' },
      { id: 'AUD-1002', timestamp: now, actor: 'Dr. Amina Patel', role: 'Doctor', action: 'Prescription submitted', target: 'PA-2026-0902', detail: 'Lisinopril 10 mg · PT-2042', tone: 'neutral' },
      { id: 'AUD-1003', timestamp: yesterday, actor: 'Noah Williams', role: 'Pharmacist', action: 'Medication dispensed', target: 'PA-2026-0905', detail: 'Lisinopril 10 mg · barcode match', tone: 'success' },
      { id: 'AUD-1004', timestamp: yesterday, actor: 'Maya Chen', role: 'Nurse', action: 'Administration recorded', target: 'PA-2026-0888', detail: 'Demo history entry · PT-2042', tone: 'success' },
    ],
    dispensingHistory: [
      { id: 'DSP-2026-3001', prescriptionId: 'PA-2026-0905', patientId: 'PT-2042', medicineId: 'MED-0905-1', medicineName: 'Lisinopril', barcode: 'PA-4002-118', dispensedAt: yesterday, dispensedBy: 'Noah Williams' },
    ],
    administrationHistory: [
      { id: 'ADM-2026-1801', prescriptionId: 'PA-2026-0888', patientId: 'PT-2042', medicineId: 'MED-0888-1', medicineName: 'Amlodipine', barcode: 'PA-4003-227', route: 'Oral', administeredAt: yesterday, administeredBy: 'Maya Chen' },
    ],
    cabinet: [
      { id: 'CAB-A01', medicineName: 'Amoxicillin', strength: '500 mg', quantity: 24, lowAt: 8, location: 'A-01', barcode: 'PA-4001-882' },
      { id: 'CAB-A02', medicineName: 'Lisinopril', strength: '10 mg', quantity: 16, lowAt: 8, location: 'A-02', barcode: 'PA-4002-118' },
      { id: 'CAB-B01', medicineName: 'Atorvastatin', strength: '20 mg', quantity: 6, lowAt: 8, location: 'B-01', barcode: 'PA-4003-227' },
      { id: 'CAB-B02', medicineName: 'Metformin', strength: '500 mg', quantity: 32, lowAt: 10, location: 'B-02', barcode: 'PA-4004-306' },
      { id: 'CAB-C01', medicineName: 'Warfarin', strength: '5 mg', quantity: 11, lowAt: 5, location: 'C-01', barcode: 'PA-4005-415' },
      { id: 'CAB-C02', medicineName: 'Aspirin', strength: '81 mg', quantity: 18, lowAt: 8, location: 'C-02', barcode: 'PA-4006-524' },
    ],
  }
}
