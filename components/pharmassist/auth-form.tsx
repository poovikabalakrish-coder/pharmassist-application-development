'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { HeartPulse } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

export function AuthForm() {
  const [register, setRegister] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = register
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password })
      if (result.error) { setError('Unable to sign in or create an account. Please check your details and try again.'); return }
      router.push('/')
      router.refresh()
    } catch {
      setError('Unable to complete your request. Please try again.')
    } finally { setBusy(false) }
  }

  return <main className="auth-page"><section className="auth-card" aria-labelledby="auth-title">
    <div className="auth-brand"><HeartPulse aria-hidden="true" /><span>PHARMASSIST</span></div>
    <p className="auth-kicker">MEDICATION SAFETY WORKSPACE</p>
    <h1 id="auth-title">{register ? 'Create your account' : 'Welcome back'}</h1>
    <p className="auth-description">{register ? 'New accounts require administrator approval before accessing the workspace.' : 'Sign in to access your medication safety workspace.'}</p>
    <form onSubmit={submit} className="auth-form">
      {register && <label>Name<input required maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>}
      <label>Email address<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Password<input required minLength={8} type="password" autoComplete={register ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="auth-submit" disabled={busy} type="submit">{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
    </form>
    <button type="button" className="auth-toggle" onClick={() => { setRegister(!register); setError('') }}>{register ? 'Already have an account? Sign in' : 'Need an account? Create one'}</button>
    <p className="auth-footer">Engineering prototype · Not for clinical use</p>
  </section></main>
}
