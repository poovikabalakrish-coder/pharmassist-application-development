import type { MedicationCatalogItem, Patient, Prescription, VerificationCheck } from './types'

export const medicationCatalog: MedicationCatalogItem[] = [
  { name: 'Amoxicillin', strength: '500 mg', barcode: 'PA-4001-882', maxDailyMg: 3000, aliases: ['amoxil'], compartment: 'A-01' },
  { name: 'Lisinopril', strength: '10 mg', barcode: 'PA-4002-118', maxDailyMg: 80, aliases: ['prinivil', 'zestril'], compartment: 'A-02' },
  { name: 'Atorvastatin', strength: '20 mg', barcode: 'PA-4003-227', maxDailyMg: 80, aliases: ['lipitor'], compartment: 'B-01' },
  { name: 'Metformin', strength: '500 mg', barcode: 'PA-4004-306', maxDailyMg: 2000, aliases: ['glucophage'], compartment: 'B-02' },
  { name: 'Warfarin', strength: '5 mg', barcode: 'PA-4005-415', maxDailyMg: 10, aliases: ['coumadin'], compartment: 'C-01' },
  { name: 'Aspirin', strength: '81 mg', barcode: 'PA-4006-524', maxDailyMg: 4000, aliases: ['acetylsalicylic acid'], compartment: 'C-02' },
  { name: 'Clopidogrel', strength: '75 mg', barcode: 'PA-4007-633', maxDailyMg: 300, aliases: ['plavix'], compartment: 'C-03' },
  { name: 'Clarithromycin', strength: '500 mg', barcode: 'PA-4008-742', maxDailyMg: 1000, aliases: ['biaxin'], compartment: 'D-01' },
]

export const interactionRules = [
  { medicines: ['warfarin', 'aspirin'], severity: 'critical', message: 'Increased bleeding risk when used together.' },
  { medicines: ['warfarin', 'clopidogrel'], severity: 'critical', message: 'Increased bleeding risk; professional review is required.' },
  { medicines: ['atorvastatin', 'clarithromycin'], severity: 'warning', message: 'Potential increase in statin exposure; review the combination.' },
] as const

export function normalizeMedicineName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

export function findCatalogMedicine(name: string) {
  const normalized = normalizeMedicineName(name)
  return medicationCatalog.find((item) =>
    [item.name, ...item.aliases].some((candidate) => normalizeMedicineName(candidate) === normalized),
  )
}

function parseMg(value: string) {
  const match = value.match(/([0-9]+(?:\.[0-9]+)?)\s*mg/i)
  return match ? Number(match[1]) : null
}

function frequencyPerDay(value: string) {
  const text = value.toLowerCase()
  const times = text.match(/(\d+)\s*(?:times|x)\s*(?:daily|a day|per day)?/)
  if (times) return Number(times[1])
  if (/three times|3 times|tid/.test(text)) return 3
  if (/twice|two times|bid/.test(text)) return 2
  if (/once|daily|every day|qd/.test(text)) return 1
  const hours = text.match(/every\s+(\d+)\s+hours?/)
  if (hours && Number(hours[1]) > 0) return Math.ceil(24 / Number(hours[1]))
  return null
}

function matchesMedicine(value: string, medicine: string) {
  const normalizedValue = normalizeMedicineName(value)
  const normalizedMedicine = normalizeMedicineName(medicine)
  if (!normalizedValue || !normalizedMedicine) return false
  return normalizedValue.includes(normalizedMedicine) || normalizedMedicine.includes(normalizedValue)
}

function allergyMatches(allergy: string, medicine: string) {
  const normalizedAllergy = normalizeMedicineName(allergy)
  const normalizedMedicine = normalizeMedicineName(medicine)
  if (!normalizedAllergy || !normalizedMedicine) return false
  if (normalizedAllergy === 'penicillin') return ['amoxicillin', 'amoxil'].some((name) => normalizedMedicine.includes(name))
  if (normalizedAllergy === 'sulfadrugs' || normalizedAllergy === 'sulfa') return normalizedMedicine.includes('sulf')
  return normalizedMedicine.includes(normalizedAllergy) || normalizedAllergy.includes(normalizedMedicine)
}

