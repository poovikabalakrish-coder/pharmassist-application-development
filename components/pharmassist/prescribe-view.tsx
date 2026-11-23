'use client'

import { useState, type FormEvent } from 'react'
import { ArrowRight, FilePlus2, Plus, Search, Trash2 } from 'lucide-react'
import type { AppState, MedicationOrder, Patient, Prescription, PrescriptionStatus, Role } from '@/lib/pharmassist/types'
import { EmptyState, PageTitle, StatusBadge, formatDateTime, getPatientName } from './common'

function blankMedicine(): MedicationOrder {
  return { id: `MED-${Math.random().toString(36).slice(2, 9)}`, name: '', strength: '', dosage: '', frequency: '', duration: '', route: 'Oral', instructions: '' }
}

export function PrescriptionsView({
  state,
  role,
  saving,
  onCreate,
  onOpenRecognition,
  onOpenVerification,
}: {
  state: AppState
  role: Role
  saving: boolean
  onCreate: (input: { patientId: string; medicines: MedicationOrder[]; note: string }, status: PrescriptionStatus) => void
  onOpenRecognition: () => void
  onOpenVerification: () => void
}) {
  const [showForm, setShowForm] = useState(false)
  const [patientId, setPatientId] = useState('')
  const [medicines, setMedicines] = useState<MedicationOrder[]>([blankMedicine()])
  const [note, setNote] = useState('')
  const [search, setSearch] = useState('')
  const isDoctor = role === 'Doctor'
  const visible = state.prescriptions.filter((item) => {
    const text = `${item.id} ${item.patientId} ${item.medicines.map((medicine) => medicine.name).join(' ')}`.toLowerCase()
    return text.includes(search.toLowerCase())
  })

  function updateMedicine(id: string, field: keyof MedicationOrder, value: string) {
    setMedicines((items) => items.map((item) => item.id === id ? { ...item, [field]: value } : item))
  }

  function resetForm() {
    setShowForm(false)
    setPatientId('')
    setMedicines([blankMedicine()])
    setNote('')
  }

  function submit(status: PrescriptionStatus, event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isDoctor || !patientId) return
    onCreate({ patientId, medicines, note }, status)
    resetForm()
  }

  function saveDraft() {
    if (!isDoctor || !patientId) return
    onCreate({ patientId, medicines, note }, 'Draft')
    resetForm()
  }

  return (
    <div className="pa-content-stack">
      <PageTitle eyebrow="PRESCRIBE · DIGITAL ORDER" title="Prescriptions" description="Create a structured medication order or follow its progress through the verification and fulfillment stages." action={<button type="button" className="pa-button pa-button-primary" disabled={!isDoctor} onClick={() => setShowForm((value) => !value)}><FilePlus2 /> New prescription</button>} />
      {!isDoctor ? <div className="pa-inline-notice notice-blue">Prescription creation is available in the Doctor demo role. Use the role selector above to switch roles.</div> : null}
      <div className="pa-prescription-shortcuts">
        <button type="button" className="pa-shortcut-card" onClick={() => setShowForm(true)} disabled={!isDoctor}><div className="pa-shortcut-icon shortcut-blue"><FilePlus2 /></div><div><strong>Digital prescription</strong><span>Enter structured medication details</span></div><ArrowRight /></button>
        <button type="button" className="pa-shortcut-card" onClick={onOpenRecognition}><div className="pa-shortcut-icon shortcut-teal"><Search /></div><div><strong>Handwritten image</strong><span>Upload and review demo extraction</span></div><ArrowRight /></button>
      </div>

      {showForm ? (
        <section className="pa-panel pa-form-panel" aria-labelledby="new-prescription-title">
          <div className="pa-panel-heading"><div><div className="pa-eyebrow">NEW ORDER</div><h2 id="new-prescription-title">Digital prescription</h2><p>Required fields are checked before an order is submitted for verification.</p></div><button type="button" className="pa-text-button" onClick={() => setShowForm(false)}>Close</button></div>
          <form onSubmit={(event) => submit('Awaiting Verification', event)}>
            <div className="pa-field-row pa-field-row-three">
              <label className="pa-field"><span>Patient <b>*</b></span><select required value={patientId} onChange={(event) => setPatientId(event.target.value)}><option value="">Select a patient</option>{state.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name} · {patient.id}</option>)}</select></label>
              <label className="pa-field"><span>Prescribing professional</span><input value={role === 'Doctor' ? 'Dr. Amina Patel' : ''} disabled /></label>
              <label className="pa-field"><span>Order date</span><input value={new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date())} disabled /></label>
            </div>
            <div className="pa-form-subheading"><div><strong>Medication details</strong><span>Enter each medicine as a separate order line.</span></div><button type="button" className="pa-button pa-button-light pa-button-small" onClick={() => setMedicines((items) => [...items, blankMedicine()])}><Plus /> Add medicine</button></div>
            <div className="pa-medication-form-list">
              {medicines.map((medicine, index) => (
                <div className="pa-medication-form-card" key={medicine.id}>
                  <div className="pa-medication-form-heading"><strong>Medicine {index + 1}</strong>{medicines.length > 1 ? <button type="button" className="pa-icon-button pa-delete-button" aria-label={`Remove medicine ${index + 1}`} onClick={() => setMedicines((items) => items.filter((item) => item.id !== medicine.id))}><Trash2 /></button> : null}</div>
                  <div className="pa-field-row pa-field-row-four">
                    <label className="pa-field"><span>Medicine name <b>*</b></span><input required value={medicine.name} onChange={(event) => updateMedicine(medicine.id, 'name', event.target.value)} placeholder="e.g. Lisinopril" /></label>
                    <label className="pa-field"><span>Strength <b>*</b></span><input required value={medicine.strength} onChange={(event) => updateMedicine(medicine.id, 'strength', event.target.value)} placeholder="e.g. 10 mg" /></label>
                    <label className="pa-field"><span>Dosage <b>*</b></span><input required value={medicine.dosage} onChange={(event) => updateMedicine(medicine.id, 'dosage', event.target.value)} placeholder="e.g. 1 tablet" /></label>
                    <label className="pa-field"><span>Frequency <b>*</b></span><input required value={medicine.frequency} onChange={(event) => updateMedicine(medicine.id, 'frequency', event.target.value)} placeholder="e.g. Once daily" /></label>
                    <label className="pa-field"><span>Duration <b>*</b></span><input required value={medicine.duration} onChange={(event) => updateMedicine(medicine.id, 'duration', event.target.value)} placeholder="e.g. 30 days" /></label>
                    <label className="pa-field"><span>Route <b>*</b></span><select value={medicine.route} onChange={(event) => updateMedicine(medicine.id, 'route', event.target.value)}><option>Oral</option><option>Topical</option><option>Intravenous</option><option>Intramuscular</option><option>Subcutaneous</option><option>Inhalation</option><option>Other</option></select></label>
                    <label className="pa-field pa-field-wide"><span>Additional instructions</span><input value={medicine.instructions} onChange={(event) => updateMedicine(medicine.id, 'instructions', event.target.value)} placeholder="Timing, food, or other guidance" /></label>
                  </div>
                </div>
              ))}
            </div>
            <label className="pa-field pa-field-note"><span>Clinical note (optional)</span><textarea rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a brief note for the reviewing pharmacist" /></label>
            <div className="pa-form-actions"><span>Orders are checked against the synthetic demo rules after submission.</span><div><button type="button" className="pa-button pa-button-light" disabled={saving || !patientId} onClick={saveDraft}>Save draft</button><button type="submit" className="pa-button pa-button-primary" disabled={saving || !patientId}>Submit for verification <ArrowRight /></button></div></div>
          </form>
        </section>
      ) : null}

      <section className="pa-panel" aria-labelledby="prescriptions-list-title">
        <div className="pa-panel-heading"><div><div className="pa-eyebrow">ORDER MANAGEMENT</div><h2 id="prescriptions-list-title">Prescription records <span className="pa-count-pill">{visible.length}</span></h2></div><label className="pa-list-search"><Search /><input aria-label="Filter prescription records" placeholder="Search by ID, patient, or medicine" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
        {visible.length ? <div className="pa-table-wrap"><table className="pa-table"><thead><tr><th>Prescription</th><th>Patient</th><th>Medicine</th><th>Prescribed by</th><th>Created</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{visible.map((item) => <tr key={item.id}><td><strong className="pa-table-primary">{item.id}</strong><span className="pa-table-secondary">{item.medicines.length} medicine{item.medicines.length === 1 ? '' : 's'}</span></td><td><strong>{getPatientName(state.patients, item.patientId)}</strong><span className="pa-table-secondary">{item.patientId}</span></td><td>{item.medicines.map((medicine) => medicine.name || 'Details incomplete').join(', ')}</td><td>{item.prescribedBy}</td><td>{formatDateTime(item.createdAt)}</td><td><StatusBadge status={item.status} /></td><td><button type="button" className="pa-row-arrow" aria-label={`Open verification for ${item.id}`} onClick={onOpenVerification}><ArrowRight /></button></td></tr>)}</tbody></table></div> : <EmptyState title="No matching prescriptions" description="Try a different search, or create a new digital order." icon={<FilePlus2 />} />}
      </section>
    </div>
  )
}
