'use client'

import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'

export function SignOut() {
  const router = useRouter()
  return <button type="button" className="auth-toggle" onClick={async () => { await authClient.signOut(); router.push('/'); router.refresh() }}>Sign out</button>
}
