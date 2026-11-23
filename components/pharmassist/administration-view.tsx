'use client'

import { useEffect, useState } from 'react'
import { Check, ClipboardCheck, QrCode, ScanLine, ShieldAlert, Syringe, UserRound } from 'lucide-react'
import type { AppState, Role } from '@/lib/pharmassist/types'
import { findCatalogMedicine } from '@/lib/pharmassist/rules'
import { EmptyState, PageTitle, StatusBadge, formatDateTime, getPatientName } from './common'

export function AdministrationView({
  state,
  role,
  saving,
  onAdminister,
}: {
  state: AppState
  role: Role
  saving: boolean
  onAdminister: (prescriptionId: string, medicineId: string, patientCode: string, barcode: string) => void
}) {
  const [selectedId, setSelectedId] = useState('')
  const [selectedMedicineId, setSelectedMedicineId] = useState('')
  const [patientCode, setPatientCode] = useState('')
  const [barcode, setBarcode] = useState('')
  const ready = state.prescriptions.filter((item) => item.status === 'Dispensed')
  const selected = ready.find((item) => item.id === selectedId) ?? ready[0]
  const patient = selected ? state.patients.find((item) => item.id === selected.patientId) : undefined
  const availableMedicines = selected?.medicines.filter((medicine) =>
    state.dispensingHistory.some((record) => record.prescriptionId === selected.id && record.medicineId === medicine.id) &&
    !state.administrationHistory.some((record) => record.prescriptionId === selected.id && record.medicineId === medicine.id),
  ) ?? []
  const selectedMedicine = availableMedicines.find((medicine) => medicine.id === selectedMedicineId) ?? availableMedicines[0]
  const catalog = selectedMedicine ? findCatalogMedicine(selectedMedicine.name) : undefined
  const patientMatches = Boolean(patient && patientCode.trim().toUpperCase() === patient.id.toUpperCase())
  const medicineMatches = Boolean(barcode.trim() && catalog?.barcode === barcode.trim())
  const canRecord = role === 'Nurse' && Boolean(selected && selectedMedicine && patientMatches && medicineMatches)
  useEffect(() => {
    setPatientCode('')
    setBarcode('')
  }, [selected?.id, selectedMedicine?.id])
  const history = [...state.administrationHistory].sort((a, b) => b.administeredAt.localeCompare(a.administeredAt)).slice(0, 8)

  return (
    <div className="pa-content-stack">
      <PageTitle eyebrow="ADMINISTER · BEDSIDE CONFIRMATION" title="Medication administration" description="Confirm the patient QR value and medicine barcode before recording an administration event." action={<span className="pa-live-indicator"><span /> Bedside workflow ready</span>} />
      {role !== 'Nurse' ? <div className="pa-inline-notice notice-blue">Administration actions are available in the Nurse demo role. Switch roles above to continue.</div> : null}
      <div className="pa-admin-layout">
        <section className="pa-panel pa-admin-orders" aria-labelledby="admin-orders-title"><div className="pa-panel-heading"><div><div className="pa-eyebrow">DISPENSED ORDERS</div><h2 id="admin-orders-title">Ready at bedside <span className="pa-count-pill">{ready.length}</span></h2></div></div>{ready.length ? <div className="pa-approved-orders">{ready.map((item) => <button type="button" key={item.id} className={`pa-approved-order ${selected?.id === item.id ? 'pa-approved-order-active' : ''}`} onClick={() => { setSelectedId(item.id); setSelectedMedicineId(''); setPatientCode(''); setBarcode('') }}><span className="pa-approved-order-icon"><Syringe /></span><span className="pa-approved-order-copy"><strong>{getPatientName(state.patients, item.patientId)}</strong><span>{item.patientId} · {item.id}</span><span>{item.medicines.map((medicine) => medicine.name).join(', ')}</span></span><StatusBadge status={item.status} /></button>)}</div> : <EmptyState title="No dispensed orders" description="Fully dispensed prescriptions will appear here for the nurse workflow." icon={<ClipboardCheck />} />}<div className="pa-list-bottom"><span>Identity check required</span><strong>Patient + medicine must match</strong></div></section>

        <section className="pa-panel pa-admin-detail" aria-labelledby="admin-detail-title">{selected && patient && selectedMedicine ? <>
          <div className="pa-panel-heading"><div><div className="pa-eyebrow">ADMINISTRATION CHECK</div><h2 id="admin-detail-title">{selected.id}</h2></div><StatusBadge status="Dispensed" /></div>
          <div className="pa-admin-patient-banner"><div className="pa-patient-summary-icon"><UserRound /></div><div><span>Medication for</span><strong>{patient.name}</strong><small>{patient.id} · {patient.age} years · {patient.sex}</small></div><span className="pa-allergy-tag">{patient.allergies.length ? `${patient.allergies.length} recorded allergy` : 'Allergy record checked'}</span></div>
          <div className="pa-admin-medicine-card"><div className="pa-medicine-icon"><Syringe /></div><div><span>Selected medicine</span><strong>{selectedMedicine.name} {selectedMedicine.strength}</strong><small>{selectedMedicine.dosage} · {selectedMedicine.frequency} · {selectedMedicine.route}</small><small>{selectedMedicine.instructions || 'No additional instructions'}</small></div><label className="pa-field pa-medicine-select"><span>Medicine</span><select value={selectedMedicine.id} onChange={(event) => { setSelectedMedicineId(event.target.value); setBarcode('') }}>{availableMedicines.map((medicine) => <option key={medicine.id} value={medicine.id}>{medicine.name} · {medicine.strength}</option>)}</select></label></div>
          <div className="pa-admin-check-grid">
            <div className={`pa-confirm-card ${patientMatches ? 'confirm-valid' : ''}`}><div className="pa-confirm-card-heading"><span className="pa-confirm-icon"><QrCode /></span><span><strong>Patient QR confirmation</strong><small>Scan or enter the patient ID value</small></span><span className={`pa-confirm-state ${patientMatches ? 'state-valid' : ''}`}>{patientMatches ? 'MATCH' : 'PENDING'}</span></div><label className="pa-field"><span>Patient QR / ID</span><div className="pa-input-with-icon"><QrCode /><input value={patientCode} onChange={(event) => setPatientCode(event.target.value)} placeholder="Scan patient wristband" autoComplete="off" /></div></label><div className="pa-scan-reference">Expected patient ID <code>{patient.id}</code></div>{patientCode && !patientMatches ? <div className="pa-inline-error"><ShieldAlert />Patient identity does not match this order.</div> : null}</div>
            <div className={`pa-confirm-card ${medicineMatches ? 'confirm-valid' : ''}`}><div className="pa-confirm-card-heading"><span className="pa-confirm-icon"><ScanLine /></span><span><strong>Medicine barcode confirmation</strong><small>Scan or enter the package barcode</small></span><span className={`pa-confirm-state ${medicineMatches ? 'state-valid' : ''}`}>{medicineMatches ? 'MATCH' : 'PENDING'}</span></div><label className="pa-field"><span>Medicine barcode</span><div className="pa-input-with-icon"><ScanLine /><input value={barcode} onChange={(event) => setBarcode(event.target.value)} placeholder="Scan medicine package" autoComplete="off" /></div></label><div className="pa-scan-reference">Expected demo code <code>{catalog?.barcode ?? 'Not in demo catalog'}</code></div>{barcode && !medicineMatches ? <div className="pa-inline-error"><ShieldAlert />Medicine barcode does not match the order.</div> : null}</div>
          </div>
          <div className="pa-admin-submit"><div><strong>Two-step verification</strong><span>{patientMatches && medicineMatches ? 'Both patient and medicine match the order.' : 'Both identity checks must pass before recording.'}</span></div><button type="button" className="pa-button pa-button-primary" disabled={!canRecord || saving} onClick={() => selectedMedicine && onAdminister(selected.id, selectedMedicine.id, patientCode.trim(), barcode.trim())}><ClipboardCheck /> Record administration</button></div>
        </> : <EmptyState title="Select a dispensed order" description="The patient and order are checked before any administration record is saved." icon={<ClipboardCheck />} />}</section>
      </div>

      <section className="pa-panel" aria-labelledby="admin-history-title"><div className="pa-panel-heading"><div><div className="pa-eyebrow">PATIENT SAFETY RECORD</div><h2 id="admin-history-title">Administration history</h2></div><span className="pa-count-pill">{state.administrationHistory.length}</span></div>{history.length ? <div className="pa-table-wrap"><table className="pa-table"><thead><tr><th>Administered</th><th>Patient</th><th>Medicine</th><th>Prescription</th><th>Route</th><th>Recorded by</th><th>Match</th></tr></thead><tbody>{history.map((record) => <tr key={record.id}><td>{formatDateTime(record.administeredAt)}</td><td><strong>{getPatientName(state.patients, record.patientId)}</strong><span className="pa-table-secondary">{record.patientId}</span></td><td>{record.medicineName}</td><td>{record.prescriptionId}</td><td>{record.route}</td><td>{record.administeredBy}</td><td><StatusBadge status="pass">Verified</StatusBadge></td></tr>)}</tbody></table></div> : <div className="pa-empty-inline">No administration records yet.</div>}</section>
    </div>
  )
}
