import type { ReactNode } from 'react'
import type { PrescriptionStatus } from '@/lib/pharmassist/types'

type BadgeStatus = PrescriptionStatus | 'pass' | 'warning' | 'critical' | 'resolved' | 'neutral' | 'success'

const badgeClasses: Record<string, string> = {
  Draft: 'pa-badge pa-badge-neutral',
  'Awaiting Verification': 'pa-badge pa-badge-warning',
  Verified: 'pa-badge pa-badge-success',
  'Flagged for Review': 'pa-badge pa-badge-critical',
  'Approved for Dispensing': 'pa-badge pa-badge-blue',
  Dispensed: 'pa-badge pa-badge-blue',
  'Administration Recorded': 'pa-badge pa-badge-success',
  Rejected: 'pa-badge pa-badge-neutral',
  pass: 'pa-badge pa-badge-success',
  resolved: 'pa-badge pa-badge-blue',
  warning: 'pa-badge pa-badge-warning',
  critical: 'pa-badge pa-badge-critical',
  success: 'pa-badge pa-badge-success',
  neutral: 'pa-badge pa-badge-neutral',
}

export function StatusBadge({ status, children }: { status: BadgeStatus | string; children?: ReactNode }) {
  return <span className={badgeClasses[status] ?? 'pa-badge pa-badge-neutral'}>{children ?? status}</span>
}

export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="pa-page-title">
      <div>
        <div className="pa-eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action ? <div className="pa-page-title-action">{action}</div> : null}
    </div>
  )
}

export function EmptyState({ title, description, icon }: { title: string; description: string; icon?: ReactNode }) {
  return (
    <div className="pa-empty-state">
      <div className="pa-empty-icon" aria-hidden="true">{icon}</div>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  )
}

export function formatDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(date)
}

export function getPatientName(patients: { id: string; name: string }[], id: string) {
  return patients.find((patient) => patient.id === id)?.name ?? 'Patient record unavailable'
}
