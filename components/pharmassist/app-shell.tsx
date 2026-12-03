'use client'

import { useState } from 'react'
import { Check, Search, X } from 'lucide-react'
import { performStaffOperation } from '@/lib/pharmassist/actions'
import { evaluatePrescription } from '@/lib/pharmassist/rules'
import type { AppState, MedicationOrder, PrescriptionStatus, Role, Section } from '@/lib/pharmassist/types'
import { AdministrationView } from './administration-view'
import { DashboardView } from './dashboard-view'
import { DispensingView } from './dispensing-view'
import { AppHeader, AppSidebar, sectionAllowed } from './navigation'
import { PrescriptionsView } from './prescribe-view'
import { RecognitionView } from './recognition-view'
import { AuditTrailView, PatientsView, SettingsView, type NewPatientInput } from './support-views'
import { VerificationView } from './verification-view'

export function PharmAssistApp({ initialState, role, name }: { initialState: AppState; role: Role; name: string }) {
  const [state, setState] = useState(initialState)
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
    window.setTimeout(() => setNotice((current) => current?.message === message ? null : current), 6000)
  }
  function navigate(section: Section) {
    if (!sectionAllowed(section, role)) { showNotice('This workspace is not available for your role.', 'error'); return }
    setActiveSection(section)
  }
  async function commit(operation: unknown, successMessage: string) {
    if (saving) return false
    setSaving(true)
    try {
      const result = await performStaffOperation(operation)
      if (!result.ok) { showNotice(result.error, 'error'); return false }
      setState(result.state)
      showNotice(successMessage, 'success')
      return true
    } catch {
      showNotice('The change could not be saved. Refresh and try again.', 'error')
      return false
    } finally { setSaving(false) }
  }
  function createPrescription(input: { patientId: string; medicines: MedicationOrder[]; note: string }, status: PrescriptionStatus) {
    return commit({ type: 'createPrescription', ...input, status }, status === 'Draft' ? 'Prescription draft saved.' : 'Prescription submitted for verification.')
  }
  function addPatient(patient: NewPatientInput) { return commit({ type: 'addPatient', patient }, 'Synthetic patient record added.') }
  function navigateToPatients(patientId?: string) { if (patientId) setSelectedPatientId(patientId); navigate('Patients') }
  function handleSearch() {
    const query = searchValue.trim().toLowerCase()
    if (!query) return
    const patient = state.patients.find((item) => `${item.name} ${item.id}`.toLowerCase().includes(query))
    if (patient) { setSelectedPatientId(patient.id); navigate('Patients'); setSearchValue(''); return }
    const prescription = state.prescriptions.find((item) => `${item.id} ${item.medicines.map((medicine) => medicine.name).join(' ')}`.toLowerCase().includes(query))
    if (prescription) { navigate('Prescriptions'); setSearchValue(''); return }
    showNotice('No matching patient or prescription found in the demo records.')
  }
  const renderSection = () => {
    switch (activeSection) {
      case 'Dashboard': return <DashboardView state={state} role={role} name={name} onNavigate={navigate} />
      case 'Patients': return <PatientsView state={state} role={role} initialPatientId={selectedPatientId} onSelectPatient={setSelectedPatientId} onAddPatient={addPatient} />
      case 'Prescriptions': return <PrescriptionsView state={state} role={role} name={name} saving={saving} onCreate={createPrescription} onOpenRecognition={() => navigate('AI Prescription Recognition')} onOpenVerification={() => navigate('Medication Verification')} />
      case 'AI Prescription Recognition': return <RecognitionView state={state} role={role} saving={saving} onCreate={createPrescription} />
      case 'Medication Verification': return <VerificationView state={state} role={role} name={name} saving={saving} onNavigatePatients={navigateToPatients} onResolveAlert={(prescriptionId, alertCode, note) => void commit({ type: 'resolveAlert', prescriptionId, alertCode, note }, 'Professional review recorded.')} onUpdateMedicines={(prescriptionId, medicines) => void commit({ type: 'updateMedicines', prescriptionId, medicines }, 'Corrected details returned to verification.')} onMarkVerified={(prescriptionId) => void commit({ type: 'verify', prescriptionId }, 'Verification complete.')} onApprove={(prescriptionId) => void commit({ type: 'approve', prescriptionId }, 'Prescription approved for dispensing.')} onFlag={(prescriptionId) => void commit({ type: 'flag', prescriptionId }, 'Prescription flagged for review.')} onReject={(prescriptionId) => void commit({ type: 'reject', prescriptionId }, 'Prescription rejected.')} />
      case 'Smart Dispensing': return <DispensingView state={state} role={role} saving={saving} onDispense={(prescriptionId, medicineId, barcode) => void commit({ type: 'dispense', prescriptionId, medicineId, barcode }, 'Simulated barcode matched. Dispensing recorded.')} />
      case 'Administration': return <AdministrationView state={state} role={role} saving={saving} onAdminister={(prescriptionId, medicineId, patientCode, barcode) => void commit({ type: 'administer', prescriptionId, medicineId, patientCode, barcode }, 'Administration recorded after simulated checks.')} />
      case 'Audit Trail': return <AuditTrailView state={state} />
      case 'Settings': return <SettingsView role={role} storageReady />
    }
  }
  return <div className="pa-app-shell">
    <AppSidebar activeSection={activeSection} onNavigate={navigate} open={menuOpen} onClose={() => setMenuOpen(false)} alertCount={alertCount} role={role} name={name} />
    <div className="pa-app-main"><AppHeader activeSection={activeSection} role={role} name={name} onMenuClick={() => setMenuOpen(true)} searchValue={searchValue} onSearchChange={setSearchValue} onSearchSubmit={handleSearch} alertCount={alertCount} onOpenAlerts={() => navigate('Medication Verification')} />
      <main className="pa-main-content">{saving ? <div className="pa-save-indicator" role="status"><span /> Saving workflow changes to Neon</div> : null}{renderSection()}<footer className="pa-footer"><span>PHARMASSIST · Engineering demonstration prototype</span><span>Not for clinical use · Synthetic records only</span></footer></main>
    </div>
    {notice ? <div className={`pa-toast toast-${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}><span className="pa-toast-icon">{notice.tone === 'success' ? <Check /> : notice.tone === 'error' ? <X /> : <Search />}</span><span>{notice.message}</span><button type="button" aria-label="Dismiss notification" onClick={() => setNotice(null)}><X /></button></div> : null}
  </div>
}
