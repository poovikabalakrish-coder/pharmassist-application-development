'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { Activity, AlertTriangle, CalendarDays, Check, ClipboardList, FileClock, HeartPulse, Plus, Search, ShieldCheck, UserRound, UsersRound } from 'lucide-react'
import { interactionRules, medicationCatalog } from '@/lib/pharmassist/rules'
import type { AppState, AuditEvent, Patient, Role } from '@/lib/pharmassist/types'
import { EmptyState, PageTitle, StatusBadge, formatDateTime } from './common'

export type NewPatientInput = Pick<Patient, 'name' | 'dateOfBirth' | 'age' | 'sex' | 'bloodGroup' | 'allergies' | 'currentMedications' | 'conditions'>

export function PatientsView({
  state,
  role,
  initialPatientId,
  onSelectPatient,
  onAddPatient,
}: {
  state: AppState
  role: Role
  initialPatientId: string
  onSelectPatient: (id: string) => void
  onAddPatient: (patient: NewPatientInput) => Promise<boolean>
}) {
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [age, setAge] = useState('')
  const [sex, setSex] = useState('Female')
  const [bloodGroup, setBloodGroup] = useState('O+')
  const [allergies, setAllergies] = useState('')
  const [medications, setMedications] = useState('')
  const [conditions, setConditions] = useState('')
  const filtered = state.patients.filter((patient) => `${patient.name} ${patient.id} ${patient.conditions.join(' ')}`.toLowerCase().includes(search.toLowerCase()))
  const selected = filtered.find((patient) => patient.id === initialPatientId) ?? filtered[0]

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (role !== 'Doctor') return
    const saved = await onAddPatient({
      name: name.trim(), dateOfBirth, age: Number(age), sex, bloodGroup,
      allergies: allergies.split(',').map((item) => item.trim()).filter(Boolean),
      currentMedications: medications.split(',').map((item) => item.trim()).filter(Boolean),
      conditions: conditions.split(',').map((item) => item.trim()).filter(Boolean),
    })
    if (saved) { setName(''); setDateOfBirth(''); setAge(''); setAllergies(''); setMedications(''); setConditions(''); setShowForm(false) }
  }

  return (
    <div className="pa-content-stack">
      <PageTitle eyebrow="PATIENT SAFETY RECORDS" title="Patients" description="Synthetic patient profiles provide allergy and current-medication context for the verification engine." action={<button type="button" className="pa-button pa-button-primary" disabled={role !== 'Doctor'} onClick={() => setShowForm((value) => !value)}><Plus /> Add patient</button>} />
      <div className="pa-patient-stat-row"><div className="pa-patient-stat"><UsersRound /><span><strong>{state.patients.length}</strong><small>Demo patient records</small></span></div><div className="pa-patient-stat"><AlertTriangle /><span><strong>{state.patients.filter((patient) => patient.allergies.length).length}</strong><small>With recorded allergies</small></span></div><div className="pa-patient-stat"><HeartPulse /><span><strong>{state.patients.reduce((sum, patient) => sum + patient.currentMedications.length, 0)}</strong><small>Current medication entries</small></span></div></div>
      {role !== 'Doctor' ? <div className="pa-inline-notice notice-blue">Patient registration is available to approved doctors.</div> : null}
      {showForm ? <section className="pa-panel pa-form-panel"><div className="pa-panel-heading"><div><div className="pa-eyebrow">NEW DEMO RECORD</div><h2>Register patient</h2><p>Use synthetic data only. Do not add real patient details.</p></div><button type="button" className="pa-text-button" onClick={() => setShowForm(false)}>Close</button></div><form onSubmit={submit}><div className="pa-field-row pa-field-row-three"><label className="pa-field"><span>Full name <b>*</b></span><input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Synthetic demo name" /></label><label className="pa-field"><span>Date of birth <b>*</b></span><input required type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} /></label><label className="pa-field"><span>Age <b>*</b></span><input required type="number" min="0" max="125" value={age} onChange={(event) => setAge(event.target.value)} /></label><label className="pa-field"><span>Sex</span><select value={sex} onChange={(event) => setSex(event.target.value)}><option>Female</option><option>Male</option><option>Intersex</option><option>Not recorded</option></select></label><label className="pa-field"><span>Blood group</span><select value={bloodGroup} onChange={(event) => setBloodGroup(event.target.value)}>{['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'Not recorded'].map((value) => <option key={value}>{value}</option>)}</select></label><label className="pa-field"><span>Conditions</span><input value={conditions} onChange={(event) => setConditions(event.target.value)} placeholder="Comma-separated" /></label><label className="pa-field"><span>Known allergies</span><input value={allergies} onChange={(event) => setAllergies(event.target.value)} placeholder="Comma-separated" /></label><label className="pa-field"><span>Current medications</span><input value={medications} onChange={(event) => setMedications(event.target.value)} placeholder="Comma-separated" /></label></div><div className="pa-form-actions"><span>All fields remain in the connected Neon demo workspace.</span><button type="submit" className="pa-button pa-button-primary">Save demo patient <Check /></button></div></form></section> : null}
      <div className="pa-patients-layout">
        <section className="pa-panel pa-patient-list" aria-labelledby="patient-list-title"><div className="pa-panel-heading"><div><div className="pa-eyebrow">PATIENT DIRECTORY</div><h2 id="patient-list-title">All patients <span className="pa-count-pill">{filtered.length}</span></h2></div></div><label className="pa-list-search pa-list-search-full"><Search /><input aria-label="Search patients" placeholder="Search name, patient ID, or condition" value={search} onChange={(event) => setSearch(event.target.value)} /></label><div className="pa-patient-list-items">{filtered.map((patient) => <button type="button" className={`pa-patient-list-item ${selected?.id === patient.id ? 'pa-patient-list-item-active' : ''}`} key={patient.id} onClick={() => onSelectPatient(patient.id)}><span className="pa-patient-initials">{patient.name.split(' ').map((part) => part[0]).join('')}</span><span className="pa-patient-list-copy"><strong>{patient.name}</strong><span>{patient.id} · {patient.age} years</span><span>{patient.conditions.join(', ') || 'No condition recorded'}</span></span>{patient.allergies.length ? <span className="pa-allergy-dot" title="Recorded allergy" /> : null}</button>)}</div></section>
        {selected ? <section className="pa-panel pa-patient-detail"><div className="pa-patient-profile"><div className="pa-patient-profile-avatar">{selected.name.split(' ').map((part) => part[0]).join('')}</div><div><div className="pa-eyebrow">PATIENT SUMMARY</div><h2>{selected.name}</h2><span>{selected.id}</span></div><button type="button" className="pa-icon-button" aria-label="Patient profile"><UserRound /></button></div><div className="pa-demographics-grid"><div><span>Age</span><strong>{selected.age} years</strong></div><div><span>Sex</span><strong>{selected.sex}</strong></div><div><span>Blood group</span><strong>{selected.bloodGroup}</strong></div><div><span>Date of birth</span><strong>{selected.dateOfBirth}</strong></div></div><div className="pa-patient-detail-section"><div className="pa-detail-section-title"><AlertTriangle /><strong>Known allergies</strong></div>{selected.allergies.length ? <div className="pa-chip-list">{selected.allergies.map((allergy) => <span className="pa-chip pa-chip-alert" key={allergy}>{allergy}</span>)}</div> : <p className="pa-muted-copy">No allergy information recorded.</p>}</div><div className="pa-patient-detail-section"><div className="pa-detail-section-title"><PillIcon /><strong>Current medications</strong></div>{selected.currentMedications.length ? <div className="pa-chip-list">{selected.currentMedications.map((medicine) => <span className="pa-chip" key={medicine}>{medicine}</span>)}</div> : <p className="pa-muted-copy">No current medications recorded.</p>}</div><div className="pa-patient-detail-section"><div className="pa-detail-section-title"><HeartPulse /><strong>Conditions</strong></div><div className="pa-chip-list">{selected.conditions.map((condition) => <span className="pa-chip" key={condition}>{condition}</span>)}</div></div><div className="pa-patient-visit"><CalendarDays /><span>Last visit</span><strong>{selected.lastVisit}</strong></div></section> : <section className="pa-panel"><EmptyState title="No patient selected" description="Choose a patient record from the directory." icon={<UserRound />} /></section>}
      </div>
    </div>
  )
}

