import { PharmAssistApp } from '@/components/pharmassist/app-shell'
import { loadPharmassistState } from '@/lib/pharmassist/actions'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const { state, storageReady } = await loadPharmassistState()
  return <PharmAssistApp initialState={state} storageReady={storageReady} />
}
