'use client'

import { useState } from 'react'
import { AlertTriangle, Check, Search, ShieldAlert, X } from 'lucide-react'
import { savePharmassistState } from '@/lib/pharmassist/actions'
import { canApproveVerification, evaluatePrescription, findCatalogMedicine } from '@/lib/pharmassist/rules'
import type { AppState, AuditEvent, MedicationOrder, Prescription, PrescriptionStatus, Role, Section } from '@/lib/pharmassist/types'
import { AdministrationView } from './administration-view'
import { DashboardView } from './dashboard-view'
import { DispensingView } from './dispensing-view'
import { AppHeader, AppSidebar } from './navigation'
import { PrescriptionsView } from './prescribe-view'
import { RecognitionView } from './recognition-view'
import { AuditTrailView, PatientsView, SettingsView, type NewPatientInput } from './support-views'
import { VerificationView } from './verification-view'

const namesByRole: Record<Role, string> = {
  Doctor: 'Dr. Amina Patel',
  Pharmacist: 'Noah Williams',
  Nurse: 'Maya Chen',
}

function makeAuditEvent(role: Role, action: string, target: string, detail: string, tone: AuditEvent['tone']): AuditEvent {
  return {
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actor: namesByRole[role],
    role,
    action,
    target,
    detail,
    tone,
  }
}

function addAudit(state: AppState, event: AuditEvent): AppState {
  return { ...state, auditTrail: [event, ...state.auditTrail].slice(0, 1000) }
}

function makePrescriptionId() {
  return `PA-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`
}

