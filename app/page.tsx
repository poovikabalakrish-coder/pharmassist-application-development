import { AuthForm } from '@/components/pharmassist/auth-form'
import { AccountDashboard } from '@/components/pharmassist/account-dashboard'
import { getAccess } from '@/lib/pharmassist/access'
import { loadStaffState } from '@/lib/pharmassist/actions'
import { PharmAssistApp } from '@/components/pharmassist/app-shell'
import { roles, type Role } from '@/lib/pharmassist/types'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const current = await getAccess()
  if (!current) return <AuthForm />
  if (current.access.status === 'approved' && roles.includes(current.access.role as Role)) {
    try {
      const state = await loadStaffState()
      return <PharmAssistApp initialState={state} role={current.access.role as Role} name={current.user.name} />
    } catch {
      return <AccountDashboard name={current.user.name} role={current.access.role} status={current.access.status} />
    }
  }
  return <AccountDashboard name={current.user.name} role={current.access.role} status={current.access.status} />
}