function PillIcon() {
  return <span className="pa-pill-mini" aria-hidden="true">Rx</span>
}

export function AuditTrailView({ state }: { state: AppState }) {
  const [search, setSearch] = useState('')
  const items = useMemo(() => state.auditTrail.filter((event) => `${event.actor} ${event.role} ${event.action} ${event.target} ${event.detail}`.toLowerCase().includes(search.toLowerCase())), [state.auditTrail, search])
  return <div className="pa-content-stack"><PageTitle eyebrow="GOVERNANCE · TRACEABILITY" title="Audit trail" description="Chronological record of prescription, review, dispensing, and administration events." action={<span className="pa-audit-status"><Activity /> Live records · {state.auditTrail.length}</span>} /><section className="pa-panel"><div className="pa-panel-heading"><div><div className="pa-eyebrow">WORKFLOW EVENTS</div><h2>Activity history <span className="pa-count-pill">{items.length}</span></h2></div><label className="pa-list-search"><Search /><input aria-label="Search audit history" placeholder="Search actions or people" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>{items.length ? <div className="pa-audit-timeline">{items.map((event: AuditEvent) => <article className="pa-audit-event" key={event.id}><div className={`pa-audit-marker audit-${event.tone}`}><AuditIcon tone={event.tone} /></div><div className="pa-audit-event-main"><div className="pa-audit-event-top"><strong>{event.action}</strong><time>{formatDateTime(event.timestamp)}</time></div><p>{event.detail}</p><div className="pa-audit-event-meta"><span>{event.actor}</span><StatusBadge status="neutral">{event.role}</StatusBadge><span>{event.target}</span></div></div></article>)}</div> : <EmptyState title="No matching events" description="Try a different search term." icon={<FileClock />} />}</section></div>
}

