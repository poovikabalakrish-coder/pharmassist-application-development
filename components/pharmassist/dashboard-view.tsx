'use client'

import {
  ArrowRight, ArrowUpRight, ClipboardCheck, FileClock, FileText, Pill, ShieldAlert, ShieldCheck, UsersRound,
} from 'lucide-react'
import type { AppState, Role, Section } from '@/lib/pharmassist/types'
import { evaluatePrescription } from '@/lib/pharmassist/rules'
import { PageTitle, StatusBadge, formatDateTime, getPatientName } from './common'

export function DashboardView({
  state,
  role,
  onNavigate,
}: {
  state: AppState
  role: Role
  onNavigate: (section: Section) => void
}) {
  const awaiting = state.prescriptions.filter((item) => ['Awaiting Verification', 'Flagged for Review'].includes(item.status)).length
  const verified = state.prescriptions.filter((item) => ['Verified', 'Approved for Dispensing'].includes(item.status)).length
  const alertCount = state.prescriptions.filter((item) => {
    if (!['Awaiting Verification', 'Flagged for Review'].includes(item.status)) return false
    const patient = state.patients.find((record) => record.id === item.patientId)
    return patient ? evaluatePrescription(item, patient).some((check) => check.status === 'critical' || check.status === 'warning') : false
  }).length
  const metrics = [
    { label: 'Registered patients', value: state.patients.length, icon: UsersRound, tone: 'teal', note: 'Synthetic demo records' },
    { label: 'Total prescriptions', value: state.prescriptions.length, icon: FileText, tone: 'blue', note: 'Across all workflow stages' },
    { label: 'Awaiting verification', value: awaiting, icon: ShieldAlert, tone: 'amber', note: 'Needs clinical review' },
    { label: 'Verified orders', value: verified, icon: ShieldCheck, tone: 'green', note: 'Ready or approved' },
    { label: 'Medicines dispensed', value: state.dispensingHistory.length, icon: Pill, tone: 'blue', note: 'Barcode matched' },
    { label: 'Administration records', value: state.administrationHistory.length, icon: ClipboardCheck, tone: 'teal', note: 'Documented by nursing' },
    { label: 'Medication alerts', value: alertCount, icon: ShieldAlert, tone: alertCount ? 'red' : 'green', note: 'Requires professional review' },
  ]
  const stages = [
    { name: 'Prescribe', detail: 'Digital & image-assisted orders', count: state.prescriptions.length, icon: FileText, color: 'stage-navy', section: 'Prescriptions' as const },
    { name: 'Verify', detail: 'Patient-specific safety checks', count: awaiting, icon: ShieldCheck, color: 'stage-blue', section: 'Medication Verification' as const },
    { name: 'Dispense', detail: 'Barcode and cabinet match', count: state.prescriptions.filter((item) => item.status === 'Approved for Dispensing').length, icon: Pill, color: 'stage-teal', section: 'Smart Dispensing' as const },
    { name: 'Administer', detail: 'Patient and medicine confirmation', count: state.prescriptions.filter((item) => item.status === 'Dispensed').length, icon: ClipboardCheck, color: 'stage-green', section: 'Administration' as const },
  ]
  const recentEvents = state.auditTrail.slice(0, 5)
  const queue = state.prescriptions.filter((item) => ['Awaiting Verification', 'Flagged for Review'].includes(item.status)).slice(0, 4)

  return (
    <div className="pa-content-stack">
      <PageTitle eyebrow="CLINICAL WORKSPACE" title={`Good morning, ${role === 'Doctor' ? 'Amina' : role === 'Pharmacist' ? 'Noah' : 'Maya'}`} description="A safer medication journey, from the first order to the bedside." action={<span className="pa-live-indicator"><span /> Demo data synced</span>} />
      <div className="pa-hero-banner">
        <div className="pa-hero-icon"><ShieldCheck aria-hidden="true" /></div>
        <div className="pa-hero-copy"><strong>Medication safety, connected.</strong><span>Track every prescription through four verified stages. This prototype uses synthetic data and configurable demonstration rules.</span></div>
        <button type="button" className="pa-text-button pa-hero-link" onClick={() => onNavigate('Settings')}>View safety setup <ArrowRight aria-hidden="true" /></button>
      </div>

      <section aria-label="System overview" className="pa-metrics-grid">
        {metrics.map(({ label, value, icon: Icon, tone, note }) => (
          <article className="pa-metric-card" key={label}>
            <div className={`pa-metric-icon metric-${tone}`}><Icon aria-hidden="true" /></div>
            <div className="pa-metric-value">{value}</div>
            <div className="pa-metric-label">{label}</div>
            <div className="pa-metric-note">{note}</div>
          </article>
        ))}
      </section>

      <section className="pa-section-block" aria-labelledby="workflow-heading">
        <div className="pa-section-heading"><div><div className="pa-eyebrow">CONNECTED WORKFLOW</div><h2 id="workflow-heading">Closed-loop medication journey</h2></div><span className="pa-section-caption">4 stages · one patient record</span></div>
        <div className="pa-workflow-grid">
          {stages.map(({ name, detail, count, icon: Icon, color, section }, index) => (
            <button type="button" className="pa-workflow-card" key={name} onClick={() => onNavigate(section)}>
              <div className={`pa-workflow-icon ${color}`}><Icon aria-hidden="true" /></div>
              <div className="pa-workflow-count">{count}<span>{name === 'Prescribe' ? 'orders' : 'in queue'}</span></div>
              <strong>{name}</strong><p>{detail}</p>
              <span className="pa-workflow-step">0{index + 1}</span>
              <ArrowUpRight className="pa-workflow-arrow" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <div className="pa-dashboard-bottom">
        <section className="pa-panel pa-queue-panel" aria-labelledby="queue-heading">
          <div className="pa-panel-heading"><div><div className="pa-eyebrow">ACTION REQUIRED</div><h2 id="queue-heading">Verification queue</h2></div><button type="button" className="pa-text-button" onClick={() => onNavigate('Medication Verification')}>Open queue <ArrowRight aria-hidden="true" /></button></div>
          {queue.length ? <div className="pa-queue-list">{queue.map((prescription) => <div className="pa-queue-row" key={prescription.id}><div className="pa-queue-mark"><FileText aria-hidden="true" /></div><div className="pa-queue-main"><strong>{getPatientName(state.patients, prescription.patientId)}</strong><span>{prescription.id} · {prescription.medicines[0]?.name || 'Medicine details needed'}</span></div><StatusBadge status={prescription.status} /><button type="button" className="pa-row-arrow" aria-label={`Review ${prescription.id}`} onClick={() => onNavigate('Medication Verification')}><ArrowRight /></button></div>)}</div> : <div className="pa-empty-inline">No prescriptions are waiting for verification.</div>}
        </section>
        <section className="pa-panel pa-activity-panel" aria-labelledby="activity-heading">
          <div className="pa-panel-heading"><div><div className="pa-eyebrow">TRACEABLE BY DESIGN</div><h2 id="activity-heading">Recent activity</h2></div><button type="button" className="pa-icon-button pa-inline-icon" aria-label="Open audit trail" onClick={() => onNavigate('Audit Trail')}><FileClock /></button></div>
          <div className="pa-activity-list">{recentEvents.map((event) => <div className="pa-activity-row" key={event.id}><span className={`pa-activity-dot dot-${event.tone}`} /><div className="pa-activity-copy"><strong>{event.action}</strong><span>{event.actor} · {event.target}</span></div><time>{formatDateTime(event.timestamp)}</time></div>)}</div>
        </section>
      </div>
      <div className="pa-dashboard-footer"><div><span className="pa-role-dot" /> View tailored for <strong>{role}</strong></div><button type="button" className="pa-text-button" onClick={() => onNavigate(role === 'Doctor' ? 'Prescriptions' : role === 'Pharmacist' ? 'Smart Dispensing' : 'Administration')}>Open my workspace <ArrowRight aria-hidden="true" /></button></div>
    </div>
  )
}
