'use client'

import {
  Activity, Bell, ClipboardCheck, ClipboardList, FileClock, FileText, HeartPulse, LayoutDashboard,
  Menu, Pill, ScanLine, Search, Settings2, ShieldCheck, Syringe, UsersRound, X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Role, Section } from '@/lib/pharmassist/types'
import { SignOut } from './sign-out'

export function sectionAllowed(section: Section, role: Role) {
  if (section === 'AI Prescription Recognition') return role === 'Doctor'
  if (section === 'Medication Verification') return role === 'Doctor' || role === 'Pharmacist'
  if (section === 'Smart Dispensing') return role === 'Pharmacist'
  if (section === 'Administration') return role === 'Nurse'
  return true
}

const navigation: { label: Section; icon: LucideIcon; group: string }[] = [
  { label: 'Dashboard', icon: LayoutDashboard, group: 'Workspace' },
  { label: 'Patients', icon: UsersRound, group: 'Clinical' },
  { label: 'Prescriptions', icon: FileText, group: 'Clinical' },
  { label: 'AI Prescription Recognition', icon: ScanLine, group: 'Clinical' },
  { label: 'Medication Verification', icon: ShieldCheck, group: 'Operations' },
  { label: 'Smart Dispensing', icon: Pill, group: 'Operations' },
  { label: 'Administration', icon: Syringe, group: 'Operations' },
  { label: 'Audit Trail', icon: FileClock, group: 'Governance' },
  { label: 'Settings', icon: Settings2, group: 'Governance' },
]

const titles: Record<Section, { title: string; description: string }> = {
  Dashboard: { title: 'Dashboard', description: 'Live overview of the medication safety workflow.' },
  Patients: { title: 'Patients', description: 'Synthetic demo records and medication context.' },
  Prescriptions: { title: 'Prescriptions', description: 'Create, review, and follow prescription orders.' },
  'AI Prescription Recognition': { title: 'AI Prescription Recognition', description: 'Upload a sample image and review clearly labeled demo extraction.' },
  'Medication Verification': { title: 'Medication Verification', description: 'Review patient safety checks before approval.' },
  'Smart Dispensing': { title: 'Smart Dispensing', description: 'Match a medicine barcode to an approved order and cabinet stock.' },
  Administration: { title: 'Administration', description: 'Confirm the patient and medicine before recording administration.' },
  'Audit Trail': { title: 'Audit Trail', description: 'Trace important actions across the closed-loop workflow.' },
  Settings: { title: 'Settings', description: 'Review prototype rules, role behavior, and data boundaries.' },
}

export function AppSidebar({
  activeSection,
  onNavigate,
  open,
  onClose,
  alertCount,
  role,
  name,
}: {
  activeSection: Section
  onNavigate: (section: Section) => void
  open: boolean
  onClose: () => void
  alertCount: number
  role: Role
  name: string
}) {
  const visibleNavigation = navigation.filter((item) => sectionAllowed(item.label, role))
  const groups = [...new Set(visibleNavigation.map((item) => item.group))]
  return (
    <>
      {open ? <button type="button" className="pa-sidebar-backdrop" aria-label="Close navigation" onClick={onClose} /> : null}
      <aside className={`pa-sidebar ${open ? 'pa-sidebar-open' : ''}`} aria-label="Primary navigation">
        <div className="pa-brand">
          <div className="pa-brand-mark"><HeartPulse aria-hidden="true" /></div>
          <div className="pa-brand-copy"><strong>PHARMASSIST</strong><span>MEDICATION SAFETY</span></div>
          <button type="button" className="pa-icon-button pa-mobile-close" aria-label="Close navigation" onClick={onClose}><X /></button>
        </div>
        <div className="pa-demo-chip"><span className="pa-demo-dot" /> DEMO WORKSPACE</div>
        <nav className="pa-nav">
          {groups.map((group) => (
            <div className="pa-nav-group" key={group}>
              <div className="pa-nav-label">{group}</div>
              {visibleNavigation.filter((item) => item.group === group).map(({ label, icon: Icon }) => (
                <button
                  className={`pa-nav-item ${activeSection === label ? 'pa-nav-item-active' : ''}`}
                  type="button"
                  key={label}
                  aria-current={activeSection === label ? 'page' : undefined}
                  onClick={() => { onNavigate(label); onClose() }}
                >
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                  {label === 'Medication Verification' && alertCount > 0 ? <span className="pa-nav-count">{alertCount}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="pa-sidebar-bottom">
          <div className="pa-sidebar-protection"><div className="pa-protection-icon"><ShieldCheck aria-hidden="true" /></div><div><strong>Closed-loop safety</strong><span>4 workflow stages connected</span></div></div>
          <div className="pa-sidebar-user"><div className="pa-avatar pa-avatar-sidebar">{name.slice(0, 2).toUpperCase()}</div><div className="pa-sidebar-user-copy"><strong>{name}</strong><span>{role}</span></div><Activity className="pa-sidebar-online" aria-label="Workspace active" /></div>
        </div>
      </aside>
    </>
  )
}

export function AppHeader({
  activeSection,
  role,
  name,
  onMenuClick,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  alertCount,
  onOpenAlerts,
}: {
  activeSection: Section
  role: Role
  name: string
  onMenuClick: () => void
  searchValue: string
  onSearchChange: (value: string) => void
  onSearchSubmit: () => void
  alertCount: number
  onOpenAlerts: () => void
}) {
  const page = titles[activeSection]
  return (
    <header className="pa-topbar">
      <div className="pa-topbar-left">
        <button type="button" className="pa-icon-button pa-menu-button" aria-label="Open navigation" onClick={onMenuClick}><Menu /></button>
        <div className="pa-crumb"><span>PHARMASSIST</span><span className="pa-crumb-divider">/</span><strong>{page.title}</strong></div>
      </div>
      <div className="pa-topbar-right">
        <form className="pa-search" role="search" onSubmit={(event) => { event.preventDefault(); onSearchSubmit() }}>
          <Search aria-hidden="true" />
          <input aria-label="Search patients or prescriptions" placeholder="Search patient or prescription" value={searchValue} onChange={(event) => onSearchChange(event.target.value)} />
          <kbd>⌘ K</kbd>
        </form>
        <SignOut />
        <button type="button" className="pa-icon-button pa-notification-button" aria-label={`${alertCount} medication alerts`} onClick={onOpenAlerts}>
          <Bell aria-hidden="true" />
          {alertCount > 0 ? <span className="pa-notification-dot" /> : null}
        </button>
        <div className="pa-header-profile"><div className="pa-avatar">{name.slice(0, 2).toUpperCase()}</div><div><strong>{name}</strong><span>{role}</span></div></div>
      </div>
      <span className="sr-only">{page.description}</span>
    </header>
  )
}