function AuditIcon({ tone }: { tone: AuditEvent['tone'] }) {
  if (tone === 'critical' || tone === 'warning') return <AlertTriangle aria-hidden="true" />
  if (tone === 'success') return <Check aria-hidden="true" />
  return <ClipboardList aria-hidden="true" />
}

export function SettingsView({ role, storageReady }: { role: Role; storageReady: boolean }) {
  const capabilityRows = [
    ['Register synthetic patient', 'Doctor'], ['Create digital prescription', 'Doctor'], ['Confirm image demo fields', 'Doctor'],
    ['Resolve verification alert', 'Doctor or Pharmacist'], ['Approve for dispensing', 'Doctor or Pharmacist'],
    ['Barcode-check and dispense', 'Pharmacist'], ['Confirm and record administration', 'Nurse'],
  ]
  return <div className="pa-content-stack"><PageTitle eyebrow="CONFIGURATION · PROTOTYPE RULES" title="Settings" description="Understand the sample safety catalog, role permissions, and prototype data boundaries." />
    <div className="pa-inline-notice notice-red"><AlertTriangle /><div><strong>Demonstration software · not for clinical use.</strong><span>Do not enter real patient information or use these sample rules to make treatment decisions. This prototype is not a certified medical device.</span></div></div>
    <div className="pa-settings-grid"><section className="pa-panel"><div className="pa-panel-heading"><div><div className="pa-eyebrow">RULE CONFIGURATION</div><h2>Sample medication catalog</h2><p>Illustrative medicines, barcode identifiers, and maximum-dose limits used by the demo engine.</p></div><span className="pa-count-pill">{medicationCatalog.length}</span></div><div className="pa-table-wrap"><table className="pa-table"><thead><tr><th>Medicine</th><th>Sample strength</th><th>Demo max daily dose</th><th>Cabinet</th><th>Barcode</th></tr></thead><tbody>{medicationCatalog.map((item) => <tr key={item.name}><td><strong>{item.name}</strong></td><td>{item.strength}</td><td>{item.maxDailyMg} mg</td><td>{item.compartment}</td><td><code>{item.barcode}</code></td></tr>)}</tbody></table></div></section>
    <section className="pa-panel"><div className="pa-panel-heading"><div><div className="pa-eyebrow">INTERACTION RULES</div><h2>Configured test conflicts</h2><p>Only the following sample pairs are checked in this prototype.</p></div></div><div className="pa-rule-list">{interactionRules.map((rule) => <div className="pa-rule-row" key={rule.medicines.join('-')}><StatusBadge status={rule.severity === 'critical' ? 'critical' : 'warning'}>{rule.severity === 'critical' ? 'Critical' : 'Review'}</StatusBadge><div><strong>{rule.medicines.join(' + ')}</strong><span>{rule.message}</span></div></div>)}</div></section>
    <section className="pa-panel"><div className="pa-panel-heading"><div><div className="pa-eyebrow">DEMO PERMISSIONS</div><h2>Role capability matrix</h2><p>Current view is operating as <strong>{role}</strong>. Permissions are checked against your approved account on the server.</p></div></div><div className="pa-capability-list">{capabilityRows.map(([action, allowed]) => <div className="pa-capability-row" key={action}><span>{action}</span><strong>{allowed}</strong></div>)}</div></section>
    <section className="pa-panel pa-platform-card"><div className="pa-platform-icon"><ShieldCheck /></div><div><div className="pa-eyebrow">{storageReady ? 'PERSISTENT DEMO STORAGE' : 'NEON STORAGE UNAVAILABLE'}</div><h2>{storageReady ? 'Neon database connected' : 'Session sample data active'}</h2><p>{storageReady ? 'Workflow records are stored in one shared synthetic demo workspace. Approved staff have access to its records; this prototype has no tenant isolation and must not be used with real patient data.' : 'Sample data is loaded for this session. Changes will not persist until the connected database is available.'}</p><div className="pa-platform-tags"><span><Check /> Server-validated payloads</span><span><Check /> Synthetic starter data</span><span><Check /> No image upload storage</span></div></div></section></div>
  </div>
}