export function evaluatePrescription(prescription: Prescription, patient: Patient): VerificationCheck[] {
  const medicines = prescription.medicines
  const resolutions = new Set(prescription.reviewResolutions.map((resolution) => resolution.alertCode))
  const checks: VerificationCheck[] = []

  const allergyMedication = medicines.find((medicine) => patient.allergies.some((allergy) => allergyMatches(allergy, medicine.name)))
  checks.push({
    code: 'allergy',
    label: 'Patient allergies',
    status: allergyMedication ? (resolutions.has('allergy') ? 'resolved' : 'critical') : 'pass',
    detail: allergyMedication
      ? `${patient.name} has a recorded allergy to ${patient.allergies.find((allergy) => allergyMatches(allergy, allergyMedication.name))}. ${allergyMedication.name} requires documented professional review.`
      : patient.allergies.length
        ? `Recorded allergies reviewed: ${patient.allergies.join(', ')}. No direct match found in this order.`
        : 'No medication allergies are recorded for this patient.',
    canResolve: Boolean(allergyMedication),
  })

  const prescribedNames = medicines.map((medicine) => medicine.name)
  const existingNames = patient.currentMedications
  const allMedicationNames = [...prescribedNames, ...existingNames]
  const interaction = interactionRules.find((rule) =>
    rule.medicines.every((ruleMedicine) => allMedicationNames.some((name) => matchesMedicine(name, ruleMedicine))) &&
    rule.medicines.some((ruleMedicine) => prescribedNames.some((name) => matchesMedicine(name, ruleMedicine))),
  )
  checks.push({
    code: 'interaction',
    label: 'Drug interaction rules',
    status: interaction ? (resolutions.has('interaction') ? 'resolved' : interaction.severity === 'critical' ? 'critical' : 'warning') : 'pass',
    detail: interaction
      ? `${interaction.medicines.join(' + ')}: ${interaction.message}`
      : existingNames.length
        ? `Compared the order with ${existingNames.join(', ')} and checked order lines against each other. No configured interaction rule matched.`
        : 'Checked order lines against each other. No configured interaction rule matched.',
    canResolve: Boolean(interaction),
  })

  const incomplete = medicines.flatMap((medicine) => {
    const missing = [
      ['medicine name', medicine.name],
      ['strength', medicine.strength],
      ['dosage', medicine.dosage],
      ['frequency', medicine.frequency],
      ['duration', medicine.duration],
      ['route', medicine.route],
    ].filter(([, value]) => !String(value).trim()).map(([label]) => `${label} (${medicine.id})`)
    return missing
  })
  checks.push({
    code: 'missing',
    label: 'Required prescription details',
    status: incomplete.length ? 'warning' : 'pass',
    detail: incomplete.length ? `Missing: ${incomplete.join(', ')}. The prescribing doctor must correct the order.` : 'Medicine, strength, dosage, frequency, duration, and route are present.',
    canResolve: false,
  })

  const doseIssues: string[] = []
  let unknownMedicine = false
  for (const medicine of medicines) {
    const catalogItem = findCatalogMedicine(medicine.name)
    if (!catalogItem) {
      unknownMedicine = true
      continue
    }
    const amount = parseMg(medicine.strength)
    const count = frequencyPerDay(medicine.frequency)
    const units = Number(medicine.dosage.match(/^([0-9]+(?:\\.[0-9]+)?)/)?.[1] ?? 1)
    const dailyAmount = amount !== null && count !== null ? amount * count * units : null
    if (dailyAmount !== null && dailyAmount > catalogItem.maxDailyMg) {
      doseIssues.push(`${medicine.name}: ${dailyAmount} mg/day exceeds the configured ${catalogItem.maxDailyMg} mg/day demo limit.`)
    }
  }
  if (unknownMedicine) {
    checks.push({
      code: 'catalog', label: 'Medication safety rules',
      status: resolutions.has('catalog') ? 'resolved' : 'warning',
      detail: 'At least one medicine is not in the configured demo catalog. Verify the product and applicable safety limits manually.',
      canResolve: true,
    })
  } else {
    checks.push({
      code: 'catalog', label: 'Medication safety rules',
      status: doseIssues.length ? (resolutions.has('catalog') ? 'resolved' : 'critical') : 'pass',
      detail: doseIssues.length ? doseIssues.join(' ') : 'All medicines matched the configurable demo catalog and are within its sample daily dose limits.',
      canResolve: doseIssues.length > 0,
    })
  }

  checks.push({
    code: 'authorization',
    label: 'Prescription authorization',
    status: prescription.prescribedBy.trim() ? 'pass' : 'warning',
    detail: prescription.prescribedBy.trim() ? `Signed by ${prescription.prescribedBy}.` : 'Prescribing professional is missing.',
    canResolve: false,
  })

  return checks
}

export function canApproveVerification(checks: VerificationCheck[]) {
  return checks.every((check) => check.status === 'pass' || check.status === 'resolved')
}
