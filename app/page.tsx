import { AuthForm } from '@/components/pharmassist/auth-form'
import { AccountDashboard } from '@/components/pharmassist/account-dashboard'
import { getAccess } from '@/lib/pharmassist/access'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const current = await getAccess()
  if (!current) return <AuthForm />
  return <AccountDashboard name={current.user.name} role={current.access.role} status={current.access.status} />
}
