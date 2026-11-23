'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { AlertTriangle, ArrowRight, Check, CircleCheck, CircleX, FileText, ShieldAlert, ShieldCheck, UserRound } from 'lucide-react'
import type { AppState, MedicationOrder, Prescription, Role } from '@/lib/pharmassist/types'
import { canApproveVerification, evaluatePrescription } from '@/lib/pharmassist/rules'
import { EmptyState, PageTitle, StatusBadge, formatDateTime, getPatientName } from './common'

export function VerificationView({
  state,
  role,
  saving,
  onNavigatePatients,
  onResolveAlert,
  onUpdateMedicines,
  onMarkVerified,
  onApprove,
  onFlag,
  onReject,
}: {
  state: AppState
  role: Role
  saving: boolean
  onNavigatePatients: (patientId: string) => void
  onResolveAlert: (prescriptionId: string, alertCode: string, note: string) => void
  onUpdateMedicines: (prescriptionId: string, medicines: MedicationOrder[]) => void
  onMarkVerified: (prescriptionId: string) => void
  onApprove: (prescriptionId: string) => void
  onFlag: (prescriptionId: string) => void
  onReject: (prescriptionId: string) => void
}) {
  const candidates = state.prescriptions.filter((item) => ['Awaiting Verification', 'Flagged for Review', 'Verified'].includes(item.status))
  const [selectedId, setSelectedId] = useState(candidates[0]?.id ?? '')
  const selected = candidates.find((item) => item.id === selectedId) ?? candidates[0]
  const patient = selected ? state.patients.find((item) => item.id === selected.patientId) : undefined
  const checks = selected && patient ? evaluatePrescription(selected, patient) : []
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [corrections, setCorrections] = useState<MedicationOrder[]>(selected?.medicines ?? [])
  const isAuthorized = role === 'Doctor' || role === 'Pharmacist'

  useEffect(() => {
    setCorrections(selected?.medicines ?? [])
  }, [selected?.id, selected?.updatedAt])

  function saveCorrections(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (selected && role === 'Doctor') onUpdateMedicines(selected.id, corrections)
  }

  return (
    <div className="pa-content-stack">
      <PageTitle eyebrow="VERIFY · CLINICAL SAFETY CHECKS" title="Medication verification" description="Review the patient, configured interaction rules, dose limits, completeness, and order authorization." action={<div className="pa-reviewer-chip"><div className="pa-avatar">{role === 'Doctor' ? 'AP' : role === 'Pharmacist' ? 'NW' : 'MC'}</div><span><strong>{role === 'Doctor' ? 'Dr. Amina Patel' : role === 'Pharmacist' ? 'Noah Williams' : 'Maya Chen'}</strong><small>Reviewing as {role}</small></span></div>} />
      {!isAuthorized ? <div className="pa-inline-notice notice-amber"><ShieldAlert /><span>Review and approval actions are available to Doctor and Pharmacist demo roles.</span></div> : null}
      <div className="pa-verification-layout">
        <section className="pa-panel pa-review-queue" aria-labelledby="review-queue-title">
          <div className="pa-panel-heading"><div><div className="pa-eyebrow">PENDING CLINICAL REVIEW</div><h2 id="review-queue-title">Review queue <span className="pa-count-pill">{candidates.length}</span></h2></div></div>
          {candidates.length ? <div className="pa-review-queue-list">{candidates.map((item) => {
            const itemPatient = state.patients.find((record) => record.id === item.patientId)
            const itemChecks = itemPatient ? evaluatePrescription(item, itemPatient) : []
            const criticalCount = itemChecks.filter((check) => check.status === 'critical').length
            const active = selected?.id === item.id
            return <button type="button" className={`pa-review-queue-item ${active ? 'pa-review-queue-item-active' : ''}`} key={item.id} onClick={() => setSelectedId(item.id)}><span className={`pa-review-indicator ${criticalCount ? 'review-critical' : 'review-normal'}`}>{criticalCount ? <AlertTriangle /> : <FileText />}</span><span className="pa-review-queue-copy"><strong>{getPatientName(state.patients, item.patientId)}</strong><span>{item.id} · {item.medicines[0]?.name || 'Details incomplete'}</span><StatusBadge status={item.status} /></span><ArrowRight className="pa-review-queue-arrow" /></button>
          })}</div> : <EmptyState title="Queue is clear" description="Submitted orders will appear here for professional review." icon={<CircleCheck />} />}
          <div className="pa-queue-summary"><span><span className="pa-status-dot dot-red" />Needs attention</span><strong>{candidates.filter((item) => { const itemPatient = state.patients.find((record) => record.id === item.patientId); return itemPatient ? evaluatePrescription(item, itemPatient).some((check) => check.status === 'critical' || check.status === 'warning') : false }).length}</strong></div>
        </section>

        {selected && patient ? <section className="pa-review-detail" aria-label="Selected prescription review">
          <div className="pa-panel pa-review-order">
            <div className="pa-review-order-heading"><div><div className="pa-eyebrow">PRESCRIPTION ORDER</div><h2>{selected.id}</h2><span>Created {formatDateTime(selected.createdAt)} · by {selected.prescribedBy}</span>{selected.verificationReviewer ? <span>Reviewed by {selected.verificationReviewer} · {formatDateTime(selected.verifiedAt)}</span> : null}</div><StatusBadge status={selected.status} /></div>
            <div className="pa-patient-summary"><div className="pa-patient-summary-icon"><UserRound /></div><div className="pa-patient-summary-main"><strong>{patient.name}</strong><span>{patient.id} · {patient.age} years · {patient.sex}</span></div><button type="button" className="pa-text-button" onClick={() => onNavigatePatients(patient.id)}>View patient <ArrowRight /></button></div>
            <div className="pa-medicine-order-list">{selected.medicines.map((medicine) => <div className="pa-medicine-order-item" key={medicine.id}><div className="pa-medicine-icon"><FileText /></div><div><strong>{medicine.name || 'Medicine name missing'} {medicine.strength}</strong><span>{medicine.dosage || 'Dose missing'} · {medicine.frequency || 'Frequency missing'} · {medicine.duration || 'Duration missing'}</span><span>{medicine.route || 'Route missing'}{medicine.instructions ? ` · ${medicine.instructions}` : ''}</span></div></div>)}</div>
            <div className="pa-patient-context-grid"><div className="pa-context-tile"><span>Recorded allergies</span><strong className={patient.allergies.length ? 'pa-text-red' : ''}>{patient.allergies.length ? patient.allergies.join(', ') : 'None recorded'}</strong></div><div className="pa-context-tile"><span>Existing medications</span><strong>{patient.currentMedications.length ? patient.currentMedications.join(', ') : 'None recorded'}</strong></div></div>
            {selected.note ? <div className="pa-order-note"><span>Clinical note</span><p>{selected.note}</p></div> : null}
          </div>

          <div className="pa-panel pa-checklist-panel">
            <div className="pa-panel-heading"><div><div className="pa-eyebrow">CONFIGURED DEMO ENGINE</div><h2>Verification checklist</h2><p>Sample rules are illustrative and are not a substitute for clinical judgment.</p></div><StatusBadge status={checks.some((check) => check.status === 'critical') ? 'critical' : checks.some((check) => check.status === 'warning') ? 'warning' : 'pass'}>{checks.some((check) => check.status === 'critical') ? 'Critical alerts' : checks.some((check) => check.status === 'warning') ? 'Review required' : 'Checks passed'}</StatusBadge></div>
            <div className="pa-checklist">{checks.map((check) => {
              const Icon = check.status === 'pass' || check.status === 'resolved' ? CircleCheck : check.status === 'critical' ? CircleX : AlertTriangle
              const resolution = selected.reviewResolutions.find((item) => item.alertCode === check.code)
              return <div className={`pa-check-row check-${check.status}`} key={check.code}><span className="pa-check-icon"><Icon /></span><div className="pa-check-copy"><strong>{check.label}</strong><span>{check.detail}</span>{resolution ? <small>Documented by {resolution.reviewedBy} · {resolution.note}</small> : null}{check.canResolve && !resolution ? <div className="pa-resolution-form"><label className="pa-field"><span>Professional review note</span><textarea rows={2} value={notes[check.code] ?? ''} onChange={(event) => setNotes((current) => ({ ...current, [check.code]: event.target.value }))} placeholder="Document the clinical review and resolution" /></label><button type="button" className="pa-button pa-button-light pa-button-small" disabled={!isAuthorized || saving || (notes[check.code] ?? '').trim().length < 8} onClick={() => onResolveAlert(selected.id, check.code, notes[check.code] ?? '')}>Document review <Check /></button></div> : null}{check.code === 'missing' && check.status === 'warning' ? <details className="pa-correction-details"><summary>Doctor: correct order details</summary><form onSubmit={saveCorrections} className="pa-correction-form">{corrections.map((medicine, index) => <div className="pa-correction-medicine" key={medicine.id}><strong>Medicine {index + 1}</strong><div className="pa-field-row pa-field-row-two">{(['name', 'strength', 'dosage', 'frequency', 'duration', 'route'] as const).map((field) => <label className="pa-field" key={field}><span>{field.charAt(0).toUpperCase() + field.slice(1)}</span><input value={medicine[field]} onChange={(event) => setCorrections((current) => current.map((item) => item.id === medicine.id ? { ...item, [field]: event.target.value } : item))} /></label>)}</div></div>)}<button type="submit" className="pa-button pa-button-primary pa-button-small" disabled={role !== 'Doctor' || saving}>Save corrected order <Check /></button></form></details> : null}</div></div>
            })}</div>
            <div className="pa-review-actions"><button type="button" className="pa-button pa-button-danger-light" disabled={!isAuthorized || saving || selected.status === 'Rejected'} onClick={() => onReject(selected.id)}><CircleX /> Reject</button><button type="button" className="pa-button pa-button-light" disabled={!isAuthorized || saving || selected.status === 'Flagged for Review'} onClick={() => onFlag(selected.id)}><AlertTriangle /> Flag for review</button>{selected.status === 'Verified' ? <button type="button" className="pa-button pa-button-primary" disabled={!isAuthorized || saving || !canApproveVerification(checks)} onClick={() => onApprove(selected.id)}>Approve after review <Check /></button> : <button type="button" className="pa-button pa-button-primary" disabled={!isAuthorized || saving || !canApproveVerification(checks)} onClick={() => onMarkVerified(selected.id)}>Mark verified <ShieldCheck /></button>}</div>
            {!canApproveVerification(checks) ? <div className="pa-review-blocked"><ShieldAlert /> Approval is blocked until critical alerts are resolved and missing required fields are corrected.</div> : null}
          </div>
        </section> : <div className="pa-panel pa-review-empty"><EmptyState title="No orders to review" description="Create or submit a prescription to begin the verification workflow." icon={<ShieldCheck />} /></div>}
      </div>
    </div>
  )
}