export function PharmAssistApp({ initialState, storageReady: initialStorageReady }: { initialState: AppState; storageReady: boolean }) {
  const [state, setState] = useState(initialState)
  const [storageReady, setStorageReady] = useState(initialStorageReady)
  const [role, setRole] = useState<Role>('Doctor')
  const [activeSection, setActiveSection] = useState<Section>('Dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchValue, setSearchValue] = useState('')
  const [selectedPatientId, setSelectedPatientId] = useState(state.patients[0]?.id ?? '')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{ message: string; tone: 'success' | 'error' | 'info' } | null>(null)
  const alertCount = state.prescriptions.filter((item) => {
    if (!['Awaiting Verification', 'Flagged for Review'].includes(item.status)) return false
    const patient = state.patients.find((record) => record.id === item.patientId)
    return patient ? evaluatePrescription(item, patient).some((check) => check.status === 'critical' || check.status === 'warning') : false
  }).length

  function showNotice(message: string, tone: 'success' | 'error' | 'info' = 'info') {
    setNotice({ message, tone })
    window.setTimeout(() => setNotice((current) => current?.message === message ? null : current), 4200)
  }

  async function commit(buildNext: (current: AppState) => AppState, successMessage: string) {
    if (saving) return
    const nextState = buildNext(state)
    setSaving(true)
    try {
      await savePharmassistState(nextState)
      setState(nextState)
      setStorageReady(true)
      showNotice(successMessage, 'success')
    } catch {
      showNotice('The change was not saved to Neon. Check the database connection and retry.', 'error')
    } finally {
      setSaving(false)
    }
  }

  function createPrescription(input: { patientId: string; medicines: MedicationOrder[]; note: string }, status: PrescriptionStatus) {
    if (role !== 'Doctor') { showNotice('Switch to the Doctor demo role to create an order.', 'error'); return }
    if (!state.patients.some((patient) => patient.id === input.patientId)) { showNotice('Select a patient record before saving.', 'error'); return }
    const id = makePrescriptionId()
    const now = new Date().toISOString()
    const prescription: Prescription = {
      id,
      patientId: input.patientId,
      createdAt: now,
      updatedAt: now,
      prescribedBy: namesByRole[role],
      status,
      medicines: input.medicines,
      note: input.note,
      reviewResolutions: [],
      verificationReviewer: '',
      verifiedAt: '',
      rejectedReason: '',
    }
    const tone = status === 'Draft' ? 'neutral' : 'warning'
    const event = makeAuditEvent(role, status === 'Draft' ? 'Prescription draft saved' : 'Prescription submitted', id, `${input.medicines.length} medicine${input.medicines.length === 1 ? '' : 's'} · ${input.patientId}`, tone)
    void commit((current) => addAudit({ ...current, prescriptions: [prescription, ...current.prescriptions] }, event), status === 'Draft' ? 'Prescription draft saved.' : 'Prescription submitted for verification.')
  }

  function addPatient(input: NewPatientInput) {
    if (role !== 'Doctor') { showNotice('Switch to the Doctor demo role to register a patient.', 'error'); return }
    const id = `PT-${String(Date.now()).slice(-4)}`
    const patient = { ...input, id, lastVisit: 'Today' }
    const event = makeAuditEvent(role, 'Synthetic patient registered', id, `${patient.name} · demo record`, 'neutral')
    void commit((current) => addAudit({ ...current, patients: [patient, ...current.patients] }, event), 'Synthetic patient record added.')
    setSelectedPatientId(id)
  }

  function updateMedicines(prescriptionId: string, medicines: MedicationOrder[]) {
    if (role !== 'Doctor') { showNotice('Only the Doctor demo role can correct prescription details.', 'error'); return }
    const event = makeAuditEvent(role, 'Prescription details corrected', prescriptionId, 'Prescribing professional updated medication fields.', 'neutral')
    void commit((current) => addAudit({
      ...current,
      prescriptions: current.prescriptions.map((item) => item.id === prescriptionId
        ? { ...item, medicines, status: 'Awaiting Verification', updatedAt: new Date().toISOString(), reviewResolutions: [], verificationReviewer: '', verifiedAt: '' }
        : item),
    }, event), 'Corrected details saved and returned to the verification queue.')
  }

  function resolveAlert(prescriptionId: string, alertCode: string, note: string) {
    if (role !== 'Doctor' && role !== 'Pharmacist') { showNotice('Only an authorized professional can document a review.', 'error'); return }
    if (note.trim().length < 8) { showNotice('Add a brief clinical review note before documenting a resolution.', 'error'); return }
    const selected = state.prescriptions.find((item) => item.id === prescriptionId)
    const patient = state.patients.find((item) => item.id === selected?.patientId)
    const check = selected && patient ? evaluatePrescription(selected, patient).find((item) => item.code === alertCode) : undefined
    if (!selected || !check?.canResolve) { showNotice('This alert cannot be resolved using the demo workflow.', 'error'); return }
    const event = makeAuditEvent(role, 'Safety alert reviewed', prescriptionId, `${check.label} · note recorded by ${namesByRole[role]}`, 'warning')
    void commit((current) => addAudit({
      ...current,
      prescriptions: current.prescriptions.map((item) => item.id === prescriptionId
        ? { ...item, reviewResolutions: [...item.reviewResolutions.filter((resolution) => resolution.alertCode !== alertCode), { alertCode, note: note.trim(), reviewedBy: namesByRole[role], role, reviewedAt: new Date().toISOString() }], updatedAt: new Date().toISOString() }
        : item),
    }, event), 'Professional review note recorded. Continue to mark the order verified.')
  }

  function markVerified(prescriptionId: string) {
    if (role !== 'Doctor' && role !== 'Pharmacist') { showNotice('Only an authorized professional can verify an order.', 'error'); return }
    const prescription = state.prescriptions.find((item) => item.id === prescriptionId)
    const patient = state.patients.find((item) => item.id === prescription?.patientId)
    if (!prescription || !patient || !canApproveVerification(evaluatePrescription(prescription, patient))) { showNotice('Resolve all alerts and required fields before verification.', 'error'); return }
    const event = makeAuditEvent(role, 'Prescription verified', prescriptionId, `Safety checks completed by ${namesByRole[role]}.`, 'success')
    void commit((current) => addAudit({
      ...current,
      prescriptions: current.prescriptions.map((item) => item.id === prescriptionId
        ? { ...item, status: 'Verified', verificationReviewer: namesByRole[role], verifiedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
        : item),
    }, event), 'Verification complete. The order is ready for final approval.')
  }

  function approvePrescription(prescriptionId: string) {
    if (role !== 'Doctor' && role !== 'Pharmacist') { showNotice('Only an authorized professional can approve an order.', 'error'); return }
    const prescription = state.prescriptions.find((item) => item.id === prescriptionId)
    const patient = state.patients.find((item) => item.id === prescription?.patientId)
    if (!prescription || prescription.status !== 'Verified' || !patient || !canApproveVerification(evaluatePrescription(prescription, patient))) { showNotice('Verify the complete prescription before approving it for dispensing.', 'error'); return }
    const event = makeAuditEvent(role, 'Approved for dispensing', prescriptionId, `Approved by ${namesByRole[role]}.`, 'success')
    void commit((current) => addAudit({
      ...current,
      prescriptions: current.prescriptions.map((item) => item.id === prescriptionId
        ? { ...item, status: 'Approved for Dispensing', verificationReviewer: namesByRole[role], updatedAt: new Date().toISOString() }
        : item),
    }, event), 'Prescription approved for dispensing.')
  }

  function flagPrescription(prescriptionId: string) {
    if (role !== 'Doctor' && role !== 'Pharmacist') { showNotice('Only an authorized professional can flag an order.', 'error'); return }
    const event = makeAuditEvent(role, 'Prescription flagged for review', prescriptionId, `Review required · ${namesByRole[role]}`, 'warning')
    void commit((current) => addAudit({ ...current, prescriptions: current.prescriptions.map((item) => item.id === prescriptionId ? { ...item, status: 'Flagged for Review', updatedAt: new Date().toISOString() } : item) }, event), 'Prescription flagged for further review.')
  }

  function rejectPrescription(prescriptionId: string) {
    if (role !== 'Doctor' && role !== 'Pharmacist') { showNotice('Only an authorized professional can reject an order.', 'error'); return }
    const event = makeAuditEvent(role, 'Prescription rejected', prescriptionId, `Rejected during professional review by ${namesByRole[role]}.`, 'critical')
    void commit((current) => addAudit({ ...current, prescriptions: current.prescriptions.map((item) => item.id === prescriptionId ? { ...item, status: 'Rejected', rejectedReason: 'Rejected during professional review.', updatedAt: new Date().toISOString() } : item) }, event), 'Prescription rejected and recorded in the audit trail.')
  }

  function dispenseMedicine(prescriptionId: string, medicineId: string, barcode: string) {
    if (role !== 'Pharmacist') { showNotice('Switch to the Pharmacist demo role to dispense medicine.', 'error'); return }
    const prescription = state.prescriptions.find((item) => item.id === prescriptionId)
    const medicine = prescription?.medicines.find((item) => item.id === medicineId)
    const catalog = medicine ? findCatalogMedicine(medicine.name) : undefined
    const cabinetItem = state.cabinet.find((item) => item.barcode === barcode)
    if (!prescription || prescription.status !== 'Approved for Dispensing' || !medicine || !catalog || catalog.barcode !== barcode || !cabinetItem || cabinetItem.quantity < 1) {
      showNotice('Dispensing blocked: verify the approved order, medicine barcode, and cabinet stock.', 'error')
      return
    }
    if (state.dispensingHistory.some((record) => record.prescriptionId === prescriptionId && record.medicineId === medicineId)) {
      showNotice('This medicine line has already been dispensed.', 'error')
      return
    }
    const now = new Date().toISOString()
    const recordId = `DSP-${Date.now()}`
    const allMedicineIds = prescription.medicines.map((item) => item.id)
    const alreadyDispensed = state.dispensingHistory.filter((record) => record.prescriptionId === prescriptionId).map((record) => record.medicineId)
    const completed = allMedicineIds.every((id) => id === medicineId || alreadyDispensed.includes(id))
    const event = makeAuditEvent(role, 'Medication dispensed', prescriptionId, `${medicine.name} ${medicine.strength} · barcode matched · cabinet ${cabinetItem.location}`, 'success')
    void commit((current) => addAudit({
      ...current,
      cabinet: current.cabinet.map((item) => item.id === cabinetItem.id ? { ...item, quantity: item.quantity - 1 } : item),
      dispensingHistory: [{ id: recordId, prescriptionId, patientId: prescription.patientId, medicineId, medicineName: medicine.name, barcode, dispensedAt: now, dispensedBy: namesByRole[role] }, ...current.dispensingHistory],
      prescriptions: current.prescriptions.map((item) => item.id === prescriptionId ? { ...item, status: completed ? 'Dispensed' : 'Approved for Dispensing', updatedAt: now } : item),
    }, event), 'Barcode matched. Dispensing record saved.')
  }

  function administerMedicine(prescriptionId: string, medicineId: string, patientCode: string, barcode: string) {
    if (role !== 'Nurse') { showNotice('Switch to the Nurse demo role to record administration.', 'error'); return }
    const prescription = state.prescriptions.find((item) => item.id === prescriptionId)
    const patient = state.patients.find((item) => item.id === prescription?.patientId)
    const medicine = prescription?.medicines.find((item) => item.id === medicineId)
    const catalog = medicine ? findCatalogMedicine(medicine.name) : undefined
    const alreadyAdministered = state.administrationHistory.some((record) => record.prescriptionId === prescriptionId && record.medicineId === medicineId)
    const wasDispensed = state.dispensingHistory.some((record) => record.prescriptionId === prescriptionId && record.medicineId === medicineId)
    if (!prescription || prescription.status !== 'Dispensed' || !patient || patient.id.toUpperCase() !== patientCode.trim().toUpperCase() || !medicine || !catalog || catalog.barcode !== barcode || !wasDispensed || alreadyAdministered) {
      showNotice('Administration blocked: patient, medicine, barcode, or dispensing status did not match.', 'error')
      return
    }
    const now = new Date().toISOString()
    const completedBefore = state.administrationHistory.filter((record) => record.prescriptionId === prescriptionId).map((record) => record.medicineId)
    const completed = prescription.medicines.every((item) => item.id === medicineId || completedBefore.includes(item.id))
    const event = makeAuditEvent(role, 'Administration recorded', prescriptionId, `${medicine.name} · ${patient.id} confirmed · ${medicine.route}`, 'success')
    void commit((current) => addAudit({
      ...current,
      administrationHistory: [{ id: `ADM-${Date.now()}`, prescriptionId, patientId: patient.id, medicineId, medicineName: medicine.name, barcode, route: medicine.route, administeredAt: now, administeredBy: namesByRole[role] }, ...current.administrationHistory],
      prescriptions: current.prescriptions.map((item) => item.id === prescriptionId ? { ...item, status: completed ? 'Administration Recorded' : 'Dispensed', updatedAt: now } : item),
    }, event), 'Administration record saved after both identity checks passed.')
  }

  function navigateToPatients(patientId?: string) {
    if (patientId) setSelectedPatientId(patientId)
    setActiveSection('Patients')
  }

  function handleSearch() {
    const query = searchValue.trim().toLowerCase()
    if (!query) return
    const patient = state.patients.find((item) => `${item.name} ${item.id}`.toLowerCase().includes(query))
    if (patient) { setSelectedPatientId(patient.id); setActiveSection('Patients'); setSearchValue(''); return }
    const prescription = state.prescriptions.find((item) => `${item.id} ${item.medicines.map((medicine) => medicine.name).join(' ')}`.toLowerCase().includes(query))
    if (prescription) { setActiveSection('Prescriptions'); setSearchValue(''); return }
    showNotice('No matching patient or prescription found in the demo records.', 'info')
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'Dashboard': return <DashboardView state={state} role={role} onNavigate={setActiveSection} />
      case 'Patients': return <PatientsView state={state} role={role} initialPatientId={selectedPatientId} onSelectPatient={setSelectedPatientId} onAddPatient={addPatient} />
      case 'Prescriptions': return <PrescriptionsView state={state} role={role} saving={saving} onCreate={createPrescription} onOpenRecognition={() => setActiveSection('AI Prescription Recognition')} onOpenVerification={() => setActiveSection('Medication Verification')} />
      case 'AI Prescription Recognition': return <RecognitionView state={state} role={role} saving={saving} onCreate={createPrescription} />
      case 'Medication Verification': return <VerificationView state={state} role={role} saving={saving} onNavigatePatients={navigateToPatients} onResolveAlert={resolveAlert} onUpdateMedicines={updateMedicines} onMarkVerified={markVerified} onApprove={approvePrescription} onFlag={flagPrescription} onReject={rejectPrescription} />
      case 'Smart Dispensing': return <DispensingView state={state} role={role} saving={saving} onDispense={dispenseMedicine} />
      case 'Administration': return <AdministrationView state={state} role={role} saving={saving} onAdminister={administerMedicine} />
      case 'Audit Trail': return <AuditTrailView state={state} />
      case 'Settings': return <SettingsView role={role} storageReady={storageReady} />
    }
  }

  return (
    <div className="pa-app-shell">
      <AppSidebar activeSection={activeSection} onNavigate={setActiveSection} open={menuOpen} onClose={() => setMenuOpen(false)} alertCount={alertCount} />
      <div className="pa-app-main">
        <AppHeader activeSection={activeSection} role={role} onRoleChange={setRole} onMenuClick={() => setMenuOpen(true)} searchValue={searchValue} onSearchChange={setSearchValue} onSearchSubmit={handleSearch} alertCount={alertCount} onOpenAlerts={() => setActiveSection('Medication Verification')} />
        <main className="pa-main-content">
          {!storageReady ? <div className="pa-storage-warning" role="status"><AlertTriangle /><div><strong>Neon storage is not available.</strong><span>Sample records are loaded for this session, but changes may not persist until the database connection is restored.</span></div></div> : null}
          {saving ? <div className="pa-save-indicator" role="status"><span /> Saving workflow changes to Neon</div> : null}
          {renderSection()}
          <footer className="pa-footer"><span>PHARMASSIST · Engineering demonstration prototype</span><span>Not for clinical use · Synthetic records only</span></footer>
        </main>
      </div>
      {notice ? <div className={`pa-toast toast-${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}><span className="pa-toast-icon">{notice.tone === 'success' ? <Check /> : notice.tone === 'error' ? <X /> : <Search />}</span><span>{notice.message}</span><button type="button" aria-label="Dismiss notification" onClick={() => setNotice(null)}><X /></button></div> : null}
    </div>
  )
}
